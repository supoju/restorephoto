import test from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { fixture } from './r10-sql-fixture.mjs';
import { budgetEnv } from './budget-env-fixture.mjs';
import { pillowImages } from './real-images-fixture.mjs';
import { createCloudflareRuntime } from '../src/index.js';
import { createSessionIssuer } from '../src/session.js';
import { RESTORATION_OFFERS } from '../src/restoration-offers.js';
import { R12Scheduler } from '../src/queue/scheduler.js';
import { FREE_MIN_QUEUE_SECONDS, FREE_DISPATCH_INTERVAL_SECONDS } from '../src/store/free-policy.js';

const origin='https://restorephoto.org', secret='offline-session-only-'.repeat(4);
const png=new PNG({width:32,height:32}); png.data.fill(140); const bytes=PNG.sync.write(png);
const freePolicy={policyVersion:'offline',budgetLimitsEnabled:false,freeReserveUsdMicros:50000,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:3,principalWindowSeconds:86400,maxReservedUsdMicrosTotal:30000000,maxReservedUsdMicrosPerUtcDay:5000000};
const paidPolicy={...freePolicy,reserveUsdMicrosByCost:{1:5000,4:50000},maxAttempts:3000};
const normalizationPolicy={...freePolicy,maxAttemptsGlobal:6000,maxAttemptsPerPrincipalWindow:2,windowSeconds:86400,reserveUsdMicros:5000};
function exhaust(f) {
 f.db.exec(`UPDATE operating_budget SET total_reserved=40000000,day_reserved=6000000,utc_day=0;
 INSERT INTO safety_budget_counters VALUES('restore_total',0,'provider',4000,40000000),('normalization_global',0,'normalize',7000,35000000);
 INSERT INTO provider_submit_budgets VALUES(0,'global',4000);`);
}
async function seed(f,id,cost=0) {
 await f.repo.ensureVisitor(id);
 if(cost===0)await f.repo.linkGoogleIdentity({subject:id,email:id+'@example.test',profileName:id},id);
 else {
  f.db.prepare('UPDATE visitors SET credits_balance=24 WHERE visitor_id=?').run(id);
  await f.repo.recordStripeCheckoutSession({session_id:'cs_'+id},{visitorId:id,plan:'oneoff_small_20261205',priceId:'price_offline',mode:'payment',catalogVersion:'r12_20260911',specVersion:'r12_pixels_v1',amountCents:299,credits:24,currency:'usd'});
  f.db.prepare(`INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,status,created_at) VALUES(?,?,?,1,999999,?,299,'usd',24,24,'active',1)`).run('lot_'+id,'cs_'+id,id,'pi_'+id);
 }
 assert.equal(await f.repo.saveR12Quote({quote_id:'q_'+id,visitor_id:id,request_hash:id,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:cost?'paid':'free',target_long_side:4096,processing_policy:'original_4096_v1',original_sha256:'raw',normalized_sha256:'norm',normalized_object_key:'normalized/'+id+'.png',source_width:32,source_height:32,input_width:32,input_height:32,input_bytes:bytes.length,cost_credits:cost,resize_consent:false,created_at:2000,expires_at:5000,retention_deadline_at:90000,restoration_type:cost===4?'old_photo':'face'}),true);
 const job=await f.repo.consumeR12Quote('q_'+id,id,{job_id:id,retention_deadline_at:90000,waiting_expires_at:88400});assert.ok(job);return job;
}
function scheduler(f,now,enabled=false) {return new R12Scheduler(f.repo,{now:()=>now,budget:{...freePolicy,budgetLimitsEnabled:enabled},paidBudget:{...paidPolicy,budgetLimitsEnabled:enabled}});}
function runtimeFixture(f,flag='false') {
 let clock=2000000,posts=0,polls=0,stripePosts=0,sleeps=0;
 const input={head:async()=>({customMetadata:{owner:'free'}}),get:async()=>({arrayBuffer:async()=>bytes}),put:async()=>{},delete:async()=>{}};
 const env={...budgetEnv,RESTORE_BUDGET_LIMITS_ENABLED:flag,FREE_MAX_ATTEMPTS_PER_UTC_DAY:'100',GENERATION_MAX_GLOBAL_SUBMITS:'3000',PUBLIC_ORIGIN:origin,SESSION_SECRET:secret,IMAGES:pillowImages(),provider_live:'true',real_api_spend:'true',licensed_hosted_boundary_accepted:'true',moderation_live:'true',payment_enabled:'true',stripe_live_mode:'true',stripe_webhook_live:'true',new_checkout_paused:'false',new_provider_submit_paused:'false',fpr_input:input,fpr_output:{put:async()=>{}},fpr_jobs:{send:async()=>{}},FAL_KEY:'offline',OPENAI_MODERATION_KEY:'offline',PRIVATE_GRANT_HMAC_SECRET:'offline-grant-only-'.repeat(4),STRIPE_API_KEY:['rk','live','offline'].join('_'),STRIPE_WEBHOOK_SECRET:'whsec_offline',PROVIDER_POLL_INTERVAL_MS:'1',PROVIDER_POLL_DEADLINE_MS:'1',...Object.fromEntries(RESTORATION_OFFERS.map(p=>[p.priceEnv,'price_'+p.plan]))};
 for(const p of RESTORATION_OFFERS)f.db.prepare('INSERT INTO catalog_price_registry VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(p.catalogVersion,p.plan,p.specVersion,env[p.priceEnv],'prod_'+p.plan,'usd',p.amountCents,p.credits,p.mode,p.recurringInterval,p.recurringIntervalCount,1,1,1,'offline SQLite only');
 const dependencies={repository:f.repo,now:()=>clock,sleep:async ms=>{sleeps++;clock+=ms;},fetchImpl:async(url,opts={})=>{
  if(String(url).includes('api.stripe.com')&&opts.method==='POST'){stripePosts++;return Response.json({id:'cs_checkout_'+stripePosts,url:'https://checkout.invalid/offline'});}
  if(String(url).includes('moderations'))return Response.json({results:[{flagged:false}]});
  if(String(url).startsWith('https://queue.fal.run/')){if(opts.method==='POST'){posts++;return Response.json({request_id:'offline-'+posts});}polls++;return Response.json({status:'IN_QUEUE'});}
  throw Error('Network forbidden: '+url);
 }};
 return {env,make:()=>createCloudflareRuntime(env,dependencies),time(seconds){clock=seconds*1000;f.clock(seconds);},counts:()=>({posts,polls,stripePosts,sleeps}),input};
}
async function cookie(owner){return (await createSessionIssuer({sessionSecret:secret,ipHashSecret:secret}).issue({visitorId:owner})).cookie.split(';')[0];}
async function prepare(runtime,owner,key) {
 const body=new FormData();body.set('file',new File([bytes],'offline.png',{type:'image/png'}));
 for(const [k,v]of Object.entries({consent:'true',mode:'free',entitlement_version:'r12_20260911',target_long_side:'4096',resize_consent:'false'}))body.set(k,v);
 return runtime.fetch(new Request(origin+'/api/uploads/prepare',{method:'POST',headers:{cookie:await cookie(owner),'Idempotency-Key':key},body}));
}
const deliver=(runtime,id)=>runtime.queue({messages:[{body:{job_id:id,visitor_id:id},ack(){},retry(){}}]});

for(const flag of ['false','true',undefined,'FALSE','0',false])test('uncapped default runtime catalog/normalization flag '+String(flag),async()=>{
 const f=fixture();try{
  await f.repo.ensureVisitor('free');await f.repo.linkGoogleIdentity({subject:'free',email:'free@example.test',profileName:'Free'},'free');exhaust(f);
  const t=runtimeFixture(f,flag);if(flag===undefined)delete t.env.RESTORE_BUDGET_LIMITS_ENABLED;
  const runtime=t.make(), allowed=flag==='false';
  const catalog=await(await runtime.fetch(new Request(origin+'/api/public-catalog'))).json();
  assert.equal(catalog.provider_available,allowed);assert.equal(catalog.checkout_available,allowed);
  const response=await prepare(runtime,'free','offline-prepare-threshold');assert.equal(response.status,allowed?201:503,await response.clone().text());
  if(allowed){
   assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40005000);
   assert.equal(f.one("SELECT attempts FROM safety_budget_counters WHERE scope='normalization_global'").attempts,7001);
   assert.equal((await prepare(runtime,'free','offline-prepare-threshold')).status,201);
   assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40005000,'idempotent prepare never re-reserves');
  }else assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40000000);
  assert.equal(t.counts().posts,0);assert.equal(t.counts().stripePosts,0);
 }finally{f.db.close();}
});

