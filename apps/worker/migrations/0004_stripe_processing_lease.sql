-- Additive BE3 R2 crash-recovery lease for Stripe webhook processing.
-- Lease duration is application-owned (300 seconds); clients cannot set it.
ALTER TABLE stripe_events ADD COLUMN claim_token TEXT;
ALTER TABLE stripe_events ADD COLUMN claimed_at INTEGER;
ALTER TABLE stripe_events ADD COLUMN lease_expires_at INTEGER;

-- Pre-R2 processing rows intentionally remain without a token/expiry. The
-- repository treats that shape as an abandoned claim and atomically reclaims it.
CREATE UNIQUE INDEX IF NOT EXISTS idx_stripe_events_active_claim_token
  ON stripe_events(claim_token) WHERE claim_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stripe_events_processing_lease
  ON stripe_events(state, lease_expires_at);
