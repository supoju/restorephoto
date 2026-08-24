ALTER TABLE subscriptions ADD COLUMN customer_id TEXT;
ALTER TABLE subscriptions ADD COLUMN plan_key TEXT;
ALTER TABLE subscriptions ADD COLUMN credits_refresh INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON subscriptions(customer_id);