test('uncapped explicit false still rejects invalid required accounting configuration',async()=>{
 const f=fixture();try{
  await f.repo.ensureVisitor('free');await f.repo.linkGoogleIdentity({subject:'free',email:'free@example.test',profileName:'Free'},'free');
  const t=runtimeFixture(f);delete t.env.NORMALIZATION_RESERVE_USD_MICROS;
  assert.equal((await(await t.make().fetch(new Request(origin+'/api/public-catalog'))).json()).checkout_available,false);
  const response=await prepare(t.make(),'free','offline-invalid-config');assert.equal(response.status,503);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,0);
 }finally{f.db.close();}
});

test('uncapped runtime checkout keeps funding records/idempotency despite past $5/$30 and outstanding obligations',async()=>{
 const f=fixture();try{
  exhaust(f);const t=runtimeFixture(f),runtime=t.make();
  const checkout=async(id,key)=>{await f.repo.ensureVisitor(id);return runtime.fetch(new Request(origin+'/api/billing/checkout',{method:'POST',headers:{cookie:await cookie(id),'content-type':'application/json','Idempotency-Key':key},body:JSON.stringify({plan:'monthly_archive_20261205',catalog_version:'r12_20260911'})}));};
  for(const id of ['buyer1','buyer2']){const response=await checkout(id,'offline-checkout-'+id);assert.equal(response.status,200,await response.clone().text());}
  assert.equal((await checkout('buyer1','offline-checkout-buyer1')).status,200);
  assert.equal(t.counts().stripePosts,2);assert.equal(f.one('SELECT count(*) n FROM operating_checkout_holds WHERE session_id IS NOT NULL AND released_at IS NULL').n,2);
  assert.equal(f.one('SELECT sum(credits*reserve_per_credit) n FROM operating_checkout_holds').n,40800000);
  assert.equal(f.one('SELECT count(*) n FROM r12_checkout_sessions').n,2);
 }finally{f.db.close();}
});

