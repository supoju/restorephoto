import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

// Real migrations and transactional D1-shaped binding; never fake admission.
function sqlFixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  const binding = { prepare(sql) { return { bind(...args) { return {
    sql, args, first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  }; } }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const results = statements.map(s => ({ meta: { changes: Number(db.prepare(s.sql).run(...s.args).changes) } })); db.exec('COMMIT'); return results; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  } };
  return { db, repo: new D1Repository(binding, { now: () => 2000 }), one: (sql, ...args) => db.prepare(sql).get(...args) };
}
const submissionPolicy = { maxGlobalSubmits: 10, maxVisitorSubmits: 10, windowSeconds: 3600, maxInputPixels: 16777216 };

import { processQueueMessage } from '../src/queue/consumer.js';
import { createGrantService } from '../src/runtime-adapters.js';
import { createCloudflareRuntime } from '../src/index.js';
import { D1Repository } from '../src/store/d1.js';

function repositoryFor(initial) {
  const job = { debit_outcome: 'zero', retry_count: 0, ...initial };
  const updates = [];
  let settlements = 0;
  return {
    job,
    updates,
    get settlements() { return settlements; },
    async getJob() { return { ...job }; },
    async transitionJob(_id, from, to) {
      if (job.state !== from) return false;
      job.state = to;
      return true;
    },
    async persistProviderRequest(_id, requestId, rawStatus) {
      if (job.state !== 'processing' || job.provider_request_id && job.provider_request_id !== requestId) return false;
      job.provider_request_id = requestId;
      job.provider_status_raw = rawStatus;
      return true;
    },
    async updateProviderStatus(_id, requestId, rawStatus) {
      if (job.provider_request_id !== requestId) return false;
      job.provider_status_raw = rawStatus;
      return true;
    },
    async updateJob(_id, patch) { updates.push({ ...patch }); Object.assign(job, patch); },
    async settleGeneration() { settlements += 1; job.debit_outcome = 'trial_consumed'; return { debit_outcome: 'trial_consumed' }; },
  };
}

async function durableRepositoryFor(t, initial) {
  const f = sqlFixture(t);
  await f.repo.ensureVisitor(initial.visitor_id);
  await f.repo.saveJob({ ...initial, state: 'queued', provider_request_id: null, input_width: 2, input_height: 2 });
  assert.equal(await f.repo.reserveGeneration(initial.job_id), true);
  if (initial.state === 'processing') {
    assert.equal(await f.repo.transitionJob(initial.job_id, 'queued', 'processing'), true);
    assert.equal(await f.repo.claimProviderSubmission(initial.job_id, submissionPolicy), true);
    if (initial.provider_request_id) assert.equal(await f.repo.persistProviderRequest(initial.job_id, initial.provider_request_id, 'queued'), true);
  }
  Object.defineProperties(f.repo, {
    job: { get: () => f.one('SELECT * FROM jobs WHERE job_id=?', initial.job_id) },
    reservation: { get: () => f.one('SELECT * FROM generation_reservations WHERE job_id=?', initial.job_id) },
    settlements: { get: () => f.one('SELECT count(*) n FROM credit_transactions').n },
  });
  return f.repo;
}
function assertUnknown(repository, result, delivery) {
  assert.deepEqual(result, { held: true, state: 'processing', error_code: 'GENERATION_OUTCOME_UNKNOWN' });
  assert.equal(repository.job.state, 'processing');
  assert.equal(repository.job.error_code, 'GENERATION_OUTCOME_UNKNOWN');
  assert.equal(repository.job.debit_outcome, 'zero');
  assert.equal(repository.reservation.status, 'unknown');
  assert.equal(repository.reservation.submission_started, 1);
  assert.equal(repository.settlements, 0);
  assert.deepEqual(delivery.events, ['ack']);
}

function inputBucket() {
  return { async get() { return { async arrayBuffer() { return new Uint8Array([1]).buffer; } }; } };
}

