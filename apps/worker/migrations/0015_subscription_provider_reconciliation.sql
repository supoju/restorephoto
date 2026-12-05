-- Provider-confirmed terminal resources preserve historical ledgers and permit re-subscription.

PRAGMA defer_foreign_keys=ON;

ALTER TABLE subscription_checkout_guards ADD COLUMN session_id TEXT;

CREATE TABLE subscription_terminal_evidence (kind TEXT NOT NULL CHECK(kind IN ('r12_checkout','legacy_checkout','r12_subscription','legacy_subscription')),resource_id TEXT NOT NULL,visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),verified_at INTEGER NOT NULL,PRIMARY KEY(kind,resource_id));

CREATE TABLE reconciliation_r12_subscriptions_backup AS SELECT * FROM r12_subscriptions;

CREATE TABLE reconciliation_r12_subscription_credit_periods_backup AS SELECT * FROM r12_subscription_credit_periods;

CREATE TABLE reconciliation_r12_stripe_payment_links_backup AS SELECT * FROM r12_stripe_payment_links;

DROP TABLE r12_stripe_payment_links;

DROP TABLE r12_subscription_credit_periods;

DROP TABLE r12_subscriptions;

CREATE TABLE r12_subscriptions (
 subscription_id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), customer_id TEXT NOT NULL,
 price_id TEXT NOT NULL, plan TEXT NOT NULL, catalog_version TEXT NOT NULL CHECK(catalog_version='r12_20260911'),
 spec_version TEXT NOT NULL CHECK(spec_version='r12_pixels_v1'), status TEXT NOT NULL CHECK(status IN ('active','canceled','cancelled')),
 current_period_start INTEGER NOT NULL, current_period_end INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

INSERT INTO r12_subscriptions SELECT * FROM reconciliation_r12_subscriptions_backup;

DROP TABLE reconciliation_r12_subscriptions_backup;

CREATE TABLE r12_subscription_credit_periods (
 period_id TEXT PRIMARY KEY, invoice_id TEXT NOT NULL UNIQUE, subscription_id TEXT NOT NULL REFERENCES r12_subscriptions(subscription_id),
 visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), period_start INTEGER NOT NULL, period_end INTEGER NOT NULL,
 credits_granted INTEGER NOT NULL CHECK(credits_granted>0), credits_remaining INTEGER NOT NULL CHECK(credits_remaining>=0),
 credits_used INTEGER NOT NULL DEFAULT 0 CHECK(credits_used>=0), credits_job_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_job_reserved>=0),
 catalog_version TEXT NOT NULL CHECK(catalog_version='r12_20260911'), spec_version TEXT NOT NULL CHECK(spec_version='r12_pixels_v1'),
 payment_intent_id TEXT, charge_id TEXT, created_at INTEGER NOT NULL,
 UNIQUE(subscription_id,period_start,period_end), CHECK(credits_remaining+credits_used=credits_granted), CHECK(period_end>period_start)
);

INSERT INTO r12_subscription_credit_periods SELECT * FROM reconciliation_r12_subscription_credit_periods_backup;

DROP TABLE reconciliation_r12_subscription_credit_periods_backup;

CREATE TABLE r12_stripe_payment_links (
 invoice_id TEXT PRIMARY KEY REFERENCES r12_subscription_credit_periods(invoice_id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
 customer_id TEXT NOT NULL, subscription_id TEXT NOT NULL, payment_intent_id TEXT, charge_id TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

INSERT INTO r12_stripe_payment_links SELECT * FROM reconciliation_r12_stripe_payment_links_backup;

DROP TABLE reconciliation_r12_stripe_payment_links_backup;

CREATE UNIQUE INDEX one_active_r12_subscription_per_owner ON r12_subscriptions(visitor_id) WHERE status='active';

CREATE UNIQUE INDEX one_active_r12_subscription_per_customer ON r12_subscriptions(customer_id) WHERE status='active';

PRAGMA foreign_key_check;
