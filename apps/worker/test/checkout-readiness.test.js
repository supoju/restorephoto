import {fixture as sqliteFixture} from './r10-sql-fixture.mjs';
import {budgetEnv} from './budget-env-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudflareRuntime,createApp,MemoryStore } from '../src/index.js';
import { createSessionIssuer } from '../src/session.js';
import { createStripeClient, PLAN_CATALOG } from '../src/stripe-client.js';

// Synthetic configuration only. All external transport is intercepted.
const base = {...budgetEnv,RESTORE_MAX_RESERVED_USD_MICROS_TOTAL:'300000000',
  // Exercise the original readiness predicate with emergency gates explicitly open.
  new_checkout_paused: 'false', new_provider_submit_paused: 'false',
  PUBLIC_ORIGIN: 'https://local.test', SESSION_SECRET: 'checkout-session-fixture-'.repeat(3),
  fpr_input: {}, fpr_output: {}, fpr_jobs: { send: async () => {} },
  provider_live: 'true', real_api_spend: 'true', licensed_hosted_boundary_accepted: 'true', moderation_live: 'true',
  FAL_KEY: 'fixture', OPENAI_MODERATION_KEY: 'fixture', PRIVATE_GRANT_HMAC_SECRET: 'checkout-grant-fixture-'.repeat(3),
  payment_enabled: 'true', stripe_live_mode: 'true', stripe_webhook_live: 'true',
  STRIPE_API_KEY: 'rk_live_checkout_fixture', STRIPE_WEBHOOK_SECRET: 'whsec_checkout_fixture',
};
for (const [slug, plan] of Object.entries(PLAN_CATALOG)) base[plan.priceEnv] = `price_${slug}_fixture`;
const holds = [
  ['provider hold', { provider_live: 'false' }], ['provider key missing', { FAL_KEY: '' }],
  ['moderation hold', { moderation_live: 'false' }], ['moderation key missing', { OPENAI_MODERATION_KEY: '' }],
  ['queue missing', { fpr_jobs: undefined }], ['spend hold', { real_api_spend: 'false' }],
  ['license hold', { licensed_hosted_boundary_accepted: 'false' }],
  ['input missing', { fpr_input: undefined }], ['output missing', { fpr_output: undefined }],
  ['grant secret missing', { PRIVATE_GRANT_HMAC_SECRET: '' }],
  ['payment hold live', { payment_enabled: 'false' }],
  ['payment hold test', { payment_enabled: 'false', stripe_live_mode: 'false', stripe_webhook_live: 'false', STRIPE_API_KEY: ['sk','test','checkout_fixture'].join('_') }],
  ['payment flag missing test', { payment_enabled: undefined, stripe_live_mode: 'false', stripe_webhook_live: 'false', STRIPE_API_KEY: ['sk','test','checkout_fixture'].join('_') }],
];
async function fixture() {
  const f=sqliteFixture();const store=f.repo;await store.ensureVisitor('checkout_fixture_visitor');
  const calls = [];
  const issued = await createSessionIssuer({ sessionSecret: base.SESSION_SECRET, ipHashSecret: base.SESSION_SECRET }).issue({ visitorId: 'checkout_fixture_visitor' });
  const runtime = (patch = {}) => createCloudflareRuntime({ ...base, ...patch }, { repository: store, fetchImpl: async (url, init) => {
    assert.equal(String(url), 'https://api.stripe.com/v1/checkout/sessions');
    calls.push(new URLSearchParams(init.body));
    return Response.json({ id: 'cs_checkout_fixture', url: 'https://checkout.invalid/fixture' });
  } });
  const checkout = (app, plan) => app.fetch(new Request('https://local.test/api/billing/checkout', {
    method: 'POST', headers: { cookie: issued.cookie.split(';')[0], 'content-type': 'application/json', 'Idempotency-Key': `checkout-readiness-${plan}` }, body: JSON.stringify({ plan }),
  }));
  return { store, db:f.db, calls, runtime, checkout, cookie:issued.cookie.split(';')[0] };
}
for (const [name, hold] of holds) {
  test(`checkout blocks new and cached payable sessions: ${name}`, async () => {
    for (const plan of Object.keys(PLAN_CATALOG)) {
      const { calls, runtime, checkout } = await fixture();
      const blocked = await checkout(runtime(hold), plan);
      assert.equal(blocked.status, 503);
      assert.equal((await blocked.json()).error_code, 'PAYMENT_DISABLED');
      assert.equal(calls.length, 0);
      assert.equal((await checkout(runtime(), plan)).status, 200);
      assert.equal(calls.length, 1);
      calls.length = 0;
      const replay = await checkout(runtime(hold), plan);
      assert.equal(replay.status, 503);
      assert.equal(calls.length, 0);
    }
  });
}
test('all four frozen offers remain available with live and test readiness', async () => {
  for (const patch of [{}, { stripe_live_mode: 'false', stripe_webhook_live: 'false', STRIPE_API_KEY: ['sk','test','checkout_fixture'].join('_') }]) {
    for (const [plan, catalog] of Object.entries(PLAN_CATALOG)) {
      const { calls, runtime, checkout } = await fixture();
      assert.equal((await checkout(runtime(patch), plan)).status, 200);
      assert.equal(calls.length, 1);
      assert.equal(calls[0].get('mode'), catalog.mode);
      assert.equal(calls[0].get('line_items[0][price]'), base[catalog.priceEnv]);
    }
  }
});
test('R10 pause blocks all four fresh/cached checkout URLs in a fully ready signed-session runtime', async () => {
  for (const plan of Object.keys(PLAN_CATALOG)) {
    const { calls, runtime, checkout } = await fixture();
    for (const flags of [{ new_checkout_paused: 'true' }, { new_checkout_paused: undefined }, { new_checkout_paused: 'FALSE' }]) {
      const response = await checkout(runtime(flags), plan);
      assert.equal(response.status, 503);
      assert.equal((await response.json()).error_code, 'NEW_CHECKOUT_PAUSED');
    }
    assert.equal(calls.length, 0);
    assert.equal((await checkout(runtime(), plan)).status, 200);
    assert.equal(calls.length, 1);
    const replay = await checkout(runtime({ new_checkout_paused: 'true' }), plan);
    assert.equal(replay.status, 503);
    assert.equal(calls.length, 1);
  }
});
test('budget exhaustion and service holds leave signed customer routes and webhook authentication available',async()=>{
 const f=await fixture();f.db.exec("UPDATE operating_budget SET total_reserved=300000000,day_reserved=5000000,utc_day=0");
 const app=f.runtime({provider_live:'false',new_checkout_paused:'true'});
 for(const path of ['/api/healthz','/api/jobs'])assert.equal((await app.fetch(new Request('https://local.test'+path,{headers:{cookie:f.cookie}}))).status,200);
 const hook=await app.fetch(new Request('https://local.test/api/billing/webhook',{method:'POST',body:'{}'}));
 assert.notEqual((await hook.json()).error_code,'NEW_CHECKOUT_PAUSED');
 const portal=await app.fetch(new Request('https://local.test/api/billing/portal',{method:'POST',headers:{cookie:f.cookie,'Idempotency-Key':'portal-budget-exhausted'},body:'{}'}));
 assert.equal((await portal.json()).error_code,'PAYMENT_CUSTOMER_REQUIRED','portal is not disabled by budget exhaustion');
});

