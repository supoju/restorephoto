import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createCloudflareRuntime } from '../src/index.js';
import siteWorker from '../../site-worker/src/index.js';

const directory = new URL('../migrations/', import.meta.url);
const migration = '0018_shipsite_events.sql';
const sql = file => readFileSync(new URL(file, directory), 'utf8');
const endpoint = 'https://preview.example.test/api/_site/events';
const event = { name: 'page_view', path: '/', props: { entrance: true, utm_source: 'chatgpt.com' }, sid: '' };
function post(body = event, headers = {}) {
  return new Request(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
}
function binding(db) {
  return { prepare(statement) { return { bind(...args) { return {
    async run() { return { success: true, meta: { changes: Number(db.prepare(statement).run(...args).changes) } }; }
  }; } }; } };
}
function schema(db) {
  const columns = db.prepare('PRAGMA table_info(shipsite_events)').all();
  assert.deepEqual(columns.map(column => column.name), ['id', 'name', 'path', 'props', 'occurred_at', 'sid']);
  assert.ok(columns.every(column => column.type === 'TEXT'));
  assert.equal(columns[0].pk, 1);
  assert.equal(db.prepare('PRAGMA index_info(idx_shipsite_events_occurred_at)').get().name, 'occurred_at');
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='trigger' AND tbl_name='shipsite_events'").get().n, 0);
}

test('existing migration manifest builds a fresh database with the event contract', () => {
  const db = new DatabaseSync(':memory:');
  try {
    for (const file of readdirSync(directory).filter(file => file.endsWith('.sql') && file <= migration).sort()) {
      db.exec('BEGIN');
      db.exec(sql(file));
      db.exec('COMMIT');
    }
    schema(db);
    assert.equal(db.prepare('SELECT count(*) AS n FROM shipsite_events').get().n, 0);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  } finally { db.close(); }
});

test('0018 preserves five-column history, numeric timestamps and existing session rows', () => {
  for (const withSid of [false, true]) {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec(`CREATE TABLE shipsite_events(id INTEGER PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at ${withSid ? 'TEXT, sid TEXT' : 'INTEGER'});`);
      db.exec(`INSERT INTO shipsite_events VALUES(7,'task_start','/','{"retry":true}',${withSid ? "'2026-01-01T00:00:00.000Z','0123456789abcdef'" : '1767225600'});`);
      db.exec(`INSERT INTO shipsite_events VALUES(8,'export','/pricing/','{}',${withSid ? "'2026-01-01T00:00:01.000Z',''" : '1767225601000'});`);
      db.exec('BEGIN');
      db.exec(sql(migration));
      db.exec('COMMIT');
      schema(db);
      const rows = db.prepare('SELECT * FROM shipsite_events ORDER BY id').all();
      assert.equal(rows.length, 2);
      assert.deepEqual({ ...rows[0] }, { id: '7', name: 'task_start', path: '/', props: '{"retry":true}', occurred_at: '2026-01-01T00:00:00.000Z', sid: withSid ? '0123456789abcdef' : '' });
      assert.equal(rows[1].id, '8');
      assert.equal(rows[1].occurred_at, '2026-01-01T00:00:01.000Z');
      assert.equal(rows[1].path, '/pricing/');
    } finally { db.close(); }
  }
});

test('0018 maps legacy aliases and rolls back rather than losing unconvertible records', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec("CREATE TABLE shipsite_events(id TEXT PRIMARY KEY, event_name TEXT, path TEXT, props_json TEXT, created_at INTEGER); INSERT INTO shipsite_events VALUES('old','export','/','{}',1767225600);");
    db.exec('BEGIN');
    db.exec(sql(migration));
    assert.equal(db.prepare('SELECT name FROM shipsite_events').get().name, 'export');
    db.exec('ROLLBACK');
    db.exec("UPDATE shipsite_events SET created_at='invalid'");
    db.exec('BEGIN');
    assert.throws(() => db.exec(sql(migration)), /NOT NULL/i);
    db.exec('ROLLBACK');
    assert.equal(db.prepare('SELECT event_name FROM shipsite_events').get().event_name, 'export');
  } finally { db.close(); }
});

