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

import {
  createGrantService,
  createFalHttpTransport,
  createFalOutputFetcher,
  createOpenAIModerationTransport,
} from '../src/runtime-adapters.js';
import { createModerationAdapter, ModerationError } from '../src/openai-moderation.js';
import worker, { createApp, createCloudflareRuntime, MemoryStore } from '../src/index.js';
import { processQueueMessage } from '../src/queue/consumer.js';
import { FalCodeFormerAdapter } from '../src/fal-codeformer.js';
import { D1Repository } from '../src/store/d1.js';

function pngBytes(width = 2, height = 2) {
  const b = new Uint8Array(24); b.set([137,80,78,71,13,10,26,10], 0);
  new DataView(b.buffer).setUint32(16, width); new DataView(b.buffer).setUint32(20, height); return b;
}
function uploadBody() { const fd = new FormData(); fd.set('file', new Blob([pngBytes()], { type: 'image/png' }), 'x.png'); fd.set('consent', 'true'); return fd; }
const request = (path, init = {}) => new Request(`https://worker.test${path}`, init);

class Bucket {
  constructor() { this.objects = new Map(); this.deleted = []; }
  async put(key, body, options = {}) { this.objects.set(key, { body: new Uint8Array(body), customMetadata: options.customMetadata || {}, httpMetadata: options.httpMetadata || {} }); }
  async get(key) { const value = this.objects.get(key); return value && { ...value, body: value.body, async arrayBuffer() { return value.body.slice().buffer; } }; }
  async head(key) { return this.objects.get(key) || null; }
  async delete(key) { for (const item of Array.isArray(key) ? key : [key]) { this.deleted.push(item); this.objects.delete(item); } }
}

