import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore, STRIPE_PROCESSING_LEASE_SECONDS } from '../src/index.js';
import { createStripeClient } from '../src/stripe-client.js';

const event = { id: 'evt_crash_recovery', type: 'invoice.paid', livemode: false };

function paidInvoice(id) {
  return {
    id, type: 'invoice.paid', livemode: false,
    data: { object: {
      id: 'in_lease', customer: 'cus_1',
      parent: { type: 'subscription_details', subscription_details: {
        subscription: 'sub_1',
        metadata: { visitor_id: 'visitor_1', plan: 'sub_starter_monthly', price_id: 'price_sub_starter_test' },
      } },
      payments: { data: [{ payment: { type: 'payment_intent', payment_intent: 'pi_lease' } }] },
    } },
  };
}

async function postEvent(app, stripe, stripeEvent, now) {
  const body = JSON.stringify(stripeEvent);
  const signature = await stripe.signWebhook(body, now);
  return app.fetch(new Request('https://local.test/api/billing/webhook', {
    method: 'POST', headers: { 'Stripe-Signature': signature }, body,
  }));
}

test('an abandoned processing claim is reclaimable only after the server-owned lease expires', async () => {
  let now = 2_000_000_000;
  let sequence = 0;
  const store = new MemoryStore({
    now: () => now,
    randomUUID: () => `claim-${++sequence}`,
  });

  const first = await store.claimStripeEvent(event);
  assert.deepEqual(first, { state: 'claimed', claimToken: 'claim-1' });
  assert.equal(store.stripeEvents.get(event.id).lease_expires_at, now + STRIPE_PROCESSING_LEASE_SECONDS);

  now += STRIPE_PROCESSING_LEASE_SECONDS - 1;
  assert.deepEqual(await store.claimStripeEvent(event), { state: 'processing' });
  assert.equal(store.stripeEvents.get(event.id).attempt_count, 1);

  now += 1;
  const second = await store.claimStripeEvent(event);
  assert.deepEqual(second, { state: 'claimed', claimToken: 'claim-2' });
  assert.equal(store.stripeEvents.get(event.id).attempt_count, 2);
  assert.equal(store.stripeEvents.get(event.id).lease_expires_at, now + STRIPE_PROCESSING_LEASE_SECONDS);
});

test('a stale claimant cannot finalize or mutate after reclaim while the active claim applies once', async () => {
  let now = 2_000_000_000;
  let sequence = 0;
  const store = new MemoryStore({ now: () => now, randomUUID: () => `claim-${++sequence}` });
  store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  const invoice = {
    ...event,
    id: 'evt_stale_finalize',
    data: { object: { id: 'in_1' } },
  };
  const identity = {
    visitorId: 'visitor_1', customerId: 'cus_1', subscriptionId: 'sub_1',
    priceId: 'price_sub_starter_test', plan: 'sub_starter_monthly', invoiceId: 'in_1',
    paymentIntentId: 'pi_1', chargeId: null,
  };

  const first = await store.claimStripeEvent(invoice);
  now += STRIPE_PROCESSING_LEASE_SECONDS;
  const second = await store.claimStripeEvent(invoice);

  assert.equal(await store.finalizeStripeEvent(invoice.id, 'failed', first.claimToken), false);
  assert.equal(await store.finalizeStripeEvent(invoice.id, 'applied', first.claimToken), false);
  assert.equal(await store.applyStripeInvoice(invoice, identity, 60, first.claimToken), false);
  assert.equal(store.visitors.get('visitor_1').credits, 0);

  assert.equal(await store.applyStripeInvoice(invoice, identity, 60, second.claimToken), true);
  assert.equal(await store.applyStripeInvoice(invoice, identity, 60, second.claimToken), false);
  assert.equal(store.visitors.get('visitor_1').credits, 60);
  assert.equal(store.stripeEvents.get(invoice.id).state, 'applied');
  assert.deepEqual(await store.claimStripeEvent(invoice), { state: 'applied' });
  assert.equal(store.stripeEvents.get(invoice.id).attempt_count, 2);
});

test('failed claims remain immediately reclaimable with a new token', async () => {
  let sequence = 0;
  const store = new MemoryStore({ now: () => 2_000_000_000, randomUUID: () => `claim-${++sequence}` });
  const first = await store.claimStripeEvent({ ...event, id: 'evt_failed_retry' });
  assert.equal(await store.finalizeStripeEvent('evt_failed_retry', 'failed', first.claimToken), true);
  const second = await store.claimStripeEvent({ ...event, id: 'evt_failed_retry' });
  assert.deepEqual(second, { state: 'claimed', claimToken: 'claim-2' });
  assert.equal(store.stripeEvents.get('evt_failed_retry').attempt_count, 2);
});

test('the webhook returns retryable non-2xx inside the lease and applies after crash recovery', async () => {
  let now = 2_000_000_000;
  let sequence = 0;
  const store = new MemoryStore({ now: () => now, randomUUID: () => `claim-${++sequence}` });
  store.visitors.set('visitor_1', { free_trial_succeeded_total: 0, credits: 0 });
  const stripe = createStripeClient({
    apiKey: '«reda...…»', webhookSecret: 'whsec_lease_fixture', paymentEnabled: true,
    origin: 'https://local.test', priceIds: { sub_starter_monthly: 'price_sub_starter_test' },
  });
  const invoice = paidInvoice('evt_http_crash');
  await store.claimStripeEvent(invoice); // Simulate termination immediately after the durable claim.
  const app = createApp({ store, paymentEnabled: true, stripeClient: stripe, now: () => now * 1000 });

  assert.equal((await postEvent(app, stripe, invoice, now)).status, 502);
  assert.equal(store.visitors.get('visitor_1').credits, 0);

  now += STRIPE_PROCESSING_LEASE_SECONDS;
  assert.equal((await postEvent(app, stripe, invoice, now)).status, 200);
  assert.equal(store.visitors.get('visitor_1').credits, 60);
  assert.equal(store.stripeEvents.get(invoice.id).attempt_count, 2);
  assert.equal((await postEvent(app, stripe, invoice, now)).status, 200);
  assert.equal(store.stripeEvents.get(invoice.id).attempt_count, 2);
});
