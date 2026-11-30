import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { D1Repository } from '../src/store/d1.js';
import { R12Scheduler } from '../src/queue/scheduler.js';
import { processQueueMessage } from '../src/queue/consumer.js';

const freeBudget = {
  policyVersion: 'r12_mixed_backlog_free', freeReserveUsdMicros: 1,
  maxFreeAttemptsPerUtcDay: 500, maxFreeAttemptsPerPrincipalWindow: 2,
  principalWindowSeconds: 3600, maxReservedUsdMicrosTotal: 1000,
  maxReservedUsdMicrosPerUtcDay: 1000,
};
const paidBudget = { policyVersion: 'r12_mixed_backlog_paid', reserveUsdMicros: 1, maxReservedUsdMicrosTotal: 1000, maxAttempts: 500 };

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
      try { const results = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } })); db.exec('COMMIT'); return results; }
      catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
}
function migrate(db) {
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((file) => file.endsWith('.sql')).sort()) {
    let sql = readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8');
    // Keep atomic() assertions active while removing only the schema's duplicate
    // paid-burst defence. The test must prove the scheduler predicate blocks the
    // fifth paid dispatch on its own; otherwise a <400 source mutation is masked.
    if (file === '0011_r12_versioned_processing.sql') sql = sql.replace('paid_burst BETWEEN 0 AND 4', 'paid_burst BETWEEN 0 AND 400');
    db.exec(sql);
  }
}
function makeDatabase() {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-mixed-backlog-`);
  const databasePath = `${directory}/r12.sqlite`;
  const db = new DatabaseSync(databasePath);
  migrate(db);
  return { directory, db };
}

function seedFreeJob(db) {
  db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at) VALUES('free-owner',1,1,1,1);
    INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('free-identity','free-owner','google','free-subject',1,1,1);
    INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('free-principal','google','free-identity');
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id)
      VALUES('free-quote','free-owner',1,'free-request','r12_20260911','r12_pixels_v1','free',512,'free-raw','free-hash','normalized/free.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','free-job');
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at)
      VALUES('free-job','free-owner','queued','normalized/free.png','sd',0.5,2,0,0,'image/png',512,512,0,'zero',0,999999,1,1,'free-quote','r12_20260911','r12_pixels_v1','waiting','free-hash','normalized/free.png',0,'free-principal',999999);
    INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('free-job',0,'free',0,999999,'pending');
  `);
}
function seedPaidJob(db, index) {
  const visitor = `paid-owner-${index}`; const quote = `paid-quote-${index}`; const job = `paid-job-${index}`; const session = `paid-session-${index}`; const lot = `paid-lot-${index}`;
  db.prepare('INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance) VALUES(?,?,?,?,?,?)').run(visitor, 1, 1, 1, 1, 5);
  db.prepare('INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(session, visitor, 'pack_small', `price-${index}`, 'payment', 'r12_20260911', 'r12_pixels_v1', 299, 5, 'usd', 1);
  db.prepare('INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(lot, session, visitor, 1, 999999, `pi-${index}`, 299, 'usd', 5, 5, 0, 0, 5, 0, 0, 'active', 1);
  db.prepare('INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(quote, visitor, 1, `request-${index}`, 'r12_20260911', 'r12_pixels_v1', 'paid', 1024, `raw-${index}`, `hash-${index}`, `normalized/${index}.png`, 1024, 512, 1024, 512, 1, 5, 0, 'fixture', 1, 999999, 999999, 'consumed', job);
  db.prepare('INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,waiting_expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(job, visitor, 'queued', `normalized/${index}.png`, 'sd', 0.5, 2, 0, 0, 'image/png', 1024, 512, 0, 'zero', 0, 999999, 1, 1, quote, 'r12_20260911', 'r12_pixels_v1', 'waiting', `hash-${index}`, `normalized/${index}.png`, 5, 999999);
  db.prepare("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,created_at,catalog_version,spec_version,attempt_no) VALUES(?,?, 'credits',5,'reserved',0,?,'r12_20260911','r12_pixels_v1',0)").run(job, visitor, 1);
  db.prepare("INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES(?,'r12_pack',?,5,'r12_20260911','r12_pixels_v1')").run(job, lot);
  db.prepare("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES(?,0,'paid',0,999999,'pending')").run(job);
  return { job, visitor };
}

test('R12 mixed 100-row durable backlog: every recovered wakeup reaches a consumer, terminalizes, and preserves per-job accounting', async () => {
  const fixture = makeDatabase();
  try {
    const paid = Array.from({ length: 99 }, (_, index) => seedPaidJob(fixture.db, String(index).padStart(3, '0')));
    seedFreeJob(fixture.db);
    fixture.db.prepare('UPDATE restore_scheduler SET waiting_free_count=1 WHERE singleton_id=1').run();
    const clock = { value: 3000 };
    const repository = new D1Repository(bindingFor(fixture.db), { now: () => clock.value, randomUUID: () => crypto.randomUUID() });
    const scheduler = new R12Scheduler(repository, { now: () => clock.value, randomUUID: () => crypto.randomUUID(), budget: freeBudget, paidBudget });
    const wakeups = [];
    assert.deepEqual(await scheduler.recoverOutbox({ enqueue: async (message) => wakeups.push(message), limit: 100 }), { scanned: 100, enqueued: 100, unavailable: false });
    assert.equal(wakeups.length, 100);
    assert.deepEqual(fixture.db.prepare("SELECT class,count(*) AS count FROM generation_outbox WHERE state='pending' GROUP BY class ORDER BY class").all().map((row) => ({ ...row })), [{ class: 'free', count: 1 }, { class: 'paid', count: 99 }]);

    const submits = [];
    const consumedWakeups = [];
    const env = {
      REPOSITORY: repository, R12_SCHEDULER: scheduler,
      GENERATION_POLICY: { maxGlobalSubmits: 500, maxVisitorSubmits: 2, windowSeconds: 3600, maxInputPixels: 16_777_216 },
      INPUT_BUCKET: { get: async () => ({ arrayBuffer: async () => new Uint8Array([1]).buffer }) },
      MODERATION: { check: async () => ({ flagged: false }) },
      PROVIDER: {
        submit: async ({ job }) => { submits.push(job.job_id); return { request_id: `request-${submits.length}`, state: 'queued' }; },
        status: async () => ({ state: 'failed', raw_status: 'failed' }), result: async () => { throw new Error('failed jobs have no result'); },
      },
    };
    const wakeupFor = (jobId) => {
      const wakeup = wakeups.find((entry) => entry.job_id === jobId);
      assert.ok(wakeup, `recoverOutbox must emit a durable wakeup for ${jobId}`);
      return wakeup;
    };
    const consumeWakeup = (wakeup) => {
      consumedWakeups.push(wakeup.job_id);
      return processQueueMessage({ body: wakeup, ack() {} }, env);
    };

    for (const [index, entry] of paid.slice(0, 4).entries()) {
      assert.equal((await consumeWakeup(wakeupFor(entry.job))).state, 'failed');
      assert.equal(fixture.db.prepare('SELECT paid_burst FROM restore_scheduler WHERE singleton_id=1').get().paid_burst, index + 1);
    }
    const fifthPaid = paid[4];
    assert.deepEqual(await consumeWakeup(wakeupFor(fifthPaid.job)), { duplicate: true, state: 'waiting' }, 'the fifth paid wakeup must not bypass the free-fairness gate');
    assert.deepEqual(submits, paid.slice(0, 4).map((entry) => entry.job), 'the rejected fifth paid wakeup must not create a provider submission');
    assert.equal(fixture.db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(fifthPaid.job).state, 'pending');

    assert.equal((await consumeWakeup(wakeupFor('free-job'))).state, 'failed', 'an eligible free wakeup must receive a real provider attempt after four paid dispatches');
    assert.deepEqual(submits, [...paid.slice(0, 4).map((entry) => entry.job), 'free-job']);
    assert.equal(fixture.db.prepare('SELECT paid_burst FROM restore_scheduler WHERE singleton_id=1').get().paid_burst, 0);

    assert.equal((await consumeWakeup(wakeupFor(fifthPaid.job))).state, 'failed', 'paid dispatch resumes after the eligible free job terminalizes');
    for (const entry of paid.slice(5)) {
      assert.equal((await consumeWakeup(wakeupFor(entry.job))).state, 'failed', `${entry.job} must reach the real consumer after recovery`);
    }

    assert.equal(submits.length, 100, 'all 100 durable wakeups must result in exactly one provider attempt');
    assert.equal(new Set(submits).size, 100, 'no recovered wakeup may be dropped or submitted twice');
    assert.deepEqual(new Set(submits), new Set([...paid.map((entry) => entry.job), 'free-job']));
    assert.equal(consumedWakeups.length, 101, 'the fairness-rejected fifth paid wakeup is retried once; every other durable wakeup is consumed once');
    assert.equal(new Set(consumedWakeups).size, 100, 'the recorded consumer set must cover all recovered jobs');

    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_attempts").get().count, 100, 'each admitted dispatch creates exactly one durable attempt');
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_attempts WHERE state='failed'").get().count, 1, 'the free terminal attempt remains auditable');
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_outbox WHERE state='pending'").get().count, 0, 'no recovered outbox row remains pending');
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_outbox WHERE state='delivered'").get().count, 100);
    assert.deepEqual(fixture.db.prepare("SELECT scope,attempts,reserved_usd_micros FROM safety_budget_counters WHERE scope='restore_total'").all().map((row) => ({ ...row })), [{ scope: 'restore_total', attempts: 100, reserved_usd_micros: 100 }]);
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM jobs WHERE state='failed' AND phase='terminal'").get().count, 100);
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_reservations WHERE status='released'").get().count, 99, 'every paid reservation is released after the verified terminal failure');
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM r12_pack_credit_lots WHERE credits_remaining=5 AND credits_job_reserved=0 AND credits_used=0").get().count, 99, 'every paid lot returns its five reserved credits without settlement');
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM free_success_holds").get().count, 0, 'the failed free job releases only its success hold');
    const schedulerRow = fixture.db.prepare("SELECT active_provider_job_id,active_free_job_id FROM restore_scheduler WHERE singleton_id=1").get();
    assert.equal(schedulerRow.active_provider_job_id, null);
    assert.equal(schedulerRow.active_free_job_id, null);
  } finally { fixture.db.close(); rmSync(fixture.directory, { recursive: true, force: true }); }
});

test('R12 competing paid consumers preserve one provider slot and release each failed reservation exactly once', async () => {
  const fixture = makeDatabase();
  try {
    const first = seedPaidJob(fixture.db, 'consumer-a');
    const second = seedPaidJob(fixture.db, 'consumer-b');
    const clock = { value: 3000 };
    const repository = new D1Repository(bindingFor(fixture.db), { now: () => clock.value, randomUUID: () => crypto.randomUUID() });
    const scheduler = new R12Scheduler(repository, { now: () => clock.value, randomUUID: () => crypto.randomUUID(), paidBudget });
    let releaseSubmit;
    const submitStarted = new Promise((resolve) => { releaseSubmit = resolve; });
    const submissions = [];
    const env = {
      REPOSITORY: repository, R12_SCHEDULER: scheduler,
      GENERATION_POLICY: { maxGlobalSubmits: 500, maxVisitorSubmits: 2, windowSeconds: 3600, maxInputPixels: 16_777_216 },
      INPUT_BUCKET: { get: async () => ({ arrayBuffer: async () => new Uint8Array([1]).buffer }) },
      MODERATION: { check: async () => ({ flagged: false }) },
      PROVIDER: {
        submit: async ({ job }) => { submissions.push(job.job_id); if (job.job_id === first.job) await submitStarted; return { request_id: `request-${job.job_id}`, state: 'queued' }; },
        status: async () => ({ state: 'failed', raw_status: 'failed' }), result: async () => { throw new Error('failed jobs have no result'); },
      },
    };
    const message = (entry) => ({ body: { job_id: entry.job, visitor_id: entry.visitor }, ack() {} });

    const firstConsumer = processQueueMessage(message(first), env);
    while (submissions.length === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    assert.deepEqual(await processQueueMessage(message(second), env), { duplicate: true, state: 'waiting' }, 'a real second consumer must lose the singleton before it can submit');
    assert.deepEqual(submissions, [first.job]);
    releaseSubmit();
    assert.equal((await firstConsumer).state, 'failed');
    assert.equal((await processQueueMessage(message(second), env)).state, 'failed');
    assert.deepEqual(new Set(submissions), new Set([first.job, second.job]));
    assert.equal(submissions.length, 2, 'each consumer submits once despite contention and retry');
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_attempts").get().count, 2);
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM generation_reservations WHERE status='released'").get().count, 2);
    assert.equal(fixture.db.prepare("SELECT count(*) AS count FROM r12_pack_credit_lots WHERE credits_remaining=5 AND credits_job_reserved=0 AND credits_used=0").get().count, 2, 'both failed consumers roll their exact holds back once');
    assert.deepEqual({ ...fixture.db.prepare('SELECT active_provider_job_id,active_free_job_id FROM restore_scheduler WHERE singleton_id=1').get() }, { active_provider_job_id: null, active_free_job_id: null });
  } finally { fixture.db.close(); rmSync(fixture.directory, { recursive: true, force: true }); }
});

// Execute the real mixed-backlog scenario against an isolated source tree with
// only the scheduler predicate weakened. The migration's CHECK constraint must
// not mask a paid_burst source mutation.
if (!process.env.R12_FAIRNESS_MUTATION_CHILD) test('R12 mixed durable backlog rejects a source-only paid_burst<400 fairness mutation', () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-fairness-mutation-`);
  try {
    cpSync(new URL('../src/', import.meta.url), `${directory}/src`, { recursive: true });
    cpSync(new URL('../node_modules/pngjs/', import.meta.url), `${directory}/node_modules/pngjs`, { recursive: true });
    cpSync(new URL('../migrations/', import.meta.url), `${directory}/migrations`, { recursive: true });
    mkdirSync(`${directory}/test`);
    writeFileSync(`${directory}/test/mixed.test.mjs`, readFileSync(new URL(import.meta.url), 'utf8'));
    const schedulerPath = `${directory}/src/queue/scheduler.js`;
    const scheduler = readFileSync(schedulerPath, 'utf8');
    assert.ok(scheduler.includes('paid_burst<4'), 'fixture must begin with the contractual source predicate');
    writeFileSync(schedulerPath, scheduler.replace('paid_burst<4', 'paid_burst<400'));
    const childEnv = { ...process.env, R12_FAIRNESS_MUTATION_CHILD: '1' };
    delete childEnv.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, ['--test', `${directory}/test/mixed.test.mjs`], {
      encoding: 'utf8', env: childEnv, timeout: 30_000,
    });
    assert.notEqual(result.status, 0, `weakened fairness predicate unexpectedly passed:\n${result.stdout}\n${result.stderr}`);
    assert.match(`${result.stdout}\n${result.stderr}`, /fifth paid wakeup must not bypass the free-fairness gate/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
