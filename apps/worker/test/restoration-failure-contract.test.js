import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { processQueueMessage } from '../src/queue/consumer.js';
import { FalCodeFormerAdapter } from '../src/fal-codeformer.js';

const id = 'job_0123456789abcdef0123456789abcdef';
const owner = 'synthetic-owner';
const request = (path, visitor = owner) => new Request(`https://local.test/api${path}`, {
  headers: { cookie: `__Host-fpr_session=${visitor}` },
});

function fixture(patch = {}) {
  const store = new MemoryStore({ now: () => 2000 });
  const job = {
    job_id: id, visitor_id: owner, state: 'processing', phase: 'restoring',
    catalog_version: 'r12_20260911', spec_version: 'r12_pixels_v1',
    input_width: 32, input_height: 24, cost_credits: 1, retry_count: 0,
    created_at: 1000, retention_deadline_at: 90000, debit_outcome: 'zero',
    provider_request_id: 'synthetic-private-request', provider_status_raw: 'synthetic-private-status',
    input_object_key: 'synthetic-private-object', ...patch,
  };
  store.jobs.set(id, job);
  store.listR12Jobs = async visitor => visitor === owner ? [{ ...job }] : [];
  let enqueues = 0;
  const app = createApp({ store, queue: { async send() { enqueues++; } } });
  return { store, job, app, get enqueues() { return enqueues; } };
}

async function read(app, path = `/jobs/${id}`) {
  const response = await app.fetch(request(path));
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.doesNotMatch(text, /synthetic-private|synthetic-owner|provider_request_id|provider_status_raw|input_object_key|visitor_id/);
  return JSON.parse(text);
}

test('R12 unknown single-job and list reads agree without inventing financial evidence or starting work', async () => {
  for (const patch of [
    { error_code: 'GENERATION_OUTCOME_UNKNOWN' },
    { reservation_state: 'unknown' },
    { phase: 'reconciling' },
  ]) {
    const f = fixture(patch);
    const before = structuredClone(f.job);
    const first = await read(f.app);
    assert.equal(first.job_id, id);
    assert.equal(first.state, 'processing');
    assert.equal(first.phase, 'reconciling');
    assert.equal(first.error_code, 'GENERATION_OUTCOME_UNKNOWN');
    assert.equal(first.reconciliation_required, true);
    assert.equal(first.reservation_state, patch.reservation_state ?? null);
    assert.equal(first.retryable, false);
    assert.equal(first.cancelable, false);
    assert.equal(first.result_available, false);
    assert.deepEqual(await read(f.app), first);
    assert.deepEqual((await read(f.app, '/jobs')).jobs, [first]);
    assert.equal((await f.app.fetch(request(`/jobs/${id}`, 'other-owner'))).status, 404);
    assert.deepEqual(f.job, before);
    assert.equal(f.store.jobs.size, 1);
    assert.equal(f.store.transactions.length, 0);
    assert.equal(f.store.settlements.size, 0);
    assert.equal(f.enqueues, 0);
  }
});

test('R12 terminal errors preserve the distinction between safety, processing, timeout and service gates', async () => {
  for (const [state, code, retryable] of [
    ['failed', 'GENERATION_FAILED', true],
    ['timed_out', 'PROVIDER_TIMEOUT', true],
    ['moderation_rejected', 'MODERATION_REJECTED', false],
    ['blocked_at_output', 'MODERATION_REJECTED', false],
    ['blocked_at_output', 'PROVIDER_DISABLED_LICENSE_GATE', false],
  ]) {
    const f = fixture({ state, phase: null, error_code: code });
    const body = await read(f.app);
    assert.equal(body.state, state);
    assert.equal(body.phase, 'terminal');
    assert.equal(body.error_code, code);
    assert.equal(body.retryable, retryable);
    assert.equal(body.reconciliation_required, false);
    assert.equal(body.cancelable, false);
    assert.equal(body.result_available, false);
    f.job.retry_count = 1;
    assert.equal((await read(f.app)).retryable, false);
  }
});

test('legacy status uses stable error contracts instead of a universal provider-disabled response', async () => {
  for (const [state, code, status, key, retryable] of [
    ['failed', 'GENERATION_FAILED', 502, 'error.generation_failed', true],
    ['timed_out', 'PROVIDER_TIMEOUT', 504, 'error.provider_timeout', true],
    ['moderation_rejected', 'MODERATION_REJECTED', 422, 'error.moderation_rejected', false],
    ['blocked_at_output', 'MODERATION_REJECTED', 422, 'error.moderation_rejected', false],
    ['blocked_at_output', 'PROVIDER_DISABLED_LICENSE_GATE', 503, 'error.provider_unavailable', false],
    ['processing', 'GENERATION_OUTCOME_UNKNOWN', 503, 'error.generation_outcome_unknown', false],
  ]) {
    const f = fixture({ catalog_version: 'legacy_r11', state, error_code: code });
    const body = await read(f.app);
    assert.equal(body.error.error_code, code);
    assert.equal(body.error.http_status, status);
    assert.equal(body.error.user_message_key, key);
    assert.equal(body.retryable, retryable);
    assert.equal(body.error.retryable, retryable);
    if (state === 'processing') assert.equal(body.error.debit_outcome, 'not_applicable');
    f.job.retry_count = 1;
    const exhausted = await read(f.app);
    assert.equal(exhausted.retryable, false);
    assert.equal(exhausted.error.retryable, false);
  }
});

