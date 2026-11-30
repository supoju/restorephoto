import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

const migrations = new URL('../migrations/', import.meta.url);
const sql = (file) => readFileSync(new URL(file, migrations), 'utf8');
const beforeLedger = () => readdirSync(migrations)
  .filter((file) => file.endsWith('.sql') && file < '0009_atomic_entitlement_ledger.sql')
  .sort();

function oldDatabase() {
  const db = new DatabaseSync(':memory:');
  for (const file of beforeLedger()) db.exec(sql(file));
  db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance)
    VALUES('legacy',1,1,1,1,15);
    INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at)
    VALUES('checkout','legacy','pack_small','price_fixture','payment',1);
    INSERT INTO pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,credits_granted,credits_remaining,credits_reserved,status,created_at)
    VALUES('lot','checkout','legacy',1,999999,'pi_fixture',499,15,15,15,'refund_pending',1);
    INSERT INTO pack_refund_requests(refund_id,lot_id,visitor_id,refundable_credits,amount_minor,idempotency_key,status,created_at,updated_at)
    VALUES('refund','lot','legacy',15,499,'refund','reserved',1,1);
  `);
  return db;
}

test('R10 ledger migration upgrades historical rows and transaction rollback restores the exact old schema/book', () => {
  const db = oldDatabase();
  db.exec('BEGIN');
  try {
    db.exec(sql('0009_atomic_entitlement_ledger.sql'));
    assert.equal(db.prepare("SELECT status FROM pack_refund_requests WHERE refund_id='refund'").get().status, 'unknown');
    assert.deepEqual(
      Object.fromEntries(Object.entries(db.prepare("SELECT credits_remaining,credits_used,credits_refunded,credits_job_reserved FROM pack_credit_lots WHERE lot_id='lot'").get())),
      { credits_remaining: 15, credits_used: 0, credits_refunded: 0, credits_job_reserved: 0 },
    );
    assert.equal(db.prepare("SELECT reconciliation_required FROM visitors WHERE visitor_id='legacy'").get().reconciliation_required, 0);
    db.exec('ROLLBACK');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  assert.equal(db.prepare("SELECT status FROM pack_refund_requests WHERE refund_id='refund'").get().status, 'reserved');
  assert.equal(db.prepare("SELECT credits_reserved FROM pack_credit_lots WHERE lot_id='lot'").get().credits_reserved, 15);
  assert.equal(db.prepare("SELECT count(*) AS n FROM pragma_table_info('visitors') WHERE name='reconciliation_required'").get().n, 0);
  assert.equal(db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='credit_transactions'").get().sql.includes("'pack'"), false);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  db.close();
});
