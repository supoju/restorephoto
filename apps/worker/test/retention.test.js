import test from 'node:test';
import assert from 'node:assert/strict';
import { processRetentionSweep } from '../src/retention.js';
import { createCloudflareRuntime, MemoryStore } from '../src/index.js';
import { R2PrivateStore } from '../src/store/r2.js';

const job = (overrides = {}) => ({
  job_id: 'job_retention_1',
  state: 'succeeded',
  input_object_key: 'fpr_input/job_retention_1.odd-extension',
  output_object_key: 'fpr_output/result_job_retention_1.custom',
  ...overrides,
});

test('retention sweep commits an expired tombstone before deleting exact persisted uncommon keys', async () => {
  const calls = [];
  const repository = {
    async listDueRetentionJobs(now) { calls.push(['list', now]); return [job()]; },
    async markRetentionExpired(jobId, now) { calls.push(['mark', jobId, now]); return true; },
    async markRetentionCleanupComplete(jobId, now) { calls.push(['complete', jobId, now]); return true; },
  };
  const assets = { async deleteJob(retentionJob) { calls.push(['delete', retentionJob.input_object_key, retentionJob.output_object_key]); } };
  const result = await processRetentionSweep({ repository, assets, now: 1_000 });
  assert.deepEqual(calls, [['list', 1_000], ['mark', 'job_retention_1', 1_000], ['delete', 'fpr_input/job_retention_1.odd-extension', 'fpr_output/result_job_retention_1.custom'], ['complete', 'job_retention_1', 1_000]]);
  assert.deepEqual(result, { scanned: 1, expired: 1, failed: 0 });
});

test('retention sweep tolerates a null output key', async () => {
  let deleted;
  const repository = { async listDueRetentionJobs() { return [job({ output_object_key: null })]; }, async markRetentionExpired() { return true; }, async markRetentionCleanupComplete() { return true; } };
  const assets = { async deleteJob(retentionJob) { deleted = retentionJob; } };
  const result = await processRetentionSweep({ repository, assets, now: 1_500 });
  assert.equal(deleted.input_object_key, job().input_object_key);
  assert.equal(deleted.output_object_key, null);
  assert.deepEqual(result, { scanned: 1, expired: 1, failed: 0 });
});

test('retention sweep is fail-closed and retries an object deletion failure', async () => {
  const calls = [];
  const repository = {
    async listDueRetentionJobs() { return [job()]; },
    async markRetentionExpired() { calls.push('mark'); return true; },
  };
  const assets = { async deleteJob() { calls.push('delete'); throw new Error('temporary R2 failure'); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_000 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 1 });
  assert.deepEqual(calls, ['mark', 'delete']);
});

test('retention sweep commits a privacy tombstone before cleanup and leaves it retryable after an R2 failure', async () => {
  const calls = [];
  const repository = { async listDueRetentionJobs() { return [job()]; }, async markRetentionExpired() { calls.push('mark'); return true; } };
  const assets = { async deleteJob() { calls.push('delete'); throw new Error('output delete failed'); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_100 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 1 });
  assert.deepEqual(calls, ['mark', 'delete']);
});

test('retention sweep retries persisted cleanup keys from a new repository after R2 failure without reviving the tombstone', async () => {
  const shared = {
    state: 'succeeded', retention_deleted_at: null,
    input_object_key: 'fpr_input/uncommon-source.bin', output_object_key: 'fpr_output/uncommon-result.bin',
    retention_input_object_key: null, retention_output_object_key: null,
  };
  const firstRepository = {
    async listDueRetentionJobs() { return [{ ...job(), ...shared }]; },
    async markRetentionExpired() {
      Object.assign(shared, {
        state: 'expired', input_object_key: 'deleted/job_retention_1', output_object_key: null,
        retention_input_object_key: 'fpr_input/uncommon-source.bin', retention_output_object_key: 'fpr_output/uncommon-result.bin',
      });
      return true;
    },
  };
  const first = await processRetentionSweep({ repository: firstRepository, assets: { async deleteJob() { throw new Error('R2 unavailable'); } }, now: 2_300 });
  assert.deepEqual(first, { scanned: 1, expired: 0, failed: 1 });
  assert.equal(shared.state, 'expired');
  assert.equal(shared.retention_deleted_at, null);

  const deleted = [];
  const secondRepository = {
    async listDueRetentionJobs() { return [{ ...job(), ...shared }]; },
    async markRetentionCleanupComplete() { shared.retention_deleted_at = 2_301; return true; },
  };
  const second = await processRetentionSweep({ repository: secondRepository, assets: { async deleteJob(current) { deleted.push([current.input_object_key, current.output_object_key]); } }, now: 2_301 });
  assert.deepEqual(second, { scanned: 1, expired: 1, failed: 0 });
  assert.deepEqual(deleted, [['fpr_input/uncommon-source.bin', 'fpr_output/uncommon-result.bin']]);
  assert.equal(shared.state, 'expired');
  assert.equal(shared.retention_deleted_at, 2_301);
});

