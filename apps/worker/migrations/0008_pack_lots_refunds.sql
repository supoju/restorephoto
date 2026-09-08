-- Lot-based Pack credits, deterministic FIFO debit, and customer refund reservations.
CREATE TABLE IF NOT EXISTS pack_credit_lots (
  lot_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE REFERENCES stripe_checkout_sessions(session_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  granted_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  payment_intent_id TEXT NOT NULL UNIQUE,
  amount_paid_minor INTEGER NOT NULL CHECK (amount_paid_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'usd' CHECK (length(currency) = 3),
  credits_granted INTEGER NOT NULL CHECK (credits_granted > 0),
  credits_remaining INTEGER NOT NULL CHECK (credits_remaining >= 0 AND credits_remaining <= credits_granted),
  credits_used INTEGER NOT NULL DEFAULT 0 CHECK (credits_used >= 0 AND credits_used + credits_remaining = credits_granted),
  credits_reserved INTEGER NOT NULL DEFAULT 0 CHECK (credits_reserved >= 0 AND credits_reserved <= credits_remaining),
  refunded_minor INTEGER NOT NULL DEFAULT 0 CHECK (refunded_minor >= 0 AND refunded_minor <= amount_paid_minor),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','refund_pending','refunded','disputed')),
  notice_candidate_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pack_lots_fifo ON pack_credit_lots(visitor_id, expires_at, granted_at, lot_id);
CREATE INDEX IF NOT EXISTS idx_pack_lots_expiry ON pack_credit_lots(expires_at, status);

CREATE TABLE IF NOT EXISTS credit_debit_lots (
  job_id TEXT NOT NULL REFERENCES jobs(job_id),
  lot_id TEXT NOT NULL REFERENCES pack_credit_lots(lot_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  credits INTEGER NOT NULL CHECK (credits > 0),
  source TEXT NOT NULL CHECK (source IN ('pack','subscription')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (job_id, lot_id)
);
CREATE INDEX IF NOT EXISTS idx_credit_debit_lots_visitor ON credit_debit_lots(visitor_id, created_at);

CREATE TABLE IF NOT EXISTS pack_refund_requests (
  refund_id TEXT PRIMARY KEY,
  lot_id TEXT NOT NULL UNIQUE REFERENCES pack_credit_lots(lot_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  refundable_credits INTEGER NOT NULL CHECK (refundable_credits >= 0),
  amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
  stripe_refund_id TEXT UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('reserved','succeeded','failed')),
  failure_code TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pack_refund_requests_visitor ON pack_refund_requests(visitor_id, created_at);