function baseEnv(repository, provider, timing = {}) {
  return {
    REPOSITORY: repository,
    GENERATION_POLICY: submissionPolicy,
    INPUT_BUCKET: inputBucket(),
    OUTPUT_BUCKET: { async put() {} },
    MODERATION: { readiness: { usable: true }, async check() { return { flagged: false }; } },
    PROVIDER: provider,
    PROVIDER_POLL_INTERVAL_MS: 10,
    PROVIDER_POLL_DEADLINE_MS: 100,
    ...timing,
  };
}

function message(attempts = 1) {
  const events = [];
  return {
    body: { job_id: 'job_r4', visitor_id: 'owner-a' },
    attempts,
    events,
    ack() { events.push('ack'); },
    retry() { events.push('retry'); },
  };
}

test('durable input moderation evidence skips duplicate input review but still reviews output', async () => {
  const repository = repositoryFor({ job_id: 'job_r4', visitor_id: 'owner-a', state: 'queued', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png', input_moderation_passed_at: 123 });
  const phases = [];
  const provider = {
    async submit() { return { request_id: 'fal-moderation-evidence', state: 'queued' }; },
    async status() { return { state: 'succeeded', raw_status: 'COMPLETED' }; },
    async result() { return { state: 'succeeded', image: new Uint8Array([2]) }; },
  };
  const env = baseEnv(repository, provider);
  env.MODERATION = { readiness: { usable: true }, async check({ phase }) { phases.push(phase); return { flagged: false }; } };
  const result = await processQueueMessage(message(), env);
  assert.equal(result.state, 'succeeded');
  assert.deepEqual(phases, ['output']);
});

test('queued fal request persists id and polls IN_QUEUE to IN_PROGRESS to COMPLETED', async () => {
  let now = 0;
  const repository = repositoryFor({ job_id: 'job_r4', visitor_id: 'owner-a', state: 'queued', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png' });
  const states = [
    { state: 'queued', raw_status: 'IN_QUEUE' },
    { state: 'processing', raw_status: 'IN_PROGRESS' },
    { state: 'succeeded', raw_status: 'COMPLETED' },
  ];
  const calls = { submit: 0, status: 0, result: 0, sleep: 0 };
  const provider = {
    async submit() { calls.submit += 1; return { request_id: 'fal-r4-1', state: 'queued' }; },
    async status(id) { calls.status += 1; assert.equal(id, 'fal-r4-1'); return states.shift(); },
    async result(id) { calls.result += 1; assert.equal(id, 'fal-r4-1'); return { state: 'succeeded', image: new Uint8Array([2]) }; },
  };
  const queuedMessage = message();
  const result = await processQueueMessage(queuedMessage, baseEnv(repository, provider, {
    NOW: () => now,
    SLEEP: async (ms) => { calls.sleep += 1; now += ms; },
  }));

  assert.equal(result.state, 'succeeded');
  assert.deepEqual(calls, { submit: 1, status: 3, result: 1, sleep: 2 });
  assert.equal(repository.job.provider_request_id, 'fal-r4-1');
  assert.equal(repository.job.provider_status_raw, 'COMPLETED');
  assert.equal(repository.settlements, 1);
  assert.deepEqual(queuedMessage.events, ['ack']);
});

test('processing redelivery resumes an existing provider request without submit', async () => {
  const repository = repositoryFor({ job_id: 'job_r4', visitor_id: 'owner-a', state: 'processing', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png', provider_request_id: 'fal-existing' });
  let submits = 0;
  const provider = {
    async submit() { submits += 1; throw new Error('must not submit'); },
    async status(id) { assert.equal(id, 'fal-existing'); return { state: 'succeeded', raw_status: 'COMPLETED' }; },
    async result(id) { assert.equal(id, 'fal-existing'); return { state: 'succeeded', image: new Uint8Array([2]) }; },
  };

  const result = await processQueueMessage(message(), baseEnv(repository, provider));
  assert.equal(result.state, 'succeeded');
  assert.equal(submits, 0);
  assert.equal(repository.settlements, 1);
});

test('unknown status is ACKed and authorized recovery reuses the durable request id', async (t) => {
  const repository = await durableRepositoryFor(t, { job_id: 'job_r4', visitor_id: 'owner-a', state: 'queued', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png' });
  let submits = 0; let statuses = 0;
  const provider = {
    async submit() { submits += 1; return { request_id: 'fal-retry', state: 'queued' }; },
    async status() {
      statuses += 1;
      if (statuses === 1) throw Object.assign(new Error('temporary status outage'), { code: 'PROVIDER_TIMEOUT', retryable: true });
      return { state: 'succeeded', raw_status: 'COMPLETED' };
    },
    async result() { return { state: 'succeeded', image: new Uint8Array([2]) }; },
  };
  const firstMessage = message(1);
  const first = await processQueueMessage(firstMessage, baseEnv(repository, provider));
  assertUnknown(repository, first, firstMessage);
  assert.equal((await repository.getQuota('owner-a')).trial_available, false);
  assert.equal(repository.job.provider_request_id, 'fal-retry');
  assert.equal(repository.reservation.provider_request_id, 'fal-retry');
  assert.deepEqual(firstMessage.events, ['ack']);

  const secondMessage = message(2);
  const second = await processQueueMessage(secondMessage, baseEnv(repository, provider));
  assert.equal(second.state, 'succeeded');
  assert.equal(submits, 1);
  assert.equal(repository.settlements, 1);
  assert.deepEqual(secondMessage.events, ['ack']);
  assert.equal(repository.reservation.status, 'settled');
  assert.deepEqual(await processQueueMessage(message(3), baseEnv(repository, provider)), { duplicate: true, state: 'succeeded' });
  assert.equal(submits, 1); assert.equal(repository.settlements, 1);
});

test('unknown result is held until authorized recovery; durable success redelivery is a no-op', async (t) => {
  const repository = await durableRepositoryFor(t, { job_id: 'job_r4', visitor_id: 'owner-a', state: 'processing', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png', provider_request_id: 'fal-result-retry' });
  let submits = 0; let results = 0;
  const provider = {
    async submit() { submits += 1; throw new Error('must not submit'); },
    async status() { return { state: 'succeeded', raw_status: 'COMPLETED' }; },
    async result() {
      results += 1;
      if (results === 1) throw Object.assign(new Error('temporary result outage'), { code: 'PROVIDER_TIMEOUT', retryable: true });
      return { state: 'succeeded', image: new Uint8Array([2]) };
    },
  };
  const firstMessage = message(1);
  const first = await processQueueMessage(firstMessage, baseEnv(repository, provider));
  assertUnknown(repository, first, firstMessage);
  assert.equal((await repository.getQuota('owner-a')).trial_available, false);
  assert.equal(repository.job.provider_request_id, 'fal-result-retry');
  assert.equal(repository.reservation.provider_request_id, 'fal-result-retry');
  const second = await processQueueMessage(message(2), baseEnv(repository, provider));
  assert.equal(second.state, 'succeeded');
  const duplicate = await processQueueMessage(message(3), baseEnv(repository, provider));
  assert.deepEqual(duplicate, { duplicate: true, state: 'succeeded' });
  assert.equal(submits, 0);
  assert.equal(results, 2);
  assert.equal(repository.settlements, 1);
});

test('local poll deadline holds unknown with zero debit and preserves the request', async (t) => {
  let now = 0; let sleeps = 0;
  const repository = await durableRepositoryFor(t, { job_id: 'job_r4', visitor_id: 'owner-a', state: 'processing', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png', provider_request_id: 'fal-slow' });
  const provider = {
    async submit() { throw new Error('must not submit'); },
    async status() { return { state: 'processing', raw_status: 'IN_PROGRESS' }; },
    async result() { throw new Error('must not fetch result'); },
  };
  const delivery = message();
  const result = await processQueueMessage(delivery, baseEnv(repository, provider, {
    NOW: () => now,
    SLEEP: async (ms) => { sleeps += 1; now += ms; },
    PROVIDER_POLL_INTERVAL_MS: 20,
    PROVIDER_POLL_DEADLINE_MS: 50,
  }));
  assertUnknown(repository, result, delivery);
  assert.equal(repository.job.provider_request_id, 'fal-slow');
  assert.equal(repository.reservation.provider_request_id, 'fal-slow');
  assert.equal((await repository.getQuota('owner-a')).trial_available, false);
  assert.equal(repository.job.debit_outcome, 'zero');
  assert.equal(repository.settlements, 0);
  assert.equal(sleeps, 3);
});

test('ambiguous submit remains unknown with reserved entitlement and never resubmits', async (t) => {
  const repository = await durableRepositoryFor(t, { job_id: 'job_r4', visitor_id: 'owner-a', state: 'queued', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png' });
  let submits = 0;
  const provider = {
    async submit() { submits += 1; throw Object.assign(new Error('connection reset after write'), { retryable: true }); },
    async status() { throw new Error('must not poll'); },
    async result() { throw new Error('must not fetch result'); },
  };
  const delivery = message(1);
  const result = await processQueueMessage(delivery, baseEnv(repository, provider));
  assertUnknown(repository, result, delivery);
  assert.equal(repository.job.provider_request_id, null);
  assert.equal(repository.job.debit_outcome, 'zero');
  assert.equal(repository.settlements, 0);
  const redelivery = message(2);
  assertUnknown(repository, await processQueueMessage(redelivery, baseEnv(repository, provider)), redelivery);
  assert.equal((await repository.getQuota('owner-a')).trial_available, false);
  assert.equal(submits, 1);
  assert.deepEqual(delivery.events, ['ack']);
});

test('successful submit with rejected request persistence never retries or resubmits', async (t) => {
  const repository = await durableRepositoryFor(t, { job_id: 'job_r4', visitor_id: 'owner-a', state: 'queued', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png' });
  repository.persistProviderRequest = async () => false;
  let submits = 0;
  const provider = {
    async submit() { submits += 1; return { request_id: 'fal-not-durable', state: 'queued' }; },
    async status() { throw new Error('must not poll'); },
    async result() { throw new Error('must not fetch result'); },
  };
  const delivery = message(1);
  const result = await processQueueMessage(delivery, baseEnv(repository, provider));
  assertUnknown(repository, result, delivery);
  assert.equal(repository.job.provider_request_id, null);
  assert.equal(repository.reservation.provider_request_id, null);
  const redelivery = message(2);
  assertUnknown(repository, await processQueueMessage(redelivery, baseEnv(repository, provider)), redelivery);
  assert.equal((await repository.getQuota('owner-a')).trial_available, false);
  assert.equal(submits, 1);
  assert.deepEqual(delivery.events, ['ack']);
  assert.equal(repository.settlements, 0);
});

test('duplicate processing delivery without request id is a no-op that cannot disrupt the active claim', async () => {
  const repository = repositoryFor({ job_id: 'job_r4', visitor_id: 'owner-a', state: 'processing', input_object_key: 'fpr_input/job_r4.png', input_mime: 'image/png' });
  let submits = 0;
  const provider = {
    async submit() { submits += 1; },
    async status() {},
    async result() {},
  };
  const result = await processQueueMessage(message(2), baseEnv(repository, provider));
  assert.equal(result.duplicate, true);
  assert.equal(result.state, 'processing');
  assert.equal(submits, 0);
  assert.equal(repository.job.state, 'processing');
  assert.equal(repository.updates.length, 0);
  assert.equal(repository.job.debit_outcome, 'zero');
  assert.equal(repository.settlements, 0);
});

test('D1 request persistence atomically requires reservation and claim and binds raw status to ID', async (t) => {
  const f = sqlFixture(t); const repository = f.repo;
  await repository.ensureVisitor('owner-a');
  await repository.saveJob({ job_id: 'job_r4', visitor_id: 'owner-a', state: 'processing', input_object_key: 'fixture.png', input_mime: 'image/png', input_width: 2, input_height: 2 });
  const ids = () => [f.one('SELECT provider_request_id FROM jobs').provider_request_id, f.one('SELECT provider_request_id FROM generation_reservations')?.provider_request_id ?? null];
  assert.equal(await repository.persistProviderRequest('job_r4', 'fal-1', 'queued'), false);
  assert.deepEqual(ids(), [null, null]);
  assert.equal(await repository.reserveGeneration('job_r4'), true);
  assert.equal(await repository.persistProviderRequest('job_r4', 'fal-1', 'queued'), false);
  assert.deepEqual(ids(), [null, null]);
  assert.equal(await repository.claimProviderSubmission('job_r4', submissionPolicy), true);
  assert.equal(await repository.persistProviderRequest('job_r4', 'fal-1', 'queued'), true);
  assert.deepEqual(ids(), ['fal-1', 'fal-1']);
  assert.equal(await repository.persistProviderRequest('job_r4', 'fal-conflict', 'queued'), false);
  assert.deepEqual(ids(), ['fal-1', 'fal-1']);
  assert.equal(await repository.updateProviderStatus('job_r4', 'fal-conflict', 'BAD'), false);
  assert.equal(f.one('SELECT provider_status_raw FROM jobs').provider_status_raw, 'queued');
  assert.equal(await repository.updateProviderStatus('job_r4', 'fal-1', 'IN_PROGRESS'), true);
  assert.equal(f.one('SELECT provider_status_raw FROM jobs').provider_status_raw, 'IN_PROGRESS');
  await repository.updateJob('job_r4', { state: 'failed' });
  assert.equal(await repository.updateProviderStatus('job_r4', 'fal-1', 'BAD'), false);
  assert.equal(f.one('SELECT provider_status_raw FROM jobs').provider_status_raw, 'IN_PROGRESS');
  assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(), []);
});

class GrantBucket {
  constructor() { this.objects = new Map(); }
  async head(key) { return this.objects.get(key) || null; }
  async get(key) { return this.objects.get(key) || null; }
}

test('private grants require the exact R2 owner for both input and output', async () => {
  const input = new GrantBucket(); const output = new GrantBucket();
  input.objects.set('fpr_input/job_r4.png', { customMetadata: { owner: 'owner-a' } });
  output.objects.set('fpr_output/result_job_r4.png', { customMetadata: { owner: 'owner-a' } });
  const grants = createGrantService({ secret: 'g'.repeat(32), origin: 'https://worker.test', input, output });

  assert.match((await grants.sign({ key: 'fpr_input/job_r4.png', owner: 'owner-a', purpose: 'provider-input' })).url, /provider-input/);
  assert.match((await grants.sign({ key: 'fpr_output/result_job_r4.png', owner: 'owner-a', purpose: 'browser-output' })).url, /browser-output/);
  await assert.rejects(() => grants.sign({ key: 'fpr_input/job_r4.png', owner: 'owner-b', purpose: 'provider-input' }), /owner|unavailable/);
  await assert.rejects(() => grants.sign({ key: 'fpr_output/result_job_r4.png', owner: 'owner-b', purpose: 'browser-output' }), /owner|unavailable/);
  await assert.rejects(() => grants.sign({ key: 'fpr_input/job_r4.png', purpose: 'provider-input' }), /owner|invalid/);
});

test('grant constructor and runtime readiness require at least 32 UTF-8 secret bytes', () => {
  const input = new GrantBucket(); const output = new GrantBucket();
  const base = { origin: 'https://worker.test', input, output };
  for (const secret of ['', 'a'.repeat(31), `${'é'.repeat(15)}a`]) assert.throws(() => createGrantService({ ...base, secret }), /32|secret/);
  assert.doesNotThrow(() => createGrantService({ ...base, secret: 'é'.repeat(16) }));

  const repository = { async getJob() {} };
  const env = {
    fpr_input: input, fpr_output: output, fpr_jobs: { async send() {} },
    provider_live: 'true', real_api_spend: 'true', licensed_hosted_boundary_accepted: 'true', moderation_live: 'true',
    FAL_KEY: 'fal-test-key', OPENAI_MODERATION_KEY: 'openai-test-key', PUBLIC_ORIGIN: 'https://worker.test',
  };
  const fetchImpl = async () => new Response(JSON.stringify({ results: [{ flagged: false }] }), { headers: { 'content-type': 'application/json' } });
  for (const secret of ['', 'a'.repeat(31), `${'é'.repeat(15)}a`]) assert.equal(createCloudflareRuntime({ ...env, PRIVATE_GRANT_HMAC_SECRET: secret }, { repository, fetchImpl }).providerEnabled, false);
  assert.equal(createCloudflareRuntime({ ...env, PRIVATE_GRANT_HMAC_SECRET: 'é'.repeat(16) }, { repository, fetchImpl }).providerEnabled, true);
});
