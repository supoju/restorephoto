import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './r10-sql-fixture.mjs';
import { createApp, createCloudflareRuntime } from '../src/index.js';
import { PLAN_CATALOG } from '../src/stripe-client.js';
import { processQueueMessage, queue } from '../src/queue/consumer.js';
let network=0;
globalThis.fetch=async()=>{network++;throw Error('NETWORK_FORBIDDEN');};
const policy={maxGlobalSubmits:20,maxVisitorSubmits:20,windowSeconds:3600,maxInputPixels:16777216};
function req(path,body,key='independent-refund-key',owner='v') {return new Request('https://fixture.test/api'+path,{method:'POST',headers:{cookie:'__Host-fpr_session='+owner,'content-type':'application/json','Idempotency-Key':key},body:JSON.stringify(body)});}
function heldRuntime(f,fetchImpl) {
 const env={PUBLIC_ORIGIN:'https://fixture.test',payment_enabled:'true',stripe_live_mode:'true',stripe_webhook_live:'true',STRIPE_API_KEY:'rk_live_synthetic_only',STRIPE_WEBHOOK_SECRET:'whsec_synthetic_only'};
 for(const plan of Object.values(PLAN_CATALOG)) env[plan.priceEnv]='price_fixture_'+plan.credits;
 return createCloudflareRuntime(env,{repository:f.repo,fetchImpl});
}
function envFor(f,provider){return {REPOSITORY:f.repo,GENERATION_POLICY:policy,INPUT_BUCKET:{get:async()=>({arrayBuffer:async()=>new Uint8Array([1]).buffer})},OUTPUT_BUCKET:{put:async()=>{}},MODERATION:{check:async()=>({flagged:false})},PROVIDER:provider};}
const msg=()=>({body:{job_id:'j',visitor_id:'v'},ack(){},retry(){throw Error('UNEXPECTED_AUTORETRY');}});

test('QA held full runtime D1 refund pending/local SQL failure recover via one POST and GET only',async()=>{
 for(const mode of ['pending','local-failure','timeout']) {
  const f=fixture(); await f.repo.ensureVisitor('v');await f.pack();let posts=0,gets=0,wrong=true;
  if(mode==='local-failure') f.db.exec("CREATE TRIGGER fail_finalize BEFORE UPDATE OF credits_refunded ON pack_credit_lots BEGIN SELECT RAISE(ABORT,'injected local outage'); END");
  const runtime=heldRuntime(f,async(url,init)=>{
   const u=new URL(url);assert.equal(u.hostname,'api.stripe.com');
   if(init.method==='POST') {posts++;assert.equal(u.pathname,'/v1/refunds');assert.equal(new URLSearchParams(init.body).get('payment_intent'),'pi_cs');if(mode==='timeout')throw Error('response lost');return Response.json({id:'re_qa',status:mode==='pending'?'pending':'succeeded',amount:499,payment_intent:'pi_cs'});}
   gets++;assert.equal(init.method,'GET');assert.equal(u.pathname,'/v1/refunds/re_qa');return Response.json({id:'re_qa',status:'succeeded',amount:499,payment_intent:wrong?'pi_wrong':'pi_cs'});
  });
  const safety=await(await runtime.fetch(new Request('https://fixture.test/api/safety-status'))).json();assert.equal(safety.checkout_paused,true);assert.equal(safety.provider_submit_paused,true);
  const call=async()=>{const r=await runtime.fetch(req('/billing/refund',{lot_id:'lot_cs'}));return {http:r.status,body:await r.json()};};
  const first=await call();assert.equal(first.http,202);assert.equal(first.body.status,mode==='pending'?'pending':'unknown');assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);
  await call();assert.equal(posts,1);assert.equal(f.one('SELECT credits_refunded FROM pack_credit_lots').credits_refunded,0);
  if(mode==='local-failure')f.db.exec('DROP TRIGGER fail_finalize');wrong=false;
  const end=await call();
  if(mode==='timeout'){assert.equal(end.body.status,'unknown');assert.equal(gets,0);assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);}
  else{assert.equal(end.http,200);assert.equal(end.body.status,'succeeded');await call();assert.equal(gets,2);assert.deepEqual(Object.values(f.one('SELECT credits_used,credits_remaining,credits_refunded,credits_reserved FROM pack_credit_lots')),[0,0,15,0]);}
  assert.equal(posts,1);f.db.close();
 }
});

