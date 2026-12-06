import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {D1Repository} from '../src/store/d1.js';
import {createStripeClient} from '../src/stripe-client.js';
import {RESTORATION_OFFERS} from '../src/restoration-offers.js';
import {createCloudflareRuntime} from '../src/index.js';
const family=RESTORATION_OFFERS[0];
function fixture({beforeReconciliation=false}={}){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
 for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')&&(!beforeReconciliation||f<'0015')).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const binding={prepare(sql){return{bind(...args){return{sql,args,first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})};}};},async batch(ss){db.exec('BEGIN');try{const r=ss.map(s=>({meta:{changes:Number(db.prepare(s.sql).run(...s.args).changes)}}));db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const repo=new D1Repository(binding,{now:()=>2000});
 return{db,repo,binding};
}
const resource={kind:'r12_checkout',id:'cs_old',visitorId:'v',plan:family.plan,priceId:'price_family'};
function client(objects,calls=[]){return createStripeClient({apiKey:['sk','test','synthetic'].join('_'),webhookSecret:'whsec_synthetic',origin:'https://local.test',transport:async(url,init)=>{calls.push({url,method:init.method});const obj=objects[new URL(url).pathname];if(obj instanceof Error)throw obj;return new Response(JSON.stringify(obj||{error:'missing'}),{status:obj?200:404});}});}
function session(status='expired',subscription=null){return{id:'cs_old',mode:'subscription',livemode:false,status,subscription,customer:subscription?'cus_old':null,metadata:{visitor_id:'v',plan:family.plan,price_id:'price_family'}};}
function subscription(status='canceled'){return{id:'sub_old',livemode:false,status,ended_at:1800,customer:'cus_old',metadata:{visitor_id:'v',plan:family.plan,price_id:'price_family'},items:{data:[{quantity:1,price:{id:'price_family'}}],has_more:false}};}
async function pending(f){await f.repo.ensureVisitor('v');assert.equal(await f.repo.claimSubscriptionCheckout('v','old-key',family.plan),true);await f.repo.recordStripeCheckoutSession({session_id:'cs_old'},{visitorId:'v',plan:family.plan,priceId:'price_family',mode:'subscription',catalogVersion:family.catalogVersion,specVersion:family.specVersion,amountCents:599,credits:120,currency:'usd'});await f.repo.bindSubscriptionCheckoutSession('v','old-key','cs_old');}
test('Stripe read evidence only accepts bound expired checkout or terminal subscription',async()=>{
 for(const [s,sub,expected] of [[session(),null,true],[session('open'),null,false],[session('complete','sub_old'),subscription(),true],[session('complete','sub_old'),subscription('active'),false],[session('complete','sub_old'),subscription('past_due'),false],[session('complete'),null,false]]){
 const calls=[];assert.equal(await client({'/v1/checkout/sessions/cs_old':s,'/v1/subscriptions/sub_old':sub},calls).confirmSubscriptionTerminal(resource),expected);assert.ok(calls.every(c=>c.method==='GET'));
 }
});
test('mismatched owner, mode, ID, livemode, missing or ambiguous provider evidence never releases',async()=>{
 for(const patch of [{id:'cs_wrong'},{livemode:true},{mode:'payment'},{metadata:{visitor_id:'other',plan:family.plan,price_id:'price_family'}},{subscription:'sub_hidden'}])assert.equal(await client({'/v1/checkout/sessions/cs_old':{...session(),...patch}}).confirmSubscriptionTerminal(resource),false);
 await assert.rejects(client({'/v1/checkout/sessions/cs_old':new Error('unknown')}).confirmSubscriptionTerminal(resource));
 for(const patch of [{id:'sub_wrong'},{customer:'cus_wrong'},{status:'active',cancel_at_period_end:true},{ended_at:null},{metadata:{visitor_id:'other'}}])assert.equal(await client({'/v1/checkout/sessions/cs_old':session('complete','sub_old'),'/v1/subscriptions/sub_old':{...subscription(),...patch}}).confirmSubscriptionTerminal(resource),false);
});
test('expired checkout auto-reconciles without deleting history; concurrent replacement has one winner',async()=>{
 const f=fixture();await pending(f);const c=client({'/v1/checkout/sessions/cs_old':session()});
 assert.equal(await f.repo.reconcileSubscriptionCheckout('v',c),true);
 const claimed=await Promise.all([f.repo.claimSubscriptionCheckout('v','next-a',family.plan),f.repo.claimSubscriptionCheckout('v','next-b',family.plan)]);assert.equal(claimed.filter(Boolean).length,1);
 assert.equal(f.db.prepare('SELECT count(*) AS n FROM r12_checkout_sessions').get().n,1);
 assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);f.db.close();
});
test('unknown transport with no persisted session ID stays held regardless of elapsed time',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');await f.repo.claimSubscriptionCheckout('v','unknown-key',family.plan);f.repo.now=()=>9999999999;let reads=0;
 assert.equal(await f.repo.reconcileSubscriptionCheckout('v',{confirmSubscriptionTerminal:async()=>{reads++;return true;}}),false);assert.equal(reads,0);assert.equal(await f.repo.claimSubscriptionCheckout('v','another-key',family.plan),false);f.db.close();
});
test('stale terminal evidence cannot delete a newly replaced owner guard',async()=>{
 const f=fixture();await pending(f);let replaced=false;const c={confirmSubscriptionTerminal:async()=>{if(!replaced){replaced=true;f.db.prepare('UPDATE subscription_checkout_guards SET idempotency_key=? WHERE visitor_id=?').run('racing-key','v');}return true;}};
 assert.equal(await f.repo.reconcileSubscriptionCheckout('v',c),false);assert.equal(f.db.prepare('SELECT idempotency_key FROM subscription_checkout_guards').get().idempotency_key,'racing-key');assert.equal(f.db.prepare('SELECT count(*) AS n FROM subscription_terminal_evidence').get().n,0,'stale compare-and-swap rolls evidence back too');f.db.close();
});

