-- Forward-only repair. Execute as one migration transaction; never against live data
-- without reviewed backup/reconciliation. Old aggregate is preserved, not attributed.
CREATE TABLE ledger_assertions (ok INTEGER NOT NULL CHECK(ok=1));
ALTER TABLE visitors ADD COLUMN reconciliation_required INTEGER NOT NULL DEFAULT 0 CHECK(reconciliation_required IN (0,1));
CREATE TABLE credit_transactions_r10 (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 job_id TEXT NOT NULL UNIQUE REFERENCES jobs(job_id),
 visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
 event TEXT NOT NULL CHECK(event='generation_succeeded'),
 delta_credits INTEGER NOT NULL CHECK(delta_credits IN (1,-5,-10,-20)),
 tier TEXT NOT NULL CHECK(tier IN ('sd','hd','hd_premium')),
 source TEXT NOT NULL CHECK(source IN ('trial','subscription','pack')),
 created_at INTEGER NOT NULL
);
INSERT INTO credit_transactions_r10 SELECT * FROM credit_transactions;
DROP TABLE credit_transactions;
ALTER TABLE credit_transactions_r10 RENAME TO credit_transactions;

-- Back up dependent rows before rebuilding the parent CHECK constraint.
CREATE TABLE r10_debit_backup AS SELECT * FROM credit_debit_lots;
CREATE TABLE r10_refund_backup AS SELECT * FROM pack_refund_requests;
DROP TABLE credit_debit_lots;
DROP TABLE pack_refund_requests;
CREATE TABLE pack_credit_lots_r10 (
 lot_id TEXT PRIMARY KEY,
 session_id TEXT NOT NULL UNIQUE REFERENCES stripe_checkout_sessions(session_id),
 visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
 granted_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 payment_intent_id TEXT NOT NULL UNIQUE,
 amount_paid_minor INTEGER NOT NULL CHECK(amount_paid_minor>=0),
 currency TEXT NOT NULL DEFAULT 'usd' CHECK(length(currency)=3),
 credits_granted INTEGER NOT NULL CHECK(credits_granted>0),
 credits_remaining INTEGER NOT NULL CHECK(credits_remaining>=0),
 credits_used INTEGER NOT NULL DEFAULT 0 CHECK(credits_used>=0),
 credits_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_reserved>=0),
 refunded_minor INTEGER NOT NULL DEFAULT 0 CHECK(refunded_minor>=0 AND refunded_minor<=amount_paid_minor),
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','expired','refund_pending','refunded','disputed')),
 notice_candidate_at INTEGER, created_at INTEGER NOT NULL,
 credits_refunded INTEGER NOT NULL DEFAULT 0 CHECK(credits_refunded>=0),
 credits_job_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_job_reserved>=0),
 CHECK(credits_used+credits_remaining+credits_refunded=credits_granted),
 CHECK(credits_reserved+credits_job_reserved<=credits_remaining)
);
INSERT INTO pack_credit_lots_r10 SELECT *,0,0 FROM pack_credit_lots;
DROP TABLE pack_credit_lots;
ALTER TABLE pack_credit_lots_r10 RENAME TO pack_credit_lots;
CREATE INDEX idx_pack_lots_fifo ON pack_credit_lots(visitor_id,expires_at,granted_at,lot_id);
CREATE INDEX idx_pack_lots_expiry ON pack_credit_lots(expires_at,status);
CREATE TABLE credit_debit_lots (
 job_id TEXT NOT NULL REFERENCES jobs(job_id), lot_id TEXT NOT NULL REFERENCES pack_credit_lots(lot_id),
 visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), credits INTEGER NOT NULL CHECK(credits>0),
 source TEXT NOT NULL CHECK(source IN ('pack','subscription')), created_at INTEGER NOT NULL,
 PRIMARY KEY(job_id,lot_id)
);
INSERT INTO credit_debit_lots SELECT * FROM r10_debit_backup;
DROP TABLE r10_debit_backup;
CREATE INDEX idx_credit_debit_lots_visitor ON credit_debit_lots(visitor_id,created_at);
CREATE TABLE pack_refund_requests (
 refund_id TEXT PRIMARY KEY, lot_id TEXT NOT NULL REFERENCES pack_credit_lots(lot_id),
 visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), refundable_credits INTEGER NOT NULL CHECK(refundable_credits>=0),
 amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), stripe_refund_id TEXT UNIQUE,
 idempotency_key TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL CHECK(status IN ('reserved','pending','unknown','succeeded','failed')),
 failure_code TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
