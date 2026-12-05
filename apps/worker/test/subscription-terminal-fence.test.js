import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {D1Repository} from '../src/store/d1.js';
import {createStripeClient} from '../src/stripe-client.js';
import {RESTORATION_OFFERS} from '../src/restoration-offers.js';
const family=RESTORATION_OFFERS[0];
async function fixture(){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
 for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const binding={prepare(sql){return{bind(...args){return{sql,args,first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})};}};},async batch(statements){db.exec('BEGIN');try{const results=statements.map(s=>({meta:{changes:Number(db.prepare(s.sql).run(...s.args).changes)}}));db.exec('COMMIT');return results;}catch(error){db.exec('ROLLBACK');throw error;}}};
 const repo=new D1Repository(binding,{now:()=>2000});await repo.ensureVisitor('v');
 assert.equal(await repo.claimSubscriptionCheckout('v','old-key',family.plan),true);
 await repo.recordStripeCheckoutSession({session_id:'cs_old'},{visitorId:'v',plan:family.plan,priceId:'price_family',mode:'subscription',catalogVersion:family.catalogVersion,specVersion:family.specVersion,amountCents:599,credits:120,currency:'usd'});
 await repo.bindSubscriptionCheckoutSession('v','old-key','cs_old');
 db.exec(`INSERT INTO r12_subscriptions VALUES('sub_old','v','cus_old','price_family','${family.plan}','r12_20260911','r12_pixels_v1','active',1000,4000,1,1);
 INSERT INTO r12_subscription_credit_periods VALUES('period_old','in_old','sub_old','v',1000,4000,120,120,0,0,'r12_20260911','r12_pixels_v1','pi_old',NULL,1);
 UPDATE visitors SET credits_balance=120 WHERE visitor_id='v';`);
 return{db,repo};
}
function terminalClient(){
 const metadata={visitor_id:'v',plan:family.plan,price_id:'price_family'};
 const objects={
  '/v1/checkout/sessions/cs_old':{id:'cs_old',mode:'subscription',livemode:false,status:'complete',subscription:'sub_old',customer:'cus_old',metadata},
  '/v1/subscriptions/sub_old':{id:'sub_old',livemode:false,status:'canceled',ended_at:1800,customer:'cus_old',metadata,items:{data:[{quantity:1,price:{id:'price_family'}}],has_more:false}}
 };
 return createStripeClient({apiKey:['sk','test','synthetic'].join('_'),webhookSecret:'whsec_synthetic',origin:'https://local.test',transport:async(url,init)=>{assert.equal(init.method,'GET');return new Response(JSON.stringify(objects[new URL(url).pathname]),{status:200});}});
}
function identity(invoiceId='in_late',start=4000,end=7000){return{...family,visitorId:'v',priceId:'price_family',customerId:'cus_old',subscriptionId:'sub_old',invoiceId,checkoutSessionId:'cs_old',periodStart:start,periodEnd:end,paymentIntentId:'pi_'+invoiceId};}
test('provider terminal reconciliation between invoice pre-read and atomic grant cannot resurrect or partially fulfill',async()=>{
 const f=await fixture();try{
  const event={id:'evt_late',type:'invoice.paid'},claim=await f.repo.claimStripeEvent(event);
  const original=f.repo.atomic.bind(f.repo);let interleaved=false;
  f.repo.atomic=async statements=>{if(!interleaved){interleaved=true;assert.equal(await f.repo.reconcileSubscriptionCheckout('v',terminalClient()),true);}return original(statements);};
  assert.equal(await f.repo.applyR12StripeInvoice(event,identity(),claim.claimToken),false);
  assert.deepEqual({...f.db.prepare('SELECT status,current_period_end FROM r12_subscriptions').get()},{status:'canceled',current_period_end:4000});
  assert.equal(f.db.prepare('SELECT count(*) n FROM r12_subscription_credit_periods').get().n,1);
  assert.equal(f.db.prepare('SELECT count(*) n FROM r12_stripe_payment_links').get().n,0);
  assert.equal(f.db.prepare("SELECT state FROM stripe_events WHERE event_id='evt_late'").get().state,'processing');
  assert.equal(f.db.prepare("SELECT count(*) n FROM subscription_terminal_evidence WHERE kind='r12_subscription'").get().n,1);
  assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{f.db.close();}
});
test('newer invoice committed after older pre-read prevents an overlapping/out-of-order period grant',async()=>{
 const f=await fixture();try{
  const old={id:'evt_old_late',type:'invoice.paid'},newer={id:'evt_newer',type:'invoice.paid'};
  const a=await f.repo.claimStripeEvent(old),b=await f.repo.claimStripeEvent(newer);
  const original=f.repo.atomic.bind(f.repo);let interleaved=false;
  f.repo.atomic=async statements=>{if(!interleaved){interleaved=true;assert.equal(await f.repo.applyR12StripeInvoice(newer,identity('in_newer',7000,10000),b.claimToken),true);}return original(statements);};
  assert.equal(await f.repo.applyR12StripeInvoice(old,identity(),a.claimToken),false);
  assert.equal(f.db.prepare('SELECT current_period_end FROM r12_subscriptions').get().current_period_end,10000);
  assert.equal(f.db.prepare('SELECT count(*) n FROM r12_subscription_credit_periods').get().n,2);
  assert.equal(f.db.prepare("SELECT count(*) n FROM r12_subscription_credit_periods WHERE invoice_id='in_late'").get().n,0);
  assert.equal(f.db.prepare("SELECT state FROM stripe_events WHERE event_id='evt_old_late'").get().state,'processing');
  assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{f.db.close();}
});
