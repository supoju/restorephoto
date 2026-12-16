import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../migrations/', import.meta.url);
const migration = '0018_shipsite_events.sql';
const sql = readFileSync(new URL(migration, dir), 'utf8');
const columns = ['id', 'name', 'path', 'props', 'occurred_at', 'sid'];
const read = 'SELECT id, name, path, props, occurred_at, sid FROM shipsite_events ORDER BY occurred_at, id';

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
