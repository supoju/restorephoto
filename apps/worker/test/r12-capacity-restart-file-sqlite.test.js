import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { D1Repository } from '../src/store/d1.js';
import { R12Scheduler } from '../src/queue/scheduler.js';

const child = new URL('./r12-file-sqlite-race-child.mjs', import.meta.url).pathname;
const migrations = new URL('../migrations/', import.meta.url);
const budget = {
  policyVersion: 'r12_file_capacity_restart', freeReserveUsdMicros: 1,
  maxFreeAttemptsPerUtcDay: 300, maxFreeAttemptsPerPrincipalWindow: 2,
  principalWindowSeconds: 3600, maxReservedUsdMicrosTotal: 1000,
  maxReservedUsdMicrosPerUtcDay: 1000,
};

function bindingFor(db) {
  return {
    prepare(sql) { return { bind(...args) { return {
      sql, args,
      first: async () => db.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    }; } }; },
    async batch(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } }));
        db.exec('COMMIT');
        return results;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
}

function migrate(db) {
  for (const file of readdirSync(migrations).filter((file) => file.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
}

function seed(db) {
  db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at)
      VALUES('owner-a',1,1,1,1),('owner-b',1,1,1,1);
    INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at)
      VALUES('identity-a','owner-a','google','subject-a',1,1,1),('identity-b','owner-b','google','subject-b',1,1,1);
    INSERT INTO free_principals(principal_id,kind,google_identity_id)
      VALUES('principal-a','google','identity-a'),('principal-b','google','identity-b');
    INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(0,199);
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES
      ('quote-a','owner-a',1,'request-a','r12_20260911','r12_pixels_v1','free',512,'raw-a','hash-a','normalized/a.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','job-a'),
      ('quote-b','owner-b',1,'request-b','r12_20260911','r12_pixels_v1','free',512,'raw-b','hash-b','normalized/b.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','job-b');
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at) VALUES
      ('job-a','owner-a','queued','normalized/a.png','sd',0.5,2,0,0,'image/png',512,512,0,'zero',0,999999,1,1,'quote-a','r12_20260911','r12_pixels_v1','waiting','hash-a','normalized/a.png',0,'principal-a',999999),
      ('job-b','owner-b','queued','normalized/b.png','sd',0.5,2,0,0,'image/png',512,512,0,'zero',0,999999,1,1,'quote-b','r12_20260911','r12_pixels_v1','waiting','hash-b','normalized/b.png',0,'principal-b',999999);
    INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state)
      VALUES('job-a',0,'free',0,999999,'pending'),('job-b',0,'free',0,999999,'pending');
    UPDATE restore_scheduler SET waiting_free_count=2 WHERE singleton_id=1;
  `);
}

function run(args) {
  const process = spawn(globalThis.process.execPath, [child, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolve) => {
    let stdout = ''; let stderr = '';
    process.stdout.on('data', (chunk) => { stdout += chunk; });
    process.stderr.on('data', (chunk) => { stderr += chunk; });
    process.once('exit', (status, signal) => resolve({ status, signal, stdout, stderr }));
  });
}

async function waitFor(condition, message) {
  const deadline = Date.now() + 10_000;
  while (!condition()) {
    if (Date.now() >= deadline) throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

test('R12 file SQLite admits exactly the 200th unresolved free success and preserves its singleton across close/reopen and the 90-second restart boundary', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-capacity-restart-`);
  const databasePath = `${directory}/r12.sqlite`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db); seed(db);
    const readyA = `${directory}/ready-a`; const readyB = `${directory}/ready-b`; const gate = `${directory}/go`;
    const a = run([databasePath, 'job-a', 'token-a', '1000', 'free', readyA, gate]);
    const b = run([databasePath, 'job-b', 'token-b', '1000', 'free', readyB, gate]);
    await waitFor(() => existsSync(readyA) && existsSync(readyB), 'both independent capacity contenders must reach the barrier');
    writeFileSync(gate, 'go');
    const results = await Promise.all([a, b]);
    assert.equal(results.filter((result) => result.status === 0).length, 1, 'exactly one contender may occupy the global free-provider slot while creating the final daily hold');
    const loser = results.find((result) => result.status !== 0);
    assert.match(loser.stderr, /product scheduler claim lost/);
    assert.equal(db.prepare('SELECT successes FROM free_daily_capacity WHERE utc_day_start=0').get().successes, 199, 'an unresolved hold is not yet a settled success');
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 1, '199 settled plus one hold is the exact 200 capacity boundary');
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE state='claimed'").get().n, 1);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE state='pending'").get().n, 1);
    db.close();
    db = new DatabaseSync(databasePath);
    let now = 1060;
    const restarted = new D1Repository(bindingFor(db), { now: () => now, randomUUID: () => 'restart-token' });
    const scheduler = new R12Scheduler(restarted, { now: () => now, randomUUID: () => 'restart-token', budget });
    assert.deepEqual(await scheduler.recoverExpiredClaims(), { scanned: 1, recovered: 1 }, 'a restart quarantines an expired claim rather than releasing provider capacity');
    const active = db.prepare('SELECT active_free_job_id,active_provider_job_id,next_dispatch_at FROM restore_scheduler WHERE singleton_id=1').get();
    assert.ok(['job-a', 'job-b'].includes(active.active_free_job_id));
    assert.equal(active.active_provider_job_id, active.active_free_job_id);
    assert.equal(active.next_dispatch_at, 1090);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE state='unknown'").get().n, 1);
    now = 1090;
    const remaining = db.prepare("SELECT job_id FROM generation_outbox WHERE state='pending'").get().job_id;
    assert.equal(await scheduler.claimFree(remaining), null, 'the 90-second boundary cannot release a crashed/ambiguous provider slot');
    const afterCadenceBoundary = db.prepare('SELECT active_free_job_id,active_provider_job_id,next_dispatch_at FROM restore_scheduler WHERE singleton_id=1').get();
    assert.deepEqual({ ...afterCadenceBoundary }, { ...active }, 'the cadence boundary must not clear the quarantined provider slot');
    assert.equal(db.prepare('SELECT job_id FROM generation_outbox WHERE state=\'pending\'').get().job_id, remaining, 'the blocked contender remains pending for reconciliation, not silently consumed');
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts").get().n, 1, 'restart/redelivery must not mint a second durable attempt');
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 1, 'the unresolved daily hold remains conserved for reconciliation');
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
