import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './r10-sql-fixture.mjs';
import { createCloudflareRuntime } from '../src/index.js';
import {pillowImages,realPng} from './real-images-fixture.mjs';
import { PNG } from 'pngjs';
import {padPhotoInput4096,photoNativeGeometry} from '../src/old-photo-geometry.js';
import {expectedJobOutput} from '../src/resolution-policy.js';
import { padPhotoInput } from '../src/old-photo-geometry.js';

const policy = { policyVersion:'operating-v1',maxAttemptsGlobal:6000,maxAttemptsPerPrincipalWindow:100,windowSeconds:86400,reserveUsdMicros:5000,maxReservedUsdMicrosTotal:30000,maxReservedUsdMicrosPerUtcDay:10000 };
test('normalization atomically consumes the same UTC daily and lifetime operating budget',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');
 assert.equal(await f.repo.claimNormalizationAttempt('v',policy),true);
 assert.equal(await f.repo.claimNormalizationAttempt('v',policy),true);
 assert.equal(await f.repo.claimNormalizationAttempt('v',policy),false);
 assert.equal(f.one('SELECT total_reserved FROM operating_budget WHERE id=1').total_reserved,10000);
 f.clock(86400);assert.equal(await f.repo.claimNormalizationAttempt('v',policy),true);
 assert.equal(f.one('SELECT total_reserved FROM operating_budget WHERE id=1').total_reserved,15000);
});
test('public runtime budget gate fails closed without changing customer status routes',async()=>{
 const f=fixture();const runtime=createCloudflareRuntime({PUBLIC_ORIGIN:'https://restorephoto.org',new_checkout_paused:'false',new_provider_submit_paused:'false'},{repository:f.repo,fetchImpl:async()=>{throw Error('network forbidden');}});
 const response=await runtime.fetch(new Request('https://restorephoto.org/api/public-catalog'));
 assert.equal((await response.json()).checkout_available,false);
 assert.equal((await runtime.fetch(new Request('https://restorephoto.org/api/healthz'))).status,200);
});
import {budgetEnv} from './budget-env-fixture.mjs';
for(const [type,cost,reserve,size=32,complete=false] of [['face',1,5000],['old_photo',4,50000],['face',1,80000,4096],['old_photo',4,50000,4096],['face',1,80000,4096,true],['face',1,45000,3072,true],['old_photo',4,50000,4096,true],['old_photo',4,50000,777,true],['face',0,80000,4096,true],['old_photo',0,50000,4096,true]])test(`default runtime SQLite paid ${type} cost${cost} ${size} ${complete?'success':'unknown'} dispatch reserves once and resumes unknown request`,async()=>{
 const height=type==='old_photo'&&size===777?531:size;const images=pillowImages();
 const f=fixture();await f.repo.ensureVisitor('v');f.db.exec("UPDATE visitors SET credits_balance=24 WHERE visitor_id='v'");await f.repo.linkGoogleIdentity({subject:'offline',email:'fixture@example.test',profileName:'fixture'},'v');
 await f.repo.recordStripeCheckoutSession({session_id:'cs'}, {visitorId:'v',plan:'oneoff_small_20261205',priceId:'price_offline',mode:'payment',catalogVersion:'r12_20260911',specVersion:'r12_pixels_v1',amountCents:299,credits:24,currency:'usd'});
 f.db.exec(`INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,status,created_at) VALUES('lot','cs','v',1,999999,'pi',299,'usd',24,24,'active',1)`);
 const quote={quote_id:'q',visitor_id:'v',request_hash:'hash',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:cost===0?'free':'paid',target_long_side:1024,original_sha256:'raw',normalized_sha256:'norm',normalized_object_key:'normalized/norm.png',source_width:32,source_height:32,input_width:32,input_height:32,input_bytes:100,cost_credits:cost,resize_consent:false,created_at:2000,expires_at:5000,retention_deadline_at:90000,restoration_type:type};
 if(size>32)Object.assign(quote,{target_long_side:4096,processing_policy:'original_4096_v1',source_width:size,source_height:height,input_width:size,input_height:height});
 assert.equal(await f.repo.saveR12Quote(quote),true);
 // Use actual quote confirmation and entitlement allocation, not a policy override.
 const result=await f.repo.consumeR12Quote('q','v',{job_id:'j',retention_deadline_at:90000,waiting_expires_at:90000});
 assert.ok(result);if(type==='face')assert.equal(result.upscale_factor,size>2048?1:2);
 const png=new PNG({width:32,height:32});png.data.fill(140);const raw=PNG.sync.write(png);let bytes=size>32?realPng(size,height):type==='old_photo'?padPhotoInput(raw,32,32).bytes:raw;
 if(type==='old_photo'&&size>32)bytes=(await padPhotoInput4096(images,bytes,size,height)).bytes;
 let submits=0;let polls=0;const written=new Map();const outputBytes=complete?realPng(type==='face'?size:photoNativeGeometry(size,height).width,type==='face'?height:photoNativeGeometry(size,height).height):null;
 const env={...budgetEnv,IMAGES:images,PUBLIC_ORIGIN:'https://restorephoto.org',provider_live:'true',real_api_spend:'true',licensed_hosted_boundary_accepted:'true',moderation_live:'true',new_checkout_paused:'false',new_provider_submit_paused:'false',FAL_KEY:'offline',OPENAI_MODERATION_KEY:'offline',PRIVATE_GRANT_HMAC_SECRET:'offline-grant-secret'.repeat(4),fpr_input:{head:async()=>({customMetadata:{owner:'v'}}),get:async()=>({arrayBuffer:async()=>bytes})},fpr_output:{put:async(key,bytes)=>written.set(key,bytes),get:async(key)=>written.get(key)},fpr_jobs:{send:async()=>{}},PROVIDER_POLL_INTERVAL_MS:'1',PROVIDER_POLL_DEADLINE_MS:'1'};
 let clock=cost===0?2120000:2000000;
 if(cost===0)f.clock(2120);
 const runtime=createCloudflareRuntime(env,{repository:f.repo,now:()=>clock,sleep:async()=>{clock+=1000;},fetchImpl:async(url,opts={})=>{
  if(String(url).startsWith('https://fal.media/'))return new Response(outputBytes,{headers:{'content-type':'image/png'}});
   if(String(url).includes('moderations'))return Response.json({results:[{flagged:false}]});
  if(opts.method==='POST'){if(type==='face')assert.equal(JSON.parse(opts.body).upscale_factor,size>2048?1:2);submits++;return Response.json({request_id:'offline-request'});}
  polls++;if(complete)return String(url).endsWith('/status')?Response.json({status:'COMPLETED'}):Response.json({image:{url:'https://fal.media/offline.png'}});
   return Response.json({status:'IN_QUEUE'});
 }});
 const deliver=()=>runtime.queue({messages:[{body:{job_id:'j',visitor_id:'v'},ack(){},retry(){}}]});
 await deliver();assert.equal(submits,1);assert.equal(f.one('SELECT reserved_usd_micros FROM generation_attempts WHERE job_id=?','j').reserved_usd_micros,reserve);
 assert.equal(f.one('SELECT total_reserved FROM operating_budget WHERE id=1').total_reserved,reserve);
 await deliver();assert.equal(submits,1);assert.equal(f.one('SELECT total_reserved FROM operating_budget WHERE id=1').total_reserved,reserve);assert.ok(polls>0);
 if(complete){assert.equal((await f.repo.getJob('j','v')).state,'succeeded');assert.equal(written.size,1);assert.deepEqual(await env.IMAGES.info(new Blob([[...written.values()][0]]).stream()),expectedJobOutput(result));}
});
test('checkout funding claim is atomic, idempotent and bounded by outstanding current allowances',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');const p={...policy,maxReservedUsdMicrosTotal:30000000,maxReservedUsdMicrosPerUtcDay:5000000,reservePerCredit:55000,minimumDispatchReserve:5000};
 assert.equal(await f.repo.claimOperatingCheckout('v','key1','monthly_archive_20261205',240,p),true);
 assert.equal(await f.repo.claimOperatingCheckout('v','key1','monthly_archive_20261205',240,p),true);
 assert.equal(await f.repo.claimOperatingCheckout('v','key2','monthly_archive_20261205',240,p),true);
 assert.equal(await f.repo.claimOperatingCheckout('v','key3','monthly_archive_20261205',240,p),false);
 assert.equal(f.one('SELECT count(*) n FROM operating_checkout_holds').n,2);
 f.db.exec('UPDATE operating_budget SET total_reserved=5000000,day_reserved=5000000,utc_day=0');
 assert.equal(await f.repo.operatingSalesAvailable(p,24),false,'daily exhaustion closes new sales even with lifetime balance');
});
test('checkout reservation only releases after provider-confirmed irreversible expiry; unknown and browser cancellation retain hold',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');const p={...policy,maxReservedUsdMicrosTotal:30000000,maxReservedUsdMicrosPerUtcDay:5000000,reservePerCredit:55000,minimumDispatchReserve:5000};
 assert.equal(await f.repo.claimOperatingCheckout('v','key','oneoff_small_20261205',24,p),true);await f.repo.bindOperatingCheckout('v','key','cs_offline');
 await f.repo.recordStripeCheckoutSession({session_id:'cs_offline'}, {visitorId:'v',plan:'oneoff_small_20261205',priceId:'price_offline',mode:'payment',catalogVersion:'r12_20260911',specVersion:'r12_pixels_v1',amountCents:299,credits:24,currency:'usd'});
 let expired=false;const stripe={confirmCheckoutExpired:async()=>expired};
 await f.repo.reconcileOperatingCheckouts(stripe);assert.equal(f.one('SELECT released_at FROM operating_checkout_holds').released_at,null);
 expired=true;await f.repo.reconcileOperatingCheckouts(stripe);assert.equal(f.one('SELECT released_at FROM operating_checkout_holds').released_at,2000);
});

