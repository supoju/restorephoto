import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { R12Scheduler } from '../src/queue/scheduler.js';
import { D1Repository } from '../src/store/d1.js';
import { createCloudflareRuntime } from '../src/index.js';

function bindingFor(db, { beforeStatement } = {}) {
  return {
    prepare(sql) {
      return { bind(...args) {
        return {
          sql, args,
          first: async () => db.prepare(sql).get(...args) ?? null,
          all: async () => ({ results: db.prepare(sql).all(...args) }),
          run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
        };
      } };
    },
    async batch(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = [];
        for (const [index, statement] of statements.entries()) {
          beforeStatement?.({ db, index, statement });
          results.push({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } });
        }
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
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((file) => file.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  }
}

function leaseRepository() {
  const attempts = new Map([
    ['a', { job_id: 'job_a', dispatch_token: 'token_a', state: 'claimed', claim_lease_expires_at: 10 }],
    ['b', { job_id: 'job_b', dispatch_token: 'token_b', state: 'claimed', claim_lease_expires_at: 99 }],
  ]);
  const jobs = new Map([
    ['job_a', { state: 'processing', phase: 'dispatching' }],
    ['job_b', { state: 'processing', phase: 'dispatching' }],
  ]);
  return {
    attempts,
    jobs,
    async rows(_sql, now, limit) {
      return [...attempts.values()]
        .filter((a) => a.state === 'claimed' && a.claim_lease_expires_at <= now && jobs.get(a.job_id)?.state === 'processing')
        .slice(0, limit);
    },
    statement(sql, ...args) { return { sql, args }; },
    async atomic(statements) {
      assert.equal(statements.length, 2);
      const attempt = [...attempts.values()].find((a) => a.dispatch_token === statements[0].args[2]);
      assert.ok(attempt);
      attempt.state = 'unknown';
      attempt.terminal_observed_at = statements[0].args[0];
      const job = jobs.get(attempt.job_id);
      if (job.state === 'processing' && ['dispatching', 'restoring', 'reconciling'].includes(job.phase)) job.phase = 'reconciling';
    },
  };
}

test('R12 lease expiry quarantines only expired claims and never releases the active slot', async () => {
  let now = 10;
  const repository = leaseRepository();
  const scheduler = new R12Scheduler(repository, { now: () => now });
  assert.deepEqual(await scheduler.recoverExpiredClaims({ limit: 100 }), { scanned: 1, recovered: 1 });
  assert.equal(repository.attempts.get('a').state, 'unknown');
  assert.equal(repository.jobs.get('job_a').phase, 'reconciling');
  assert.equal(repository.attempts.get('b').state, 'claimed');
  now = 100;
  assert.deepEqual(await scheduler.recoverExpiredClaims({ limit: 100 }), { scanned: 1, recovered: 1 });
  assert.equal(repository.jobs.get('job_b').phase, 'reconciling');
});

test('R12 scheduler fails closed for an expired paid outbox when the repository lacks the atomic R12 expiry primitive', async () => {
  let statementCalls = 0;
  const repository = {
    async rows() { return [{ job_id:'paid_wait', attempt_no:0, class:'paid' }]; },
    statement() { statementCalls += 1; throw new Error('generic expiry must not mutate paid reservations'); },
    async atomic() { throw new Error('must not run'); },
  };
  const scheduler = new R12Scheduler(repository, { now: () => 1000 });
  assert.deepEqual(await scheduler.expirePendingOutbox(), { scanned:1, expired:0 });
  assert.equal(statementCalls, 0);
});

test('R12 scheduler does not report a free outbox expired when a concurrent terminal writer wins its fallback atomic batch', async () => {
  const repository = {
    async rows() { return [{ job_id:'free_wait', attempt_no:0, class:'free' }]; },
    statement(sql, ...args) { return { sql, args }; },
    // Simulate a cancellation/retention tombstone that wins after the scheduler
    // list read but before its fallback batch. No scheduler counter may be
    // reported as changed when both guarded writes lose their predicates.
    async atomic() { return [{ meta: { changes: 0 } }, { meta: { changes: 0 } }]; },
  };
  const scheduler = new R12Scheduler(repository, { now: () => 1000 });
  assert.deepEqual(await scheduler.expirePendingOutbox(), { scanned:1, expired:0 });
});

test('R12 scheduler fallback does not decrement real SQLite free capacity after its waiting predicates are lost', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE jobs(job_id TEXT PRIMARY KEY,state TEXT NOT NULL,phase TEXT NOT NULL,error_code TEXT,updated_at INTEGER NOT NULL);
    CREATE TABLE generation_outbox(job_id TEXT PRIMARY KEY,attempt_no INTEGER NOT NULL,class TEXT NOT NULL,state TEXT NOT NULL,expires_at INTEGER NOT NULL);
    CREATE TABLE restore_scheduler(singleton_id INTEGER PRIMARY KEY,waiting_free_count INTEGER NOT NULL,revision INTEGER NOT NULL);
    INSERT INTO jobs VALUES('free_wait','queued','waiting',NULL,0);
    INSERT INTO generation_outbox VALUES('free_wait',0,'free','pending',999);
    INSERT INTO restore_scheduler VALUES(1,1,0);
  `);
  let terminalWinnerCommitted = false;
  const repository = {
    async rows() { return [{ job_id:'free_wait', attempt_no:0, class:'free' }]; },
    statement(sql, ...args) { return { sql, args }; },
    async atomic(statements) {
      // This is a real SQLite representation of the stale scheduler scan: a
      // terminal writer commits after the scan and before its fallback batch.
      if (!terminalWinnerCommitted) {
        terminalWinnerCommitted = true;
        db.exec("UPDATE generation_outbox SET state='expired' WHERE job_id='free_wait'; UPDATE jobs SET state='expired',phase='terminal' WHERE job_id='free_wait';");
      }
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(({ sql, args }) => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }));
        db.exec('COMMIT');
        return results;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
  try {
    const scheduler = new R12Scheduler(repository, { now: () => 1000 });
    assert.deepEqual(await scheduler.expirePendingOutbox(), { scanned:1, expired:0 });
    assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='free_wait'").get() }, { state:'expired', phase:'terminal' });
    assert.equal(db.prepare('SELECT waiting_free_count FROM restore_scheduler WHERE singleton_id=1').get().waiting_free_count, 1);
  } finally { db.close(); }
});

test('R12 scheduler fallback rolls back real SQLite mutations when a later guarded write loses after its counter decrement', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-fallback-guard-`);
  const databasePath = `${directory}/r12.sqlite`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db);
    let invalidated = false;
    const repository = new D1Repository(bindingFor(db, {
      beforeStatement({ db: transactionDb, index, statement }) {
        // EntitlementLedger.atomic interleaves an assertion after every write.
        // Invalidate the outbox predicate after the guarded counter decrement.
        if (!invalidated && index === 2 && statement.sql.includes('generation_outbox')) {
          invalidated = true;
          transactionDb.exec("UPDATE generation_outbox SET state='canceled' WHERE job_id='free_wait'");
        }
      },
    }), { now: () => 1000, randomUUID: () => 'fallback-guard' });
    await repository.ensureVisitor('fallback-owner');
    await repository.saveJob({ job_id: 'free_wait', visitor_id: 'fallback-owner', state: 'queued', input_object_key: 'normalized/free_wait.png', input_mime: 'image/png', input_width: 512, input_height: 512, retention_deadline_at: 999999 });
    db.exec(`
      UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0 WHERE job_id='free_wait';
      INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('free_wait',0,'free',0,999,'pending');
      UPDATE restore_scheduler SET waiting_free_count=1,revision=0 WHERE singleton_id=1;
    `);
    // Deliberately exercise the generic fallback rather than the R12 primitive.
    repository.expireR12WaitingOutboxJob = undefined;
    const scheduler = new R12Scheduler(repository, { now: () => 1000 });

    assert.deepEqual(await scheduler.expirePendingOutbox(), { scanned: 1, expired: 0 });
    assert.equal(invalidated, true);
    assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='free_wait'").get() }, { state: 'queued', phase: 'waiting' });
    assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='free_wait'").get().state, 'pending');
    assert.deepEqual({ ...db.prepare('SELECT waiting_free_count,revision FROM restore_scheduler WHERE singleton_id=1').get() }, { waiting_free_count: 1, revision: 0 });
    assert.equal(db.prepare("SELECT count(*) AS count FROM generation_attempts WHERE job_id='free_wait'").get().count, 0);
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('R12 scheduled expiry still scans durable waiting outbox rows when dispatch budgets are unavailable', async () => {
  const queries = [];
  const repository = {
    async listDueRetentionJobs() { return []; },
    async rows(sql) { queries.push(sql); return []; },
  };
  const runtime = createCloudflareRuntime({
    fpr_input: { async delete() {} },
    fpr_output: { async delete() {} },
  }, { repository, now: () => 1_000_000 });
  const work = [];
  await runtime.scheduled({}, {}, { waitUntil(promise) { work.push(promise); return promise; } });
  await Promise.all(work);
  assert.ok(queries.some((sql) => sql.includes('generation_outbox') && sql.includes("o.state='pending'")),
    'expiry cleanup must not depend on a budget that only gates new external dispatches');
});

test('R12 queue keeps durable claim recovery active when budget configuration is invalid', async () => {
  let dispatchReads = 0;
  let unknownMarked = 0;
  const repository = {
    async getJob() {
      return {
        job_id: 'job_claimed_without_budget', visitor_id: 'visitor_a', cost_credits: 0,
        state: 'processing', phase: 'dispatching', provider_request_id: null,
      };
    },
    async first() {
      dispatchReads += 1;
      return { state: 'claimed', dispatch_token: 'token_a' };
    },
    statement(sql, ...args) { return { sql, args }; },
    async atomic() { unknownMarked += 1; },
  };
  const runtime = createCloudflareRuntime({}, { repository, now: () => 1000 });
  let acked = 0;
  await runtime.queue({ messages: [{ body: { job_id: 'job_claimed_without_budget', visitor_id: 'visitor_a' }, ack() { acked += 1; } }] });
  assert.equal(dispatchReads, 1, 'invalid budget must not downgrade a durable R12 delivery to legacy handling');
  assert.equal(acked, 1);
});
