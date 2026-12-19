import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../migrations/', import.meta.url);
const migration = '0018_shipsite_events.sql';
const sql = readFileSync(new URL(migration, dir), 'utf8');
const columns = ['id', 'name', 'path', 'props', 'occurred_at', 'sid'];
const read = 'SELECT id, name, path, props, occurred_at, sid FROM shipsite_events ORDER BY occurred_at, id';
const repair = readFileSync(new URL('0020_shipsite_events_repair.sql', dir), 'utf8');

for (const shape of ['empty', 'five', 'six', 'aliases']) {
  test(`0020 repairs ${shape} event storage without discarding originals`, t => {
    const db = new DatabaseSync(':memory:');
    t.after(() => db.close());
    if (shape === 'aliases') {
      db.exec(`CREATE TABLE shipsite_events(event_id INTEGER PRIMARY KEY, event_name TEXT, page_path TEXT, props_json TEXT, created_at INTEGER, session_id TEXT);
        INSERT INTO shipsite_events VALUES(42, 'task_complete', '/pricing/', '{"lane":"cloud"}', 1700000000000, '0123456789abcdef');`);
    } else if (shape !== 'empty') {
      db.exec(`CREATE TABLE shipsite_events(id TEXT PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at TEXT${shape === 'six' ? ', sid TEXT' : ''});`);
      db.prepare(`INSERT INTO shipsite_events VALUES(?,?,?,?,?${shape === 'six' ? ',?' : ''})`).run(
        'evt_0123456789abcdef', 'task_complete', '/pricing/', '{"lane":"cloud"}', '1700000000',
        ...(shape === 'six' ? ['0123456789abcdef'] : [])
      );
    }
    db.exec(`BEGIN;\n${repair}\nCOMMIT;`);
    const fields = db.prepare('PRAGMA table_info(shipsite_events)').all();
    assert.deepEqual(fields.map(f => f.name), columns);
    assert.ok(fields.every(f => f.type === 'TEXT'));
    assert.equal(fields[0].pk, 1);
    const rows = db.prepare(read).all();
    assert.equal(rows.length, shape === 'empty' ? 0 : 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM shipsite_events_before_0020').get().n, rows.length);
    if (rows.length) {
      const row = rows[0];
      assert.equal(row.id, shape === 'aliases' ? '42' : 'evt_0123456789abcdef');
      assert.equal(row.name, 'task_complete');
      assert.equal(row.path, '/pricing/');
      assert.deepEqual(JSON.parse(row.props), { lane: 'cloud' });
      assert.equal(row.occurred_at, '2023-11-14T22:13:20.000Z');
      assert.equal(row.sid, shape === 'five' ? '' : '0123456789abcdef');
    }
    assert.equal(db.prepare('PRAGMA index_info(idx_shipsite_events_0020_occurred_at)').get().name, 'occurred_at');
    assert.equal(db.prepare('SELECT count(*) AS n FROM shipsite_event_rate_windows').get().n, 0);
    assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE type='trigger' AND tbl_name='shipsite_events'").get().n, 0);
  });
}

test('0020 rejects an unrecognizable timestamp without losing the source table', t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE shipsite_events(id TEXT, name TEXT, path TEXT, props TEXT, occurred_at TEXT);
    INSERT INTO shipsite_events VALUES('legacy', 'export', '/', '{}', 'unknown');`);
  db.exec('BEGIN');
  assert.throws(() => db.exec(repair), /NOT NULL/);
  db.exec('ROLLBACK');
  assert.equal(db.prepare('SELECT occurred_at FROM shipsite_events').get().occurred_at, 'unknown');
});

for (const shape of ['empty', 'five', 'six']) {
  test(`0018 preserves Shipsite reads for ${shape} schema`, t => {
    const db = new DatabaseSync(':memory:');
    t.after(() => db.close());
    for (const file of readdirSync(dir).filter(name => name.endsWith('.sql') && name < migration).sort()) {
      db.exec(readFileSync(new URL(file, dir), 'utf8'));
    }
    const expected = [];
    if (shape !== 'empty') {
      db.exec(`CREATE TABLE shipsite_events(id TEXT PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at TEXT${shape === 'six' ? ', sid TEXT' : ''});
        CREATE INDEX idx_shipsite_events_occurred_at ON shipsite_events(occurred_at);`);
      for (const [index, name] of ['page_view', 'task_complete', 'purchase'].entries()) {
        const prefix = name === 'purchase' ? 'evs_' : 'evt_';
        const row = [prefix + String(index).padStart(16, '0'), name, '/pricing/', JSON.stringify({ retry: true, count: index }), `2020-01-0${index + 1}T12:00:00.000Z`];
        if (shape === 'six') row.push(index === 1 ? '0123456789abcdef' : '');
        db.prepare(`INSERT INTO shipsite_events VALUES(${row.map(() => '?').join(',')})`).run(...row);
        expected.push(shape === 'six' ? row : [...row, '']);
      }
    }
    db.exec(`BEGIN;\n${sql}\nCOMMIT;`);
    const fields = db.prepare('PRAGMA table_info(shipsite_events)').all();
    assert.deepEqual(fields.map(f => f.name), columns);
    assert.ok(fields.every(f => f.type === 'TEXT'));
    assert.equal(fields[0].pk, 1);
    const rows = db.prepare(read).all();
    assert.deepEqual(rows.map(row => columns.map(key => row[key])), expected);
    for (const row of rows) {
      assert.equal(new Date(row.occurred_at).toISOString(), row.occurred_at);
      assert.equal(JSON.parse(row.props).retry, true);
    }
    assert.equal(db.prepare('SELECT count(*) AS n FROM shipsite_events_before_0018').get().n, expected.length);
    assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE type='trigger' AND tbl_name='shipsite_events'").get().n, 0);
    assert.equal(db.prepare('PRAGMA index_info(idx_shipsite_events_0018_occurred_at)').get().name, 'occurred_at');
    db.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)').run('evt_ffffffffffffffff', 'export', '/', '{}', '2026-01-01T00:00:00.000Z', '');
    assert.equal(db.prepare(read).all().length, expected.length + 1);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  });
}
