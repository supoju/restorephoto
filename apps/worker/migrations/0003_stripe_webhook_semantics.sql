-- Additive BE3 R1 webhook retry/ownership migration.
ALTER TABLE stripe_events ADD COLUMN state TEXT NOT NULL DEFAULT 'processing'
  CHECK (state IN ('processing','applied','failed'));
ALTER TABLE stripe_events ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 1
  CHECK (attempt_count >= 1);
ALTER TABLE stripe_events ADD COLUMN last_error_at INTEGER;
UPDATE stripe_events
SET state = CASE result WHEN 'applied' THEN 'applied' WHEN 'failed' THEN 'failed' ELSE 'processing' END;
CREATE INDEX IF NOT EXISTS idx_stripe_events_state ON stripe_events(state, received_at);

ALTER TABLE audit_events ADD COLUMN stripe_event_id TEXT REFERENCES stripe_events(event_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_audit_stripe_event_once
  ON audit_events(stripe_event_id) WHERE stripe_event_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS stripe_payment_links (
  invoice_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  customer_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  payment_intent_id TEXT UNIQUE,
  charge_id TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_stripe_payment_customer ON stripe_payment_links(customer_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payment_subscription ON stripe_payment_links(subscription_id);
