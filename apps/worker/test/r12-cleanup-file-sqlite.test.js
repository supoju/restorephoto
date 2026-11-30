import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { deflateSync } from 'node:zlib';
import { D1Repository } from '../src/store/d1.js';
import { FileObjectBucket, R2PrivateStore } from '../src/store/r2.js';
import { processQueueMessage } from '../src/queue/consumer.js';
import { processRetentionSweep } from '../src/retention.js';
import { createApp } from '../src/index.js';

function bindingFor(db) {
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
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((file) => file.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  }
}

function crc32(bytes) { let crc = 0xffffffff; for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); } return (crc ^ 0xffffffff) >>> 0; }
function pngChunk(type, data) { const output = new Uint8Array(12 + data.length); new DataView(output.buffer).setUint32(0, data.length); output.set(new TextEncoder().encode(type), 4); output.set(data, 8); new DataView(output.buffer).setUint32(8 + data.length, crc32(output.subarray(4, 8 + data.length))); return output; }
function png(width, height) {
  const header = new Uint8Array(13); const view = new DataView(header.buffer); view.setUint32(0, width); view.setUint32(4, height); header.set([8, 6, 0, 0, 0], 8);
  const scanlines = new Uint8Array(height * (1 + width * 4));
  const chunks = [new Uint8Array([137,80,78,71,13,10,26,10]), pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(scanlines)), pngChunk('IEND', new Uint8Array())];
  const output = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0)); let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
  return output;
}

async function seedLateWrite(repo, db) {
  await repo.ensureVisitor('cleanup-owner');
  await repo.saveJob({
    job_id: 'cleanup-late-write', visitor_id: 'cleanup-owner', state: 'processing',
    input_object_key: 'normalized/cleanup-late-write.png', input_mime: 'image/png',
    input_width: 512, input_height: 512, provider_request_id: 'provider-audit-id', retention_deadline_at: 100,
  });
  db.exec(`
    UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='restoring',provider_request_id='provider-audit-id' WHERE job_id='cleanup-late-write';
    INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at)
      VALUES('cleanup-session','cleanup-owner','pack_small','price-cleanup','payment','r12_20260911','r12_pixels_v1',299,5,'usd',1);
    INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at)
      VALUES('cleanup-lot','cleanup-session','cleanup-owner',1,999999,'pi-cleanup',299,'usd',5,5,0,0,5,0,0,'active',1);
    UPDATE visitors SET credits_balance=5 WHERE visitor_id='cleanup-owner';
    INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at,catalog_version,spec_version)
      VALUES('cleanup-late-write','cleanup-owner','credits',5,'reserved',1,'provider-audit-id',1,'r12_20260911','r12_pixels_v1');
    INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version)
      VALUES('cleanup-late-write','r12_pack','cleanup-lot',5,'r12_20260911','r12_pixels_v1');
  `);
  assert.equal(await repo.validateReservation('cleanup-late-write'), true);
}

function assertUnsettledProviderHold(db, status = 'reserved') {
  assert.equal(db.prepare("SELECT provider_request_id FROM jobs WHERE job_id='cleanup-late-write'").get().provider_request_id, 'provider-audit-id');
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='cleanup-late-write'").get().status, status);
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='cleanup-lot'").get().credits_job_reserved, 5);
  assert.equal(db.prepare("SELECT count(*) AS count FROM credit_transactions WHERE job_id='cleanup-late-write'").get().count, 0);
  assert.equal(db.prepare("SELECT refunded_minor FROM r12_pack_credit_lots WHERE lot_id='cleanup-lot'").get().refunded_minor, 0);
}

function cleanupSnapshot(db) {
  return {
    job: { ...db.prepare("SELECT state,phase,retry_count,retention_deleted_at FROM jobs WHERE job_id='cleanup-late-write'").get() },
    attempts: db.prepare("SELECT count(*) AS count FROM generation_attempts WHERE job_id='cleanup-late-write'").get().count,
  };
}

