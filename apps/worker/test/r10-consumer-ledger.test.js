import test from 'node:test';
import assert from 'node:assert/strict';
import { processQueueMessage, queue } from '../src/queue/consumer.js';

test('ambiguous outcomes stay processing, retain reservation and never resubmit across redelivery', async () => {
  for (const scenario of ['unknown', 'unknown_throw', 'deadline', 'submit', 'missing_id', 'persist_false', 'persist_throw', 'crash']) {
    const f = fixture();
    f.env.PROVIDER.status = async () => { f.calls.push('status'); if (scenario === 'unknown_throw') throw Object.assign(new Error('unknown'), { code: 'unknown_state' }); return { state: scenario === 'deadline' ? 'processing' : 'mystery' }; };
    if (scenario === 'submit') f.env.PROVIDER.submit = async () => { f.calls.push('submit'); throw new Error('lost response'); };
    if (scenario === 'missing_id') f.env.PROVIDER.submit = async () => { f.calls.push('submit'); return {}; };
    if (scenario.startsWith('persist')) f.repository.persistProviderRequest = async () => { if (scenario === 'persist_throw') throw new Error('DB outage'); return false; };
    if (scenario === 'crash') f.reservation.submission_started = 1;
    const result = await processQueueMessage(f.message, f.env);
    assert.equal(result.error_code, 'GENERATION_OUTCOME_UNKNOWN', scenario);
    assert.equal(f.job.state, 'processing', scenario);
    assert.equal(f.reservation.status, 'unknown', scenario);
    const submits = f.calls.filter(x => x === 'submit').length;
    await processQueueMessage(f.message, f.env);
    assert.equal(f.calls.filter(x => x === 'submit').length, submits, scenario);
    assert.ok(!f.calls.some(x => ['release', 'complete', 'retry'].includes(x)), scenario);
  }
});

// Stateful synthetic ledger: exercises the real consumer, not production D1 SQL.
test('confirmed failure and moderation rejection release; reconciled success completes atomically once', async () => {
  for (const scenario of ['failed', 'timed_out', 'input', 'output', 'success']) {
    const f = fixture();
    f.env.PROVIDER.status = async () => { f.calls.push('status'); return { state: ['failed', 'timed_out'].includes(scenario) ? scenario : 'succeeded' }; };
    f.env.MODERATION.check = async ({ phase }) => ({ flagged: phase === scenario });
    if (scenario === 'success') { f.job.state = 'processing'; f.job.provider_request_id = 'request-1'; f.job.error_code = 'GENERATION_OUTCOME_UNKNOWN'; f.reservation.status = 'unknown'; f.reservation.submission_started = 1; }
    const result = await processQueueMessage(f.message, f.env);
    assert.equal(f.reservation.status, scenario === 'success' ? 'settled' : 'released', scenario);
    if (scenario === 'success') { assert.equal(result.state, 'succeeded'); assert.equal(f.job.debit_outcome, 'trial_consumed'); assert.ok(!f.calls.includes('submit')); }
    await processQueueMessage(f.message, f.env);
    assert.equal(f.calls.filter(x => x === (scenario === 'success' ? 'complete' : 'release')).length, 1);
    for (const [index, call] of f.calls.entries()) if (['status', 'result'].includes(call)) assert.equal(f.calls[index - 1], 'validate');
  }
});

