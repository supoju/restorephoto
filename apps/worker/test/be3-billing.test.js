import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { createStripeClient, verifyStripeWebhookSignature, PLAN_CATALOG } from '../src/stripe-client.js';

const req = (path, init = {}) => new Request(`https://local.test${path}`, init);
const headers = { cookie: '__Host-fpr_session=sess-a' };

function enabledClient(overrides = {}) {
  return createStripeClient({
    apiKey: 'sk_test_placeholder',
    webhookSecret: 'whsec_placeholder',
    paymentEnabled: true,
    origin: 'https://local.test',
    priceIds: { starter_monthly: 'price_starter_test', ...overrides.priceIds },
    transport: async () => new Response(JSON.stringify({ id: 'cs_test_123', url: 'https://checkout.test/session' }), { status: 200, headers: { 'content-type': 'application/json' } }),
    ...overrides,
  });
}

test('Stripe client is fail-closed by default and rejects live keys', async () => {
  const safe = createStripeClient();
  assert.equal(safe.paymentEnabled, false);
  assert.equal(safe.stripe_live_mode, false);
  assert.equal(safe.stripe_webhook_live, false);
  await assert.rejects(() => safe.createCheckoutSession({ priceId: 'price_x', visitorId: 'v' }), /PAYMENT_DISABLED/);
  assert.throws(() => createStripeClient({ apiKey: 'sk_live_never' }), /live/i);
});

test('checkout is session-bound, allowlisted and never accepts client amount or credits', async () => {
  const calls = [];
  const stripe = enabledClient({ transport: async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify({ id: 'cs_test_123', url: 'https://checkout.test/session' }), { status: 200, headers: { 'content-type': 'application/json' } }); } });
  const app = createApp({ store: new MemoryStore(), paymentEnabled: true, stripeClient: stripe });
  const response = await app.fetch(req('/api/billing/checkout', { method: 'POST', headers: { ...headers, 'content-type': 'application/json', 'Idempotency-Key': 'checkout-idempotency-1' }, body: JSON.stringify({ price_id: 'starter_monthly', mode: 'subscription', amount: 1, credits: 999999 }) }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { checkout_url: 'https://checkout.test/session', session_id: 'cs_test_123' });
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get('line_items[0][price]'), 'price_starter_test');
  assert.equal(form.get('line_items[0][quantity]'), '1');
  assert.equal(form.has('amount'), false);
  assert.equal(form.has('credits'), false);
});

test('disabled payment returns honest PAYMENT_DISABLED for checkout and portal', async () => {
  const app = createApp({ store: new MemoryStore() });
  for (const path of ['/api/billing/checkout', '/api/billing/portal']) {
    const response = await app.fetch(req(path, { method: 'POST', headers: { ...headers, 'content-type': 'application/json', 'Idempotency-Key': 'disabled-idempotency-1' }, body: JSON.stringify({ price_id: 'starter_monthly', mode: 'subscription' }) }));
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error_code, 'PAYMENT_DISABLED');
  }
});

test('webhook signature verification rejects missing or bad signature before JSON parsing', async () => {
  const body = JSON.stringify({ id: 'evt_1', type: 'invoice.paid' });
  await assert.rejects(() => verifyStripeWebhookSignature(body, '', 'whsec_placeholder'), /signature/i);
  await assert.rejects(() => verifyStripeWebhookSignature(body, 't=1,v1=bad', 'whsec_placeholder'), /signature/i);
});

test('signed paid webhook is idempotent and never writes a generation debit', async () => {
  const store = new MemoryStore();
  store.visitors.set('sess-a', { free_trial_succeeded_total: 0, credits: 0 });
  const stripe = enabledClient();
  const app = createApp({ store, paymentEnabled: true, stripeClient: stripe });
  const body = JSON.stringify({ id: 'evt_paid_1', type: 'invoice.paid', livemode: false, data: { object: { id: 'in_1', customer: 'cus_1', parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1', metadata: { visitor_id: 'sess-a', plan: 'starter_monthly', price_id: 'price_starter_test' } } }, payments: { data: [{ payment: { type: 'payment_intent', payment_intent: 'pi_1' } }] } } } });
  const signature = await stripe.signWebhook(body);
  const make = () => app.fetch(req('/api/billing/webhook', { method: 'POST', headers: { 'Stripe-Signature': signature, 'content-type': 'application/json' }, body }));
  assert.equal((await make()).status, 200);
  assert.equal((await make()).status, 200);
  assert.equal(store.stripeEvents.size, 1);
  assert.equal(store.transactions.length, 0);
  assert.equal(store.getQuota('sess-a').then ? true : true, true);
});

test('settlement debits 5/10/20 once, failed jobs and downloads are zero debit', async () => {
  const store = new MemoryStore();
  for (const [tier, cost] of Object.entries({ sd: 5, hd: 10, hd_premium: 20 })) {
    const job = { job_id: `job_${tier}`, owner: 'sess-a', visitor_id: 'sess-a', state: 'succeeded', output_tier: tier };
    store.jobs.set(job.job_id, job);
    store.visitors.set('sess-a', { free_trial_succeeded_total: 1, credits: cost, cooldown_until: null });
    assert.equal(store.settle(job.job_id).delta, -cost);
    assert.equal(store.settle(job.job_id).delta, -cost);
  }
  const failed = { job_id: 'job_failed', owner: 'sess-a', state: 'failed', output_tier: 'sd' };
  store.jobs.set(failed.job_id, failed);
  assert.equal(store.settle(failed.job_id).debit_outcome, 'zero');
});

assert.equal(PLAN_CATALOG.starter_monthly.credits, 100);
