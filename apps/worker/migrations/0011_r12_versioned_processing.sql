-- R12 forward-only versioned processing. No historical credit, expiry, or old price rewrite.
-- The parent jobs table is rebuilt below to add the explicit canceled terminal
-- state. Defer (do not disable) foreign-key checks while the identical parent
-- rows are copied and renamed, so pre-R12 audit/ledger/reservation references
-- remain protected by SQLite and are checked again at transaction commit.
PRAGMA defer_foreign_keys = ON;
-- Preserve the legacy idempotency API while recording the durable intent
-- dimensions required by R12.  The old composite primary key remains the
-- compatibility guard; the partial index below is the canonical owner/body
-- binding for new callers.
ALTER TABLE idempotency_keys ADD COLUMN owner_id TEXT;
ALTER TABLE idempotency_keys ADD COLUMN body_sha256 TEXT;
ALTER TABLE idempotency_keys ADD COLUMN catalog_version TEXT;
ALTER TABLE idempotency_keys ADD COLUMN spec_version TEXT;
ALTER TABLE idempotency_keys ADD COLUMN response_version INTEGER NOT NULL DEFAULT 1 CHECK(response_version > 0);
CREATE UNIQUE INDEX idx_idempotency_r12_owner_intent
  ON idempotency_keys(owner_id, method, path, key, body_sha256)
  WHERE owner_id IS NOT NULL AND body_sha256 IS NOT NULL;
ALTER TABLE jobs ADD COLUMN quote_id TEXT REFERENCES restoration_quotes(quote_id);
ALTER TABLE jobs ADD COLUMN catalog_version TEXT;
ALTER TABLE jobs ADD COLUMN spec_version TEXT;
ALTER TABLE jobs ADD COLUMN phase TEXT;
ALTER TABLE jobs ADD COLUMN normalized_sha256 TEXT;
ALTER TABLE jobs ADD COLUMN normalized_object_key TEXT;
ALTER TABLE jobs ADD COLUMN cost_credits INTEGER;
ALTER TABLE jobs ADD COLUMN free_principal_id TEXT;
ALTER TABLE jobs ADD COLUMN waiting_expires_at INTEGER;
ALTER TABLE jobs ADD COLUMN completed_at INTEGER;
ALTER TABLE jobs ADD COLUMN delete_requested_at INTEGER;

-- D1 enforces inbound foreign keys while replacing a parent table.  Snapshot
-- and temporarily remove every pre-R12 child of jobs before the rebuild, then
-- recreate the original constrained tables below.  `defer_foreign_keys` alone
-- is insufficient in the Workers/D1 migration executor for populated rows.
CREATE TABLE r12_audit_events_backup AS SELECT * FROM audit_events;
CREATE TABLE r12_credit_transactions_backup AS SELECT * FROM credit_transactions;
CREATE TABLE r12_credit_debit_lots_backup AS SELECT * FROM credit_debit_lots;
CREATE TABLE r12_generation_reservations_backup AS SELECT * FROM generation_reservations;
CREATE TABLE r12_generation_allocations_backup AS SELECT * FROM generation_allocations;
DROP TABLE generation_allocations;
DROP TABLE generation_reservations;
DROP TABLE credit_debit_lots;
DROP TABLE credit_transactions;
DROP TABLE audit_events;

-- Create this referenced table before the parent-table rebuild. With deferred
-- foreign keys enabled SQLite still resolves named references during DROP.
CREATE TABLE restoration_quotes (
 quote_id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), quote_version INTEGER NOT NULL CHECK(quote_version=1), request_hash TEXT NOT NULL,
 catalog_version TEXT NOT NULL, spec_version TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('free','paid')), target_long_side INTEGER,
 original_sha256 TEXT NOT NULL, normalized_sha256 TEXT NOT NULL, normalized_object_key TEXT NOT NULL UNIQUE, source_width INTEGER NOT NULL, source_height INTEGER NOT NULL,
 input_width INTEGER NOT NULL, input_height INTEGER NOT NULL, input_bytes INTEGER NOT NULL, cost_credits INTEGER NOT NULL CHECK(cost_credits IN (0,5,10,20)),
 resize_consent INTEGER NOT NULL CHECK(resize_consent IN (0,1)), normalizer_version TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 retention_deadline_at INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('ready','consumed','superseded','expired','deleted')), job_id TEXT UNIQUE
);

