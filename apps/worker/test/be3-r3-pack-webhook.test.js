import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { createStripeClient } from '../src/stripe-client.js';

const NOW = 2_000_000_000;
const SECRET = 'whsec_pack_fixture';
const prices = { pack_small: 'price_pack_small_test', pack_family: 'price_pack_family_test' };

function client() {
  let count = 0;
  return createStripeClient({
    apiKey: 'sk_test_pack_fixture', webhookSecret: SECRET, paymentEnabled: true,
    origin: 'https://local.test', priceIds: prices,
    transport: async () => new Response(JSON.stringify({ id: `cs_pack_${++count}`, url: 'https://checkout.test/pack' }), { status: 200 }),
  });
}

async function checkout(app, plan) {
  const response = await app.fetch(new Request('https://local.test/api/billing/checkout', {
    method: 'POST', headers: { cookie: '__Host-fpr_session=visitor_1', 'content-type': 'application/json', 'Idempotency-Key': `checkout-idempotency-${plan}` }, body: JSON.stringify({ plan }),
  }));
  assert.equal(response.status, 200);
  return response.json();
}

function event({ id = 'evt_pack_1', sessionId = 'cs_pack_1', plan = 'pack_small', priceId = prices[plan], object = {}, ...overrides } = {}) {
  return {
    id, type: 'checkout.session.completed', livemode: false,
    data: { object: { id: sessionId, mode: 'payment', payment_status: 'paid', customer: 'cus_pack_1', payment_intent: 'pi_pack_1', metadata: { visitor_id: 'visitor_1', plan, price_id: priceId }, ...object } },
    ...overrides,
  };
}

async function post(app, stripe, payload) {
  const body = JSON.stringify(payload);
  return app.fetch(new Request('https://local.test/api/billing/webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripe.signWebhook(body, NOW) }, body }));
}

test('verified paid Pack session derives the entitlement from its server-created mapping and replay grants once', async () => {
  for (const [plan, credits] of [['pack_small', 15], ['pack_family', 75]]) {
    const store = new MemoryStore();
    store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 4 });
    const stripe = client();
    const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
    const session = await checkout(app, plan);
    const payload = event({ id: `evt_${plan}`, sessionId: session.session_id, plan });
    assert.equal((await post(app, stripe, payload)).status, 200);
    assert.equal((await post(app, stripe, payload)).status, 200);
    assert.equal(store.visitors.get('visitor_1').credits, 4 + credits);
    assert.equal(store.stripePackPurchases.size, 1);
    assert.equal(store.stripeEvents.get(`evt_${plan}`).attempt_count, 1);
    assert.equal(store.stripeEvents.get(`evt_${plan}`).state, 'applied');
  }
});

test('Pack webhook rejects mutation, pending, unknown, and live payloads before any entitlement', async () => {
  const mutations = [
    event({ id: 'evt_unpaid', object: { payment_status: 'unpaid' } }),
    event({ id: 'evt_mode', object: { mode: 'subscription' } }),
    event({ id: 'evt_live', livemode: true }),
    event({ id: 'evt_unknown_session', sessionId: 'cs_unknown' }),
    event({ id: 'evt_metadata_plan', plan: 'pack_family' }),
    event({ id: 'evt_metadata_price', priceId: 'price_attacker' }),
    { ...event({ id: 'evt_invoice' }), type: 'invoice.paid' },
  ];
  for (const payload of mutations) {
    const store = new MemoryStore();
    store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 4 });
    const stripe = client();
    const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
    await checkout(app, 'pack_small');
    const response = await post(app, stripe, payload);
    assert.equal(response.status, 502, payload.id);
    assert.equal(store.visitors.get('visitor_1').credits, 4, payload.id);
    assert.equal(store.stripePackPurchases.size, 0, payload.id);
    if (payload.livemode === true) {
      assert.equal(store.stripeEvents.has(payload.id), false, payload.id);
      continue;
    }
    assert.equal(store.stripeEvents.get(payload.id).state, 'failed', payload.id);
  }
});
