import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { deflateSync } from 'node:zlib';
import { D1Repository } from '../src/store/d1.js';
import { createApp } from '../src/index.js';

function crc32(bytes) { let crc = 0xffffffff; for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); } return (crc ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const output = new Uint8Array(12 + data.length); new DataView(output.buffer).setUint32(0, data.length); output.set(new TextEncoder().encode(type), 4); output.set(data, 8); new DataView(output.buffer).setUint32(8 + data.length, crc32(output.subarray(4, 8 + data.length))); return output; }
function png(width, height) { const header = new Uint8Array(13); new DataView(header.buffer).setUint32(0, width); new DataView(header.buffer).setUint32(4, height); header.set([8, 6, 0, 0, 0], 8); const scanlines = new Uint8Array(height * (1 + width * 4)); const chunks = [new Uint8Array([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('IDAT', deflateSync(scanlines)), chunk('IEND', new Uint8Array())]; const output = new Uint8Array(chunks.reduce((total, value) => total + value.length, 0)); let offset = 0; for (const value of chunks) { output.set(value, offset); offset += value.length; } return output; }

function bindingFor(db) {
  return {
    prepare(sql) { return { bind(...args) { return { sql, args, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }; } }; },
    async batch(statements) { db.exec('BEGIN IMMEDIATE'); try { const results = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } })); db.exec('COMMIT'); return results; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  };
}

function snapshot(db, jobId) {
  const pack = db.prepare("SELECT credits_remaining AS remaining,credits_used AS used,credits_job_reserved AS job_reserved FROM r12_pack_credit_lots WHERE lot_id='pack'").get();
  const subscription = db.prepare("SELECT credits_remaining AS remaining,credits_used AS used,credits_job_reserved AS job_reserved FROM r12_subscription_credit_periods WHERE period_id='period'").get();
  const visitor = db.prepare("SELECT credits_balance AS remaining FROM visitors WHERE visitor_id='buyer'").get();
  const reservation = db.prepare('SELECT status,submission_started FROM generation_reservations WHERE job_id=?').get(jobId);
  return { pack: { ...pack }, subscription: { ...subscription }, visitor: { ...visitor }, reservation: reservation && { ...reservation } };
}

async function prepareAndConfirm({ app, db, confirmKey = 'r12-allocation-confirm-0001' }) {
  // Paid prepare reads the exact-version quota before normalizing. The HTTP
  // confirmation below (not this seed) owns the reservation/allocation write.
  db.exec(`
    INSERT OR IGNORE INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('session','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1);
    INSERT OR IGNORE INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('pack','session','buyer',1,999999,'pi',299,'usd',150,5,145,0,0,0,0,'active',1);
    INSERT OR IGNORE INTO r12_subscriptions(subscription_id,visitor_id,customer_id,price_id,plan,catalog_version,spec_version,status,current_period_start,current_period_end,created_at,updated_at) VALUES('sub','buyer','customer','price','sub_starter_monthly','r12_20260911','r12_pixels_v1','active',1,999999,1,1);
    INSERT OR IGNORE INTO r12_subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining,credits_used,credits_job_reserved,catalog_version,spec_version,created_at) VALUES('period','invoice','sub','buyer',1,999999,375,5,370,0,'r12_20260911','r12_pixels_v1',1);
    UPDATE visitors SET credits_balance=10 WHERE visitor_id='buyer';
  `);
  const form = new FormData();
  form.set('file', new Blob([png(1536, 512)], { type: 'image/png' }), 'paid.png');
  form.set('consent', 'true'); form.set('mode', 'paid'); form.set('entitlement_version', 'r12_20260911'); form.set('target_long_side', '1536'); form.set('resize_consent', 'false');
  const prepared = await app.fetch(new Request('https://local.test/api/uploads/prepare', { method: 'POST', headers: { cookie: '__Host-fpr_session=buyer', 'Idempotency-Key': `r12-allocation-prepare-${confirmKey}` }, body: form }));
  assert.equal(prepared.status, 201, await prepared.clone().text());
  const quote = await prepared.json(); assert.equal(quote.cost_credits, 10);
  const confirmed = await app.fetch(new Request('https://local.test/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=buyer', 'Idempotency-Key': confirmKey, 'content-type': 'application/json' }, body: JSON.stringify({ quote_id: quote.quote_id, quote_version: 1, confirm: true }) }));
  assert.equal(confirmed.status, 202, await confirmed.clone().text());
  return (await confirmed.json()).job_id;
}

