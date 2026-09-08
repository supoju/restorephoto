import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { createStripeClient, verifyStripeWebhookSignature } from '../src/stripe-client.js';

const SECRET = 'whsec_rotation_fixture';
const NOW = 2_000_000_000;
const req = (body, signature) => new Request('https://local.test/api/billing/webhook', {
  method: 'POST',
  headers: { 'Stripe-Signature': signature, 'content-type': 'application/json' },
  body,
});

function client(overrides = {}) {
  return createStripeClient({
    apiKey: 'sk_test_fixture', webhookSecret: SECRET, paymentEnabled: true,
    origin: 'https://local.test', priceIds: { sub_starter_monthly: 'price_sub_starter_test' },
    transport: async () => new Response(JSON.stringify({ id: 'cs_test_1', url: 'https://checkout.test/1' }), { status: 200 }),
    ...overrides,
  });
}

function invoiceEvent(id = 'evt_invoice_1', overrides = {}) {
  return {
    id, type: 'invoice.paid', livemode: false,
    data: { object: {
      id: 'in_1', customer: 'cus_1',
      parent: { type: 'subscription_details', subscription_details: {
        subscription: 'sub_1',
        metadata: { visitor_id: 'visitor_1', plan: 'sub_starter_monthly', price_id: 'price_sub_starter_test' },
      } },
      payments: { data: [{ payment: { type: 'payment_intent', payment_intent: 'pi_1' } }] },
      ...overrides,
    } },
  };
}

async function postEvent(app, stripe, event) {
  const body = JSON.stringify(event);
  return app.fetch(req(body, await stripe.signWebhook(body, NOW)));
}

test('checkout duplicates server allowlisted identity into Session and Subscription metadata', async () => {
  const calls = [];
  await client({ transport: async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ id: 'cs_test_1', url: 'https://checkout.test/1' }), { status: 200 });
  } }).createCheckoutSession({ plan: 'sub_starter_monthly', visitorId: 'visitor_1', idempotencyKey: 'idem_1' });
  const form = new URLSearchParams(calls[0].init.body);
  for (const prefix of ['metadata', 'subscription_data[metadata]']) {
    assert.equal(form.get(`${prefix}[visitor_id]`), 'visitor_1');
    assert.equal(form.get(`${prefix}[plan]`), 'sub_starter_monthly');
    assert.equal(form.get(`${prefix}[price_id]`), 'price_sub_starter_test');
  }
  assert.equal(form.has('amount'), false);
  assert.equal(form.has('credits'), false);
});

test('signature verifier accepts any valid v1 and rejects malformed timestamp/body drift', async () => {
  const body = JSON.stringify({ id: 'evt_sig', livemode: false, type: 'invoice.paid' });
  const stripe = client();
  const valid = await stripe.signWebhook(body, NOW);
  const digest = valid.split('v1=')[1];
  const options = { now: () => NOW };
  assert.equal((await verifyStripeWebhookSignature(body, `t=${NOW},v1=${'0'.repeat(64)},v1=${digest}`, SECRET, options)).id, 'evt_sig');
  for (const header of [
    `t=${NOW - 301},v1=${digest}`,
    `t=${NOW + 301},v1=${digest}`,
    `t=${NOW},t=${NOW},v1=${digest}`,
    `t=${NOW},broken,v1=${digest}`,
    `t=1.5,v1=${digest}`,
    `t=${NOW},v1=bad`,
  ]) await assert.rejects(() => verifyStripeWebhookSignature(body, header, SECRET, options), /signature/i);
  await assert.rejects(() => verifyStripeWebhookSignature(`${body} `, valid, SECRET, options), /signature/i);
});

test('paid invoice uses official subscription details metadata and applied duplicates are harmless', async () => {
  const store = new MemoryStore();
  store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  const stripe = client();
  const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
  assert.equal((await postEvent(app, stripe, invoiceEvent())).status, 200);
  assert.equal((await postEvent(app, stripe, invoiceEvent())).status, 200);
  assert.equal(store.visitors.get('visitor_1').credits, 60);
  assert.equal(store.subscriptions.get('visitor_1').customer_id, 'cus_1');
  assert.equal(store.stripeEvents.get('evt_invoice_1').state, 'applied');
  assert.equal(store.stripeEvents.get('evt_invoice_1').attempt_count, 1);
  assert.equal(store.transactions.length, 0);
});

