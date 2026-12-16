import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { createApp } from '../src/index.js';
import { handleSiteEvents } from '../src/site-events.js';
import { fixture } from './r10-sql-fixture.mjs';

const origin = 'https://isolated.test';
const endpoint = `${origin}/api/_site/events`;
const event = { name: 'page_view', path: '/', props: { entrance: true }, sid: '' };
function post(value = event, headers = {}) {
  return new Request(endpoint, { method: 'POST', headers: { origin, 'content-type': 'application/json', ...headers }, body: JSON.stringify(value) });
}
function setup(t) {
  const { db, repo, one } = fixture();
  t.after(() => db.close());
  const env = { fpr_db: repo.db, PUBLIC_ORIGIN: origin, IP_HASH_HMAC_SECRET: 'isolated-test-only' };
  return { db, repo, one, env, send: (value, headers) => worker.fetch(post(value, headers), env) };
}

test('public runtime accepts a single aggregate beacon without authentication and strips identifiers', async t => {
  const { send, one } = setup(t);
  const input = { ...event, sid: '1234567890abcdef', props: { entrance: true, referrer: 'chatgpt.com', utm_source: 'chatgpt.com', utm_medium: 'referral', utm_campaign: 'winter', utm_content: 'hero', attempt_id: '1234567890abcdef', ref: '1234567890abcdef', order_id: 'secret', email: 'private@example.test', returning: true, message: 'private', nested: { input: 'private' } } };
  const response = await send(input, { 'content-type': 'text/plain;charset=UTF-8', 'x-shipsite-qa-visit': 'qa-a' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('set-cookie'), null);
  const row = one('SELECT id, name, path, props, occurred_at, sid FROM shipsite_events');
  assert.match(row.id, /^evt_[a-f0-9]{16}$/);
  assert.equal(row.sid, '');
  assert.equal(row.name, 'page_view');
  assert.equal(row.path, '/');
  assert.equal(new Date(row.occurred_at).toISOString(), row.occurred_at);
  assert.deepEqual(JSON.parse(row.props), { entrance: true, probe: 1, referrer: 'chatgpt.com', utm_source: 'chatgpt.com', utm_medium: 'referral', utm_campaign: 'winter', utm_content: 'hero' });
});

test('stable occurrence ids replay atomically; identical independent events remain distinct', async t => {
  const { send, one } = setup(t);
  const value = { name: 'export', path: '/', props: { file_format: 'png', probe: 1 }, sid: '' };
  const identified = { ...value, id: 'evt_0123456789abcdef' };
  const replies = await Promise.all([send(identified), send(identified), send(identified)]);
  assert.deepEqual(replies.map(r => r.status), [200, 200, 200]);
  assert.equal(one('SELECT count(*) AS n FROM shipsite_events').n, 1);
  assert.equal((await send({ ...identified, name: 'task_start' })).status, 409);
  assert.equal((await send({ ...identified, id: 'evt_1123456789abcdef' })).status, 200);
  for (let i = 0; i < 2; i++) assert.equal((await send(value)).status, 200);
  const headers = { 'idempotency-key': 'distinct-occurrence-123' };
  for (let i = 0; i < 2; i++) assert.equal((await send(value, headers)).status, 200);
  assert.equal(one('SELECT count(*) AS n FROM shipsite_events').n, 5);
});

test('reserved financial events and malformed input never reach storage', async t => {
  const { send, one, env } = setup(t);
  for (const name of ['purchase', 'refund', 'checkout_started', 'checkout_completed', 'checkout_error', 'not-valid', 'a', 'UPPER', 'a'.repeat(41)]) {
    assert.equal((await send({ ...event, name })).status, 400, name);
  }
  for (const value of [null, [event], {}, { ...event, path: '/?email=x' }, { ...event, path: '//elsewhere' }, { ...event, path: '/api/private-grants/token' }, { ...event, props: [] }, { ...event, props: null }, { ...event, sid: {} }, { ...event, id: 'evs_1234567890abcdef' }, { ...event, name: 'task_error', props: { reason: 'provider returned sensitive text' } }]) {
    assert.equal((await send(value)).status, 400);
  }
  assert.equal((await worker.fetch(new Request(endpoint, { method: 'POST', body: '{' }), env)).status, 400);
  assert.equal((await worker.fetch(new Request(endpoint), env)).status, 405);
  assert.equal((await send(event, { origin: 'https://elsewhere.test' })).status, 403);
  assert.equal((await send(event, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await send(event, { 'content-type': 'application/x-www-form-urlencoded' })).status, 415);
  assert.equal((await send({ ...event, props: { value: 'a'.repeat(9000) } })).status, 413);
  assert.equal((await worker.fetch(post(), { ...env, PUBLIC_ORIGIN: 'https://another-isolated.test' })).status, 403);
  assert.equal((await worker.fetch(post(), {})).status, 503);
  assert.equal(one('SELECT count(*) AS n FROM shipsite_events').n, 0);
});

test('funnel, retry and probe fields survive without retaining aggregate references', async t => {
  const { send, db } = setup(t);
  const props = { retry: true, moment: 'result', offer_id: 'pro-monthly', variant: 'offer:a', ref: '0123456789abcdef', attempt_id: '0123456789abcdef', reason: 'limit' };
  assert.equal((await send({ ...event, name: 'paywall_shown', props }, { 'x-shipsite-probe': '1' })).status, 200);
  assert.equal((await send({ ...event, name: 'task_error', props: { reason: 'provider_error', probe: 1, error: 'private' } })).status, 200);
  assert.equal((await send({ ...event, name: 'tool_job', props: { next: 'download', outcome: 'ok', lane: 'cloud', ms: 42, fmt: 'jpg', megapixels: 3, title: 'private', filename: 'private.jpg' } })).status, 200);
  const rows = db.prepare('SELECT props FROM shipsite_events ORDER BY rowid').all().map(r => JSON.parse(r.props));
  assert.deepEqual(rows, [{ retry: true, moment: 'result', offer_id: 'pro-monthly', variant: 'offer:a', reason: 'limit', probe: 1 }, { reason: 'provider_error', probe: 1 }, { next: 'download', outcome: 'ok', lane: 'cloud', ms: 42, fmt: 'jpg', megapixels: 3 }]);
});

test('session mode requires a visit id; disabled mode stores nothing', async t => {
  const { repo, one } = setup(t);
  const options = { store: repo, ipHashSecret: 'isolated', now: () => 1000, mode: 'session' };
  assert.equal((await handleSiteEvents(post(), options)).status, 400);
  assert.equal((await handleSiteEvents(post(), { ...options, mode: 'none' })).status, 403);
  const sid = '0123456789abcdef';
  const props = { attempt_id: 'fedcba9876543210', ref: 'aaaaaaaabbbbbbbb' };
  assert.equal((await handleSiteEvents(post({ ...event, name: 'cta_click', sid, props }), options)).status, 200);
  const row = one('SELECT sid, props FROM shipsite_events');
  assert.equal(row.sid, sid);
  assert.deepEqual(JSON.parse(row.props), props);
});

test('QA visit rate windows are independent, expire and never expose raw visitor keys', async t => {
  const { repo, one } = setup(t);
  let clock = 1000;
  const app = createApp({ store: repo, ipHashSecret: 'isolated', now: () => clock });
  const send = visit => app.fetch(post(event, { 'x-shipsite-qa-visit': visit }));
  for (let i = 0; i < 120; i++) assert.equal((await send('first-visit')).status, 200);
  assert.equal((await send('first-visit')).status, 429);
  assert.equal((await send('second-visit')).status, 200);
  clock += 60000;
  assert.equal((await send('first-visit')).status, 200);
  assert.match(one('SELECT bucket FROM shipsite_event_rate_windows').bucket, /^[a-f0-9]{64}$/);
  assert.equal(one('SELECT count(*) AS n FROM shipsite_events').n, 122);
});