import {DatabaseSync} from 'node:sqlite';import {readFileSync,readdirSync} from 'node:fs';
test('forward SQLite budget migration backfills historical normalization/provider reservations and rollback preserves them',()=>{
 const db=new DatabaseSync(':memory:');const dir=new URL('../migrations/',import.meta.url);
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.sql')&&f<'0016').sort())db.exec(readFileSync(new URL(file,dir),'utf8'));
 db.exec("INSERT INTO safety_budget_counters VALUES('restore_total',0,'provider',2,70000),('normalization_global',0,'normalize',6,30000)");
 const sql=readFileSync(new URL('0016_operating_budget.sql',dir),'utf8');
 db.exec('BEGIN');assert.throws(()=>db.exec(sql+' SELECT * FROM interrupted_budget_upgrade;'));db.exec('ROLLBACK');
 assert.equal(db.prepare('SELECT sum(reserved_usd_micros) n FROM safety_budget_counters').get().n,100000);
 db.exec(sql);const budget=db.prepare('SELECT * FROM operating_budget').get();assert.equal(budget.total_reserved,100000);assert.equal(budget.day_reserved,100000);
 assert.equal(db.prepare('SELECT sum(reserved_usd_micros) n FROM safety_budget_counters').get().n,100000);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);db.close();
});
test('competing normalization admissions conserve aggregate counters when the final daily slot loses',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');const p={...policy,maxReservedUsdMicrosPerUtcDay:5000};
 const outcomes=await Promise.all(Array.from({length:8},()=>f.repo.claimNormalizationAttempt('v',p)));
 assert.equal(outcomes.filter(Boolean).length,1);assert.equal(f.one('SELECT total_reserved FROM operating_budget WHERE id=1').total_reserved,5000);
 assert.equal(f.one("SELECT attempts FROM safety_budget_counters WHERE scope='normalization_global'").attempts,1);
});