test('R12 file SQLite explicit DELETE reopens its durable receipt when a real consumer late-writes after sweep, then a fresh repository removes the residual exactly once', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-cleanup-late-write-`);
  const databasePath = `${directory}/r12.sqlite`;
  const inputRoot = `${directory}/input`;
  const outputRoot = `${directory}/output`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db);
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'cleanup-first' });
    await seedLateWrite(repo, db);
    await new FileObjectBucket(inputRoot).put('normalized/cleanup-late-write.png', new Uint8Array([1]), { httpMetadata: { contentType: 'image/png' } });

    const input = new FileObjectBucket(inputRoot);
    const diskOutput = new FileObjectBucket(outputRoot);
    const assets = new R2PrivateStore({ input, output: diskOutput });
    const deletionApp = createApp({ store: repo, assets: { deleteJob: async () => {} }, now: () => 100_000 });
    let initialSweep = null;
    let firstSweepReceipt = null;
    const output = {
      async put(key, bytes, options) {
        const deletion = await deletionApp.fetch(new Request('https://local.test/api/jobs/cleanup-late-write', {
          method: 'DELETE', headers: { cookie: '__Host-fpr_session=cleanup-owner' },
        }));
        assert.equal(deletion.status, 202, await deletion.text());
        initialSweep = await processRetentionSweep({ repository: repo, assets, now: 100 });
        firstSweepReceipt = cleanupSnapshot(db);
        await diskOutput.put(key, bytes, options);
      },
      get: (...args) => diskOutput.get(...args),
      async delete() { throw new Error('injected late-write delete failure'); },
    };
    const result = await processQueueMessage({ body: { job_id: 'cleanup-late-write', visitor_id: 'cleanup-owner' }, ack() {} }, {
      REPOSITORY: repo,
      INPUT_BUCKET: input,
      OUTPUT_BUCKET: output,
      OUTPUT_IMAGES: { info: async () => ({ width: 1024, height: 1024 }) },
      MODERATION: { check: async () => ({ flagged: false }) },
      PROVIDER: {
        submit: async () => { throw new Error('durable provider request must resume, not submit'); },
        status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }),
        result: async () => ({ bytes: png(1024, 1024) }),
      },
    });

    assert.ok(initialSweep, `consumer did not reach the late-write barrier: ${JSON.stringify(result)}`);
    assert.deepEqual(initialSweep, { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(firstSweepReceipt, {
      job: { state: 'deleted', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 },
      attempts: 0,
    }, 'first sweep persisted a receipt before the consumer late-write');
    assert.deepEqual(result, { held: true, state: 'deleted', error_code: 'ASSET_EXPIRED' });
    assert.ok(await diskOutput.get('fpr_output/result_cleanup-late-write.png'), 'the injected post-receipt delete failure leaves a physical late object');
    assert.deepEqual({ ...db.prepare("SELECT state,phase,retention_deleted_at,provider_request_id FROM jobs WHERE job_id='cleanup-late-write'").get() }, {
      state: 'deleted', phase: 'terminal', retention_deleted_at: null, provider_request_id: 'provider-audit-id',
    });
    assert.deepEqual(cleanupSnapshot(db), {
      job: { state: 'deleted', phase: 'terminal', retry_count: 0, retention_deleted_at: null },
      attempts: 0,
    }, 'late-write reopens only the cleanup receipt; it cannot revive or retry the expired job');
    assertUnsettledProviderHold(db);

    db.close();
    db = new DatabaseSync(databasePath);
    const restarted = new D1Repository(bindingFor(db), { now: () => 101, randomUUID: () => 'cleanup-restarted' });
    const restartedAssets = new R2PrivateStore({ input: new FileObjectBucket(inputRoot), output: new FileObjectBucket(outputRoot) });
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: restartedAssets, now: 101 }), { scanned: 1, expired: 1, failed: 0 });
    assert.equal(await new FileObjectBucket(outputRoot).get('fpr_output/result_cleanup-late-write.png'), null);
    assert.notEqual(db.prepare("SELECT retention_deleted_at FROM jobs WHERE job_id='cleanup-late-write'").get().retention_deleted_at, null);
    assert.deepEqual(cleanupSnapshot(db), {
      job: { state: 'deleted', phase: 'terminal', retry_count: 0, retention_deleted_at: 101 },
      attempts: 0,
    }, 'fresh SQLite connection recorded one replacement receipt without creating an attempt');
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: restartedAssets, now: 102 }), { scanned: 0, expired: 0, failed: 0 });
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('R12 file SQLite explicit DELETE keeps a deleted terminal when the real consumer late-writes before a sweep receipt', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-cleanup-before-receipt-`);
  const databasePath = `${directory}/r12.sqlite`;
  const inputRoot = `${directory}/input`;
  const outputRoot = `${directory}/output`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db);
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'cleanup-before-receipt' });
    await seedLateWrite(repo, db);
    await new FileObjectBucket(inputRoot).put('normalized/cleanup-late-write.png', new Uint8Array([1]), { httpMetadata: { contentType: 'image/png' } });

    const input = new FileObjectBucket(inputRoot);
    const diskOutput = new FileObjectBucket(outputRoot);
    const assets = new R2PrivateStore({ input, output: diskOutput });
    const deletionApp = createApp({ store: repo, assets: { deleteJob: async () => {} }, now: () => 100_000 });
    let sweep = null;
    let firstSweepReceipt = null;
    const output = {
      // CHECKPOINT: the write is physically visible before the tombstone and
      // sweep receipt; cleanup must remove it without permitting settlement.
      async put(key, bytes, options) {
        await diskOutput.put(key, bytes, options);
        const deletion = await deletionApp.fetch(new Request('https://local.test/api/jobs/cleanup-late-write', {
          method: 'DELETE', headers: { cookie: '__Host-fpr_session=cleanup-owner' },
        }));
        assert.equal(deletion.status, 202, await deletion.text());
        sweep = await processRetentionSweep({ repository: repo, assets, now: 100 });
        firstSweepReceipt = cleanupSnapshot(db);
      },
      get: (...args) => diskOutput.get(...args),
      delete: (...args) => diskOutput.delete(...args),
    };
    const result = await processQueueMessage({ body: { job_id: 'cleanup-late-write', visitor_id: 'cleanup-owner' }, ack() {} }, {
      REPOSITORY: repo,
      INPUT_BUCKET: input,
      OUTPUT_BUCKET: output,
      OUTPUT_IMAGES: { info: async () => ({ width: 1024, height: 1024 }) },
      MODERATION: { check: async () => ({ flagged: false }) },
      PROVIDER: {
        submit: async () => { throw new Error('durable provider request must resume, not submit'); },
        status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }),
        result: async () => ({ bytes: png(1024, 1024) }),
      },
    });

    assert.deepEqual(sweep, { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(firstSweepReceipt, {
      job: { state: 'deleted', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 },
      attempts: 0,
    }, 'first sweep consumes the pre-receipt late object without a retry attempt');
    assert.equal(result.error_code, 'GENERATION_OUTCOME_UNKNOWN');
    assert.equal(await diskOutput.get('fpr_output/result_cleanup-late-write.png'), null);
    assert.deepEqual({ ...db.prepare("SELECT state,phase,retention_deleted_at FROM jobs WHERE job_id='cleanup-late-write'").get() }, {
      state: 'deleted', phase: 'terminal', retention_deleted_at: 100,
    });
    assert.deepEqual(cleanupSnapshot(db), {
      job: { state: 'deleted', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 },
      attempts: 0,
    }, 'consumer failure remains a held unknown outcome and cannot revive the tombstone');
    assertUnsettledProviderHold(db, 'unknown');

    db.close();
    db = new DatabaseSync(databasePath);
    const restarted = new D1Repository(bindingFor(db), { now: () => 101, randomUUID: () => 'cleanup-before-receipt-restart' });
    const restartedAssets = new R2PrivateStore({ input: new FileObjectBucket(inputRoot), output: new FileObjectBucket(outputRoot) });
    // CHECKPOINT: a fresh connection sees the persisted receipt, hence no
    // residual job/object is rediscovered after an idempotent second sweep.
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: restartedAssets, now: 101 }), { scanned: 0, expired: 0, failed: 0 });
    assert.deepEqual(cleanupSnapshot(db), {
      job: { state: 'deleted', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 },
      attempts: 0,
    }, 'idempotent repeated sweep preserves the durable terminal state across connections');
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('R12 file SQLite retention expiry reopens its durable receipt when a real consumer late-writes after sweep, then a fresh repository removes the residual exactly once', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-expiry-late-write-`);
  const databasePath = `${directory}/r12.sqlite`;
  const inputRoot = `${directory}/input`;
  const outputRoot = `${directory}/output`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db);
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'expiry-first' });
    await seedLateWrite(repo, db);
    await new FileObjectBucket(inputRoot).put('normalized/cleanup-late-write.png', new Uint8Array([1]), { httpMetadata: { contentType: 'image/png' } });
    const input = new FileObjectBucket(inputRoot);
    const diskOutput = new FileObjectBucket(outputRoot);
    const assets = new R2PrivateStore({ input, output: diskOutput });
    let initialSweep = null;
    let firstSweepReceipt = null;
    const output = {
      async put(key, bytes, options) {
        initialSweep = await processRetentionSweep({ repository: repo, assets, now: 100 });
        firstSweepReceipt = cleanupSnapshot(db);
        await diskOutput.put(key, bytes, options);
      },
      get: (...args) => diskOutput.get(...args),
      async delete() { throw new Error('injected late-write delete failure'); },
    };
    const result = await processQueueMessage({ body: { job_id: 'cleanup-late-write', visitor_id: 'cleanup-owner' }, ack() {} }, {
      REPOSITORY: repo, INPUT_BUCKET: input, OUTPUT_BUCKET: output,
      OUTPUT_IMAGES: { info: async () => ({ width: 1024, height: 1024 }) },
      MODERATION: { check: async () => ({ flagged: false }) },
      PROVIDER: { submit: async () => { throw new Error('durable provider request must resume, not submit'); }, status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }), result: async () => ({ bytes: png(1024, 1024) }) },
    });
    assert.deepEqual(initialSweep, { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(firstSweepReceipt, { job: { state: 'expired', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 }, attempts: 0 }, 'expiry sweep persisted its receipt before the consumer late-write');
    assert.deepEqual(result, { held: true, state: 'expired', error_code: 'ASSET_EXPIRED' });
    assert.ok(await diskOutput.get('fpr_output/result_cleanup-late-write.png'), 'the injected post-receipt delete failure leaves a physical late object');
    assert.deepEqual({ ...db.prepare("SELECT state,phase,retention_deleted_at,provider_request_id FROM jobs WHERE job_id='cleanup-late-write'").get() }, { state: 'expired', phase: 'terminal', retention_deleted_at: null, provider_request_id: 'provider-audit-id' });
    assertUnsettledProviderHold(db);
    db.close();
    db = new DatabaseSync(databasePath);
    const restarted = new D1Repository(bindingFor(db), { now: () => 101, randomUUID: () => 'expiry-restarted' });
    const restartedAssets = new R2PrivateStore({ input: new FileObjectBucket(inputRoot), output: new FileObjectBucket(outputRoot) });
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: restartedAssets, now: 101 }), { scanned: 1, expired: 1, failed: 0 });
    assert.equal(await new FileObjectBucket(outputRoot).get('fpr_output/result_cleanup-late-write.png'), null);
    assert.deepEqual(cleanupSnapshot(db), { job: { state: 'expired', phase: 'terminal', retry_count: 0, retention_deleted_at: 101 }, attempts: 0 }, 'fresh SQLite connection records one replacement expiry receipt without creating an attempt');
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: restartedAssets, now: 102 }), { scanned: 0, expired: 0, failed: 0 });
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('R12 file SQLite retention expiry keeps an expired terminal when the real consumer late-writes before a sweep receipt', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-expiry-before-receipt-`);
  const databasePath = `${directory}/r12.sqlite`;
  const inputRoot = `${directory}/input`;
  const outputRoot = `${directory}/output`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db);
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'expiry-before-receipt' });
    await seedLateWrite(repo, db);
    await new FileObjectBucket(inputRoot).put('normalized/cleanup-late-write.png', new Uint8Array([1]), { httpMetadata: { contentType: 'image/png' } });
    const input = new FileObjectBucket(inputRoot);
    const diskOutput = new FileObjectBucket(outputRoot);
    const assets = new R2PrivateStore({ input, output: diskOutput });
    let sweep = null;
    let firstSweepReceipt = null;
    const output = {
      async put(key, bytes, options) {
        await diskOutput.put(key, bytes, options);
        sweep = await processRetentionSweep({ repository: repo, assets, now: 100 });
        firstSweepReceipt = cleanupSnapshot(db);
      },
      get: (...args) => diskOutput.get(...args),
      delete: (...args) => diskOutput.delete(...args),
    };
    const result = await processQueueMessage({ body: { job_id: 'cleanup-late-write', visitor_id: 'cleanup-owner' }, ack() {} }, {
      REPOSITORY: repo, INPUT_BUCKET: input, OUTPUT_BUCKET: output,
      OUTPUT_IMAGES: { info: async () => ({ width: 1024, height: 1024 }) },
      MODERATION: { check: async () => ({ flagged: false }) },
      PROVIDER: { submit: async () => { throw new Error('durable provider request must resume, not submit'); }, status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }), result: async () => ({ bytes: png(1024, 1024) }) },
    });
    assert.deepEqual(sweep, { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(firstSweepReceipt, { job: { state: 'expired', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 }, attempts: 0 }, 'expiry sweep consumes the pre-receipt late object without a retry attempt');
    assert.equal(result.error_code, 'GENERATION_OUTCOME_UNKNOWN');
    assert.equal(await diskOutput.get('fpr_output/result_cleanup-late-write.png'), null);
    assert.deepEqual(cleanupSnapshot(db), { job: { state: 'expired', phase: 'terminal', retry_count: 0, retention_deleted_at: 100 }, attempts: 0 }, 'consumer failure remains held and cannot revive the expiry tombstone');
    assertUnsettledProviderHold(db, 'unknown');
    db.close();
    db = new DatabaseSync(databasePath);
    const restarted = new D1Repository(bindingFor(db), { now: () => 101, randomUUID: () => 'expiry-before-receipt-restart' });
    const restartedAssets = new R2PrivateStore({ input: new FileObjectBucket(inputRoot), output: new FileObjectBucket(outputRoot) });
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: restartedAssets, now: 101 }), { scanned: 0, expired: 0, failed: 0 });
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