-- SQLite cannot ALTER a CHECK constraint. Preserve every historical jobs
-- column and its opaque provider audit fields while rebuilding only this
-- parent schema. `downloaded` remains accepted for old tombstones; R12 only
-- introduces `canceled` and never reclassifies historical states.
CREATE TABLE jobs_r12 (
  job_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  state TEXT NOT NULL CHECK (state IN ('created','upload_validated','queued','processing','succeeded','failed','timed_out','moderation_rejected','blocked_at_output','downloaded','canceled','deleted','expired')),
  input_object_key TEXT NOT NULL,
  output_object_key TEXT,
  output_tier TEXT NOT NULL CHECK (output_tier IN ('sd','hd','hd_premium')),
  fidelity REAL NOT NULL CHECK (fidelity BETWEEN 0.0 AND 1.0),
  upscale_factor INTEGER NOT NULL DEFAULT 2 CHECK (upscale_factor = 2),
  face_upscale INTEGER NOT NULL DEFAULT 0 CHECK (face_upscale IN (0,1)),
  seed INTEGER NOT NULL CHECK (seed >= 0),
  input_mime TEXT NOT NULL CHECK (input_mime IN ('image/jpeg','image/png','image/webp')),
  input_width INTEGER NOT NULL CHECK (input_width > 0),
  input_height INTEGER NOT NULL CHECK (input_height > 0),
  provider_request_id TEXT,
  provider_status_raw TEXT,
  error_code TEXT,
  debit_outcome TEXT NOT NULL DEFAULT 'zero' CHECK (debit_outcome IN ('zero','trial_consumed','credits_debited')),
  retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count BETWEEN 0 AND 1),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  input_moderation_passed_at INTEGER NOT NULL DEFAULT 0,
  retention_deadline_at INTEGER,
  retention_deleted_at INTEGER,
  retention_input_object_key TEXT,
  retention_output_object_key TEXT,
  referrer_host TEXT,
  quote_id TEXT REFERENCES restoration_quotes(quote_id),
  catalog_version TEXT,
  spec_version TEXT,
  phase TEXT,
  normalized_sha256 TEXT,
  normalized_object_key TEXT,
  cost_credits INTEGER,
  free_principal_id TEXT,
  waiting_expires_at INTEGER,
  completed_at INTEGER,
  delete_requested_at INTEGER,
  CHECK ((state = 'succeeded') OR output_object_key IS NULL),
  CHECK ((state = 'succeeded') OR debit_outcome = 'zero')
);
INSERT INTO jobs_r12 SELECT
  job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,
  provider_request_id,provider_status_raw,error_code,debit_outcome,retry_count,created_at,updated_at,input_moderation_passed_at,retention_deadline_at,retention_deleted_at,NULL,NULL,
  quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at,completed_at,delete_requested_at,NULL
  FROM jobs;
DROP TABLE jobs;
ALTER TABLE jobs_r12 RENAME TO jobs;
CREATE INDEX idx_jobs_input_moderation_passed_at ON jobs(input_moderation_passed_at, state);
CREATE INDEX idx_jobs_retention_due ON jobs(retention_deadline_at, state);

CREATE TABLE audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT REFERENCES visitors(visitor_id),
  job_id TEXT REFERENCES jobs(job_id),
  event TEXT NOT NULL,
  details TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  stripe_event_id TEXT REFERENCES stripe_events(event_id)
);
INSERT INTO audit_events SELECT * FROM r12_audit_events_backup;
DROP TABLE r12_audit_events_backup;
CREATE UNIQUE INDEX idx_audit_stripe_event_once ON audit_events(stripe_event_id) WHERE stripe_event_id IS NOT NULL;