test('a guard outlives the provider idempotency window: same key without its cached receipt cannot submit again',async()=>{
 const f=fixture();await pending(f);f.repo.now=()=>9999999999;
 assert.equal(await f.repo.claimSubscriptionCheckout('v','old-key',family.plan),false,'bound session cannot be recreated after receipt expiry');
 f.db.exec('DELETE FROM subscription_checkout_guards');assert.equal(await f.repo.claimSubscriptionCheckout('v','unknown-key',family.plan),false,'pending historical session remains blocking');
 f.db.exec('DELETE FROM r12_checkout_sessions');assert.equal(await f.repo.claimSubscriptionCheckout('v','unknown-key',family.plan),true);
 assert.equal(await f.repo.claimSubscriptionCheckout('v','unknown-key',family.plan),false,'unknown transport must not retry beyond Stripe idempotency retention');f.db.close();
});


test('simultaneous provider-confirmed reconciliation uses compare-and-swap, not delete-by-owner',async()=>{
 const f=fixture();await pending(f);const c=client({'/v1/checkout/sessions/cs_old':session()});
 const results=await Promise.all([f.repo.reconcileSubscriptionCheckout('v',c),f.repo.reconcileSubscriptionCheckout('v',c)]);assert.equal(results.filter(Boolean).length,1);assert.equal(f.db.prepare('SELECT count(*) AS n FROM subscription_checkout_guards').get().n,0);f.db.close();
});
test('provider outage, open checkout or missing object cannot unlock an expired local timer',async()=>{
 for(const object of [session('open'),new Error('network unknown'),null]){const f=fixture();await pending(f);f.repo.now=()=>9999999999;assert.equal(await f.repo.reconcileSubscriptionCheckout('v',client({'/v1/checkout/sessions/cs_old':object})),false);assert.equal(f.db.prepare('SELECT count(*) AS n FROM subscription_terminal_evidence').get().n,0);assert.equal(await f.repo.claimSubscriptionCheckout('v','new-key',family.plan),false);f.db.close();}
});
test('pre-reconciliation guard can recover the exact persisted same-key receipt session',async()=>{
 const f=fixture();await pending(f);f.db.exec('UPDATE subscription_checkout_guards SET session_id=NULL');
 await f.repo.claimIdempotency('v:checkout:old-key','POST','/billing/checkout',null);
 await f.repo.setIdempotency('v:checkout:old-key','POST','/billing/checkout',{session_id:'cs_old',checkout_url:'https://checkout.stripe.com/synthetic'},200);
 assert.equal(await f.repo.reconcileSubscriptionCheckout('v',client({'/v1/checkout/sessions/cs_old':session()})),true);
 assert.equal(f.db.prepare('SELECT count(*) AS n FROM idempotency_keys').get().n,1,'successful receipt is not removed');f.db.close();
});
test('populated 0015 migration preserves subscription periods, payment links and interrupted rollback',async()=>{
 const f=fixture({beforeReconciliation:true});await f.repo.ensureVisitor('v');
 f.db.exec(`INSERT INTO subscription_checkout_guards VALUES('v','old-key','${family.plan}',1);
 INSERT INTO r12_subscriptions VALUES('sub_old','v','cus_old','price_family','${family.plan}','r12_20260911','r12_pixels_v1','active',1000,4000,1,1);
 INSERT INTO r12_subscription_credit_periods VALUES('period_old','in_old','sub_old','v',1000,4000,120,120,0,0,'r12_20260911','r12_pixels_v1','pi_old',NULL,1);
 INSERT INTO r12_stripe_payment_links VALUES('in_old','v','cus_old','sub_old','pi_old',NULL,1,1);`);
 const tables=['r12_subscriptions','r12_subscription_credit_periods','r12_stripe_payment_links'];const rows=new Map(tables.map(t=>[t,f.db.prepare('SELECT * FROM '+t).all()]));
 const schema=f.db.prepare('SELECT type,name,sql FROM sqlite_master ORDER BY type,name').all();const sql=readFileSync(new URL('../migrations/0015_subscription_provider_reconciliation.sql',import.meta.url),'utf8');
 f.db.exec('BEGIN');assert.throws(()=>f.db.exec(sql.replace('DROP TABLE r12_subscriptions;','DROP TABLE r12_subscriptions; SELECT * FROM interrupted_reconciliation_migration;')),/interrupted_reconciliation_migration/);f.db.exec('ROLLBACK');assert.deepEqual(f.db.prepare('SELECT type,name,sql FROM sqlite_master ORDER BY type,name').all(),schema);
 f.db.exec('BEGIN');f.db.exec(sql);f.db.exec('COMMIT');for(const[t,before]of rows)assert.deepEqual(f.db.prepare('SELECT * FROM '+t).all(),before);
 assert.equal(f.db.prepare('SELECT session_id FROM subscription_checkout_guards').get().session_id,null);
 assert.throws(()=>f.db.exec(`INSERT INTO r12_subscriptions VALUES('sub_second','v','cus_new','price_new','new_plan','r12_20260911','r12_pixels_v1','active',5000,8000,1,1)`),/UNIQUE/);
 f.db.exec("UPDATE r12_subscriptions SET status='canceled' WHERE subscription_id='sub_old'");f.db.exec(`INSERT INTO r12_subscriptions VALUES('sub_second','v','cus_new','price_new','new_plan','r12_20260911','r12_pixels_v1','active',5000,8000,1,1)`);
 assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(f.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');f.db.close();
});


test('confirmed historical checkouts do not become a permanent lifetime-count gate',async()=>{
 const f=fixture();await pending(f);
 for(let i=0;i<101;i++){const id='cs_archived_'+i;f.db.prepare('INSERT INTO r12_checkout_sessions SELECT ?,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at,fulfilled_at FROM r12_checkout_sessions WHERE session_id=?').run(id,'cs_old');f.db.prepare("INSERT INTO subscription_terminal_evidence VALUES('r12_checkout',?,'v',1)").run(id);}
 const calls=[];assert.equal(await f.repo.reconcileSubscriptionCheckout('v',client({'/v1/checkout/sessions/cs_old':session()},calls)),true);assert.equal(calls.length,1,'terminal immutable history never triggers repeated provider reads');assert.equal(await f.repo.claimSubscriptionCheckout('v','new-key',family.plan),true);f.db.close();
});

import {budgetEnv} from './budget-env-fixture.mjs';
test('default Worker binding lifecycle: invoice-only grant, active block, terminal cancellation, re-subscribe and renewal',async()=>{
 const f=fixture(),objects={},calls=[];let serial=0;
 const env={...budgetEnv,RESTORE_MAX_RESERVED_USD_MICROS_TOTAL:'300000000',PUBLIC_ORIGIN:'https://local.test',SESSION_SECRET:'local-session-only-'.repeat(4),IP_HASH_HMAC_SECRET:'local-ip-only-'.repeat(4),accounts_allow_anonymous_no_turnstile:'true',provider_live:'true',real_api_spend:'true',licensed_hosted_boundary_accepted:'true',moderation_live:'true',payment_enabled:'true',stripe_live_mode:'false',stripe_webhook_live:'false',new_checkout_paused:'false',new_provider_submit_paused:'false',fpr_db:f.binding,fpr_input:{},fpr_output:{},fpr_jobs:{},FAL_KEY:'local-only',OPENAI_MODERATION_KEY:'local-only',PRIVATE_GRANT_HMAC_SECRET:'local-private-only-'.repeat(4),STRIPE_API_KEY:['sk','test','local'].join('_'),STRIPE_WEBHOOK_SECRET:'whsec_local'};
 for(const p of RESTORATION_OFFERS){env[p.priceEnv]='price_'+p.plan;f.db.prepare('INSERT INTO catalog_price_registry VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(p.catalogVersion,p.plan,p.specVersion,env[p.priceEnv],'prod_'+p.plan,'usd',p.amountCents,p.credits,p.mode,p.recurringInterval,p.recurringIntervalCount,0,1,1,'local reconciliation test');objects['/v1/prices/'+env[p.priceEnv]]={id:env[p.priceEnv],product:'prod_'+p.plan,currency:'usd',unit_amount:p.amountCents,livemode:false,...(p.mode==='subscription'?{recurring:{interval:'month',interval_count:1}}:{})};}
 const transport=async(url,init)=>{calls.push({url,method:init.method});const path=new URL(url).pathname;if(init.method==='POST'&&path==='/v1/checkout/sessions'){
 const params=new URLSearchParams(init.body),metadata={};for(const[k,v]of params)if(k.startsWith('metadata['))metadata[k.slice(9,-1)]=v;
 const id='cs_lifecycle_'+(++serial),sub='sub_lifecycle_'+serial,customer='cus_lifecycle_'+serial;
 objects['/v1/checkout/sessions/'+id]={id,url:'https://checkout.stripe.com/'+id,livemode:false,mode:'subscription',status:'open',subscription:null,customer:null,metadata};
 objects['/v1/subscriptions/'+sub]={id:sub,livemode:false,status:'active',ended_at:null,customer,metadata,items:{data:[{quantity:1,price:{id:metadata.price_id}}],has_more:false}};
 return new Response(JSON.stringify(objects['/v1/checkout/sessions/'+id]));}
 assert.equal(init.method,'GET');return new Response(JSON.stringify(objects[path]||{error:'missing'}),{status:objects[path]?200:404});};
 const runtime=createCloudflareRuntime(env,{repository:f.repo,fetchImpl:transport});
 const sessionResponse=await runtime.fetch(new Request('https://local.test/api/session/start',{method:'POST'}));assert.equal(sessionResponse.status,200);const cookie=sessionResponse.headers.get('set-cookie').split(';')[0],visitorId=(await sessionResponse.json()).visitor_id;
 const checkout=(key,p=family)=>runtime.fetch(new Request('https://local.test/api/billing/checkout',{method:'POST',headers:{cookie,'content-type':'application/json','Idempotency-Key':key},body:JSON.stringify({plan:p.plan,catalog_version:p.catalogVersion})}));
 const signingClient=createStripeClient({apiKey:env.STRIPE_API_KEY,webhookSecret:env.STRIPE_WEBHOOK_SECRET,origin:env.PUBLIC_ORIGIN});
 const webhook=async event=>{const raw=JSON.stringify(event);return runtime.fetch(new Request('https://local.test/api/billing/webhook',{method:'POST',headers:{'stripe-signature':await signingClient.signWebhook(raw),'content-type':'application/json'},body:raw}));};
 const invoice=async(n,start,end,p)=>{const cs=objects['/v1/checkout/sessions/cs_lifecycle_'+n];cs.status='complete';cs.subscription='sub_lifecycle_'+n;cs.customer='cus_lifecycle_'+n;
 const id='in_lifecycle_'+n+'_'+start;const object={id,status:'paid',livemode:false,customer:cs.customer,payment_intent:'pi_'+id,subscription:cs.subscription,parent:{subscription_details:{subscription:cs.subscription,metadata:cs.metadata}},lines:{has_more:false,data:[{quantity:1,price:env[p.priceEnv],period:{start,end}}]}};objects['/v1/invoices/'+id]=object;
 return {id:'evt_'+id,type:'invoice.paid',livemode:false,data:{object}};};
 const first=await checkout('lifecycle-first-key-0001');assert.equal(first.status,200,await first.clone().text());const receipt=await first.json();assert.equal((await f.repo.getQuota(visitorId)).credits_balance,0);
 const completed={...objects['/v1/checkout/sessions/cs_lifecycle_1'],status:'complete',subscription:'sub_lifecycle_1',customer:'cus_lifecycle_1',payment_status:'paid'};const ack=await webhook({id:'evt_completed_only',type:'checkout.session.completed',livemode:false,data:{object:completed}});assert.equal(ack.status,200,await ack.clone().text());assert.equal((await f.repo.getQuota(visitorId)).credits_balance,0,'completed Checkout acknowledgement is not an invoice credit grant');
 const firstInvoice=await invoice(1,1000,4000,family);let paid=await webhook(firstInvoice);assert.equal(paid.status,200,await paid.clone().text());assert.equal((await f.repo.getQuota(visitorId)).credits_balance,120);
 assert.equal((await checkout('lifecycle-active-key-0002')).status,409);assert.equal(serial,1);
 objects['/v1/subscriptions/sub_lifecycle_1'].status='canceled';objects['/v1/subscriptions/sub_lifecycle_1'].ended_at=2000;
 f.repo.now=()=>5000;
 const secondPlan=RESTORATION_OFFERS[1],second=await checkout('lifecycle-next-key-0003',secondPlan);assert.equal(second.status,200,await second.clone().text());assert.equal(serial,2);assert.equal((await f.repo.getQuota(visitorId)).credits_balance,0,'new Checkout cannot grant credits');
 const replay=await checkout('lifecycle-first-key-0001');assert.equal(replay.status,200);assert.equal((await replay.json()).session_id,receipt.session_id);assert.equal(serial,2,'same-key receipt survives reconciliation');
 const secondInvoice=await invoice(2,5000,8000,secondPlan);paid=await webhook(secondInvoice);assert.equal(paid.status,200,await paid.clone().text());assert.equal((await f.repo.getQuota(visitorId)).credits_balance,240);assert.equal((await f.repo.getBillingCustomer(visitorId)).customer_id,'cus_lifecycle_2','portal follows the current subscription rather than historical canceled customer');
 await webhook(secondInvoice);assert.equal((await f.repo.getQuota(visitorId)).credits_balance,240,'invoice replay is idempotent');
 f.repo.now=()=>8000;const renewal=await invoice(2,8000,11000,secondPlan);paid=await webhook(renewal);assert.equal(paid.status,200,await paid.clone().text());assert.equal((await f.repo.getQuota(visitorId)).credits_balance,240,'renewal does not roll over');
 assert.equal(f.db.prepare("SELECT count(*) AS n FROM r12_subscriptions WHERE status='active'").get().n,1);assert.equal(f.db.prepare('SELECT count(*) AS n FROM r12_subscription_credit_periods').get().n,3);assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(f.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');f.db.close();
});