function fixture() {
  const job = { job_id: 'ledger-job', visitor_id: 'owner', state: 'queued', input_object_key: 'input' };
  const reservation = { status: 'reserved', submission_started: 0 };
  const calls = []; let clock = 0;
  const repository = {
    async getJob() { return { ...job }; },
    async transitionJob(id, from, to) { if (job.state !== from) return false; job.state = to; return true; },
    async updateJob(id, patch) { Object.assign(job, patch); },
    async getGenerationReservation() { return { ...reservation }; },
    async validateReservation() { calls.push('validate'); return ['reserved', 'unknown'].includes(reservation.status); },
    async claimProviderSubmission(id, policy) { calls.push('claim'); assert.equal(policy, env.GENERATION_POLICY); if (reservation.status !== 'reserved' || reservation.submission_started || policy.blocked) return false; reservation.submission_started = 1; return true; },
    async persistProviderRequest(id, requestId) { job.provider_request_id = requestId; return true; },
    async updateProviderStatus() { return true; },
    async markGenerationUnknown() { calls.push('unknown'); reservation.status = 'unknown'; },
    async releaseGeneration() { calls.push('release'); reservation.status = 'released'; },
    async completeGeneration(id, patch) { calls.push('complete'); Object.assign(job, patch, { state: 'succeeded', debit_outcome: 'trial_consumed' }); reservation.status = 'settled'; },
    async settleGeneration() { throw new Error('non-atomic settlement forbidden'); },
  };
  const env = {
    REPOSITORY: repository, GENERATION_POLICY: { blocked: false },
    INPUT_BUCKET: { async get() { return { async arrayBuffer() { return new Uint8Array([1]).buffer; } }; } },
    INPUT_SIGNER: { async sign() { calls.push('sign'); return { url: 'https://synthetic.invalid/input' }; } },
    OUTPUT_BUCKET: { async put() { calls.push('output'); } },
    MODERATION: { async check() { return { flagged: false }; } },
    PROVIDER: {
      async submit() { calls.push('submit'); assert.equal(reservation.submission_started, 1); return { request_id: 'request-1' }; },
      async status() { calls.push('status'); return { state: 'failed' }; },
      async result() { calls.push('result'); return { image: new Uint8Array([2]) }; },
    },
    NOW: () => clock, SLEEP: async ms => { clock += ms; }, PROVIDER_POLL_INTERVAL_MS: 1, PROVIDER_POLL_DEADLINE_MS: 2,
  };
  const message = { body: { job_id: job.job_id }, ack() { calls.push('ack'); }, retry() { calls.push('retry'); } };
  return { job, reservation, calls, repository, env, message };
}

test('queue persistence outages cannot overwrite unresolved or atomically completed jobs as failed', async () => {
  for (const failure of ['unknown_write', 'complete_before', 'complete_after', 'claim_after', 'reservation_read']) {
    const f = fixture(); f.message.attempts = 9;
    f.env.PROVIDER.status = async () => ({ state: failure === 'unknown_write' ? 'unknown' : 'succeeded' });
    if (failure === 'unknown_write') f.repository.markGenerationUnknown = async () => { throw new Error('D1 down'); };
    if (failure.startsWith('complete')) {
      const complete = f.repository.completeGeneration;
      f.repository.completeGeneration = async (...args) => { if (failure === 'complete_after') await complete(...args); throw new Error('D1 lost response'); };
    }
    if (failure === 'claim_after') {
      const claim = f.repository.claimProviderSubmission;
      f.repository.claimProviderSubmission = async (...args) => { await claim(...args); throw new Error('D1 lost response'); };
    }
    if (failure === 'reservation_read') f.repository.getGenerationReservation = async () => { throw new Error('D1 unavailable'); };
    await queue({ messages: [f.message] }, f.env);
    assert.ok(!['failed', 'timed_out'].includes(f.job.state), failure);
    assert.ok(!f.calls.includes('release'), failure);
    if (failure === 'complete_after') { assert.equal(f.job.state, 'succeeded'); assert.equal(f.reservation.status, 'settled'); }
  }
});

test('paused reconciliation validates reservation and remains observation-only', async () => {
  const f = fixture(); f.job.provider_request_id = 'request-1'; f.env.PROTECTIVE_GUARD = { provider_submit_paused: true }; f.reservation.status = 'released';
  const result = await processQueueMessage(f.message, f.env);
  assert.equal(result.held, true); assert.ok(!f.calls.includes('status')); assert.ok(!f.calls.includes('release'));
});

test('budget-held processing job may resume only through a fresh atomic claim', async () => {
  const f = fixture(); f.env.GENERATION_POLICY.blocked = true;
  await processQueueMessage(f.message, f.env);
  f.env.GENERATION_POLICY.blocked = false;
  await processQueueMessage(f.message, f.env);
  assert.equal(f.calls.filter(x => x === 'submit').length, 1);
  assert.equal(f.reservation.status, 'released');
});

test('invalid reservation and budget gate prohibit provider calls without settlement', async () => {
  for (const gate of ['reservation', 'budget']) {
    const f = fixture();
    if (gate === 'reservation') f.reservation.status = 'released'; else f.env.GENERATION_POLICY.blocked = true;
    const result = await processQueueMessage(f.message, f.env);
    assert.deepEqual(result, { held: true, state: 'queued', error_code: 'ENTITLEMENT_OR_BUDGET_UNAVAILABLE' });
    assert.ok(!f.calls.some(x => ['submit', 'status', 'result', 'release', 'complete'].includes(x)));
    if (gate === 'budget') assert.ok(f.calls.indexOf('sign') < f.calls.indexOf('claim'));
  }
});