CREATE TABLE credit_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL UNIQUE REFERENCES jobs(job_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  event TEXT NOT NULL CHECK(event='generation_succeeded'),
  delta_credits INTEGER NOT NULL CHECK(delta_credits IN (1,-5,-10,-20)),
  tier TEXT NOT NULL CHECK(tier IN ('sd','hd','hd_premium')),
  source TEXT NOT NULL CHECK(source IN ('trial','subscription','pack')),
  created_at INTEGER NOT NULL
);
INSERT INTO credit_transactions SELECT * FROM r12_credit_transactions_backup;
DROP TABLE r12_credit_transactions_backup;

CREATE TABLE credit_debit_lots (
  job_id TEXT NOT NULL REFERENCES jobs(job_id),
  lot_id TEXT NOT NULL REFERENCES pack_credit_lots(lot_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  credits INTEGER NOT NULL CHECK(credits>0),
  source TEXT NOT NULL CHECK(source IN ('pack','subscription')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(job_id,lot_id)
);
INSERT INTO credit_debit_lots SELECT * FROM r12_credit_debit_lots_backup;
DROP TABLE r12_credit_debit_lots_backup;
CREATE INDEX idx_credit_debit_lots_visitor ON credit_debit_lots(visitor_id,created_at);

CREATE TABLE generation_reservations (
  job_id TEXT PRIMARY KEY REFERENCES jobs(job_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  source TEXT NOT NULL CHECK(source IN ('trial','credits')),
  cost INTEGER NOT NULL CHECK(cost IN (0,5,10,20)),
  status TEXT NOT NULL CHECK(status IN ('reserved','unknown','settled','released')),
  submission_started INTEGER NOT NULL DEFAULT 0 CHECK(submission_started IN (0,1)),
  provider_request_id TEXT,
  created_at INTEGER NOT NULL
);
INSERT INTO generation_reservations SELECT * FROM r12_generation_reservations_backup;
DROP TABLE r12_generation_reservations_backup;
CREATE UNIQUE INDEX one_active_trial ON generation_reservations(visitor_id) WHERE source='trial' AND status IN ('reserved','unknown');

CREATE TABLE generation_allocations (
  job_id TEXT NOT NULL REFERENCES generation_reservations(job_id),
  source TEXT NOT NULL CHECK(source IN ('pack','subscription')),
  lot_id TEXT NOT NULL,
  credits INTEGER NOT NULL CHECK(credits>0),
  PRIMARY KEY(job_id,source,lot_id)
);
INSERT INTO generation_allocations SELECT * FROM r12_generation_allocations_backup;
DROP TABLE r12_generation_allocations_backup;
ALTER TABLE generation_reservations ADD COLUMN catalog_version TEXT;
ALTER TABLE generation_reservations ADD COLUMN spec_version TEXT;
ALTER TABLE generation_reservations ADD COLUMN principal_id TEXT;
ALTER TABLE generation_reservations ADD COLUMN attempt_no INTEGER NOT NULL DEFAULT 0;
ALTER TABLE pack_credit_lots ADD COLUMN catalog_version TEXT;
ALTER TABLE pack_credit_lots ADD COLUMN spec_version TEXT;
ALTER TABLE subscription_credit_periods ADD COLUMN catalog_version TEXT;
ALTER TABLE subscription_credit_periods ADD COLUMN spec_version TEXT;
ALTER TABLE stripe_checkout_sessions ADD COLUMN catalog_version TEXT;
ALTER TABLE stripe_checkout_sessions ADD COLUMN spec_version TEXT;
ALTER TABLE stripe_checkout_sessions ADD COLUMN amount_cents INTEGER;
ALTER TABLE stripe_checkout_sessions ADD COLUMN credits INTEGER;
ALTER TABLE stripe_checkout_sessions ADD COLUMN currency TEXT;
ALTER TABLE subscriptions ADD COLUMN catalog_version TEXT;
ALTER TABLE subscriptions ADD COLUMN spec_version TEXT;

CREATE UNIQUE INDEX one_r12_ready_quote_per_visitor ON restoration_quotes(visitor_id) WHERE state='ready';
CREATE TABLE free_principals (
 principal_id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('google','legacy_once')), google_identity_id TEXT UNIQUE REFERENCES account_identities(identity_id),
 last_success_at INTEGER, next_eligible_at INTEGER, legacy_time_anchor_at INTEGER, legacy_once_used INTEGER NOT NULL DEFAULT 0 CHECK(legacy_once_used IN (0,1)),
 reconciliation_required INTEGER NOT NULL DEFAULT 0 CHECK(reconciliation_required IN (0,1)), revision INTEGER NOT NULL DEFAULT 0,
 CHECK((kind='google' AND google_identity_id IS NOT NULL) OR (kind='legacy_once' AND google_identity_id IS NULL))
);
CREATE TABLE free_identity_aliases (visitor_id TEXT PRIMARY KEY REFERENCES visitors(visitor_id), principal_id TEXT NOT NULL REFERENCES free_principals(principal_id), verified_identity_id TEXT REFERENCES account_identities(identity_id), linked_at INTEGER NOT NULL);
-- Existing Google OIDC subjects are already exact account identities. Preserve
-- their historical trial state on an account-bound principal instead of first
-- issuing an anonymous legacy alias and then letting the first post-migration
-- sign-in create a fresh principal. A visitor with multiple old identities is
-- deliberately quarantined: no identity/alias winner is guessed from email or
-- row order, and every involved principal requires reconciliation.
INSERT INTO free_principals(principal_id,kind,google_identity_id,last_success_at,next_eligible_at,legacy_once_used,reconciliation_required)
SELECT 'google_' || i.identity_id,
       'google',
       i.identity_id,
       (SELECT MIN(t.created_at) FROM credit_transactions t WHERE t.visitor_id=v.visitor_id AND t.source='trial' AND t.event='generation_succeeded'),
       CASE WHEN (SELECT MIN(t.created_at) FROM credit_transactions t WHERE t.visitor_id=v.visitor_id AND t.source='trial' AND t.event='generation_succeeded') IS NOT NULL
         THEN (SELECT MIN(t.created_at) FROM credit_transactions t WHERE t.visitor_id=v.visitor_id AND t.source='trial' AND t.event='generation_succeeded') + 2592000
         ELSE NULL END,
       CASE WHEN COALESCE(v.free_trial_succeeded_total,0)>0 THEN 1 ELSE 0 END,
       CASE WHEN (SELECT count(*) FROM account_identities sibling WHERE sibling.provider='google' AND sibling.visitor_id=v.visitor_id)>1 THEN 1 ELSE 0 END
FROM account_identities i JOIN visitors v ON v.visitor_id=i.visitor_id
WHERE i.provider='google';
-- Visitors without an existing exact Google subject retain the one-time
-- anonymous compatibility record. New R12 visitors have no alias and must
-- authenticate before receiving a renewable free opportunity.
INSERT INTO free_principals(principal_id,kind,last_success_at,next_eligible_at,legacy_once_used)
SELECT 'legacy_' || v.visitor_id,
       'legacy_once',
       (SELECT MIN(t.created_at) FROM credit_transactions t WHERE t.visitor_id=v.visitor_id AND t.source='trial' AND t.event='generation_succeeded'),
       CASE WHEN (SELECT MIN(t.created_at) FROM credit_transactions t WHERE t.visitor_id=v.visitor_id AND t.source='trial' AND t.event='generation_succeeded') IS NOT NULL
         THEN (SELECT MIN(t.created_at) FROM credit_transactions t WHERE t.visitor_id=v.visitor_id AND t.source='trial' AND t.event='generation_succeeded') + 2592000
         ELSE NULL END,
       CASE WHEN COALESCE(v.free_trial_succeeded_total,0)>0 THEN 1 ELSE 0 END
FROM visitors v
WHERE NOT EXISTS(SELECT 1 FROM account_identities i WHERE i.provider='google' AND i.visitor_id=v.visitor_id);
INSERT INTO free_identity_aliases(visitor_id,principal_id,verified_identity_id,linked_at)
SELECT i.visitor_id,'google_' || i.identity_id,i.identity_id,v.created_at
FROM account_identities i JOIN visitors v ON v.visitor_id=i.visitor_id
WHERE i.provider='google'
  AND (SELECT count(*) FROM account_identities sibling WHERE sibling.provider='google' AND sibling.visitor_id=i.visitor_id)=1;
INSERT INTO free_identity_aliases(visitor_id,principal_id,verified_identity_id,linked_at)
SELECT v.visitor_id,'legacy_' || v.visitor_id,NULL,v.created_at
FROM visitors v
WHERE NOT EXISTS(SELECT 1 FROM account_identities i WHERE i.provider='google' AND i.visitor_id=v.visitor_id);
-- Pre-R12 trial reservations may already represent an external submit or an
-- otherwise indeterminate outcome. Keep the reservation row and provider ID
-- intact, but quarantine the migrated principal so neither a Google sign-in
-- nor a legacy alias can turn that unresolved hold into a new free dispatch.
UPDATE free_principals
SET reconciliation_required=1,
    revision=revision+1
WHERE EXISTS (
  SELECT 1
  FROM free_identity_aliases a
  JOIN generation_reservations r ON r.visitor_id=a.visitor_id
  WHERE a.principal_id=free_principals.principal_id
    AND r.source='trial'
    AND r.status IN ('reserved','unknown')
);
CREATE TABLE free_daily_capacity (utc_day_start INTEGER PRIMARY KEY, successes INTEGER NOT NULL DEFAULT 0 CHECK(successes BETWEEN 0 AND 200));
CREATE TABLE free_success_holds (job_id TEXT PRIMARY KEY REFERENCES jobs(job_id), attempt_id TEXT NOT NULL UNIQUE, principal_id TEXT NOT NULL REFERENCES free_principals(principal_id), reserved_at INTEGER NOT NULL);
-- A free principal can have at most one unresolved success hold.  This is a
-- database invariant (not merely the scheduler's read-time check), so two
-- workers racing on separate connections cannot reserve the same opportunity.
CREATE UNIQUE INDEX one_free_success_hold_per_principal ON free_success_holds(principal_id);
CREATE TABLE restore_scheduler (singleton_id INTEGER PRIMARY KEY CHECK(singleton_id=1), active_provider_job_id TEXT UNIQUE, active_free_job_id TEXT UNIQUE, next_dispatch_at INTEGER NOT NULL DEFAULT 0, waiting_free_count INTEGER NOT NULL DEFAULT 0 CHECK(waiting_free_count BETWEEN 0 AND 200), paid_burst INTEGER NOT NULL DEFAULT 0 CHECK(paid_burst BETWEEN 0 AND 4), revision INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO restore_scheduler(singleton_id) VALUES(1);
CREATE TABLE generation_attempts (
 attempt_id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(job_id), attempt_no INTEGER NOT NULL CHECK(attempt_no IN (0,1)), principal_id TEXT REFERENCES free_principals(principal_id),
 catalog_version TEXT NOT NULL, spec_version TEXT NOT NULL, normalized_sha256 TEXT NOT NULL, dispatch_token TEXT NOT NULL UNIQUE, claim_at INTEGER NOT NULL, claim_lease_expires_at INTEGER NOT NULL,
 provider_request_id TEXT UNIQUE, state TEXT NOT NULL CHECK(state IN ('claimed','submitted','unknown','succeeded','failed','not_sent')), terminal_observed_at INTEGER,
 reserved_usd_micros INTEGER NOT NULL CHECK(reserved_usd_micros>0), budget_policy_version TEXT NOT NULL, UNIQUE(job_id,attempt_no)
);
CREATE TABLE generation_outbox (job_id TEXT NOT NULL REFERENCES jobs(job_id), attempt_no INTEGER NOT NULL, class TEXT NOT NULL CHECK(class IN ('free','paid')), not_before INTEGER NOT NULL, expires_at INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('pending','claimed','delivered','canceled','expired')), dispatch_token TEXT, PRIMARY KEY(job_id,attempt_no));
CREATE TABLE safety_budget_counters (scope TEXT NOT NULL, window_start INTEGER NOT NULL, action TEXT NOT NULL CHECK(action IN ('prepare','normalize','moderate','provider')), attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0), reserved_usd_micros INTEGER NOT NULL DEFAULT 0 CHECK(reserved_usd_micros>=0), PRIMARY KEY(scope,window_start,action));
CREATE INDEX idx_generation_outbox_due ON generation_outbox(state,not_before,expires_at);
CREATE INDEX idx_generation_attempts_reconcile ON generation_attempts(state,claim_lease_expires_at,terminal_observed_at);
CREATE INDEX idx_free_holds_principal ON free_success_holds(principal_id,reserved_at);
CREATE TABLE catalog_price_registry (catalog_version TEXT NOT NULL, plan TEXT NOT NULL, spec_version TEXT NOT NULL, price_id TEXT NOT NULL UNIQUE, product_id TEXT NOT NULL, currency TEXT NOT NULL CHECK(currency='usd'), amount_cents INTEGER NOT NULL CHECK(amount_cents>0), credits INTEGER NOT NULL CHECK(credits>0), mode TEXT NOT NULL CHECK(mode IN ('payment','subscription')), recurring_interval TEXT, recurring_interval_count INTEGER, livemode INTEGER NOT NULL CHECK(livemode IN (0,1)), active INTEGER NOT NULL CHECK(active IN (0,1)), verified_at INTEGER NOT NULL, verification_source TEXT NOT NULL, PRIMARY KEY(catalog_version,plan));
CREATE TABLE r12_checkout_sessions (
 session_id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), plan TEXT NOT NULL,
 price_id TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('payment','subscription')),
 catalog_version TEXT NOT NULL CHECK(catalog_version='r12_20260911'), spec_version TEXT NOT NULL CHECK(spec_version='r12_pixels_v1'),
 amount_cents INTEGER NOT NULL CHECK(amount_cents>0), credits INTEGER NOT NULL CHECK(credits>0), currency TEXT NOT NULL CHECK(currency='usd'),
 created_at INTEGER NOT NULL, fulfilled_at INTEGER
);
CREATE TABLE r12_stripe_pack_purchases (
 session_id TEXT PRIMARY KEY REFERENCES r12_checkout_sessions(session_id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), plan TEXT NOT NULL, price_id TEXT NOT NULL,
 credits_granted INTEGER NOT NULL CHECK(credits_granted>0), customer_id TEXT NOT NULL, payment_intent_id TEXT NOT NULL UNIQUE, stripe_event_id TEXT NOT NULL UNIQUE REFERENCES stripe_events(event_id), created_at INTEGER NOT NULL
);
CREATE TABLE r12_pack_credit_lots (
 lot_id TEXT PRIMARY KEY, session_id TEXT NOT NULL UNIQUE REFERENCES r12_checkout_sessions(session_id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), granted_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 payment_intent_id TEXT NOT NULL UNIQUE, amount_paid_minor INTEGER NOT NULL, currency TEXT NOT NULL CHECK(currency='usd'), credits_granted INTEGER NOT NULL CHECK(credits_granted>0), credits_remaining INTEGER NOT NULL CHECK(credits_remaining>=0), credits_used INTEGER NOT NULL DEFAULT 0 CHECK(credits_used>=0), credits_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_reserved>=0), credits_job_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_job_reserved>=0), refunded_minor INTEGER NOT NULL DEFAULT 0 CHECK(refunded_minor>=0), credits_refunded INTEGER NOT NULL DEFAULT 0 CHECK(credits_refunded>=0), status TEXT NOT NULL CHECK(status IN ('active','expired','refund_pending','refunded','disputed')), created_at INTEGER NOT NULL, CHECK(credits_remaining+credits_used+credits_refunded=credits_granted), CHECK(credits_reserved+credits_job_reserved<=credits_remaining)
);
CREATE TABLE r12_pack_refund_requests (
 refund_id TEXT PRIMARY KEY, lot_id TEXT NOT NULL REFERENCES r12_pack_credit_lots(lot_id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), refundable_credits INTEGER NOT NULL CHECK(refundable_credits>=0), amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), stripe_refund_id TEXT UNIQUE,
 idempotency_key TEXT NOT NULL UNIQUE, status TEXT NOT NULL CHECK(status IN ('reserved','pending','unknown','succeeded','failed')), failure_code TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX one_unresolved_or_successful_r12_refund ON r12_pack_refund_requests(lot_id) WHERE status!='failed';