test('uncapped default runtime paid dispatch bypasses both cumulative global pilots, keeps credits and resumes unknown once',async()=>{
 const f=fixture();try{
  await seed(f,'paid',1);exhaust(f);const t=runtimeFixture(f);t.input.head=async()=>({customMetadata:{owner:'paid'}});
  assert.equal(f.one("SELECT not_before FROM generation_outbox WHERE job_id='paid'").not_before,2000);
  await deliver(t.make(),'paid');assert.equal(t.counts().posts,1);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40005000);
  assert.equal(f.one("SELECT attempts FROM safety_budget_counters WHERE scope='restore_total'").attempts,4001);
  assert.equal(f.one("SELECT submits FROM provider_submit_budgets WHERE scope='global'").submits,4001);
  assert.equal(f.one("SELECT status FROM generation_reservations WHERE job_id='paid'").status,'unknown');
  assert.equal(f.one("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='lot_paid'").credits_job_reserved,1);
  await deliver(t.make(),'paid');assert.equal(t.counts().posts,1);assert.ok(t.counts().polls>1);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40005000);
 }finally{f.db.close();}
});

test('uncapped new free outbox waits persistently for 120s without claiming slot/attempt, dispatches at boundary and resumes',async()=>{
 const f=fixture();try{
  await seed(f,'free');exhaust(f);const t=runtimeFixture(f);
  assert.equal(FREE_MIN_QUEUE_SECONDS,120);assert.equal(FREE_DISPATCH_INTERVAL_SECONDS,180);
  assert.equal(f.one("SELECT not_before FROM generation_outbox WHERE job_id='free'").not_before,2120);
  assert.ok(f.one("SELECT expires_at FROM generation_outbox WHERE job_id='free'").expires_at>2120);
  for(const now of [2000,2119]){t.time(now);await deliver(t.make(),'free');}
  assert.deepEqual(t.counts(),{posts:0,polls:0,stripePosts:0,sleeps:0});
  assert.equal(f.one('SELECT count(*) n FROM generation_attempts').n,0);
  assert.equal(f.one('SELECT active_provider_job_id FROM restore_scheduler').active_provider_job_id,null);
  assert.equal((await f.repo.getJob('free','free')).phase,'waiting');
  t.time(2120);await deliver(t.make(),'free');assert.equal(t.counts().posts,1);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40050000);
  assert.equal(f.one('SELECT next_dispatch_at FROM restore_scheduler').next_dispatch_at,2300);
  await deliver(t.make(),'free');assert.equal(t.counts().posts,1);
  assert.equal(f.one('SELECT count(*) n FROM free_success_holds').n,1,'unknown retains capacity hold');
 }finally{f.db.close();}
});

for(const cost of [1,4])test('uncapped paid cost '+cost+' does not spend fairness allowance on pending free delay',async()=>{
 const f=fixture();try{
  await seed(f,'free');await seed(f,'paid',cost);exhaust(f);f.db.exec('UPDATE restore_scheduler SET paid_burst=4');
  const s=scheduler(f,2119);assert.ok(await s.claimPaid('paid'));
  assert.equal(f.one('SELECT paid_burst FROM restore_scheduler').paid_burst,0);
  assert.equal(f.one("SELECT state FROM generation_outbox WHERE job_id='free'").state,'pending');
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40000000+(cost===1?5000:50000));
 }finally{f.db.close();}
});

test('uncapped fairness mirrors disabled monetary guards once free is actually eligible',async()=>{
 const f=fixture();try{
  await seed(f,'free');await seed(f,'paid',1);exhaust(f);f.db.exec('UPDATE restore_scheduler SET paid_burst=4');
  const s=scheduler(f,2120);assert.equal(await s.claimPaid('paid'),null);assert.ok(await s.claimFree('free'));
 }finally{f.db.close();}
});

