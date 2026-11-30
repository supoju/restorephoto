import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { D1Repository } from '../src/store/d1.js';
import { createApp } from '../src/index.js';
import { processQueueMessage } from '../src/queue/consumer.js';
import { createStripeClient } from '../src/stripe-client.js';

export function fixture({ upgrade = false, upgradeSeed } = {}) {
  const db = new DatabaseSync(':memory:');
  const files = readdirSync(new URL('../migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (upgrade && file.startsWith('0009')) { db.exec("INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance) VALUES('legacy',1,1,1,1,23)"); upgradeSeed?.(db); }
    db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  // batch executes synchronously inside one SQLite transaction, like a D1 batch.
  const binding = { prepare(sql) { return { bind(...args) { return {
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    sql, args,
  }; } }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const results = statements.map(s => ({ meta: { changes: Number(db.prepare(s.sql).run(...s.args).changes) } })); db.exec('COMMIT'); return results; }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  } };
  let clock = 2000;
  const repo = new D1Repository(binding, { now: () => clock });
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const job = (id = 'j') => repo.saveJob({ job_id: id, visitor_id: 'v', state: 'queued', input_object_key: 'fixture.png', input_mime: 'image/png', input_width: 1, input_height: 1 });
  const pack = async (id = 'cs', credits = 15) => {
    await repo.recordStripeCheckoutSession({ session_id: id }, { visitorId: 'v', plan: 'pack_small', priceId: 'price_fixture', mode: 'payment' });
    const event = { id: 'evt_' + id, type: 'checkout.session.completed' };
    const claim = await repo.claimStripeEvent(event);
    assert.equal(await repo.applyStripePack(event, { sessionId: id, visitorId: 'v', plan: 'pack_small', priceId: 'price_fixture', paymentIntentId: 'pi_' + id, customerId: 'cus', credits, amountPaidMinor: 499 }, claim.claimToken), true);
  };
  return { db, repo, one, job, pack, clock: n => { clock = n; } };
}