test('QA D1 consumer status/result/deadline unknown -> same original request success exactly once',async()=>{
 for(const mode of ['status','result','deadline','submit','persist']){
  const f=fixture();await f.repo.ensureVisitor('v');await f.job();await f.repo.reserveGeneration('j');let posts=0,broken=true,clock=0;
  const provider={submit:async()=>{posts++;if(mode==='submit')throw Error('response lost');return {request_id:'req_qa'};},status:async id=>{assert.equal(id,'req_qa');if(broken&&mode==='status')throw Error('status lost');return {state:broken&&mode==='deadline'?'processing':'succeeded'};},result:async id=>{assert.equal(id,'req_qa');if(broken&&mode==='result')throw Error('result lost');return {bytes:new Uint8Array([1])};}};
  if(mode==='persist')f.repo.persistProviderRequest=async()=>false;
  const env={...envFor(f,provider),NOW:()=>clock,SLEEP:async n=>{clock+=n;},PROVIDER_POLL_INTERVAL_MS:1,PROVIDER_POLL_DEADLINE_MS:2};
  const first=await processQueueMessage(msg(),env);assert.equal(first.error_code,'GENERATION_OUTCOME_UNKNOWN');assert.equal((await f.repo.getGenerationReservation('j')).status,'unknown');assert.equal((await f.repo.getQuota('v')).trial_available,false);
  broken=false;await processQueueMessage(msg(),env);await processQueueMessage(msg(),env);assert.equal(posts,1);
  if(['submit','persist'].includes(mode)){assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,0);assert.equal((await f.repo.getJob('j','v')).state,'processing');}
  else{assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,1);assert.equal((await f.repo.getJob('j','v')).state,'succeeded');}
  f.db.close();
 }
});

test('QA actual SQL request persistence rollback rejects absent claim or different ID; status owner match',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');await f.job();await f.repo.transitionJob('j','queued','processing');
 assert.equal(await f.repo.persistProviderRequest('j','req_a','queued'),false);assert.equal((await f.repo.getJob('j','v')).provider_request_id,null);
 await f.repo.reserveGeneration('j');await f.repo.claimProviderSubmission('j',policy);
 assert.equal(await f.repo.persistProviderRequest('j','req_a','queued'),true);assert.equal(await f.repo.persistProviderRequest('j','req_b','queued'),false);
 assert.equal((await f.repo.getGenerationReservation('j')).provider_request_id,'req_a');assert.equal(await f.repo.updateProviderStatus('j','req_b','wrong'),false);assert.equal(await f.repo.updateProviderStatus('j','req_a','IN_PROGRESS'),true);f.db.close();
});

test('QA actual D1 manual retry concurrent one enqueue and failed enqueue release',async()=>{
 for(const fails of [false,true]){
  const f=fixture();await f.repo.ensureVisitor('v');await f.job();await f.repo.reserveGeneration('j');await f.repo.releaseGeneration('j',{confirmed:true});await f.repo.updateJob('j',{state:'failed'});let sends=0;
  const app=createApp({store:f.repo,providerEnabled:true,queue:{send:async()=>{sends++;if(fails)throw Error('queue unavailable');}}});
  const out=await Promise.all([app.fetch(req('/jobs/j/retry',{})),app.fetch(req('/jobs/j/retry',{}))]);assert.deepEqual(out.map(r=>r.status).sort(),fails?[409,503]:[202,409]);assert.equal(sends,1);assert.equal((await f.repo.getGenerationReservation('j')).status,fails?'released':'reserved');assert.equal((await f.repo.getJob('j','v')).retry_count,1);f.db.close();
 }
});

