import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { D1Repository } from '../src/store/d1.js';

const migrations = new URL('../migrations/', import.meta.url);
const sql = (file) => readFileSync(new URL(file, migrations), 'utf8');

function preR12Database() {
  const db = new DatabaseSync(':memory:');
  for (const file of readdirSync(migrations).filter((file) => file.endsWith('.sql') && file < '0011_r12_versioned_processing.sql').sort()) db.exec(sql(file));
  db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance,free_trial_succeeded_total) VALUES
      ('anonymous-unused',1,1,10,10,0,0),
      ('anonymous-used',1,1,20,20,0,1),
      ('google-unused',1,1,30,30,0,0),
      ('google-used',1,1,40,40,0,1),
      ('google-unknown-time',1,1,50,50,0,1),
      ('google-held',1,1,55,55,0,0),
      ('ambiguous-owner',1,1,60,60,0,0);
    INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES
      ('identity-unused','google-unused','google','subject-unused',1,30,30),
      ('identity-used','google-used','google','subject-used',1,40,40),
      ('identity-unknown','google-unknown-time','google','subject-unknown',1,50,50),
      ('identity-held','google-held','google','subject-held',1,55,55),
      ('identity-ambiguous-a','ambiguous-owner','google','subject-ambiguous-a',1,60,60),
      ('identity-ambiguous-b','ambiguous-owner','google','subject-ambiguous-b',1,60,60);
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,debit_outcome,created_at,updated_at) VALUES
      ('trial-success','google-used','succeeded','in','out','sd',0.5,2,0,1,'image/png',1,1,'trial_consumed',100,100);
    INSERT INTO credit_transactions(job_id,visitor_id,event,delta_credits,tier,source,created_at)
      VALUES('trial-success','google-used','generation_succeeded',1,'sd','trial',100);
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,debit_outcome,created_at,updated_at) VALUES
      ('trial-hold','google-held','processing','in',NULL,'sd',0.5,2,0,2,'image/png',1,1,'zero',101,101);
    INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at)
      VALUES('trial-hold','google-held','trial',0,'unknown',1,'legacy-provider-hold',101);
  `);
  return db;
}

function rows(db, statement) {
  return db.prepare(statement).all().map((row) => ({ ...row }));
}

test('R12 populated migration preserves legacy history under one Google principal and quarantines multi-identity visitors', () => {
  const db = preR12Database();
  db.exec(sql('0011_r12_versioned_processing.sql'));

  assert.deepEqual(rows(db, `SELECT principal_id,kind,google_identity_id,last_success_at,next_eligible_at,legacy_time_anchor_at,legacy_once_used,reconciliation_required
    FROM free_principals ORDER BY principal_id`), [
    { principal_id:'google_identity-ambiguous-a',kind:'google',google_identity_id:'identity-ambiguous-a',last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:0,reconciliation_required:1 },
    { principal_id:'google_identity-ambiguous-b',kind:'google',google_identity_id:'identity-ambiguous-b',last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:0,reconciliation_required:1 },
    { principal_id:'google_identity-held',kind:'google',google_identity_id:'identity-held',last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:0,reconciliation_required:1 },
    { principal_id:'google_identity-unknown',kind:'google',google_identity_id:'identity-unknown',last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:1,reconciliation_required:0 },
    { principal_id:'google_identity-unused',kind:'google',google_identity_id:'identity-unused',last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:0,reconciliation_required:0 },
    { principal_id:'google_identity-used',kind:'google',google_identity_id:'identity-used',last_success_at:100,next_eligible_at:2592100,legacy_time_anchor_at:null,legacy_once_used:1,reconciliation_required:0 },
    { principal_id:'legacy_anonymous-unused',kind:'legacy_once',google_identity_id:null,last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:0,reconciliation_required:0 },
    { principal_id:'legacy_anonymous-used',kind:'legacy_once',google_identity_id:null,last_success_at:null,next_eligible_at:null,legacy_time_anchor_at:null,legacy_once_used:1,reconciliation_required:0 },
  ]);
  assert.deepEqual(rows(db, 'SELECT visitor_id,principal_id,verified_identity_id FROM free_identity_aliases ORDER BY visitor_id'), [
    { visitor_id:'anonymous-unused',principal_id:'legacy_anonymous-unused',verified_identity_id:null },
    { visitor_id:'anonymous-used',principal_id:'legacy_anonymous-used',verified_identity_id:null },
    { visitor_id:'google-held',principal_id:'google_identity-held',verified_identity_id:'identity-held' },
    { visitor_id:'google-unknown-time',principal_id:'google_identity-unknown',verified_identity_id:'identity-unknown' },
    { visitor_id:'google-unused',principal_id:'google_identity-unused',verified_identity_id:'identity-unused' },
    { visitor_id:'google-used',principal_id:'google_identity-used',verified_identity_id:'identity-used' },
  ]);
  assert.deepEqual(rows(db, "SELECT visitor_id,status,submission_started,provider_request_id,principal_id FROM generation_reservations WHERE job_id='trial-hold'"), [
    { visitor_id:'google-held',status:'unknown',submission_started:1,provider_request_id:'legacy-provider-hold',principal_id:null },
  ]);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  db.close();
});

test('R12 populated migration rolls back its identity writes on an interrupted migration and a clean retry is exact', () => {
  const db = preR12Database();
  const migration = sql('0011_r12_versioned_processing.sql');
  db.exec('BEGIN');
  try {
    assert.throws(() => db.exec(migration.replace('CREATE TABLE free_daily_capacity', 'SELECT raise(ABORT, \'synthetic interruption\');\nCREATE TABLE free_daily_capacity')));
    db.exec('ROLLBACK');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='free_principals'").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM pragma_table_info('jobs') WHERE name='quote_id'").get().n, 0);

  db.exec(migration);
  const first = rows(db, 'SELECT principal_id,kind,google_identity_id,last_success_at,next_eligible_at,legacy_once_used,reconciliation_required FROM free_principals ORDER BY principal_id');
  assert.throws(() => db.exec(migration), /duplicate column name|already exists/i, 'raw SQL must be guarded by Wrangler migration tracking, not replayed directly');
  assert.deepEqual(rows(db, 'SELECT principal_id,kind,google_identity_id,last_success_at,next_eligible_at,legacy_once_used,reconciliation_required FROM free_principals ORDER BY principal_id'), first);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  db.close();
});

test('R12 migrated Google principal anchors an old consumed trial with no trustworthy success timestamp once', async () => {
  const db = preR12Database();
  db.exec(sql('0011_r12_versioned_processing.sql'));
  const binding = { prepare(statement) { return { bind(...args) { return {
    first: async () => db.prepare(statement).get(...args) ?? null,
    all: async () => ({ results: db.prepare(statement).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(statement).run(...args).changes) } }),
    sql: statement, args,
  }; } }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const results = statements.map((entry) => ({ meta: { changes: Number(db.prepare(entry.sql).run(...entry.args).changes) } })); db.exec('COMMIT'); return results; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  } };
  const repo = new D1Repository(binding, { now: () => 1000 });
  const first = await repo.r12FreeQuota('google-unknown-time', 1000);
  const second = await repo.r12FreeQuota('google-unknown-time', 999999);
  assert.deepEqual({ state:first.state, available:first.available, next:first.next_eligible_at }, { state:'legacy_time_unknown', available:false, next:2593000 });
  assert.equal(second.next_eligible_at, first.next_eligible_at);
  assert.equal(db.prepare("SELECT legacy_time_anchor_at FROM free_principals WHERE principal_id='google_identity-unknown'").get().legacy_time_anchor_at, 1000);
  db.close();
});