test('failed invoice remains reclaimable and retry succeeds after the durable precondition is repaired', async () => {
  const store = new MemoryStore();
  const stripe = client();
  const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
  assert.equal((await postEvent(app, stripe, invoiceEvent('evt_retry'))).status, 502);
  assert.equal(store.stripeEvents.get('evt_retry').state, 'failed');
  store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  assert.equal((await postEvent(app, stripe, invoiceEvent('evt_retry'))).status, 200);
  assert.equal(store.stripeEvents.get('evt_retry').state, 'applied');
  assert.equal(store.stripeEvents.get('evt_retry').attempt_count, 2);
});

test('processing duplicate does not apply and invalid identity never becomes applied', async () => {
  const stripe = client();
  const processing = new MemoryStore();
  processing.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  await processing.claimStripeEvent(invoiceEvent('evt_processing'));
  const app = createApp({ store: processing, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
  assert.equal((await postEvent(app, stripe, invoiceEvent('evt_processing'))).status, 502);
  assert.equal(processing.visitors.get('visitor_1').credits, 0);

  const invalid = [
    { ...invoiceEvent('evt_live'), livemode: true },
    invoiceEvent('evt_unknown_plan', { parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1', metadata: { visitor_id: 'visitor_1', plan: 'unknown', price_id: 'price_sub_starter_test' } } } }),
    invoiceEvent('evt_bad_price', { parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_1', metadata: { visitor_id: 'visitor_1', plan: 'sub_starter_monthly', price_id: 'price_other' } } } }),
  ];
  for (const event of invalid) {
    assert.equal((await postEvent(app, stripe, event)).status, 502);
    if (event.livemode === true) {
      assert.equal(processing.stripeEvents.has(event.id), false);
      continue;
    }
    assert.equal(processing.stripeEvents.get(event.id).state, 'failed');
  }
  processing.subscriptions.set('visitor_1', { customer_id: 'cus_other', subscription_id: 'sub_other' });
  assert.equal((await postEvent(app, stripe, invoiceEvent('evt_mismatch'))).status, 502);
  assert.equal(processing.stripeEvents.get('evt_mismatch').state, 'failed');

  const zeroMutation = new MemoryStore();
  zeroMutation.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  zeroMutation.applyStripeInvoice = async () => false;
  const zeroApp = createApp({ store: zeroMutation, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
  assert.equal((await postEvent(zeroApp, stripe, invoiceEvent('evt_zero'))).status, 502);
  assert.equal(zeroMutation.stripeEvents.get('evt_zero').state, 'failed');
});

test('refund and dispute resolve exact persisted payment owner and audit once', async () => {
  const store = new MemoryStore();
  store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  store.visitors.set('visitor_2', { free_trial_succeeded_total: 0, credits: 0 });
  const stripe = client();
  const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => NOW * 1000 });
  assert.equal((await postEvent(app, stripe, invoiceEvent())).status, 200);
  const refund = { id: 'evt_refund', type: 'charge.refunded', livemode: false, data: { object: { id: 'ch_1', customer: 'cus_1', payment_intent: 'pi_1' } } };
  assert.equal((await postEvent(app, stripe, refund)).status, 200);
  assert.equal((await postEvent(app, stripe, refund)).status, 200);
  assert.equal(store.visitors.get('visitor_1').cooldown_until, NOW + 86400);
  assert.equal(store.visitors.get('visitor_2').cooldown_until, undefined);
  assert.equal(store.audit.filter((row) => row.event_id === 'evt_refund').length, 1);

  const dispute = { id: 'evt_dispute', type: 'charge.dispute.created', livemode: false, data: { object: { id: 'dp_1', charge: 'ch_1', payment_intent: 'pi_1' } } };
  assert.equal((await postEvent(app, stripe, dispute)).status, 200);
  assert.equal(store.visitors.get('visitor_1').cooldown_until, null);

  const missing = { id: 'evt_missing_link', type: 'charge.refunded', livemode: false, data: { object: { id: 'ch_missing', customer: 'cus_1', payment_intent: 'pi_missing' } } };
  assert.equal((await postEvent(app, stripe, missing)).status, 502);
  assert.equal(store.stripeEvents.get('evt_missing_link').state, 'failed');
  assert.equal(store.audit.some((row) => row.event_id === 'evt_missing_link'), false);
});