test('untrusted stored failures cannot expose exception text in either job response', async () => {
  for (const catalog_version of ['legacy_r11', 'r12_20260911']) {
    const f = fixture({ catalog_version, state: 'failed', phase: 'terminal', error_code: 'synthetic-private-error' });
    const body = await read(f.app);
    assert.equal(body.error_code ?? body.error.error_code, 'GENERATION_FAILED');
  }
});

test('paid admission refusal remains a separate 402 contract and never enqueues a job', async () => {
  const store = new MemoryStore();
  store.getR12Quote = async () => ({ mode: 'paid', expires_at: 3000, retention_deadline_at: 90000 });
  store.consumeR12Quote = async () => null;
  let enqueues = 0;
  const app = createApp({ store, now: () => 2000000, queue: { async send() { enqueues++; } } });
  const response = await app.fetch(new Request('https://local.test/api/uploads', {
    method: 'POST', headers: { cookie: `__Host-fpr_session=${owner}`, 'content-type': 'application/json', 'Idempotency-Key': 'synthetic-confirm-0001' },
    body: JSON.stringify({ quote_id: 'synthetic-quote', quote_version: 1, confirm: true }),
  }));
  assert.equal(response.status, 402);
  const body = await response.json();
  assert.equal(body.error_code, 'INSUFFICIENT_CREDITS');
  assert.equal(body.retryable, false);
  assert.equal(store.jobs.size, 0);
  assert.equal(store.transactions.length, 0);
  assert.equal(enqueues, 0);
});

test('transport timeout after submission is held; explicit provider failure and timeout remain terminal', async t => {
  const logs = [];
  t.mock.method(console, 'error', line => logs.push(JSON.parse(line)));
  for (const [scenario, expectedState, expectedCode] of [
    ['transport', 'processing', 'GENERATION_OUTCOME_UNKNOWN'],
    ['FAILED', 'failed', 'GENERATION_FAILED'],
    ['TIMED_OUT', 'timed_out', 'PROVIDER_TIMEOUT'],
  ]) {
    const f = fixture();
    const calls = [];
    f.store.validateReservation = async () => true;
    f.store.updateProviderStatus = async () => true;
    f.store.markGenerationUnknown = async () => { calls.push('hold'); };
    f.store.releaseGeneration = async () => { calls.push('release'); };
    const provider = new FalCodeFormerAdapter({ transport: { async request({ method }) {
      calls.push(method);
      if (scenario === 'transport') throw new Error('synthetic-private-transport');
      return { ok: true, status: 200, json: { status: scenario } };
    } } });
    const result = await processQueueMessage({ body: { job_id: id, visitor_id: owner }, ack() { calls.push('ack'); } }, {
      REPOSITORY: f.store, PROVIDER: provider,
      INPUT_BUCKET: { async get() { return { async arrayBuffer() { return new Uint8Array([1]).buffer; } }; } },
      INPUT_SIGNER: { async sign() { throw new Error('unexpected submit'); } },
      OUTPUT_FETCHER: async () => { throw new Error('unexpected output'); },
      MODERATION: { async check() { return { flagged: false }; } },
    });
    assert.equal(result.state, expectedState);
    assert.equal(result.error_code, expectedCode);
    assert.deepEqual(calls, ['GET', scenario === 'transport' ? 'hold' : 'release', 'ack']);
    const first = await read(f.app);
    assert.equal(first.state, expectedState);
    assert.equal(first.error_code, expectedCode);
    assert.equal(first.reconciliation_required, scenario === 'transport');
    assert.deepEqual(await read(f.app), first);
    assert.equal(f.store.transactions.length, 0);
    assert.equal(f.store.settlements.size, 0);
    assert.equal(f.enqueues, 0);
  }
  assert.deepEqual(logs, [{ event: 'job_processing_error', job_id: id, code: 'PROVIDER_TIMEOUT' }]);
});

test('arbitrary thrown code, name and message are not diagnostic fields or public error codes', async t => {
  const logs = [];
  t.mock.method(console, 'error', line => logs.push(JSON.parse(line)));
  const f = fixture({ provider_request_id: null });
  f.store.claimProviderSubmission = async () => true;
  const failure = Object.assign(new Error('synthetic-private-message'), { code: 'synthetic-private-code', name: 'synthetic-private-name' });
  await processQueueMessage({ body: { job_id: id, visitor_id: owner }, attempts: 2 }, {
    REPOSITORY: f.store, INPUT_BUCKET: { async get() { throw failure; } },
  });
  assert.deepEqual(logs, [{ event: 'job_processing_error', job_id: id, code: 'GENERATION_FAILED' }]);
  assert.equal(f.job.error_code, 'GENERATION_FAILED');
  assert.equal((await read(f.app)).error_code, 'GENERATION_FAILED');
});