test('R12 file SQLite HTTP prepare/confirm conserves split paid allocations across TTL, submitted/unknown holds, duplicate expiry, and release', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-paid-allocation-ttl-`); const databasePath = `${directory}/r12.sqlite`; const db = new DatabaseSync(databasePath); let now = 1000;
  try {
    for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((file) => file.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
    const repo = new D1Repository(bindingFor(db), { now: () => now, randomUUID: () => 'allocation-job' });
    await repo.ensureVisitor('buyer');
    const images = { info: async (stream) => { const bytes = new Uint8Array(await new Response(stream).arrayBuffer()); return { width: new DataView(bytes.buffer, bytes.byteOffset).getUint32(16), height: new DataView(bytes.buffer, bytes.byteOffset).getUint32(20) }; }, input: () => ({ transform: ({ width, height }) => ({ output: () => ({ response: async () => new Response(png(width, height)) }) }) }) };
    const app = createApp({ store: repo, images, assets: { putNormalized: async (id) => `normalized/${id}.png`, deleteObject: async () => {} }, queue: { send: async () => {} }, now: () => now * 1000 });

    const jobId = await prepareAndConfirm({ app, db });
    const reserved = snapshot(db, jobId);
    assert.deepEqual(reserved, { pack: { remaining: 5, used: 145, job_reserved: 5 }, subscription: { remaining: 5, used: 370, job_reserved: 5 }, visitor: { remaining: 10 }, reservation: { status: 'reserved', submission_started: 0 } });
    assert.deepEqual(db.prepare('SELECT source,lot_id,credits FROM generation_allocations WHERE job_id=? ORDER BY source').all(jobId).map((row) => ({ ...row })), [
      { source: 'r12_pack', lot_id: 'pack', credits: 5 }, { source: 'r12_subscription', lot_id: 'period', credits: 5 },
    ]);
    const replay = await app.fetch(new Request('https://local.test/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=buyer', 'Idempotency-Key': 'r12-allocation-confirm-0001', 'content-type': 'application/json' }, body: JSON.stringify({ quote_id: db.prepare('SELECT quote_id FROM jobs WHERE job_id=?').get(jobId).quote_id, quote_version: 1, confirm: true }) }));
    assert.equal(replay.status, 202); assert.equal((await replay.json()).job_id, jobId, 'duplicate confirm replays instead of reserving again');
    assert.deepEqual(snapshot(db, jobId), reserved);

    now = 87400;
    assert.equal(await repo.expireR12WaitingOutboxJob(jobId, 0, now), true);
    assert.equal(await repo.expireR12WaitingOutboxJob(jobId, 0, now), false, 'duplicate expiry cannot release either allocation twice');
    assert.deepEqual(snapshot(db, jobId), { pack: { remaining: 5, used: 145, job_reserved: 0 }, subscription: { remaining: 5, used: 370, job_reserved: 0 }, visitor: { remaining: 10 }, reservation: { status: 'released', submission_started: 0 } });
    assert.deepEqual({ ...db.prepare('SELECT state,phase FROM jobs WHERE job_id=?').get(jobId) }, { state: 'expired', phase: 'terminal' });
    assert.equal(db.prepare('SELECT state FROM generation_outbox WHERE job_id=?').get(jobId).state, 'expired');

    now = 1000;
    const heldJobId = await prepareAndConfirm({ app, db, confirmKey: 'r12-allocation-confirm-0002' });
    assert.deepEqual(snapshot(db, heldJobId), reserved);
    assert.equal(await repo.claimProviderSubmission(heldJobId, { maxGlobalSubmits: 10, maxVisitorSubmits: 10, windowSeconds: 3600, maxInputPixels: 16_777_216 }), true);
    now = 87400; // Cross the waiting TTL only after the durable provider-submission read/claim.
    assert.equal(await repo.expireR12WaitingOutboxJob(heldJobId, 0, now), false, 'submitted work cannot be released by a stale waiting TTL sweep');
    assert.deepEqual(snapshot(db, heldJobId), { ...reserved, reservation: { status: 'reserved', submission_started: 1 } });
    await repo.markGenerationUnknown(heldJobId);
    assert.equal(await repo.expireR12WaitingOutboxJob(heldJobId, 0, now), false, 'unknown work remains held for reconciliation');
    assert.deepEqual(snapshot(db, heldJobId), { ...reserved, reservation: { status: 'unknown', submission_started: 1 } });
    assert.equal(db.prepare('SELECT count(*) AS n FROM jobs').get().n, 2, 'both real confirms created exactly one job each');
  } finally { db.close(); rmSync(directory, { recursive: true, force: true }); }
});