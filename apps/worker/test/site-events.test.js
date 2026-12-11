import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import siteWorker from '../../site-worker/src/index.js';
import { createCloudflareRuntime } from '../src/index.js';

const migration = await readFile(new URL('../migrations/0009_site_events.sql', import.meta.url), 'utf8');

function fixture(t) {
  // Exercise the migration and prepared SQL against SQLite; Cloudflare's
  // binding and deployment are separately exercised by the local-D1 check.
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(migration);
  const env = { fpr_db: { prepare(sql) {
    const statement = sqlite.prepare(sql);
    return { bind(...values) {
      return { async run() { return { meta: { changes: statement.run(...values).changes } }; } };
    } };
  } } };
  const api = createCloudflareRuntime(env, { now: () => Date.parse('2026-09-01T12:00:00.000Z') });
  const send = (body, visitor = 'test-visit', origin = 'https://preview.workers.dev') => siteWorker.fetch(new Request(`${origin}/api/_site/events`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-shipsite-qa-visit': visitor }, body: JSON.stringify(body)
  }), { API: api });
  const rows = () => sqlite.prepare('SELECT * FROM shipsite_events ORDER BY rowid').all().map(row => ({ ...row }));
  return { api, sqlite, send, rows };
}

test('public POST works without an app session, stores only measurement fields, and disallows browser revenue events', async t => {
  const { send, rows } = fixture(t);
  const body = { name: 'page_view', path: '/pricing/?email=visitor@example.com#details', props: { entrance: true, referrer: 'example.org', utm_source: 'chatgpt.com', returning: true, email: 'visitor@example.com' }, sid: '0123456789abcdef', occurred_at: '2000-01-01' };
  for (const origin of ['https://restorephoto.org', 'https://preview.workers.dev']) {
    const response = await send(body, 'valid-visit', origin);
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  for (const name of ['purchase', 'refund', 'checkout_started', 'checkout_completed', 'Invalid']) {
    assert.equal((await send({ ...body, name })).status, 400);
  }
  assert.equal((await send({ ...body, path: '//other.example/' })).status, 400);
  assert.equal((await send({ ...body, props: { raw: 'x'.repeat(9_000) } })).status, 413);
  const stored = rows();
  assert.equal(stored.length, 2);
  for (const row of stored) {
    assert.match(row.id, /^evt_[0-9a-f]{16}$/);
    assert.deepEqual({ ...row, id: undefined, props: JSON.parse(row.props) }, {
      id: undefined, name: 'page_view', path: '/pricing/', props: { entrance: true, referrer: 'example.org', utm_source: 'chatgpt.com' }, occurred_at: '2026-09-01T12:00:00.000Z', sid: null
    });
  }
});

test('tool_job retains only the supported job measurements', async t => {
  const { send, rows } = fixture(t);
  const props = { next: 'download', outcome: 'ok', ms: 220, lane: 'cloud', fmt: 'jpg+png', megapixels: 4, title: 'Private Photo', other: 42 };
  assert.equal((await send({ name: 'tool_job', path: '/', props })).status, 204);
  assert.deepEqual(JSON.parse(rows()[0].props), { next: 'download', outcome: 'ok', ms: 220, lane: 'cloud', fmt: 'jpg+png', megapixels: 4 });
});

test('homepage visits, actual processing starts and result visibility use the same site-events endpoint', async t => {
  const { send, rows } = fixture(t);
  const extra = { photo: 'data:image/png;base64,AAAA', filename: 'private.png', url: 'https://example.org/private.png', user_id: 'visitor-1', job_id: 'job_1', attempt_id: '0123456789abcdef', error_message: 'visitor@example.com' };
  const events = [
    ['page_view', { entrance: true, reason: 'provider_error' }, { entrance: true }],
    ['tool_processing_started', { test_mode: 'true', reason: 'provider_error' }, { test_mode: 'true' }],
    ['tool_complete', { test_mode: 'false', result_visibility: 'not_shown', reason: 'provider_error' }, { test_mode: 'false' }],
    ['tool_error', { test_mode: 'true', result_visibility: 'not_shown', stage: 'result_fetch', reason: 'result_unavailable' },
      { test_mode: 'true', result_visibility: 'not_shown', stage: 'result_fetch', reason: 'result_unavailable' }],
  ];
  for (const [name, props] of events) {
    assert.equal((await send({ ...extra, name, path: '/?email=visitor@example.com#private.png', sid: '0123456789abcdef', props: { ...extra, ...props } })).status, 204);
  }
  assert.deepEqual(rows().map(({ name, path, props, sid }) => ({ name, path, props: JSON.parse(props), sid })),
    events.map(([name, , props]) => ({ name, path: '/', props, sid: null })));
});

test('homepage errors drop invalid reasons and require an explicit pre-display outcome', async t => {
  const { send, rows } = fixture(t);
  const known = { result_visibility: 'not_shown', stage: 'processing' };
  const cases = [
    ['/', { ...known, reason: 'private_error_token', test_mode: true }, known],
    ['/', known, known],
    ['/', { stage: 'processing', reason: 'provider_error' }, {}],
    ['/', { ...known, result_visibility: 'unknown', reason: 'provider_error' }, {}],
    ['/', { ...known, stage: 'download', reason: 'result_unavailable' }, {}],
    ['/examples/', { ...known, reason: 'provider_error' }, {}],
  ];
  for (const [path, props] of cases) assert.equal((await send({ name: 'tool_error', path, props })).status, 204);
  assert.equal((await send({ name: 'task_start', path: '/', props: { attempt_id: '0123456789abcdef', retry: true } })).status, 204);
  assert.deepEqual(rows().map(row => JSON.parse(row.props)), [
    ...cases.map(([, , expected]) => expected),
    { attempt_id: '0123456789abcdef', retry: true },
  ]);
});

test('rate limits by QA visit and expires old event rows and counter windows', async t => {
  const { api, sqlite, send, rows } = fixture(t);
  const body = { name: 'page_view', path: '/' };
  for (let i = 0; i < 60; i++) assert.equal((await send(body)).status, 204);
  assert.equal((await send(body)).status, 429);
  assert.equal((await send(body, 'another-visit')).status, 204);
  sqlite.exec("INSERT INTO shipsite_events VALUES ('evt_0000000000000000','page_view','/','{}','2026-01-01T00:00:00.000Z',NULL); INSERT INTO shipsite_event_rate_windows VALUES (0, 'expired', 1)");
  await api.scheduled({});
  assert.equal(rows().length, 61);
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM shipsite_event_rate_windows WHERE visitor_key = 'expired'").get().n, 0);
});
