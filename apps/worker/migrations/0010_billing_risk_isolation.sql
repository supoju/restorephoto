-- Durable account isolation is separate from a time-based abuse cooldown.
-- No automatic release: signed dispute/refund events require reviewed resolution.
ALTER TABLE visitors ADD COLUMN billing_risk_blocked INTEGER NOT NULL DEFAULT 0 CHECK(billing_risk_blocked IN (0,1));
ALTER TABLE stripe_pack_purchases ADD COLUMN charge_id TEXT;
CREATE UNIQUE INDEX stripe_pack_charge_unique ON stripe_pack_purchases(charge_id) WHERE charge_id IS NOT NULL;