test('retention sweep treats a no-op deadline CAS as a retryable failure', async () => {
  const calls = [];
  const repository = { async listDueRetentionJobs() { return [job()]; }, async markRetentionExpired() { calls.push('mark'); return false; }, async markRetentionCleanupComplete() { throw new Error('must not complete'); } };
  const assets = { async deleteJob() { calls.push('delete'); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_200 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 1 });
  assert.deepEqual(calls, ['mark']);
});

test('retention sweep retries a deleted tombstone until object cleanup is durably recorded', async () => {
  const calls = [];
  const repository = {
    async listDueRetentionJobs() { return [job({ state: 'deleted', retention_deleted_at: null })]; },
    async markRetentionCleanupComplete(jobId, now) { calls.push(['complete', jobId, now]); return true; },
  };
  const assets = { async deleteJob(retentionJob) { calls.push(['delete', retentionJob.job_id]); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_500 });
  assert.deepEqual(result, { scanned: 1, expired: 1, failed: 0 });
  assert.deepEqual(calls, [['delete', 'job_retention_1'], ['complete', 'job_retention_1', 2_500]]);
});

test('retention sweep does not receive terminal tombstones whose object cleanup was recorded', async () => {
  let deletes = 0;
  const repository = { async listDueRetentionJobs() { return []; }, async markRetentionExpired() { throw new Error('must not mark'); } };
  const assets = { async deleteJob() { deletes += 1; } };
  const result = await processRetentionSweep({ repository, assets, now: 3_000 });
  assert.deepEqual(result, { scanned: 0, expired: 0, failed: 0 });
  assert.equal(deletes, 0);
});

test('Cloudflare runtime exposes a scheduled retention entrypoint', async () => {
  const repository = new MemoryStore({ now: () => 1_000 });
  const retentionJob = { job_id: 'job_runtime_1', state: 'succeeded', retention_deadline_at: 999, input_object_key: 'fpr_input/job_runtime_1.png', output_object_key: 'fpr_output/result_job_runtime_1.png' };
  repository.jobs.set(retentionJob.job_id, retentionJob);
  const runtime = createCloudflareRuntime({ fpr_input: { async delete(key) { deleted.push(key); } }, fpr_output: { async delete(key) { deleted.push(key); } } }, { repository, now: () => 1_000_000 });
  let scheduled;
  const deleted = [];
  const result = runtime.scheduled({}, {}, { waitUntil(promise) { scheduled = promise; } });
  assert.equal(await result, undefined);
  assert.deepEqual(await scheduled, { scanned: 1, expired: 1, failed: 0 });
  assert.equal(deleted.length, 2);
  assert.equal(repository.jobs.get(retentionJob.job_id).state, 'expired');
});

test('Wrangler registers the retention cron through the first-party triggers table', async () => {
  const config = await (await import('node:fs/promises')).readFile(new URL('../wrangler.toml', import.meta.url), 'utf8');
  assert.match(config, /\n\[triggers\]\ncrons = \["\*\/15 \* \* \* \*"\]/);
  assert.doesNotMatch(config, /\[\[triggers\]\]\]/);
});

test('R2 retention deletion uses exact keys and skips null output', async () => {
  const deleted = [];
  const store = new R2PrivateStore({
    input: { async delete(key) { deleted.push(['input', key]); } },
    output: { async delete(key) { deleted.push(['output', key]); } },
  });
  await store.deleteJob(job({ output_object_key: null }));
  await store.deleteJob(job({ input_object_key: 'fpr_input/does-not-exist.uncommon', output_object_key: 'fpr_output/also-missing.uncommon' }));
  assert.deepEqual(deleted, [
    ['input', 'fpr_input/job_retention_1.odd-extension'],
    ['input', 'fpr_input/does-not-exist.uncommon'],
    ['output', 'fpr_output/also-missing.uncommon'],
  ]);
});

test('R2 privacy deletion also removes deterministic result candidates when a concurrent result write was not persisted', async () => {
  const deleted = [];
  const store = new R2PrivateStore({
    input: { async delete(key) { deleted.push(['input', key]); } },
    output: { async delete(key) { deleted.push(['output', key]); } },
  });
  await store.deleteJob(job({ job_id: 'job_delete_race', catalog_version: 'r12_20260911', spec_version: 'r12_pixels_v1', output_object_key: null }));
  assert.ok(deleted.some(([bucket, key]) => bucket === 'output' && key === 'fpr_output/result_job_delete_race.png'));
});
