import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { createStripeClient } from '../src/stripe-client.js';

const NOW = 2_000_000_000;
const livePrices = { pack_small: 'price_pack_small_live', pack_family: 'price_pack_family_live', sub_starter_monthly: 'price_sub_starter_monthly_live', sub_standard_monthly: 'price_sub_standard_monthly_live' };
const testPrices = { pack_small: 'price_pack_small_test', pack_family: 'price_pack_family_test', sub_starter_monthly: 'price_sub_starter_monthly_test', sub_standard_monthly: 'price_sub_standard_monthly_test' };

function makeClient({ live = false, paymentEnabled = true, stripeLiveMode = live, webhookLive = live, apiKey = live ? 'rk_live_restricted_fixture' : 'sk_test_fixture', priceIds = live ? livePrices : testPrices } = {}) {
  return createStripeClient({ apiKey, webhookSecret: 'whsec_g3_fixture', paymentEnabled, liveMode: stripeLiveMode, webhookLive, origin: 'https://local.test', priceIds, transport: async () => new Response(JSON.stringify({ id: live ? 'cs_live_fixture' : 'cs_test_fixture', url: 'https://checkout.test/fixture' }), { status: 200 }) });
}

function event({ livemode, id = 'evt_g3', sessionId = 'cs_live_fixture', priceId = livePrices.pack_small } = {}) {
  return { id, type: 'checkout.session.completed', livemode, data: { object: { id: sessionId, mode: 'payment', payment_status: 'paid', customer: 'cus_g3', payment_intent: 'pi_g3', metadata: { visitor_id: 'visitor_g3', plan: 'pack_small', price_id: priceId } } } };
}

async function post(app, stripe, payload) {
  const body = JSON.stringify(payload);
  return app.fetch(new Request('https://local.test/api/billing/webhook', { method: 'POST', headers: { 'Stripe-Signature': await stripe.signWebhook(body, NOW) }, body }));
}

test('all three live switches plus restricted live key permit live checkout and matching webhook mode', async () => {
  const stripe = makeClient({ live: true });
  const store = new MemoryStore();
  store.visitors.set('visitor_g3', { free_trial_succeeded_total: 0, credits: 0 });
  const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
  assert.equal(stripe.paymentEnabled, true);
  assert.equal(stripe.stripe_live_mode, true);
  assert.equal(stripe.stripe_webhook_live, true);
  const checkout = await stripe.createCheckoutSession({ plan: 'pack_small', visitorId: 'visitor_g3', idempotencyKey: 'g3-live-idempotency' });
  assert.equal(checkout.session_id, 'cs_live_fixture');
  assert.equal(await store.recordStripeCheckoutSession(checkout, { visitorId: 'visitor_g3', plan: 'pack_small', priceId: livePrices.pack_small, mode: 'payment' }), true);
  assert.equal((await post(app, stripe, event({ livemode: true }))).status, 200);
  assert.equal(store.visitors.get('visitor_g3').credits, 15);
});

test('live configuration rejects unrestricted live keys and every missing live switch', async () => {
  assert.throws(() => makeClient({ live: true, apiKey: 'sk_live_unrestricted_fixture' }), /STRIPE_LIVE_KEY_FORBIDDEN/);
  for (const overrides of [
    { paymentEnabled: false },
    { stripeLiveMode: false },
    { webhookLive: false },
    { apiKey: 'sk_test_wrong_mode' },
  ]) {
    const stripe = makeClient({ ...overrides, live: true });
    assert.equal(stripe.paymentEnabled, false, JSON.stringify(overrides));
    await assert.rejects(() => stripe.createCheckoutSession({ plan: 'pack_small', visitorId: 'v' }), /PAYMENT_DISABLED/);
  }
});

test('test configuration retains test-key behavior and rejects live key or live flags', () => {
  assert.equal(makeClient({ live: false }).paymentEnabled, true);
  assert.throws(() => makeClient({ live: false, apiKey: 'sk_live_unrestricted_fixture' }), /STRIPE_LIVE_KEY_FORBIDDEN/);
  for (const overrides of [
    { stripeLiveMode: true },
    { webhookLive: true },
  ]) assert.equal(makeClient({ live: false, ...overrides }).paymentEnabled, false, JSON.stringify(overrides));
});

test('cross-mode webhooks are rejected before event claim and state mutation', async () => {
  for (const [live, payload] of [[false, event({ livemode: true, id: 'evt_cross_live' })], [true, event({ livemode: false, id: 'evt_cross_test', sessionId: 'cs_test_fixture', priceId: testPrices.pack_small })]]) {
    const stripe = makeClient({ live });
    const store = new MemoryStore();
    store.visitors.set('visitor_g3', { free_trial_succeeded_total: 0, credits: 0 });
    const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
    const response = await post(app, stripe, payload);
    assert.equal(response.status, 502, `${live}:${payload.id}`);
    assert.equal(store.stripeEvents.size, 0, `${live}:${payload.id}`);
    assert.equal(store.visitors.get('visitor_g3').credits, 0, `${live}:${payload.id}`);
  }
});
