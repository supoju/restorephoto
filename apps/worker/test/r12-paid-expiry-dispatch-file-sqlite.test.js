import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const child = new URL('./r12-file-sqlite-race-child.mjs', import.meta.url).pathname;
const migrations = new URL('../migrations/', import.meta.url);

function waitFor(condition, message) {
  return new Promise((resolve, reject) => {
    // The full worker suite starts many SQLite child processes in parallel;
    // allow process startup jitter without weakening the race assertions.
    const deadline = Date.now() + 10_000;
    const check = () => {
      if (condition()) return resolve();
      if (Date.now() >= deadline) return reject(new Error(message));
      setTimeout(check, 5);
    };
    check();
  });
}

function run(args) {
  const childProcess = spawn(globalThis.process.execPath, [child, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolve) => {
    let stdout = ''; let stderr = '';
    childProcess.stdout.on('data', (chunk) => { stdout += chunk; });
    childProcess.stderr.on('data', (chunk) => { stderr += chunk; });
    childProcess.once('exit', (status, signal) => resolve({ status, signal, stdout, stderr }));
  });
}

function seed(db) {
  db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,credits_balance,created_at,updated_at)
      VALUES('buyer',1,1,10,1,1);
    INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at)
      VALUES('pack-session','buyer','pack_small','price_pack','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1);
    INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at)
      VALUES('pack-lot','pack-session','buyer',1,999999,'pi_pack',299,'usd',150,5,145,0,5,0,0,'active',1);
    INSERT INTO r12_subscriptions(subscription_id,visitor_id,customer_id,price_id,plan,catalog_version,spec_version,status,current_period_start,current_period_end,created_at,updated_at)
      VALUES('sub','buyer','customer','price_sub','sub_starter_monthly','r12_20260911','r12_pixels_v1','active',1,999999,1,1);
    INSERT INTO r12_subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining,credits_used,credits_job_reserved,catalog_version,spec_version,created_at)
      VALUES('period','invoice','sub','buyer',1,999999,375,5,370,5,'r12_20260911','r12_pixels_v1',1);
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id)
      VALUES('quote','buyer',1,'quote','r12_20260911','r12_pixels_v1','paid',1536,'raw','normalized','normalized/quote.png',1536,512,1536,512,1,10,0,'fixture',1,999999,1000,'consumed','paid-job');
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,waiting_expires_at)
      VALUES('paid-job','buyer','queued','normalized/quote.png','hd',0.5,2,0,0,'image/png',1536,512,0,'zero',0,1000,1,1,'quote','r12_20260911','r12_pixels_v1','waiting','normalized','normalized/quote.png',10,1000);
    INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,created_at,catalog_version,spec_version,attempt_no)
      VALUES('paid-job','buyer','credits',10,'reserved',0,1,'r12_20260911','r12_pixels_v1',0);
    INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version)
      VALUES('paid-job','r12_pack','pack-lot',5,'r12_20260911','r12_pixels_v1'),('paid-job','r12_subscription','period',5,'r12_20260911','r12_pixels_v1');
    INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('paid-job',0,'paid',0,1000,'pending');
  `);
}

async function withFixture(runScenario) {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-paid-ttl-race-`);
  const databasePath = `${directory}/r12.sqlite`;
  const db = new DatabaseSync(databasePath);
  try {
    for (const file of readdirSync(migrations).filter((file) => file.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
    seed(db);
    await runScenario({ directory, databasePath, db });
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
}

function assertReleased(db) {
  assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='paid-job'").get() }, { state: 'expired', phase: 'terminal' });
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-job'").get().state, 'expired');
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='paid-job'").get().status, 'released');
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='pack-lot'").get() }, { credits_remaining: 5, credits_used: 145, credits_job_reserved: 0 });
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='period'").get() }, { credits_remaining: 5, credits_used: 370, credits_job_reserved: 0 });
  assert.deepEqual({ ...db.prepare("SELECT credits_balance FROM visitors WHERE visitor_id='buyer'").get() }, { credits_balance: 10 });
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='paid-job'").get().n, 0);
}

function assertHeld(db, status = 'reserved') {
  assert.deepEqual({ ...db.prepare("SELECT status,submission_started FROM generation_reservations WHERE job_id='paid-job'").get() }, { status, submission_started: 0 });
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='pack-lot'").get() }, { credits_remaining: 5, credits_used: 145, credits_job_reserved: 5 });
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='period'").get() }, { credits_remaining: 5, credits_used: 370, credits_job_reserved: 5 });
  assert.deepEqual({ ...db.prepare("SELECT credits_balance FROM visitors WHERE visitor_id='buyer'").get() }, { credits_balance: 10 });
}

test('R12 file SQLite paid expiry wins after real dispatch read but before its commit, conserving pack and subscription allocations', async () => {
  await withFixture(async ({ directory, databasePath, db }) => {
    const dispatchReady = `${directory}/dispatch-before-commit`;
    const dispatchGate = `${directory}/allow-dispatch-commit`;
    const dispatch = run([databasePath, 'paid-job', 'dispatch-token', '999', 'paid', undefined, undefined, dispatchReady, dispatchGate].map((value) => value ?? ''));
    await waitFor(() => existsSync(dispatchReady), 'dispatch must read the pre-TTL job before its production atomic claim');
    const expiry = await run([databasePath, 'paid-job', 'expiry-token', '1000', 'expire-paid']);
    assert.equal(expiry.status, 0, expiry.stderr);
    writeFileSync(dispatchGate, 'go');
    const dispatchResult = await dispatch;
    assert.notEqual(dispatchResult.status, 0, 'the stale dispatcher must lose at its actual production claim');
    assert.match(dispatchResult.stderr, /product scheduler claim lost/);
    assertReleased(db);
  });
});

test('R12 file SQLite paid dispatch wins before a real expiry commit, preserving both allocation holds for reconciliation', async () => {
  await withFixture(async ({ directory, databasePath, db }) => {
    const expiryReady = `${directory}/expiry-before-commit`;
    const expiryGate = `${directory}/allow-expiry-commit`;
    const expiry = run([databasePath, 'paid-job', 'expiry-token', '1000', 'expire-paid', '', '', expiryReady, expiryGate]);
    await waitFor(() => existsSync(expiryReady), 'expiry must read the waiting job before its production atomic expiry');
    const dispatch = await run([databasePath, 'paid-job', 'dispatch-token', '999', 'paid']);
    assert.equal(dispatch.status, 0, dispatch.stderr);
    writeFileSync(expiryGate, 'go');
    const expiryResult = await expiry;
    assert.notEqual(expiryResult.status, 0, 'the stale expiry must lose after a durable dispatch claim');
    assert.match(expiryResult.stderr, /product paid expiry lost/);
    assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='paid-job'").get() }, { state: 'processing', phase: 'dispatching' });
    assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-job'").get().state, 'claimed');
    assertHeld(db);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='paid-job' AND state='claimed'").get().n, 1);
  });
});

for (const [label, reservationPatch, jobPatch] of [
  ['submitted', "submission_started=1,status='reserved'", "state='processing',phase='restoring'"],
  ['unknown', "submission_started=1,status='unknown'", "state='processing',phase='reconciling',error_code='GENERATION_OUTCOME_UNKNOWN'"],
]) {
  test(`R12 file SQLite paid ${label} hold is never released by the waiting-expiry worker`, async () => {
    await withFixture(async ({ databasePath, db }) => {
      db.exec(`
        UPDATE generation_reservations SET ${reservationPatch} WHERE job_id='paid-job';
        UPDATE jobs SET ${jobPatch} WHERE job_id='paid-job';
        UPDATE generation_outbox SET state='delivered' WHERE job_id='paid-job';
      `);

      const result = await run([databasePath, 'paid-job', 'expiry-token', '1000', 'expire-paid']);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /product paid expiry lost/);
      assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='paid-job'").get() },
        label === 'submitted'
          ? { state: 'processing', phase: 'restoring' }
          : { state: 'processing', phase: 'reconciling' });
      assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-job'").get().state, 'delivered');
      assert.deepEqual({ ...db.prepare("SELECT status,submission_started FROM generation_reservations WHERE job_id='paid-job'").get() }, { status: label === 'submitted' ? 'reserved' : 'unknown', submission_started: 1 });
      assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='pack-lot'").get() }, { credits_remaining: 5, credits_used: 145, credits_job_reserved: 5 });
      assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='period'").get() }, { credits_remaining: 5, credits_used: 370, credits_job_reserved: 5 });
      assert.deepEqual({ ...db.prepare("SELECT credits_balance FROM visitors WHERE visitor_id='buyer'").get() }, { credits_balance: 10 });
    });
  });
}

test('R12 file SQLite paid dispatch rejects a TTL crossed after preflight read and leaves both balances untouched', async () => {
  await withFixture(async ({ databasePath, db }) => {
    const result = await run([databasePath, 'paid-job', 'dispatch-token', '999,1000', 'paid']);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /product scheduler claim lost/);
    assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='paid-job'").get() }, { state: 'queued', phase: 'waiting' });
    assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-job'").get().state, 'pending');
    assertHeld(db);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='paid-job'").get().n, 0);
    assert.equal(db.prepare("SELECT count(*) AS n FROM safety_budget_counters").get().n, 0);
  });
});