test('same-origin site binding reaches fpr_db without a login and stores only permitted aggregate data', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(sql(migration));
    const API = createCloudflareRuntime({ fpr_db: binding(db), PUBLIC_ORIGIN: new URL(endpoint).origin });
    const request = post({ ...event, sid: '0123456789abcdef', props: { ...event.props, attempt_id: '0123456789abcdef', ref: 'fedcba9876543210', email: 'private@example.test', landing: '/private', order_id: 'private' } }, { 'x-shipsite-qa-visit': 'fixture', 'content-type': 'text/plain;charset=UTF-8' });
    const response = await siteWorker.fetch(request, { API });
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    assert.equal(response.headers.get('set-cookie'), null);
    const row = db.prepare('SELECT * FROM shipsite_events').get();
    assert.match(row.id, /^evt_[a-f0-9]{16}$/);
    assert.equal(row.name, 'page_view');
    assert.equal(row.path, '/');
    assert.equal(row.sid, '');
    assert.equal(new Date(row.occurred_at).toISOString(), row.occurred_at);
    assert.deepEqual(JSON.parse(row.props), { entrance: true, utm_source: 'chatgpt.com', probe: 1 });
    const next = await API.fetch(post({ ...event, name: 'cta_click', props: { moment: 'export', offer_id: 'intro-pack', variant: 'test:a', retry: true } }, { 'x-shipsite-probe': '1' }));
    assert.equal(next.status, 201);
    assert.deepEqual(JSON.parse(db.prepare("SELECT props FROM shipsite_events WHERE name='cta_click'").get().props), { moment: 'export', offer_id: 'intro-pack', variant: 'test:a', retry: true, probe: 1 });
    assert.equal((await API.fetch(new Request('https://preview.example.test/api/quota'))).status, 401);
  } finally { db.close(); }
});

test('invalid, cross-site, oversized and server-owned events never reach storage', async () => {
  let calls = 0;
  const api = createCloudflareRuntime({ fpr_db: { prepare() { calls++; throw new Error('unexpected write'); } } });
  for (const body of ['{', [], {}, { ...event, props: [] }, { ...event, path: '/?secret=1' }, { ...event, path: '//other.test' }, { ...event, name: 'Invalid' }, { ...event, name: 'task_error', props: { reason: 'private error text' } }, ...['purchase', 'refund', 'checkout_started', 'checkout_completed', 'checkout_error'].map(name => ({ ...event, name }))]) {
    assert.equal((await api.fetch(post(body))).status, 400);
  }
  assert.equal((await api.fetch(post(event, { origin: 'https://other.example.test' }))).status, 403);
  assert.equal((await api.fetch(post('x'.repeat(8193)))).status, 413);
  assert.equal((await api.fetch(post(event, { 'content-type': 'application/octet-stream' }))).status, 415);
  assert.equal((await api.fetch(new Request(endpoint))).status, 405);
  assert.equal(calls, 0);
});

test('missing binding, D1 exceptions, rejected writes and zero changes never report success', async () => {
  for (const result of [null, { success: false, meta: { changes: 1 } }, { success: true, meta: { changes: 0 } }, {}]) {
    const api = createCloudflareRuntime({ fpr_db: { prepare() { return { bind() { return { async run() { if (!result) throw new Error('private storage failure'); return result; } }; } }; } } });
    const response = await api.fetch(post());
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error_code: 'EVENT_STORAGE_UNAVAILABLE' });
  }
  assert.equal((await createCloudflareRuntime({}).fetch(post())).status, 503);
});

test('QA rate windows are per visit and do not bypass admission', async () => {
  const api = createCloudflareRuntime({ fpr_db: { prepare() { return { bind() { return { run: async () => ({ success: true, meta: { changes: 1 } }) }; } }; } } });
  for (let i = 0; i < 120; i++) assert.equal((await api.fetch(post(event, { 'x-shipsite-qa-visit': 'window-a' }))).status, 201);
  assert.equal((await api.fetch(post(event, { 'x-shipsite-qa-visit': 'window-a' }))).status, 429);
  assert.equal((await api.fetch(post(event, { 'x-shipsite-qa-visit': 'window-b' }))).status, 201);
});

test('both existing Worker targets use their original API binding and migration directory', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  for (const [suffix, service, database] of [['', 'restorephoto-staging-api', 'restorephoto-staging-db'], ['.production', 'restorephoto-api', 'restorephoto-prod-db']]) {
    const site = read(`../../site-worker/wrangler${suffix}.toml`);
    const api = read(`../wrangler${suffix}.toml`);
    assert.ok(site.includes(`binding = "API"\nservice = "${service}"`));
    assert.ok(api.includes(`name = "${service}"`));
    assert.ok(api.includes(`binding = "fpr_db"\ndatabase_name = "${database}"`));
    assert.ok(api.includes('migrations_dir = "migrations"'));
    assert.equal((api.match(/\[\[d1_databases\]\]/g) || []).length, 1);
  }
  assert.ok(read('../../../.github/workflows/staging-cd.yml').includes('d1 migrations apply restorephoto-staging-db --remote --config wrangler.toml'));
  const gate = read('../../../scripts/ci-production-schema.mjs');
  assert.ok(gate.includes('apps/worker/migrations/'));
  assert.ok(gate.includes("endsWith('.sql')"));
  assert.ok(readdirSync(directory).includes(migration));
});
