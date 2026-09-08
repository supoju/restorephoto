-- Durable server-created Checkout Session mapping and one-time Pack entitlement.
-- Pack expiry, refunds, disputes, and notices remain deliberately out of scope.
CREATE TABLE IF NOT EXISTS stripe_checkout_sessions (
  session_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  plan_key TEXT NOT NULL CHECK (plan_key IN ('pack_small','pack_family')),
  price_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode = 'payment'),
  created_at INTEGER NOT NULL,
  fulfilled_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_stripe_checkout_sessions_visitor ON stripe_checkout_sessions(visitor_id);

CREATE TABLE IF NOT EXISTS stripe_pack_purchases (
  session_id TEXT PRIMARY KEY REFERENCES stripe_checkout_sessions(session_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  plan_key TEXT NOT NULL CHECK (plan_key IN ('pack_small','pack_family')),
  price_id TEXT NOT NULL,
  credits_granted INTEGER NOT NULL CHECK (credits_granted IN (15,75)),
  customer_id TEXT,
  payment_intent_id TEXT NOT NULL UNIQUE,
  stripe_event_id TEXT NOT NULL UNIQUE REFERENCES stripe_events(event_id),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_stripe_pack_purchases_visitor ON stripe_pack_purchases(visitor_id);