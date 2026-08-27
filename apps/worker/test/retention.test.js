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

test('retention sweep deletes the exact persisted uncommon keys before committing an expired tombstone', async () => {
  const calls = [];
  const repository = {
    async listDueRetentionJobs(now) { calls.push(['list', now]); return [job()]; },
    async markRetentionExpired(jobId, now) { calls.push(['mark', jobId, now]); return true; },
  };
  const assets = { async deleteJob(retentionJob) { calls.push(['delete', retentionJob.input_object_key, retentionJob.output_object_key]); } };
  const result = await processRetentionSweep({ repository, assets, now: 1_000 });
  assert.deepEqual(calls, [['list', 1_000], ['delete', 'fpr_input/job_retention_1.odd-extension', 'fpr_output/result_job_retention_1.custom'], ['mark', 'job_retention_1', 1_000]]);
  assert.deepEqual(result, { scanned: 1, expired: 1, failed: 0 });
});

test('retention sweep tolerates a null output key', async () => {
  let deleted;
  const repository = { async listDueRetentionJobs() { return [job({ output_object_key: null })]; }, async markRetentionExpired() { return true; } };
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
    async markRetentionExpired() { calls.push('must-not-mark'); },
  };
  const assets = { async deleteJob() { calls.push('delete'); throw new Error('temporary R2 failure'); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_000 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 1 });
  assert.deepEqual(calls, ['delete']);
});

test('retention sweep leaves no tombstone after partial exact-key deletion failure', async () => {
  const calls = [];
  const repository = { async listDueRetentionJobs() { return [job()]; }, async markRetentionExpired() { calls.push('mark'); return true; } };
  const assets = { async deleteJob() { calls.push('delete'); throw new Error('output delete failed'); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_100 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 1 });
  assert.deepEqual(calls, ['delete']);
});

test('retention sweep treats a no-op deadline CAS as a retryable failure', async () => {
  const calls = [];
  const repository = { async listDueRetentionJobs() { return [job()]; }, async markRetentionExpired() { calls.push('mark'); return false; } };
  const assets = { async deleteJob() { calls.push('delete'); } };
  const result = await processRetentionSweep({ repository, assets, now: 2_200 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 1 });
  assert.deepEqual(calls, ['delete', 'mark']);
});

test('retention sweep does not reprocess expired tombstones returned by a buggy repository', async () => {
  let deletes = 0;
  const repository = { async listDueRetentionJobs() { return [job({ state: 'expired' })]; }, async markRetentionExpired() { throw new Error('must not mark'); } };
  const assets = { async deleteJob() { deletes += 1; } };
  const result = await processRetentionSweep({ repository, assets, now: 3_000 });
  assert.deepEqual(result, { scanned: 1, expired: 0, failed: 0 });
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