INSERT INTO pack_refund_requests SELECT * FROM r10_refund_backup;
-- Legacy code had no durable pre-submit marker: reserved may already have
-- reached Stripe. Preserve funds and IDs, require reconciliation, never repost.
UPDATE pack_refund_requests SET status='unknown' WHERE status='reserved';
DROP TABLE r10_refund_backup;
CREATE UNIQUE INDEX one_unresolved_or_successful_refund ON pack_refund_requests(lot_id) WHERE status!='failed';
CREATE INDEX idx_pack_refund_requests_visitor ON pack_refund_requests(visitor_id,created_at);

CREATE TABLE subscription_credit_periods (
 period_id TEXT PRIMARY KEY, invoice_id TEXT NOT NULL UNIQUE,
 subscription_id TEXT NOT NULL REFERENCES subscriptions(id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
 period_start INTEGER NOT NULL, period_end INTEGER NOT NULL CHECK(period_end>period_start),
 credits_granted INTEGER NOT NULL CHECK(credits_granted>0),
 credits_remaining INTEGER NOT NULL CHECK(credits_remaining>=0),
 credits_used INTEGER NOT NULL DEFAULT 0 CHECK(credits_used>=0),
 credits_job_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_job_reserved>=0 AND credits_job_reserved<=credits_remaining),
 CHECK(credits_remaining+credits_used=credits_granted),
 UNIQUE(subscription_id,period_start,period_end)
);
CREATE TABLE generation_reservations (
 job_id TEXT PRIMARY KEY REFERENCES jobs(job_id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
 source TEXT NOT NULL CHECK(source IN ('trial','credits')),
 cost INTEGER NOT NULL CHECK(cost IN (0,5,10,20)),
 status TEXT NOT NULL CHECK(status IN ('reserved','unknown','settled','released')),
 submission_started INTEGER NOT NULL DEFAULT 0 CHECK(submission_started IN (0,1)),
 provider_request_id TEXT,
 created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX one_active_trial ON generation_reservations(visitor_id)
 WHERE source='trial' AND status IN ('reserved','unknown');
CREATE TABLE generation_allocations (
 job_id TEXT NOT NULL REFERENCES generation_reservations(job_id),
 source TEXT NOT NULL CHECK(source IN ('pack','subscription')),
 lot_id TEXT NOT NULL, credits INTEGER NOT NULL CHECK(credits>0), PRIMARY KEY(job_id,source,lot_id)
);
CREATE TABLE provider_submit_budgets (
 window_start INTEGER NOT NULL, scope TEXT NOT NULL,
 submits INTEGER NOT NULL CHECK(submits>=0), PRIMARY KEY(window_start,scope)
);
-- Existing subscription aggregate cannot be safely guessed from credits_refresh.
UPDATE visitors SET reconciliation_required=1 WHERE credits_balance !=
 COALESCE((SELECT SUM(credits_remaining) FROM pack_credit_lots p WHERE p.visitor_id=visitors.visitor_id),0);
-- Preserve all old credits and transaction rows, including inconsistent histories.
UPDATE visitors SET reconciliation_required=1 WHERE EXISTS (
 SELECT 1 FROM pack_credit_lots p WHERE p.visitor_id=visitors.visitor_id AND
 (p.credits_used != COALESCE((SELECT SUM(d.credits) FROM credit_debit_lots d WHERE d.lot_id=p.lot_id),0)
 OR EXISTS (SELECT 1 FROM pack_refund_requests r WHERE r.lot_id=p.lot_id AND r.status='succeeded'))
);