test('legacy submissions share the operating ceiling without charging an existing R12 scheduler attempt twice',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');await f.pack('legacy-pack',15);f.db.exec("UPDATE visitors SET free_trial_succeeded_total=1 WHERE visitor_id='v'");await f.job('legacy');assert.equal(await f.repo.reserveGeneration('legacy'),true);
 const p={maxGlobalSubmits:3000,maxVisitorSubmits:10,windowSeconds:86400,maxInputPixels:16777216,operatingBudget:{policyVersion:'local',reserveUsdMicrosByCost:{5:50000},maxReservedUsdMicrosTotal:50000,maxReservedUsdMicrosPerUtcDay:50000}};
 assert.equal(await f.repo.claimProviderSubmission('legacy',p),true);assert.equal(f.one('SELECT total_reserved FROM operating_budget WHERE id=1').total_reserved,50000);
});

test('real current-period invoice grant is counted before new SKU funding; renewals remain independent of budget exhaustion',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');
 const identity={checkoutSessionId:'cs_period',visitorId:'v',plan:'monthly_family_20261205',priceId:'price_period',mode:'subscription',catalogVersion:'r12_20260911',specVersion:'r12_pixels_v1',amountCents:599,credits:120,currency:'usd',invoiceId:'in_period',subscriptionId:'sub_period',customerId:'cus_period',periodStart:1000,periodEnd:4000};
 await f.repo.recordStripeCheckoutSession({session_id:'cs_period'},identity);
 const grant=async(id,details)=>{const event={id,type:'invoice.paid'};const claim=await f.repo.claimStripeEvent(event);return f.repo.applyR12StripeInvoice(event,details,claim.claimToken);};
 assert.equal(await grant('evt_period',identity),true);assert.equal(f.one('SELECT credits_balance FROM visitors WHERE visitor_id=?','v').credits_balance,120);
 const p={...policy,maxReservedUsdMicrosTotal:30000000,maxReservedUsdMicrosPerUtcDay:5000000,reservePerCredit:85000,minimumDispatchReserve:15000};
 assert.equal(await f.repo.operatingSalesAvailable(p,240),false,'120 outstanding +240 new needs $30.60, not just one model call');
 assert.equal(await f.repo.operatingSalesAvailable(p,24),true);
 f.clock(4000);assert.equal(await f.repo.operatingSalesAvailable(p,64),true,'expired past period is not a current allowance');
 f.db.exec('UPDATE operating_budget SET total_reserved=30000000');
 assert.equal(await grant('evt_renewal',{...identity,invoiceId:'in_renewal',periodStart:4000,periodEnd:7000}),true,'existing invoice/renewal fulfillment must not be disabled');
 assert.equal(f.one('SELECT credits_balance FROM visitors WHERE visitor_id=?','v').credits_balance,120);assert.equal(await f.repo.operatingSalesAvailable(p,24),false);
});
import {createStripeClient} from '../src/stripe-client.js';
test('real Stripe client expiry evidence binds exact owner, price, mode and unpaid terminal state',async()=>{
 const resource={id:'cs_expired',visitorId:'v',plan:'oneoff_small_20261205',priceId:'price_expired',mode:'payment'};
 const base={id:resource.id,livemode:false,mode:'payment',status:'expired',payment_status:'unpaid',payment_intent:null,subscription:null,metadata:{visitor_id:'v',plan:resource.plan,price_id:resource.priceId,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1'}};
 for(const [change,expected]of [[{},true],[{status:'open'},false],[{status:'complete',payment_status:'paid'},false],[{payment_intent:'pi_unknown'},false],[{metadata:{...base.metadata,visitor_id:'other'}},false],[{livemode:true},false]]){
  const client=createStripeClient({webhookSecret:'whsec_offline',paymentEnabled:true,apiKey:['sk','test','offline'].join('_'),origin:'https://local.test',transport:async(url,init)=>{assert.equal(init.method,'GET');return Response.json({...base,...change});}});
  assert.equal(await client.confirmCheckoutExpired(resource),expected);
 }
});