test('QA race safety: late unknown handler must not overwrite a concurrent succeeded job',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');await f.job();await f.repo.reserveGeneration('j');await f.repo.transitionJob('j','queued','processing');await f.repo.claimProviderSubmission('j',policy);await f.repo.persistProviderRequest('j','req_qa','queued');
 const mark=f.repo.markGenerationUnknown.bind(f.repo);let injected=false;
 f.repo.markGenerationUnknown=async id=>{if(!injected){injected=true;await f.repo.completeGeneration(id,{output_object_key:'result.png'});}return mark(id);};
 await queue({messages:[msg()]},envFor(f,{submit:async()=>{throw Error('no resubmit');},status:async()=>({state:'mystery'}),result:async()=>{throw Error('no result');}}));
 assert.equal((await f.repo.getGenerationReservation('j')).status,'settled');assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,1);
 assert.equal((await f.repo.getJob('j','v')).state,'succeeded','late unknown cannot overwrite atomic success');f.db.close();
});

test('QA race safety: pre-commit unrelated aggregate drift must not be erased by cache rebuild',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1');await f.pack();await f.job();await f.repo.reserveGeneration('j');
 const atomic=f.repo.atomic.bind(f.repo);let injected=false;
 f.repo.atomic=async statements=>{if(!injected){injected=true;f.db.exec('UPDATE visitors SET credits_balance=92');}return atomic(statements);};
 let rejected=false;try{await f.repo.completeGeneration('j',{output_object_key:'result.png'});}catch{rejected=true;}
 assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,92,'historical aggregate must survive concurrent drift');assert.equal(rejected,true);assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,0);f.db.close();
});

test('QA pack Stripe dispute event must block actual funded lot without manual status mutation',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1');await f.pack();
 const event={id:'evt_dispute_qa',type:'charge.dispute.created',data:{object:{id:'dp_qa',charge:'ch_qa',payment_intent:'pi_cs',customer:'cus'}}};const claim=await f.repo.claimStripeEvent(event);
 const applied=await f.repo.applyStripeRiskEvent(event,99999,claim.claimToken);await f.job();const admitted=await f.repo.reserveGeneration('j');
 assert.equal(admitted,false,'real funded pack dispute must prevent admission');assert.equal(applied,true);assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,15);f.db.close();
});

for(const mode of ['wrong-intent','missing-amount']) test('QA refund initial receipt rejects '+mode,async()=>{
  const f=fixture();await f.repo.ensureVisitor('v');await f.pack();
  const runtime=heldRuntime(f,async()=>Response.json({id:'re_wrong',status:'succeeded',...(mode==='wrong-intent'?{amount:499}:{}),payment_intent:mode==='wrong-intent'?'pi_other':'pi_cs'}));
  const response=await runtime.fetch(req('/billing/refund',{lot_id:'lot_cs'}));const body=await response.json();
  assert.equal(body.status,'unknown','unverified receipt cannot settle refund');assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);f.db.close();
});

test('QA subscription dispute uses route null-until and must freeze actual current period',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1');
 const invoice={id:'evt_invoice',type:'invoice.paid'};const c=await f.repo.claimStripeEvent(invoice);
 await f.repo.applyStripeInvoice(invoice,{visitorId:'v',subscriptionId:'sub',customerId:'cus',priceId:'price',plan:'sub_starter_monthly',invoiceId:'in_qa',periodStart:2000,periodEnd:3000,paymentIntentId:'pi_sub',chargeId:'ch_sub'},60,c.claimToken);
 const event={id:'evt_sub_dispute',type:'charge.dispute.created',data:{object:{id:'dp_sub',charge:'ch_sub',payment_intent:'pi_sub',customer:'cus'}}};const claim=await f.repo.claimStripeEvent(event);
 assert.equal(await f.repo.applyStripeRiskEvent(event,null,claim.claimToken),true);await f.job();
 assert.equal(await f.repo.reserveGeneration('j'),false,'null-until dispute must not mean no cooldown');f.db.close();
});

test.after(()=>assert.equal(network,0));
