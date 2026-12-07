import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { D1Repository } from '../src/store/d1.js';
import { R12Scheduler } from '../src/queue/scheduler.js';

const migrations = new URL('../migrations/', import.meta.url);
const budget = {
  policyVersion: 'r12_file_singleton_fairness',
  freeReserveUsdMicros: 1,
  maxFreeAttemptsPerUtcDay: 500,
  maxFreeAttemptsPerPrincipalWindow: 2,
  principalWindowSeconds: 3600,
  maxReservedUsdMicrosTotal: 1000,
  maxReservedUsdMicrosPerUtcDay: 1000,
};

function bindingFor(db) {
  return {
    prepare(sql) {
      return { bind(...args) { return {
        sql, args,
        first: async () => db.prepare(sql).get(...args) ?? null,
        all: async () => ({ results: db.prepare(sql).all(...args) }),
        run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
      }; } };
    },
    async batch(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } }));
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

function migrate(db) {
  for (const file of readdirSync(migrations).filter((file) => file.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
}

function makeDatabase() {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-singleton-fairness-`);
  const databasePath = `${directory}/r12.sqlite`;
  const db = new DatabaseSync(databasePath);
  migrate(db);
  return { directory, databasePath, db };
}

function seedFreeJob(db, index) {
  const visitorId = `owner-${index}`;
  const identityId = `identity-${index}`;
  const principalId = `principal-${index}`;
  const quoteId = `quote-${index}`;
  const jobId = `job-${index}`;
  db.prepare('INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at) VALUES(?,?,?,?,?)').run(visitorId, 1, 1, 1, 1);
  db.prepare('INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(identityId, visitorId, 'google', `subject-${index}`, 1, 1, 1);
  db.prepare('INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES(?,?,?)').run(principalId, 'google', identityId);
  db.prepare(`INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(quoteId, visitorId, 1, `request-${index}`, 'r12_20260911', 'r12_pixels_v1', 'free', 512, `raw-${index}`, `hash-${index}`, `normalized/${index}.png`, 512, 512, 512, 512, 1, 0, 0, 'fixture', 1, 999999, 999999, 'consumed', jobId);
  db.prepare(`INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(jobId, visitorId, 'queued', `normalized/${index}.png`, 'sd', 0.5, 2, 0, 0, 'image/png', 512, 512, 0, 'zero', 0, 999999, 1, 1, quoteId, 'r12_20260911', 'r12_pixels_v1', 'waiting', `hash-${index}`, `normalized/${index}.png`, 0, principalId, 999999);
  db.prepare("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES(?,0,'free',0,999999,'pending')").run(jobId);
  return jobId;
}

function schedulerFor(db, clock) {
  return new R12Scheduler(new D1Repository(bindingFor(db), { now: () => clock.value, randomUUID: () => crypto.randomUUID() }), {
    now: () => clock.value,
    randomUUID: () => crypto.randomUUID(),
    budget,
  });
}

test('R12 file SQLite: 200th capacity settles/releases and 201st is atomically refused without a duplicate attempt', async () => {
  const fixture = makeDatabase();
  try {
    const { db } = fixture;
    const admitted = seedFreeJob(db, 'capacity-200');
    const refused = seedFreeJob(db, 'capacity-201');
    db.prepare('INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(?,?)').run(0, 199);
    db.prepare('UPDATE restore_scheduler SET waiting_free_count=2 WHERE singleton_id=1').run();
    const clock = { value: 1000 };
    const scheduler = schedulerFor(db, clock);

    assert.ok(await scheduler.claimFree(admitted), '199 settled successes must admit exactly one final hold');
    assert.equal(await scheduler.claimFree(admitted), null, 'redelivery of a claimed job cannot mint another attempt');
    assert.equal(db.prepare('SELECT count(*) AS n FROM generation_attempts WHERE job_id=?').get(admitted).n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 1);
    assert.equal(await scheduler.settleFree(admitted, { resultKey: 'result/capacity-200.png' }), true, 'usable success must release the singleton slot and convert its hold once');
    assert.deepEqual({ ...db.prepare('SELECT successes FROM free_daily_capacity WHERE utc_day_start=0').get() }, { successes: 200 });
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 0);
    assert.deepEqual({ ...db.prepare('SELECT active_free_job_id,active_provider_job_id,next_dispatch_at FROM restore_scheduler WHERE singleton_id=1').get() }, { active_free_job_id: null, active_provider_job_id: null, next_dispatch_at: 1180 });

    clock.value = 1180;
    assert.equal(await scheduler.claimFree(refused), null, '201st daily free result must remain pending rather than over-admit');
    assert.deepEqual({ ...db.prepare('SELECT state FROM generation_outbox WHERE job_id=?').get(refused) }, { state: 'pending' });
    assert.equal(db.prepare('SELECT count(*) AS n FROM generation_attempts WHERE job_id=?').get(refused).n, 0);
  } finally {
    fixture.db.close();
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test('R12 file SQLite: success persists release across reopen, rejects at 179 seconds, claims at 180 seconds, and redelivery remains one attempt', async () => {
  const fixture = makeDatabase();
  let reopened;
  try {
    const first = seedFreeJob(fixture.db, 'restart-first');
    const second = seedFreeJob(fixture.db, 'restart-second');
    fixture.db.prepare('UPDATE restore_scheduler SET waiting_free_count=2 WHERE singleton_id=1').run();
    const clock = { value: 1000 };
    const initial = schedulerFor(fixture.db, clock);
    assert.ok(await initial.claimFree(first));
    clock.value = 1010;
    assert.equal(await initial.settleFree(first, { resultKey: 'result/restart-first.png' }), true);
    fixture.db.close();

    reopened = new DatabaseSync(fixture.databasePath);
    clock.value = 1189;
    let scheduler = schedulerFor(reopened, clock);
    assert.equal(await scheduler.claimFree(second), null, 'persisted cooldown rejects 179 seconds after successful release');
    assert.equal(reopened.prepare('SELECT count(*) AS n FROM generation_attempts WHERE job_id=?').get(second).n, 0);
    clock.value = 1190;
    scheduler = schedulerFor(reopened, clock);
    assert.ok(await scheduler.claimFree(second), 'persisted cooldown admits a real claim exactly at 180 seconds');
    assert.equal(await scheduler.claimFree(second), null, 'queue redelivery after claim remains idempotent');
    assert.equal(reopened.prepare('SELECT count(*) AS n FROM generation_attempts WHERE job_id=?').get(second).n, 1);
    assert.equal(reopened.prepare('SELECT count(*) AS n FROM generation_attempts').get().n, 2);
  } finally {
    if (reopened) reopened.close();
    else fixture.db.close();
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

test('R12 file SQLite: real 100-row free backlog preserves a free service opportunity, release behavior, and irreversible budget accounting', async () => {
  const fixture = makeDatabase();
  try {
    const { db } = fixture;
    const jobs = Array.from({ length: 100 }, (_, index) => seedFreeJob(db, `backlog-${String(index).padStart(3, '0')}`));
    db.prepare('UPDATE restore_scheduler SET waiting_free_count=100 WHERE singleton_id=1').run();
    const clock = { value: 2000 };
    const scheduler = schedulerFor(db, clock);

    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE class='free' AND state='pending'").get().n, 100, 'fixture is a real 100-row durable backlog');
    assert.ok(await scheduler.claimFree(jobs[0]), 'the oldest tested free backlog entry gets a provider opportunity');
    assert.equal(await scheduler.releaseFree(jobs[0], 'failed'), true, 'confirmed failure releases its hold and singleton capacity');
    assert.deepEqual({ ...db.prepare('SELECT active_free_job_id,active_provider_job_id,waiting_free_count,next_dispatch_at FROM restore_scheduler WHERE singleton_id=1').get() }, { active_free_job_id: null, active_provider_job_id: null, waiting_free_count: 99, next_dispatch_at: 2180 });
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 0);

    clock.value = 2180;
    assert.ok(await scheduler.claimFree(jobs[1]), 'a different queued free user receives service after the durable 180-second boundary');
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE state='failed'").get().n, 1);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE state='claimed'").get().n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 1);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE class='free' AND state='pending'").get().n, 98);
    assert.deepEqual(db.prepare("SELECT scope,attempts,reserved_usd_micros FROM safety_budget_counters WHERE scope IN ('restore_total','free_global') ORDER BY scope").all().map((row) => ({ ...row })), [
      { scope: 'free_global', attempts: 2, reserved_usd_micros: 2 },
      { scope: 'restore_total', attempts: 2, reserved_usd_micros: 2 },
    ], 'release never refunds the provider-attempt or scenario-USD safety budget');
  } finally {
    fixture.db.close();
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});
