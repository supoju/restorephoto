import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './r10-sql-fixture.mjs';
import { createCloudflareRuntime } from '../src/index.js';
import { PLAN_CATALOG } from '../src/stripe-client.js';
const policy={maxGlobalSubmits:20,maxVisitorSubmits:20,windowSeconds:3600,maxInputPixels:16777216};
const risk=(id='risk',type='charge.dispute.created',fields={})=>({id,type,data:{object:{id:type==='charge.refunded'?'ch_cs':'dp_cs',charge:'ch_cs',payment_intent:'pi_cs',customer:'cus',...fields}}});
async function apply(f,event) {const c=await f.repo.claimStripeEvent(event);return f.repo.applyStripeRiskEvent(event,null,c.claimToken);}

test('R2 risk event ownership, replay and transaction rollback preserve book',async()=>{
 for(const mode of ['wrong-customer','wrong-charge','zero-row','check','success','refund']) {
  const f=fixture();await f.repo.ensureVisitor('v');await f.pack();
  if(mode==='wrong-charge')f.db.exec("UPDATE stripe_pack_purchases SET charge_id='ch_other'");
  const e=risk('risk',mode==='refund'?'charge.refunded':'charge.dispute.created',mode==='wrong-customer'?{customer:'cus_other'}:{});
  if(mode==='zero-row')f.db.exec("CREATE TRIGGER fault BEFORE UPDATE ON stripe_pack_purchases BEGIN SELECT RAISE(IGNORE); END");
  if(mode==='check')f.db.exec("CREATE TRIGGER fault BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT,'fault'); END");
  if(['zero-row','check'].includes(mode))await assert.rejects(apply(f,e));
  else assert.equal(await apply(f,e),['success','refund'].includes(mode));
  const blocked=['success','refund'].includes(mode);
  assert.equal(f.one('SELECT billing_risk_blocked FROM visitors').billing_risk_blocked,blocked?1:0);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,15);
  assert.equal(f.one('SELECT count(*) n FROM audit_events').n,blocked?1:0);
  if(blocked){assert.equal((await f.repo.claimStripeEvent(e)).state,'applied');f.clock(999999999);await f.job();assert.equal(await f.repo.reserveGeneration('j'),false);assert.equal((await f.repo.getQuota('v')).trial_available,false);}
  f.db.close();
 }
});

test('R2 risk arriving at atomic boundary blocks reserve/submit/settlement without losing reservations',async()=>{
 for(const stage of ['reserve','submit','settle']) {
  const f=fixture();await f.repo.ensureVisitor('v');await f.pack();await f.job();
  if(stage!=='reserve')await f.repo.reserveGeneration('j');
  if(stage==='settle'){await f.repo.claimProviderSubmission('j',policy);await f.repo.transitionJob('j','queued','processing');await f.repo.persistProviderRequest('j','req_saved','queued');await f.repo.markGenerationUnknown('j');}
  const atomic=f.repo.atomic.bind(f.repo);let once=false;
  f.repo.atomic=async statements=>{if(!once){once=true;await apply(f,risk());}return atomic(statements);};
  if(stage==='settle')await assert.rejects(f.repo.completeGeneration('j',{output_object_key:'result'}));
  else assert.equal(await (stage==='reserve'?f.repo.reserveGeneration('j'):f.repo.claimProviderSubmission('j',policy)),false);
  assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,0);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,15);
  const r=await f.repo.getGenerationReservation('j');
  if(stage==='reserve')assert.equal(r,null);
  else {assert.equal(r.status,stage==='settle'?'unknown':'reserved');assert.equal(r.submission_started,stage==='settle'?1:0);if(stage==='settle')assert.equal(r.provider_request_id,'req_saved');}
  f.db.close();
 }
});

test('R2 invoice guard preserves concurrent unexplained aggregate, permits legitimate concurrent grant',async()=>{
 for(const drift of [true,false]) {
  const f=fixture();await f.repo.ensureVisitor('v');await f.pack();
  const event={id:'invoice',type:'invoice.paid'};const claim=await f.repo.claimStripeEvent(event);
  const atomic=f.repo.atomic.bind(f.repo);let once=false;
  f.repo.atomic=async statements=>{if(!once){once=true;if(drift)f.db.exec('UPDATE visitors SET credits_balance=92');else await f.pack('concurrent');}return atomic(statements);};
  const operation=f.repo.applyStripeInvoice(event,{visitorId:'v',subscriptionId:'sub',customerId:'cus',priceId:'price',plan:'sub_starter_monthly',invoiceId:'in_test',periodStart:2000,periodEnd:3000,paymentIntentId:'pi_sub',chargeId:'ch_sub'},60,claim.claimToken);
  if(drift)await assert.rejects(operation);else assert.equal(await operation,true);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,drift?92:90);
  assert.equal(f.one('SELECT count(*) n FROM subscription_credit_periods').n,drift?0:1);
  assert.equal((await f.repo.getQuota('v')).reconciliation_required,drift);
  f.db.close();
 }
});

test('R2 success guard permits legitimate concurrent pack grant rather than stale snapshot CAS',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1');await f.pack();await f.job();await f.repo.reserveGeneration('j');
 const atomic=f.repo.atomic.bind(f.repo);let once=false;
 f.repo.atomic=async statements=>{if(!once){once=true;await f.pack('concurrent');}return atomic(statements);};
 await f.repo.completeGeneration('j',{output_object_key:'result'});
 assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,25);assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,1);f.db.close();
});

test('R2 first refund receipt strict fields and trusted GET-only recovery',async()=>{
 for(const invalid of [{id:undefined},{id:'invalid'},{amount:'499'},{amount:499.5},{amount:null},{status:undefined},{payment_intent:undefined},{payment_intent:'pi_other'}]) {
  const f=fixture();await f.repo.ensureVisitor('v');await f.pack();let posts=0,gets=0;
  const env={PUBLIC_ORIGIN:'https://fixture.test',payment_enabled:'true',stripe_live_mode:'true',stripe_webhook_live:'true',STRIPE_API_KEY:'rk_live_synthetic_only',STRIPE_WEBHOOK_SECRET:'whsec_synthetic_only'};
  for(const p of Object.values(PLAN_CATALOG))env[p.priceEnv]='price_'+p.credits;
  const runtime=createCloudflareRuntime(env,{repository:f.repo,fetchImpl:async(url,init)=>{if(init.method==='POST'){posts++;return Response.json({id:'re_valid',amount:499,status:'succeeded',payment_intent:'pi_cs',...invalid});}gets++;return Response.json({id:'re_valid',amount:499,status:'succeeded',payment_intent:'pi_cs'});}});
  const call=()=>runtime.fetch(new Request('https://fixture.test/api/billing/refund',{method:'POST',headers:{cookie:'__Host-fpr_session=v','content-type':'application/json','Idempotency-Key':'strict-receipt-fixture'},body:JSON.stringify({lot_id:'lot_cs'})}));
  assert.equal((await(await call()).json()).status,'unknown');assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);
  const recovered=await(await call()).json();
  assert.equal(recovered.status,Object.hasOwn(invalid,'id')?'unknown':'succeeded');assert.equal(posts,1);
  assert.equal(f.one('SELECT credits_refunded FROM pack_credit_lots').credits_refunded,Object.hasOwn(invalid,'id')?0:15);
  if(invalid.id===undefined&&Object.hasOwn(invalid,'id'))assert.equal(gets,0);
  f.db.close();
 }
});