-- R12 monthly credits are immutable period grants. They deliberately do not
-- share the legacy subscription table, so an old 1499-cent subscription can
-- never be interpreted as the new 1000-credit plan.
CREATE TABLE r12_subscriptions (
 subscription_id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), customer_id TEXT NOT NULL,
 price_id TEXT NOT NULL, plan TEXT NOT NULL, catalog_version TEXT NOT NULL CHECK(catalog_version='r12_20260911'),
 spec_version TEXT NOT NULL CHECK(spec_version='r12_pixels_v1'), status TEXT NOT NULL CHECK(status IN ('active','canceled','cancelled')),
 current_period_start INTEGER NOT NULL, current_period_end INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
 UNIQUE(visitor_id), UNIQUE(customer_id)
);
CREATE TABLE r12_subscription_credit_periods (
 period_id TEXT PRIMARY KEY, invoice_id TEXT NOT NULL UNIQUE, subscription_id TEXT NOT NULL REFERENCES r12_subscriptions(subscription_id),
 visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), period_start INTEGER NOT NULL, period_end INTEGER NOT NULL,
 credits_granted INTEGER NOT NULL CHECK(credits_granted>0), credits_remaining INTEGER NOT NULL CHECK(credits_remaining>=0),
 credits_used INTEGER NOT NULL DEFAULT 0 CHECK(credits_used>=0), credits_job_reserved INTEGER NOT NULL DEFAULT 0 CHECK(credits_job_reserved>=0),
 catalog_version TEXT NOT NULL CHECK(catalog_version='r12_20260911'), spec_version TEXT NOT NULL CHECK(spec_version='r12_pixels_v1'),
 payment_intent_id TEXT, charge_id TEXT, created_at INTEGER NOT NULL,
 UNIQUE(subscription_id,period_start,period_end), CHECK(credits_remaining+credits_used=credits_granted), CHECK(period_end>period_start)
);
CREATE TABLE r12_stripe_payment_links (
 invoice_id TEXT PRIMARY KEY REFERENCES r12_subscription_credit_periods(invoice_id), visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
 customer_id TEXT NOT NULL, subscription_id TEXT NOT NULL, payment_intent_id TEXT, charge_id TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
-- R12 allocations remain versioned all the way through settlement/release.
ALTER TABLE generation_allocations RENAME TO generation_allocations_legacy;
CREATE TABLE generation_allocations (
  job_id TEXT NOT NULL REFERENCES generation_reservations(job_id),
  source TEXT NOT NULL CHECK(source IN ('pack','subscription','r12_pack','r12_subscription')),
  lot_id TEXT NOT NULL, credits INTEGER NOT NULL CHECK(credits>0),
  catalog_version TEXT,
  spec_version TEXT,
  CHECK ((catalog_version IS NULL AND spec_version IS NULL)
    OR (catalog_version='r12_20260911' AND spec_version='r12_pixels_v1')
    OR (catalog_version='legacy_r11' AND spec_version='legacy_preserved')),
  PRIMARY KEY(job_id,source,lot_id)
);
INSERT INTO generation_allocations(job_id,source,lot_id,credits)
SELECT job_id,source,lot_id,credits FROM generation_allocations_legacy;
DROP TABLE generation_allocations_legacy;
