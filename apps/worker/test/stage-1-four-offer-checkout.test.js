import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { createStripeClient, PLAN_CATALOG } from '../src/stripe-client.js';

const request = (path, init = {}) => new Request(`https://local.test${path}`, init);
const sessionHeaders = {
  cookie: '__Host-fpr_session=visitor_1',
  'content-type': 'application/json',
  'Idempotency-Key': 'checkout-idempotency-stage-1',
};

const expectedCatalog = {
  pack_small: { priceEnv: 'STRIPE_PRICE_PACK_SMALL', amountCents: 499, credits: 15, mode: 'payment' },
  pack_family: { priceEnv: 'STRIPE_PRICE_PACK_FAMILY', amountCents: 1499, credits: 75, mode: 'payment' },
  sub_starter_monthly: { priceEnv: 'STRIPE_PRICE_SUB_STARTER_MONTHLY', amountCents: 799, credits: 60, mode: 'subscription' },
  sub_standard_monthly: { priceEnv: 'STRIPE_PRICE_SUB_STANDARD_MONTHLY', amountCents: 1499, credits: 250, mode: 'subscription' },
};

function client(calls) {
  return createStripeClient({
    apiKey: 'sk_test_stage_1',
    webhookSecret: 'whsec_stage_1',
    paymentEnabled: true,
    origin: 'https://local.test',
    priceIds: {
      pack_small: 'price_pack_small_test',
      pack_family: 'price_pack_family_test',
      sub_starter_monthly: 'price_sub_starter_monthly_test',
      sub_standard_monthly: 'price_sub_standard_monthly_test',
    },
    transport: async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ id: 'cs_test_123', url: 'https://checkout.test/session' }), { status: 200 });
    },
  });
}

test('Stage 1 server catalog contains exactly the four frozen offers', () => {
  assert.deepEqual(PLAN_CATALOG, expectedCatalog);
});

test('checkout derives the one-time pack Stripe mode and price from the allowlisted slug', async () => {
  const calls = [];
  const app = createApp({ store: new MemoryStore(), paymentEnabled: true, stripeClient: client(calls) });

  const response = await app.fetch(request('/api/billing/checkout', {
    method: 'POST',
    headers: sessionHeaders,
    body: JSON.stringify({ plan: 'pack_small' }),
  }));

  assert.equal(response.status, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('mode'), 'payment');
  assert.equal(form.get('line_items[0][price]'), 'price_pack_small_test');
  assert.equal(form.get('metadata[plan]'), 'pack_small');
  assert.equal(form.has('subscription_data[metadata][plan]'), false);
  assert.equal(form.has('amount'), false);
  assert.equal(form.has('credits'), false);
});

test('checkout derives the monthly subscription Stripe mode and metadata from the allowlisted slug', async () => {
  const calls = [];
  const app = createApp({ store: new MemoryStore(), paymentEnabled: true, stripeClient: client(calls) });

  const response = await app.fetch(request('/api/billing/checkout', {
    method: 'POST',
    headers: sessionHeaders,
    body: JSON.stringify({ plan: 'sub_starter_monthly' }),
  }));

  assert.equal(response.status, 200);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('mode'), 'subscription');
  assert.equal(form.get('line_items[0][price]'), 'price_sub_starter_monthly_test');
  assert.equal(form.get('metadata[plan]'), 'sub_starter_monthly');
  assert.equal(form.get('subscription_data[metadata][plan]'), 'sub_starter_monthly');
  assert.equal(form.has('amount'), false);
  assert.equal(form.has('credits'), false);
});

test('checkout rejects legacy slugs and client-controlled billing fields without Stripe calls', async () => {
  for (const body of [
    { plan: 'starter_monthly' },
    { plan: 'sub_family_monthly' },
    { plan: 'sub_starter_annual' },
    { plan: 'pack_small', price_id: 'price_attacker' },
    { plan: 'pack_small', amount: 1 },
    { plan: 'pack_small', credits: 999999 },
    { plan: 'pack_small', mode: 'subscription' },
    { price_id: 'pack_small' },
  ]) {
    const calls = [];
    const app = createApp({ store: new MemoryStore(), paymentEnabled: true, stripeClient: client(calls) });
    const response = await app.fetch(request('/api/billing/checkout', {
      method: 'POST',
      headers: sessionHeaders,
      body: JSON.stringify(body),
    }));
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.equal((await response.json()).error_code, 'INVALID_REQUEST');
    assert.equal(calls.length, 0, JSON.stringify(body));
  }
});
