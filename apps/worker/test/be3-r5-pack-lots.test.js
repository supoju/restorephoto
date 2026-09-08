import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore, prorateRefundMinor, PACK_EXPIRY_SECONDS } from '../src/index.js';

test('Pack refund is paid-credit pro-rata with floor rounding', () => {
  assert.equal(prorateRefundMinor(499, 15, 15), 499);
  assert.equal(prorateRefundMinor(499, 10, 15), 332);
  assert.equal(prorateRefundMinor(499, 0, 15), 0);
});

test('Memory Pack lots debit FIFO, skip expiry, then fall back to subscription', () => {
  let now = 1000;
  const store = new MemoryStore({ now: () => now });
  store.visitors.set('v', { free_trial_succeeded_total: 1, credits: 20 });
  store.packLots.set('old', { lotId: 'old', visitorId: 'v', grantedAt: 1, expiresAt: 1100, creditsGranted: 5, creditsRemaining: 5, creditsUsed: 0, creditsReserved: 0, status: 'active', amountPaidMinor: 499 });
  store.packLots.set('new', { lotId: 'new', visitorId: 'v', grantedAt: 2, expiresAt: 2000, creditsGranted: 10, creditsRemaining: 10, creditsUsed: 0, creditsReserved: 0, status: 'active', amountPaidMinor: 499 });
  store.packLots.set('expired', { lotId: 'expired', visitorId: 'v', grantedAt: 0, expiresAt: 900, creditsGranted: 10, creditsRemaining: 10, creditsUsed: 0, creditsReserved: 0, status: 'active', amountPaidMinor: 499 });
  store.jobs.set('job_1', { job_id: 'job_1', owner: 'v', state: 'succeeded', output_tier: 'hd_premium' });
  assert.equal(store.settle('job_1').debit_outcome, 'credits_debited');
  assert.equal(store.packLots.get('old').creditsRemaining, 0);
  assert.equal(store.packLots.get('new').creditsRemaining, 0);
  assert.equal(store.visitors.get('v').credits, 0);
  assert.equal(store.expirePackLots(), 1);
  assert.equal(store.packLots.get('expired').status, 'expired');
  assert.equal(PACK_EXPIRY_SECONDS, 31536000);
});

test('Memory refund reserves before provider call and restores on definitive failure', () => {
  let now = 1000;
  const store = new MemoryStore({ now: () => now });
  store.packLots.set('lot', { lotId: 'lot', visitorId: 'v', expiresAt: 2000, status: 'active', creditsGranted: 15, creditsRemaining: 10, creditsUsed: 5, creditsReserved: 0, amountPaidMinor: 499, paymentIntentId: 'pi_1' });
  const reserved = store.reserveRefund('lot', 'v', 'r1');
  assert.equal(reserved.amountMinor, 332);
  assert.equal(store.packLots.get('lot').status, 'refund_pending');
  store.finalizeRefund('r1', null, 'failed');
  assert.equal(store.packLots.get('lot').status, 'active');
  assert.equal(store.packLots.get('lot').creditsRemaining, 10);
  assert.equal(store.reserveRefund('lot', 'attacker', 'r2'), null);
});