// Retain the original legacy financial regression as a createApp unit test;
// production runtime readiness above now uses actual SQLite, never MemoryStore.
async function legacyFixture(){
 const store=new MemoryStore(),calls=[];
 const stripe=createStripeClient({apiKey:base.STRIPE_API_KEY,webhookSecret:base.STRIPE_WEBHOOK_SECRET,paymentEnabled:true,liveMode:true,webhookLive:true,origin:base.PUBLIC_ORIGIN,priceIds:Object.fromEntries(Object.entries(PLAN_CATALOG).map(([key,p])=>[key,base[p.priceEnv]])),transport:async(url,init)=>{calls.push({url,init});return Response.json({id:'cs_checkout_fixture',url:'https://checkout.invalid/fixture'});}});
 const issuer=await createSessionIssuer({sessionSecret:base.SESSION_SECRET,ipHashSecret:base.SESSION_SECRET}).issue({visitorId:'checkout_fixture_visitor'});
 const runtime=()=>createApp({store,providerEnabled:false,paymentEnabled:true,checkoutEnabled:true,stripeClient:stripe,sessionSecret:base.SESSION_SECRET});
 const checkout=(app,plan)=>app.fetch(new Request('https://local.test/api/billing/checkout',{method:'POST',headers:{cookie:issuer.cookie.split(';')[0],'content-type':'application/json','Idempotency-Key':'legacy-checkout-financial'},body:JSON.stringify({plan})}));
 return{store,calls,runtime,checkout};
}
test('service holds preserve paid pack, renewal, refund events and duplicate handling', async () => {
  const { runtime, calls, store, checkout } = await legacyFixture();
  const visitorId = 'checkout_fixture_visitor';
  store.visitors.set(visitorId, { credits: 0 });
  assert.equal((await checkout(runtime(), 'pack_small')).status, 200);
  calls.length = 0;
  const signer = createStripeClient({ webhookSecret: base.STRIPE_WEBHOOK_SECRET });
  const events = [
    { id: 'evt_pack_hold', type: 'checkout.session.completed', object: { id: 'cs_checkout_fixture', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_pack_fixture', customer: 'cus_fixture', metadata: { visitor_id: visitorId, plan: 'pack_small', price_id: base.STRIPE_PRICE_PACK_SMALL } } },
    { id: 'evt_renewal_hold', type: 'invoice.paid', object: { id: 'in_fixture', subscription: 'sub_fixture', customer: 'cus_fixture', payment_intent: 'pi_subscription_fixture', subscription_details: { metadata: { visitor_id: visitorId, plan: 'sub_starter_monthly', price_id: base.STRIPE_PRICE_SUB_STARTER_MONTHLY } } } },
    { id: 'evt_refund_hold', type: 'charge.refunded', object: { id: 'ch_fixture', customer: 'cus_fixture', payment_intent: 'pi_subscription_fixture' } },
  ];
  for (const event of events) {
    const body = JSON.stringify({ id: event.id, type: event.type, livemode: true, data: { object: event.object } });
    const signature = await signer.signWebhook(body);
    for (const hold of [{ provider_live: 'false' }, { moderation_live: 'false' }, { fpr_jobs: undefined }]) {
      const response = await runtime(hold).fetch(new Request('https://local.test/api/billing/webhook', {
        method: 'POST', headers: { 'stripe-signature': signature }, body,
      }));
      assert.equal(response.status, 200);
      assert.equal(store.stripeEvents.get(event.id).state, 'applied');
    }
    if (event.type === 'checkout.session.completed') assert.equal(store.visitors.get(visitorId).credits, 15);
    if (event.type === 'invoice.paid') assert.equal(store.visitors.get(visitorId).credits, 60);
  }
  assert.equal(store.stripePackPurchases.size, 1);
  assert.equal(store.audit.filter((row) => row.event_id === 'evt_refund_hold').length, 1);
  assert.ok(store.visitors.get(visitorId).cooldown_until > 0);
  assert.equal(calls.length, 0);
});
