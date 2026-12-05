-- Durable per-owner admission, not an entitlement or a replacement ledger.
-- No timeout: pending/unknown provider outcomes must be reconciled, never retried
-- with a different key to create a second renewable charge.
CREATE TABLE subscription_checkout_guards (
 visitor_id TEXT PRIMARY KEY REFERENCES visitors(visitor_id),
 idempotency_key TEXT NOT NULL,
 plan TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
