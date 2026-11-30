import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore } from '../src/index.js';
import { createModerationAdapter, ModerationError } from '../src/openai-moderation.js';
import { enqueueJob, consumeJob } from '../src/queue/producer.js';
import { queue } from '../src/queue/consumer.js';
import { FalCodeFormerAdapter } from '../src/fal-codeformer.js';

const req = (path, init = {}) => new Request(`https://local.test${path}`, init);

test('moderation adapter is fail closed and injectable without a default network transport', async () => {
  const adapter = createModerationAdapter();
  await assert.rejects(() => adapter.check({ image: new Uint8Array([1]) }), ModerationError);
  const safe = createModerationAdapter({ apiKey: 'test-key', transport: async () => ({ flagged: false }) });
  assert.deepEqual(await safe.check({ image: new Uint8Array([1]) }), { flagged: false });
});

test('queue producer sends a minimal job message and consumer settles only success once', async () => {
  const sent = [];
  const store = new MemoryStore();
  store.jobs.set('job_1', { job_id: 'job_1', owner: 'v', state: 'queued', output_tier: 'sd', retry_count: 0 });
  await enqueueJob({ queue: { send: async (message) => sent.push(message) }, job: store.jobs.get('job_1') });
  assert.deepEqual(sent[0], { job_id: 'job_1', visitor_id: 'v', output_tier: 'sd', retry_count: 0 });
  const first = await consumeJob({ store, message: sent[0], process: async () => ({ state: 'succeeded', result_asset_id: 'asset_1' }) });
  const second = await consumeJob({ store, message: sent[0], process: async () => ({ state: 'succeeded' }) });
  assert.equal(first.state, 'succeeded'); assert.equal(second.duplicate, true);
  assert.equal(store.settle('job_1').debit_outcome, 'trial_consumed');
  assert.equal(store.settle('job_1').debit_outcome, 'trial_consumed');
});

test('contact accepts JSON text only, is idempotent, and health/readiness expose no diagnostics', async () => {
  const store = new MemoryStore();
  const app = createApp({ store, sessionSecret: '', queue: { send: async () => {} }, bindings: { d1: true, r2: true, queue: true } });
  const headers = { cookie: '__Host-fpr_session=v', 'content-type': 'application/json', 'Idempotency-Key': 'contact-key-123456' };
  const body = JSON.stringify({ topic: 'Support', email: 'a@example.com', message: 'hello', confirm: true });
  const first = await app.fetch(req('/api/contact', { method: 'POST', headers, body }));
  const second = await app.fetch(req('/api/contact', { method: 'POST', headers, body }));
  assert.equal(first.status, 202); assert.equal(second.status, 202); assert.equal(store.audit.length, 1);
  const attachment = await app.fetch(req('/api/contact', { method: 'POST', headers: { ...headers, 'Idempotency-Key': 'contact-key-attachment' }, body: JSON.stringify({ ...JSON.parse(body), image: 'x' }) }));
  assert.equal(attachment.status, 400);
  assert.equal((await app.fetch(req('/healthz'))).status, 200);
  assert.equal((await app.fetch(req('/readyz'))).status, 200);
  const notReady = createApp({ bindings: { d1: false, r2: true, queue: true } });
  const r = await notReady.fetch(req('/readyz')); assert.equal(r.status, 503); assert.deepEqual(await r.json(), { ok: false });
});

test('consumer uses repository and R2/moderation adapters instead of process maps', async () => {
  const calls = [];
  const repository = {
    async getJob(id) { calls.push(['getJob', id]); return { job_id: id, visitor_id: 'v', state: 'queued', input_object_key: 'in', output_tier: 'sd' }; },
    async transitionJob(id, from, to) { calls.push(['transition', id, from, to]); return to === 'processing'; },
    async persistProviderRequest(id, requestId, rawStatus) { calls.push(['persistProviderRequest', id, requestId, rawStatus]); return true; },
    async updateProviderStatus(id, requestId, rawStatus) { calls.push(['updateProviderStatus', id, requestId, rawStatus]); return true; },
    async updateJob(id, patch) { calls.push(['update', id, patch]); },
    async settleGeneration(id) { calls.push(['settle', id]); return { debit_outcome: 'trial_consumed' }; }
  };
  const input = { async get() { return { async arrayBuffer() { return new Uint8Array([1]).buffer; } }; } };
  const output = { async put() { calls.push(['put']); } };
  await queue({ messages: [{ body: { job_id: 'job_1' }, ack() {} }], async retry() {} }, {
    REPOSITORY: repository, INPUT_BUCKET: input, OUTPUT_BUCKET: output,
    MODERATION: { async check() { return { flagged: false }; } },
    PROVIDER: { async submit() { return { request_id: 'p1' }; }, async status() { return { state: 'succeeded' }; }, async result() { return { state: 'succeeded', image: new Uint8Array([2]) }; } }
  }, {});
  assert.deepEqual(calls.map(([name]) => name), ['getJob', 'transition', 'persistProviderRequest', 'updateProviderStatus', 'put', 'getJob', 'update', 'settle']);
});

test('hosted adapter bridge uses signed URL, frozen five fields, fetched result and private output', async () => {
  const calls = [];
  const transport = { async request(request) { calls.push(request); if (request.method === 'POST') return { ok: true, status: 200, json: { request_id: 'fal-1' } }; if (request.url.endsWith('/status')) return { ok: true, status: 200, json: { status: 'COMPLETED' } }; return { ok: true, status: 200, json: { image: { url: 'https://provider.invalid/out.png' } } }; } };
  const provider = new FalCodeFormerAdapter({ transport, key: 'test-key' });
  const updates = [];
  await queue({ messages: [{ body: { job_id: 'job_1', attempts: 0 }, ack() {} }] }, {
    REPOSITORY: { async getJob() { return { job_id: 'job_1', visitor_id: 'v', state: 'queued', input_object_key: 'fpr_input/job_1.png', fidelity: 0.5, upscale_factor: 2, face_upscale: false, seed: 7 }; }, async transitionJob() { return true; }, async updateJob(_, patch) { updates.push(patch); }, async settleGeneration() {} },
    INPUT_BUCKET: { async get() { return { async arrayBuffer() { return new Uint8Array([1]).buffer; } }; } },
    OUTPUT_BUCKET: { async put(key, bytes) { assert.equal(key, 'fpr_output/result_job_1.png'); assert.deepEqual(bytes, new Uint8Array([9])); } },
    INPUT_SIGNER: { async sign(args) { assert.equal(args.ttl, 900); assert.equal(args.purpose, 'provider-input'); return { url: 'https://private.invalid/input.png' }; } },
    OUTPUT_FETCHER: async (url) => { assert.equal(url, 'https://provider.invalid/out.png'); return new Uint8Array([9]); },
    MODERATION: { readiness: { usable: true }, async check() { return { flagged: false }; } }, PROVIDER: provider
  }, {});
  assert.deepEqual(calls[0].body, { image_url: 'https://private.invalid/input.png', fidelity: 0.5, upscale_factor: 2, face_upscale: false, seed: 7 });
  assert.equal(updates.at(-1).state, 'succeeded');
});