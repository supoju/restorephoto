import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore, ERROR_CODES, MAX_UPLOAD_BYTES } from '../src/index.js';
import { FalCodeFormerAdapter, FalAdapterError, createDeterministicMockTransport, mapFalState, mapFalError } from '../src/fal-codeformer.js';

function appFor(session = 'sess-a') {
  const store = new MemoryStore();
  const app = createApp({ store, providerEnabled: false, paymentEnabled: false });
  return { app, store, headers: { cookie: `__Host-fpr_session=${session}` } };
}
function req(path, init = {}) { return new Request(`https://local.test${path}`, init); }
function pngBytes(width = 2, height = 2) {
  const b = new Uint8Array(24); b.set([137,80,78,71,13,10,26,10], 0);
  new DataView(b.buffer).setUint32(16, width); new DataView(b.buffer).setUint32(20, height); return b;
}
function uploadBody(bytes = pngBytes(), type = 'image/png', consent = 'true') {
  const fd = new FormData(); fd.set('file', new Blob([bytes], { type }), 'x.png'); fd.set('consent', consent); return fd;
}

 test('unauthenticated API returns stable AUTH_REQUIRED envelope', async () => {
  const { app } = appFor(); const r = await app.fetch(req('/api/quota')); const body = await r.json();
  assert.equal(r.status, 401); assert.equal(body.error_code, 'AUTH_REQUIRED'); assert.equal(body.debit_outcome, 'not_applicable');
});

test('upload validates magic bytes and provider is fail-closed without external calls', async () => {
  const { app, headers } = appFor();
  const r = await app.fetch(req('/api/uploads', { method: 'POST', headers: { ...headers, 'Idempotency-Key': 'idempotency-key-0001' }, body: uploadBody() }));
  const body = await r.json(); assert.equal(r.status, 202); assert.equal(body.state, 'queued');
  const job = await app.fetch(req(`/api/jobs/${body.job_id}`, { headers })); const status = await job.json();
  assert.equal(status.state, 'blocked_at_output'); assert.equal(status.error.error_code, 'PROVIDER_DISABLED_LICENSE_GATE');
});

test('only durable success settles once and download never debits', async () => {
  const { app, store, headers } = appFor();
  const r = await app.fetch(req('/api/uploads', { method: 'POST', headers, body: uploadBody() })); const { job_id } = await r.json();
  store.forceSuccess(job_id, 'sd');
  assert.equal(store.settle(job_id).debit_outcome, 'trial_consumed');
  assert.equal(store.settle(job_id).debit_outcome, 'trial_consumed');
  const d1 = await app.fetch(req(`/api/jobs/${job_id}/download`, { method: 'POST', headers }));
  const d2 = await app.fetch(req(`/api/jobs/${job_id}/download`, { method: 'POST', headers }));
  assert.equal((await d1.json()).debit_outcome, 'zero'); assert.equal((await d2.json()).debit_outcome, 'zero');
  assert.equal(store.transactions.length, 1);
});

test('ownership is resistant to enumeration and deletion cascades objects', async () => {
  const a = appFor('a'); const b = appFor('b');
  const r = await a.app.fetch(req('/api/uploads', { method: 'POST', headers: a.headers, body: uploadBody() })); const { job_id } = await r.json();
  const foreign = await b.app.fetch(req(`/api/jobs/${job_id}`, { headers: b.headers })); assert.equal(foreign.status, 404); assert.equal((await foreign.json()).error_code, 'JOB_NOT_FOUND');
  const del = await a.app.fetch(req(`/api/jobs/${job_id}`, { method: 'DELETE', headers: a.headers })); assert.equal(del.status, 202);
  assert.equal(a.store.jobs.get(job_id), undefined); assert.equal(a.store.objects.size, 0); assert.equal(a.store.audit.at(-1).reason, 'deletion');
});

test('body, MIME, dimensions and consent limits are enforced', async () => {
  const { app, headers } = appFor();
  let r = await app.fetch(req('/api/uploads', { method: 'POST', headers, body: uploadBody(new Uint8Array(MAX_UPLOAD_BYTES + 1)) })); assert.equal(r.status, 413);
  r = await app.fetch(req('/api/uploads', { method: 'POST', headers, body: uploadBody(pngBytes(), 'image/jpeg') })); assert.equal(r.status, 415);
  r = await app.fetch(req('/api/uploads', { method: 'POST', headers, body: uploadBody(pngBytes(9000, 2)) })); assert.equal(r.status, 422);
  r = await app.fetch(req('/api/uploads', { method: 'POST', headers, body: uploadBody(pngBytes(), 'image/png', 'false') })); assert.equal(r.status, 400);
});

test('all contract error codes are represented and payment is disabled', () => {
  assert.equal(ERROR_CODES.PROVIDER_DISABLED_LICENSE_GATE.http, 503);
  assert.equal(ERROR_CODES.IDEMPOTENCY_CONFLICT.http, 409);
  assert.equal(ERROR_CODES.PAYMENT_DISABLED, 'PAYMENT_DISABLED');
});
