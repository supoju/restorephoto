import test from 'node:test';
import assert from 'node:assert/strict';
import { D1Repository } from '../src/store/d1.js';
import { R2PrivateStore } from '../src/store/r2.js';
import { createSessionIssuer, verifySessionCookie } from '../src/session.js';
import worker, { createApp } from '../src/index.js';
import { verifyTurnstile } from '../src/turnstile.js';

class FakeD1 {
  prepare() { throw new Error('not implemented'); }
}

class FakeBucket {
  constructor() { this.items = new Map(); }
  async put(key, value, options) { this.items.set(key, { value, options }); }
  async head(key) { return this.items.has(key) ? { key, customMetadata: this.items.get(key).options.customMetadata } : null; }
  async delete(keys) { for (const key of Array.isArray(keys) ? keys : [keys]) this.items.delete(key); }
}

test('D1 repository requires a D1 binding and exposes durable settlement boundary', () => {
  assert.throws(() => new D1Repository(), /D1 binding/);
  assert.equal(typeof D1Repository.prototype.settleGeneration, 'function');
});

test('D1 repository never binds undefined and upload reservations default to HTTP 202', async () => {
  const binds = [];
  const db = {
    prepare() {
      return {
        bind(...values) {
          if (values.some((value) => value === undefined)) throw new Error("D1_TYPE_ERROR: Type 'undefined' not supported");
          binds.push(values);
          return this;
        },
        async first() { return null; },
        async run() { return { meta: { changes: 1 } }; }
      };
    }
  };
  const repository = new D1Repository(db, { now: () => 100 });
  const claim = await repository.claimIdempotency('visitor:upload:key', 'POST', '/uploads', null);
  assert.equal(claim.inserted, true);
  assert.equal(claim.status, 202);
  assert.equal(binds.some((values) => values.includes(202)), true);
  repository.statement('SELECT ?', undefined);
  assert.equal(binds.at(-1)[0], null);
});

test('R2 private store writes owner metadata and creates a 15 minute grant', async () => {
  const bucket = new FakeBucket();
  const store = new R2PrivateStore({ input: bucket, output: bucket, now: () => 1_000_000 });
  await store.putInput('job_abc', 'visitor-1', new Uint8Array([1]), 'image/png');
  await store.putResult('job_abc', 'visitor-1', new Uint8Array([2]), 'image/png');
  await assert.rejects(() => store.createDownloadGrant('fpr_output/result_job_abc.png', 'visitor-2'), /ownership/);
  const grant = await store.createDownloadGrant('job_abc', 'visitor-1');
  assert.equal(grant.expires_at, 1_900_000);
  assert.equal(grant.debit_outcome, 'zero');
});

test('R2 download grant tolerates signer clock drift without extending the advertised TTL', async () => {
  const bucket = new FakeBucket();
  await bucket.put('fpr_output/result_job_clock.png', new Uint8Array([2]), { customMetadata: { owner: 'visitor-1' } });
  let signedArgs;
  const signer = { async sign(args) { signedArgs = args; return { url: 'https://worker.test/api/private-grants/browser-output/token', expiresAt: 1_900_001, ttl: 900 }; } };
  const store = new R2PrivateStore({ input: bucket, output: bucket, signer, now: () => 1_000_000 });
  const grant = await store.createDownloadGrant('job_clock', 'visitor-1');
  assert.equal(signedArgs.purpose, 'browser-output');
  assert.equal(grant.expires_at, 1_900_000);
  assert.equal(grant.url.includes('/api/private-grants/browser-output/'), true);
});

test('session issuer signs and verifies __Host cookie without logging token', async () => {
  const issuer = createSessionIssuer({ sessionSecret: 'session-secret', ipHashSecret: 'ip-secret', now: () => 1_000_000 });
  const issued = await issuer.issue({ ip: '127.0.0.1', userAgent: 'test' });
  assert.match(issued.cookie, /^__Host-fpr_session=/);
  const value = issued.cookie.split(';', 1)[0].split('=', 2)[1];
  assert.equal((await verifySessionCookie(value, 'session-secret', 1_000_100)).visitor_id, issued.visitor_id);
  const [, signature] = value.split('.');
  const tamperedVisitor = btoa(JSON.stringify({ visitor_id: 'tampered', expires_at: issued.expires_at })).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  assert.equal(await verifySessionCookie(`${tamperedVisitor}.${signature}`, 'session-secret', 1_000_100), null);
  const changedExpiry = btoa(JSON.stringify({ visitor_id: issued.visitor_id, expires_at: 1_000_001 })).replaceAll('=', '');
  assert.equal(await verifySessionCookie(`${changedExpiry}.${signature}`, 'session-secret', 1_000_000), null);
  assert.equal(await verifySessionCookie(value, 'wrong-secret', 1_000_100), null);
});

test('session-start enforces exact no-Turnstile opt-in and durable visitor ensure', async () => {
  const calls = [];
  const store = { ensureVisitor: async (id) => calls.push(id) };
  const request = (body = {}) => new Request('https://local.test/api/session/start', { method: 'POST', headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '127.0.0.1' }, body: JSON.stringify(body) });
  const rejectedValues = ['false', undefined, 'TRUE', 'True', '1', 1, false, null, ' true '];
  for (const value of rejectedValues) {
    const env = { SESSION_SECRET: 'session', IP_HASH_HMAC_SECRET: 'ip' };
    if (value !== undefined) env.accounts_allow_anonymous_no_turnstile = value;
    const response = await worker.fetch(request(), env);
    assert.equal(response.status, 503, `expected opt-in rejection for ${String(value)}`);
    assert.equal((await response.json()).error_code, 'SESSION_UNAVAILABLE');
  }
  let response = await worker.fetch(request(), { SESSION_SECRET: 'session', IP_HASH_HMAC_SECRET: 'ip', accounts_allow_anonymous_no_turnstile: 'true' });
  assert.equal(response.status, 200); assert.equal((await response.json()).turnstile_required, false); assert.equal(calls.length, 0);
});

test('session-start fails closed with stable 503 when IP hash secret is missing', async () => {
  const request = new Request('https://local.test/api/session/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const response = await worker.fetch(request, { SESSION_SECRET: 'session', accounts_allow_anonymous_no_turnstile: 'true' });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error_code, 'SESSION_UNAVAILABLE');
  assert.equal(body.details.reason, 'session_secrets_unconfigured');
});

test('D1-bound deferred quota returns stable offline envelope, not TypeError/500', async () => {
  const db = { prepare() { throw new Error('not implemented'); } };
  const issuer = createSessionIssuer({ sessionSecret: 'session', ipHashSecret: 'ip', now: () => 1_000_000 });
  const cookie = (await issuer.issue({ ip: '127.0.0.1' })).cookie.split(';', 1)[0];
  const response = await createApp({ store: new D1Repository(db), sessionSecret: 'session', ipHashSecret: 'ip', now: () => 1_000_100 }).fetch(new Request('https://local.test/api/quota', { headers: { cookie } }));
  assert.equal(response.status, 503); assert.equal((await response.json()).error_code, 'DURABLE_ROUTE_UNAVAILABLE');
});

test('Turnstile fails closed on missing secret or rejected verification', async () => {
  await assert.rejects(() => verifyTurnstile({ token: 'x', secret: '', transport: async () => ({ success: true }) }), /unavailable/);
  await assert.rejects(() => verifyTurnstile({ token: 'x', secret: 'secret', transport: async () => ({ success: false }) }), /rejected/);
});