test('private grant binds key, audience and expiry and streams only its bound R2 object', async () => {
  const input = new Bucket(); const output = new Bucket();
  await input.put('fpr_input/job_a.png', new Uint8Array([1,2,3]), { customMetadata: { owner: 'v' }, httpMetadata: { contentType: 'image/png' } });
  await input.put('normalized/quote_a.png', new Uint8Array([4,5,6]), { customMetadata: { owner: 'v' }, httpMetadata: { contentType: 'image/png' } });
  await output.put('fpr_output/result_job_a.png', new Uint8Array([9]), { customMetadata: { owner: 'v' }, httpMetadata: { contentType: 'image/png' } });
  let now = 1_000_000;
  const grants = createGrantService({ secret: 'grant-secret-long-enough'.padEnd(32, '-'), origin: 'https://worker.test', input, output, now: () => now });
  const signed = await grants.sign({ key: 'fpr_input/job_a.png', owner: 'v', purpose: 'provider-input', ttl: 60 });
  assert.match(signed.url, /^https:\/\/worker\.test\/api\/private-grants\/provider-input\//);
  const ok = await grants.fetch(new Request(signed.url));
  assert.equal(ok.status, 200); assert.deepEqual(new Uint8Array(await ok.arrayBuffer()), new Uint8Array([1,2,3]));
  const normalized = await grants.sign({ key: 'normalized/quote_a.png', owner: 'v', purpose: 'provider-input', ttl: 60 });
  assert.equal((await grants.fetch(new Request(normalized.url))).status, 200);
  const token = signed.url.split('/').at(-1);
  assert.equal((await grants.fetch(request(`/api/private-grants/browser-output/${token}`))).status, 403);
  assert.equal((await grants.fetch(request(`/api/private-grants/provider-input/${token.slice(0,-1)}x`))).status, 403);
  now += 61_000;
  assert.equal((await grants.fetch(new Request(signed.url))).status, 403);
  await assert.rejects(() => grants.sign({ key: 'unknown/key', owner: 'v', purpose: 'provider-input', ttl: 60 }));
  await assert.rejects(() => grants.sign({ key: 'fpr_input/job_a.png', owner: 'v', purpose: 'provider-input', ttl: 901 }));
});

test('fal HTTP and result transports use fetch safely and reject redirect, SSRF, MIME and size violations', async () => {
  const calls = [];
  const transport = createFalHttpTransport({ fetchImpl: async (url, init) => { calls.push([url, init]); return new Response(JSON.stringify({ request_id: 'r1' }), { status: 200, headers: { 'content-type': 'application/json' } }); } });
  const response = await transport.request({ method: 'POST', url: 'https://queue.fal.run/fal-ai/codeformer', headers: { authorization: 'Key hidden', 'content-type': 'application/json' }, body: { image_url: 'https://worker.test/grant' } });
  assert.deepEqual(response.json, { request_id: 'r1' }); assert.equal(JSON.parse(calls[0][1].body).image_url, 'https://worker.test/grant');
  await assert.rejects(() => transport.request({ method: 'GET', url: 'https://evil.test/x', headers: {} }), /host/);

  const good = createFalOutputFetcher({ fetchImpl: async () => new Response(new Uint8Array([1,2]), { headers: { 'content-type': 'image/png', 'content-length': '2' } }), allowedHosts: ['fal.media'], maxBytes: 2 });
  assert.deepEqual(await good('https://fal.media/result.png'), new Uint8Array([1,2]));
  assert.deepEqual(await good('https://v3b.fal.media/result.png'), new Uint8Array([1,2]));
  for (const url of ['http://fal.media/x', 'https://127.0.0.1/x', 'https://localhost/x', 'https://evil.test/x', 'https://evilfal.media/x']) await assert.rejects(() => good(url));
  await assert.rejects(() => createFalOutputFetcher({ fetchImpl: async () => Response.redirect('https://fal.media/x'), allowedHosts: ['fal.media'] })('https://fal.media/y'));
  await assert.rejects(() => createFalOutputFetcher({ fetchImpl: async () => new Response('html', { headers: { 'content-type': 'text/html' } }), allowedHosts: ['fal.media'] })('https://fal.media/y'));
  await assert.rejects(() => createFalOutputFetcher({ fetchImpl: async () => new Response(new Uint8Array([1,2,3])), allowedHosts: ['fal.media'], maxBytes: 2 })('https://fal.media/y'));
});

test('OpenAI moderation transport uses official image input shape and strict response parsing without logs', async () => {
  const calls = []; const logs = [];
  const transport = createOpenAIModerationTransport({ apiKey: 'openai-test-key', fetchImpl: async (url, init) => { calls.push([url, init]); return new Response(JSON.stringify({ id: 'modr-1', model: 'omni-moderation-latest', results: [{ flagged: false, categories: {}, category_scores: {} }] }), { status: 200, headers: { 'content-type': 'application/json' } }); }, logger: { log: (...args) => logs.push(args), error: (...args) => logs.push(args) } });
  assert.deepEqual(await transport({ model: 'omni-moderation-latest', image: new Uint8Array([1,2]), phase: 'input', mime: 'image/png' }), { flagged: false });
  const payload = JSON.parse(calls[0][1].body);
  assert.deepEqual(payload, { model: 'omni-moderation-latest', input: [{ type: 'image_url', image_url: { url: 'data:image/png;base64,AQI=' } }] });
  assert.equal(logs.length, 0); assert.doesNotMatch(JSON.stringify(calls.map(([url]) => url)), /openai-test-key/);
  const malformed = createOpenAIModerationTransport({ apiKey: 'k', fetchImpl: async () => new Response('{}', { headers: { 'content-type': 'application/json' } }) });
  await assert.rejects(() => malformed({ model: 'omni-moderation-latest', image: new Uint8Array([1]) }), ModerationError);
});

test('default export accepts function-free Cloudflare env and runtime passes real queue only through exact live gates', async (t) => {
  const input = new Bucket(); const output = new Bucket(); const sent = [];
  const functionFreeEnv = {
    new_provider_submit_paused: 'false',
    fpr_db: { prepare() { throw new Error('health must not query D1'); } }, fpr_input: input, fpr_output: output, fpr_jobs: { send: async (body) => sent.push(body) },
    provider_live: 'true', real_api_spend: 'true', licensed_hosted_boundary_accepted: 'true', moderation_live: 'true',
    FAL_KEY: 'fal-test-key', OPENAI_MODERATION_KEY: 'openai-test-key', PRIVATE_GRANT_HMAC_SECRET: 'grant-test-secret'.padEnd(32, '-'), PUBLIC_ORIGIN: 'https://worker.test',
    accounts_allow_anonymous_no_turnstile: 'true',
  };
  assert.equal(['FAL_TRANSPORT','MODERATION_TRANSPORT','INPUT_SIGNER','OUTPUT_FETCHER','DOWNLOAD_SIGNER'].some((key) => key in functionFreeEnv), false);
  assert.equal((await worker.fetch(request('/healthz'), functionFreeEnv, {})).status, 200);

  const store = new MemoryStore(); delete store.jobs; store.saved = [];
  store.getJob = async () => null; store.saveJob = async (job) => { store.saved.push({ ...job }); }; store.updateJob = async () => {};
  const fakeFetch = async (url) => {
    if (String(url).includes('/v1/moderations')) return new Response(JSON.stringify({ id: 'm1', model: 'omni-moderation-latest', results: [{ flagged: false, categories: {}, category_scores: {} }] }), { headers: { 'content-type': 'application/json' } });
    throw new Error('provider must run only in queue consumer');
  };
  const runtime = createCloudflareRuntime(functionFreeEnv, { fetchImpl: fakeFetch, repository: store });
  const response = await runtime.fetch(request('/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'idempotency-key-runtime' }, body: uploadBody() }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).details.reason, 'entitlement_unavailable_or_reconciliation_required');
  assert.equal(sent.length, 0);
  const f = sqlFixture(t); await f.repo.ensureVisitor('v');
  const durable = createCloudflareRuntime(functionFreeEnv, { fetchImpl: fakeFetch, repository: f.repo });
  const admitted = await durable.fetch(request('/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'idempotency-key-sql-runtime' }, body: uploadBody() }));
  assert.equal(admitted.status, 202); assert.equal((await admitted.json()).state, 'queued'); assert.equal(sent.length, 1);
  assert.equal(f.one('SELECT status FROM generation_reservations').status, 'reserved');
  for (const patch of [{ real_api_spend: 'True' }, { provider_live: 'false' }, { licensed_hosted_boundary_accepted: 'false' }, { moderation_live: 'false' }, { FAL_KEY: '' }, { OPENAI_MODERATION_KEY: '' }, { PRIVATE_GRANT_HMAC_SECRET: '' }, { PRIVATE_GRANT_HMAC_SECRET: 'x'.repeat(31) }, { fpr_jobs: undefined }, { PUBLIC_ORIGIN: 'http://worker.test' }]) {
    assert.equal(createCloudflareRuntime({ ...functionFreeEnv, ...patch }, { fetchImpl: fakeFetch, repository: store }).providerEnabled, false);
  }
});

test('production readiness accepts the explicit non-live provider and moderation hold when durable bindings exist', async () => {
  const runtime = createCloudflareRuntime({
    fpr_db: {}, fpr_input: {}, fpr_output: {}, fpr_jobs: {},
    provider_live: 'false', real_api_spend: 'false', moderation_live: 'false',
    PUBLIC_ORIGIN: 'https://restorephoto.org',
  }, { repository: new MemoryStore() });
  const response = await runtime.fetch(request('/api/readyz'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test('pending upload/contact idempotency conflicts and moderation failures release reservations', async () => {
  const store = new MemoryStore(); delete store.jobs;
  store.getJob = async () => null; store.saved = []; store.saveJob = async (job) => { store.saved.push({ ...job }); }; store.updateJob = async () => {};
  const input = new Bucket(); const assets = { putInput: async (id, owner, bytes, mime) => { const key = `fpr_input/${id}.png`; await input.put(key, bytes, { customMetadata: { owner }, httpMetadata: { contentType: mime } }); return key; }, deleteObject: (key) => input.delete(key), deleteJob: async () => {} };
  const headers = { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'idempotency-key-0001' };
  await store.claimIdempotency('v:upload:idempotency-key-0001', 'POST', '/uploads', null);
  const app = createApp({ store, assets, moderation: createModerationAdapter({ apiKey: 'k', transport: async () => ({ flagged: false }) }), providerEnabled: true, queue: { send: async () => { throw new Error('must not enqueue'); } }, bindings: { d1: true, r2_input: true, r2_output: true, queue: true, moderation: true } });
  const conflict = await app.fetch(request('/api/uploads', { method: 'POST', headers, body: uploadBody() }));
  assert.equal(conflict.status, 409); assert.equal((await conflict.json()).error_code, 'IDEMPOTENCY_CONFLICT'); assert.equal(store.saved.length, 0);

  const rejectedKey = 'idempotency-key-0002';
  const rejected = createApp({ store, assets, moderation: createModerationAdapter({ apiKey: 'k', transport: async () => ({ flagged: true }) }), providerEnabled: true, queue: { send: async () => {} }, bindings: { d1: true, r2_input: true, r2_output: true, queue: true, moderation: true } });
  const response = await rejected.fetch(request('/api/uploads', { method: 'POST', headers: { ...headers, 'Idempotency-Key': rejectedKey }, body: uploadBody() }));
  assert.equal(response.status, 422); assert.equal((await response.json()).error_code, 'MODERATION_REJECTED');
  assert.equal(store.idempotency.has(`POST:/uploads:v:upload:${rejectedKey}`), false); assert.equal(store.saved.length, 0);

  const contactKey = 'idempotency-contact-pending';
  await store.claimIdempotency(`v:contact:${contactKey}`, 'POST', '/contact', null);
  const contact = await app.fetch(request('/api/contact', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'content-type': 'application/json', 'Idempotency-Key': contactKey }, body: JSON.stringify({ topic: 'Support', email: 'a@example.com', message: 'help', confirm: true }) }));
  assert.equal(contact.status, 409); assert.equal((await contact.json()).error_code, 'IDEMPOTENCY_CONFLICT'); assert.equal(store.contacts.size, 0);
});

test('durable upload deletes exact R2 object on save failure and caches failed state on enqueue failure', async (t) => {
  const deleted = []; const idempotency = new Map();
  const base = {
    async getJob() { return null; },
    async claimIdempotency(key, method, path) { const mapKey = `${method}:${path}:${key}`; if (idempotency.has(mapKey)) return { inserted: false, existing: idempotency.get(mapKey), status: 202 }; idempotency.set(mapKey, { pending: true }); return { inserted: true, existing: { pending: true }, status: 202 }; },
    async releaseIdempotency(key, method, path) { idempotency.delete(`${method}:${path}:${key}`); },
    async setIdempotency(key, method, path, body, status) { idempotency.set(`${method}:${path}:${key}`, { body, status }); },
  };
  const assets = { async putInput(id) { return `fpr_input/${id}.png`; }, async deleteObject(key) { deleted.push(key); } };
  const moderation = createModerationAdapter({ apiKey: 'k', transport: async () => ({ flagged: false }) });
  const failingSave = { ...base, async saveJob() { throw new Error('D1 down'); }, async updateJob() {} };
  let response = await createApp({ store: failingSave, assets, moderation, providerEnabled: true, queue: { send: async () => {} } }).fetch(request('/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'idempotency-save-fail' }, body: uploadBody() }));
  assert.equal(response.status, 503); assert.match(deleted[0], /^fpr_input\/job_.*\.png$/);

  let sends = 0;
  const missingReservation = { ...base, async saveJob() {}, async updateJob() {} };
  response = await createApp({ store: missingReservation, assets, moderation, providerEnabled: true, queue: { send: async () => { sends++; } } }).fetch(request('/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'idempotency-missing-reserve' }, body: uploadBody() }));
  assert.equal(response.status, 503); assert.equal((await response.json()).details.reason, 'entitlement_unavailable_or_reconciliation_required'); assert.equal(sends, 0);
  const f = sqlFixture(t); await f.repo.ensureVisitor('v');
  const app = createApp({ store: f.repo, assets, moderation, providerEnabled: true, queue: { send: async () => { sends++; throw new Error('queue down'); } } });
  const make = () => app.fetch(request('/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'idempotency-queue-fail' }, body: uploadBody() }));
  const body = await (await make()).json(); assert.equal(body.state, 'failed');
  assert.deepEqual(await (await make()).json(), body); assert.equal(sends, 1);
  assert.equal(f.one('SELECT state,error_code FROM jobs').state, 'failed');
  assert.equal(f.one('SELECT error_code FROM jobs').error_code, 'QUEUE_UNAVAILABLE');
  assert.equal(f.one('SELECT status FROM generation_reservations').status, 'released');
  assert.equal((await f.repo.getQuota('v')).trial_available, true);
});

test('fake D1 concurrent idempotency claims produce one owner and one pending conflict', async () => {
  const rows = new Map();
  const db = { prepare(sql) { return { values: [], bind(...values) { this.values = values; return this; }, async first() { if (!sql.startsWith('SELECT * FROM idempotency_keys')) throw new Error(`unsupported first: ${sql}`); const [key, method, path, now] = this.values; const row = rows.get(`${key}:${method}:${path}`); return row && row.expires_at > now ? { ...row } : null; }, async run() { if (!sql.startsWith('INSERT OR IGNORE INTO idempotency_keys')) throw new Error(`unsupported run: ${sql}`); const [key, method, path, response_body, response_status, expires_at] = this.values; const mapKey = `${key}:${method}:${path}`; if (rows.has(mapKey)) return { meta: { changes: 0 } }; rows.set(mapKey, { key, method, path, response_body, response_status, expires_at }); return { meta: { changes: 1 } }; } }; } };
  const repository = new D1Repository(db, { now: () => 100 });
  const [left, right] = await Promise.all([repository.claimIdempotency('v:contact:k', 'POST', '/contact', null, 202), repository.claimIdempotency('v:contact:k', 'POST', '/contact', null, 202)]);
  assert.equal([left, right].filter((claim) => claim.inserted).length, 1);
  assert.equal([left, right].filter((claim) => !claim.inserted && claim.existing.pending).length, 1);
});

test('manual retry requires released reservation, admits once and releases on queue failure', async (t) => {
  let sends = 0;
  const legacy = { async getJob() { return { job_id: 'job_retry_1234567890', visitor_id: 'v', state: 'failed', retry_count: 0 }; }, async transitionJob() { throw new Error('must require claimRetry'); } };
  const call = app => app.fetch(request('/api/jobs/job_retry_1234567890/retry', { method: 'POST', headers: { cookie: '__Host-fpr_session=v' } }));
  const missing = createApp({ store: legacy, providerEnabled: true, queue: { async send() { sends++; } } });
  for (const response of await Promise.all([call(missing), call(missing)])) {
    assert.equal(response.status, 409); assert.equal((await response.json()).details.reason, 'retry_not_admitted');
  }
  assert.equal(sends, 0);
  for (const queueFails of [false, true]) {
    const f = sqlFixture(t); await f.repo.ensureVisitor('v');
    const id = 'job_retry_1234567890';
    await f.repo.saveJob({ job_id: id, visitor_id: 'v', state: 'queued', input_object_key: 'fixture.png', input_mime: 'image/png', input_width: 2, input_height: 2 });
    assert.equal(await f.repo.reserveGeneration(id), true);
    assert.equal(await f.repo.releaseGeneration(id, { confirmed: true }), true);
    await f.repo.updateJob(id, { state: 'failed', error_code: 'GENERATION_FAILED' });
    sends = 0;
    const app = createApp({ store: f.repo, providerEnabled: true, queue: { async send() { sends++; if (queueFails) throw new Error('down'); } } });
    const responses = await Promise.all([call(app), call(app)]);
    assert.deepEqual(responses.map(r => r.status).sort(), queueFails ? [409, 503] : [202, 409]); assert.equal(sends, 1);
    assert.equal((await f.repo.getJob(id, 'v')).retry_count, 1);
    if (queueFails) {
      const body = await responses.find(r => r.status === 503).json();
      assert.equal(body.error_code, 'DURABLE_ROUTE_UNAVAILABLE'); assert.equal(body.details.reason, 'queue_unavailable');
      assert.equal((await f.repo.getJob(id, 'v')).state, 'failed');
      assert.equal((await f.repo.getJob(id, 'v')).error_code, 'QUEUE_UNAVAILABLE');
      assert.equal((await f.repo.getGenerationReservation(id)).status, 'released');
    } else assert.equal((await f.repo.getGenerationReservation(id)).status, 'reserved');
  }
});

test('frozen fal queue path requires both grants, maps moderation rejection, and retries by message attempts', async () => {
  const updates = []; let retried = 0; let acked = 0;
  const repository = { async getJob() { return { job_id: 'job_1', visitor_id: 'v', state: 'queued', input_object_key: 'fpr_input/job_1.png' }; }, async transitionJob() { return true; }, async updateJob(_, patch) { updates.push(patch); } };
  const common = { REPOSITORY: repository, INPUT_BUCKET: { async get() { return { async arrayBuffer() { return new Uint8Array([1]).buffer; } }; } }, OUTPUT_BUCKET: new Bucket(), MODERATION: { readiness: { usable: true }, async check() { throw new ModerationError('moderation_rejected'); } }, PROVIDER: new FalCodeFormerAdapter({ key: 'k', transport: { async request() { throw new Error('must not call'); } } }) };
  await processQueueMessage({ body: { job_id: 'job_1' }, attempts: 1, ack() { acked++; }, retry() { retried++; } }, common);
  assert.equal(updates.at(-1).state, 'moderation_rejected'); assert.equal(acked, 1); assert.equal(retried, 0);

  updates.length = 0; acked = 0;
  common.MODERATION = { readiness: { usable: true }, async check() { return { flagged: false }; } };
  const first = await processQueueMessage({ body: { job_id: 'job_1' }, attempts: 1, ack() { acked++; }, retry() { retried++; } }, common);
  assert.equal(first.retrying, true); assert.equal(updates.at(-1).state, 'queued'); assert.equal(retried, 1); assert.equal(acked, 0);
  updates.length = 0;
  const second = await processQueueMessage({ body: { job_id: 'job_1' }, attempts: 2, ack() { acked++; }, retry() { retried++; } }, common);
  assert.equal(second.state, 'failed'); assert.equal(updates.at(-1).state, 'failed'); assert.equal(acked, 1); assert.equal(retried, 1);
});