for(const enabled of [true,undefined,'false'])test('uncapped direct policy fail closed '+String(enabled),async()=>{
 const f=fixture();try{
  await seed(f,'free');await seed(f,'paid',1);exhaust(f);
  const s=scheduler(f,2120,enabled);
  if(enabled===undefined){delete s.budget.budgetLimitsEnabled;delete s.paidBudget.budgetLimitsEnabled;}
  assert.equal(await s.claimFree('free'),null);
  assert.equal(await s.claimPaid('paid'),null);
  const policy={...normalizationPolicy,budgetLimitsEnabled:enabled};if(enabled===undefined)delete policy.budgetLimitsEnabled;
  assert.equal(await f.repo.claimNormalizationAttempt('free',policy),false);
 }finally{f.db.close();}
});

test('uncapped normalizer principal window remains atomic and bounded beyond global pilot',async()=>{
 const f=fixture();try{
  await f.repo.ensureVisitor('free');exhaust(f);
  assert.equal(await f.repo.claimNormalizationAttempt('free',normalizationPolicy),true);
  assert.equal(await f.repo.claimNormalizationAttempt('free',normalizationPolicy),true);
  assert.equal(await f.repo.claimNormalizationAttempt('free',normalizationPolicy),false);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40010000);
  assert.equal(f.one("SELECT attempts FROM safety_budget_counters WHERE scope='normalization_global'").attempts,7002);
 }finally{f.db.close();}
});

for(const cap of ['attempts','successes'])test('uncapped retains free daily '+cap+' cap without blocking paid fairness',async()=>{
 const f=fixture();try{
  await seed(f,'free');await seed(f,'paid',1);exhaust(f);
  if(cap==='attempts')f.db.exec("INSERT INTO safety_budget_counters VALUES('free_global',0,'provider',100,5000000)");
  else f.db.exec('INSERT INTO free_daily_capacity VALUES(0,200)');
  f.db.exec('UPDATE restore_scheduler SET paid_burst=4');const s=scheduler(f,2120);
  assert.equal(await s.claimFree('free'),null);assert.equal(f.one('SELECT count(*) n FROM free_success_holds').n,0);assert.ok(await s.claimPaid('paid'));
 }finally{f.db.close();}
});

test('uncapped free retry persists a new 120s wait, 180s cadence and rolling 30day quota remain durable',async()=>{
 const f=fixture();try{
  await seed(f,'free');exhaust(f);let s=scheduler(f,2120);assert.ok(await s.claimFree('free'));
  assert.equal(await s.releaseFree('free'),true);assert.equal(f.one('SELECT next_dispatch_at FROM restore_scheduler').next_dispatch_at,2300);
  f.clock(2300);assert.ok(await f.repo.retryR12FailedJob('free','free'));
  assert.equal(f.one("SELECT not_before FROM generation_outbox WHERE job_id='free' AND attempt_no=1").not_before,2420);
  assert.equal(await scheduler(f,2419).claimFree('free'),null);s=scheduler(f,2420);assert.ok(await s.claimFree('free'));
  assert.equal(await s.settleFree('free',{resultKey:'result/offline.png'}),true);
  assert.equal(f.one('SELECT next_eligible_at-last_success_at n FROM free_principals').n,2592000);
  assert.equal(f.one('SELECT next_dispatch_at FROM restore_scheduler').next_dispatch_at,2600);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40100000,'failure never refunds estimated accounting');
 }finally{f.db.close();}
});

test('uncapped legacy global submit counter bypass still retains visitor/window abuse and financial reservation',async()=>{
 const f=fixture();try{
  await f.repo.ensureVisitor('v');await f.pack('legacy-pack',15);f.db.exec("UPDATE visitors SET free_trial_succeeded_total=1 WHERE visitor_id='v'");
  for(const id of ['legacy1','legacy2']){await f.job(id);assert.equal(await f.repo.reserveGeneration(id),true);}exhaust(f);
  const p={budgetLimitsEnabled:false,maxGlobalSubmits:3000,maxVisitorSubmits:1,windowSeconds:86400,maxInputPixels:16777216,operatingBudget:{...paidPolicy,reserveUsdMicrosByCost:{5:50000}}};
  assert.equal(await f.repo.claimProviderSubmission('legacy1',p),true);assert.equal(await f.repo.claimProviderSubmission('legacy1',p),false);
  assert.equal(await f.repo.claimProviderSubmission('legacy2',p),false);
  assert.equal(f.one('SELECT total_reserved FROM operating_budget').total_reserved,40050000);
  assert.equal(f.one("SELECT submits FROM provider_submit_budgets WHERE scope='global'").submits,4001);
  assert.equal((await f.repo.getGenerationReservation('legacy2')).submission_started,0);
 }finally{f.db.close();}
});
