import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { D1Repository } from '../src/store/d1.js';
import { processRetentionSweep } from '../src/retention.js';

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

test('R12 expiry cleans only due rows, is idempotent, and updateJob accepts legacy and Job-envelope forms without creating attempts', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-cleanup-expired-`);
  const databasePath = `${directory}/r12.sqlite`;
  let db = new DatabaseSync(databasePath);
  try {
    migrate(db);
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'cleanup-expired' });
    await repo.ensureVisitor('cleanup-owner');
    for (const [job_id, retention_deadline_at] of [['cleanup-due', 100], ['cleanup-active', 101]]) {
      await repo.saveJob({ job_id, visitor_id: 'cleanup-owner', state: 'failed', input_object_key: `fpr_input/${job_id}.png`, input_mime: 'image/png', input_width: 512, input_height: 512, retention_deadline_at });
    }
    db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='terminal' WHERE job_id IN ('cleanup-due','cleanup-active')");

    await repo.updateJob('cleanup-active', { state: 'processing', error_code: 'LEGACY_FORM' });
    await repo.updateJob({ job_id: 'cleanup-active', state: 'failed', error_code: 'ENVELOPE_FORM' });
    assert.deepEqual({ ...db.prepare("SELECT state,error_code FROM jobs WHERE job_id='cleanup-active'").get() }, { state: 'failed', error_code: 'ENVELOPE_FORM' });

    const deleted = [];
    const assets = { async deleteJob(job) { deleted.push([job.job_id, job.input_object_key, job.output_object_key]); } };
    assert.deepEqual(await processRetentionSweep({ repository: repo, assets, now: 100 }), { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(deleted, [['cleanup-due', 'fpr_input/cleanup-due.png', null]]);
    assert.deepEqual({ ...db.prepare("SELECT state,retention_deleted_at FROM jobs WHERE job_id='cleanup-due'").get() }, { state: 'expired', retention_deleted_at: 100 });
    assert.deepEqual({ ...db.prepare("SELECT state,retention_deleted_at FROM jobs WHERE job_id='cleanup-active'").get() }, { state: 'failed', retention_deleted_at: null });
    assert.equal(db.prepare("SELECT count(*) AS count FROM generation_attempts WHERE job_id IN ('cleanup-due','cleanup-active')").get().count, 0);

    await repo.updateJob({ job_id: 'cleanup-due', state: 'processing', retry_count: 1 });
    assert.deepEqual({ ...db.prepare("SELECT state,retry_count FROM jobs WHERE job_id='cleanup-due'").get() }, { state: 'expired', retry_count: 0 });
    assert.equal(db.prepare("SELECT count(*) AS count FROM generation_attempts WHERE job_id IN ('cleanup-due','cleanup-active')").get().count, 0);
    assert.deepEqual(await processRetentionSweep({ repository: repo, assets, now: 101 }), { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(deleted, [
      ['cleanup-due', 'fpr_input/cleanup-due.png', null],
      ['cleanup-active', 'fpr_input/cleanup-active.png', null],
    ]);
    assert.deepEqual(await processRetentionSweep({ repository: repo, assets, now: 102 }), { scanned: 0, expired: 0, failed: 0 });
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
