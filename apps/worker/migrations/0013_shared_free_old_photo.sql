-- Forward-only shared free whole-photo eligibility; preserve all ledgers, rows and types.
-- Forward-only credit/type release. Apply as ONE D1 migration transaction.
-- Never disable foreign_keys. Snapshot children before dropping parents: simply
-- renaming a referenced parent rewrites inbound FKs to the backup name, and
-- DROP/rename with deferred checks alone is not safe for populated D1 databases.
-- Recreate the entire inbound dependency closure, retaining IDs, indexes,
-- opaque provider fields, historical costs and AUTOINCREMENT high-water marks.
PRAGMA defer_foreign_keys = ON;
CREATE TABLE release_sequence_backup AS SELECT * FROM sqlite_sequence;


CREATE TABLE release_restoration_quotes_backup AS SELECT * FROM restoration_quotes;

CREATE TABLE release_jobs_backup AS SELECT * FROM jobs;

CREATE TABLE release_audit_events_backup AS SELECT * FROM audit_events;

CREATE TABLE release_credit_transactions_backup AS SELECT * FROM credit_transactions;

CREATE TABLE release_credit_debit_lots_backup AS SELECT * FROM credit_debit_lots;

CREATE TABLE release_generation_reservations_backup AS SELECT * FROM generation_reservations;

CREATE TABLE release_free_success_holds_backup AS SELECT * FROM free_success_holds;

CREATE TABLE release_generation_attempts_backup AS SELECT * FROM generation_attempts;

CREATE TABLE release_generation_outbox_backup AS SELECT * FROM generation_outbox;

CREATE TABLE release_generation_allocations_backup AS SELECT * FROM generation_allocations;

DROP TABLE generation_allocations;

DROP TABLE generation_outbox;

DROP TABLE generation_attempts;

DROP TABLE free_success_holds;

DROP TABLE generation_reservations;

DROP TABLE credit_debit_lots;

DROP TABLE credit_transactions;

DROP TABLE audit_events;

DROP TABLE jobs;

DROP TABLE restoration_quotes;

CREATE TABLE restoration_quotes (
 quote_id TEXT PRIMARY KEY, visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id), quote_version INTEGER NOT NULL CHECK(quote_version=1), request_hash TEXT NOT NULL,
 catalog_version TEXT NOT NULL, spec_version TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('free','paid')), target_long_side INTEGER,
 original_sha256 TEXT NOT NULL, normalized_sha256 TEXT NOT NULL, normalized_object_key TEXT NOT NULL UNIQUE, source_width INTEGER NOT NULL, source_height INTEGER NOT NULL,
 input_width INTEGER NOT NULL, input_height INTEGER NOT NULL, input_bytes INTEGER NOT NULL, cost_credits INTEGER NOT NULL CHECK(cost_credits IN (0,1,4,5,10,20)),
 resize_consent INTEGER NOT NULL CHECK(resize_consent IN (0,1)), normalizer_version TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 retention_deadline_at INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('ready','consumed','superseded','expired','deleted')), job_id TEXT UNIQUE
, restoration_type TEXT NOT NULL DEFAULT 'face' CHECK(restoration_type IN ('face','old_photo')), CHECK((restoration_type='face' AND cost_credits IN (0,1,5,10,20)) OR (restoration_type='old_photo' AND ((cost_credits=4 AND mode='paid') OR (cost_credits=0 AND mode='free'))))
);

CREATE TABLE "jobs" (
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
  restoration_type TEXT NOT NULL DEFAULT 'face' CHECK(restoration_type IN ('face','old_photo')),
  CHECK ((state = 'succeeded') OR output_object_key IS NULL),
  CHECK ((state = 'succeeded') OR debit_outcome = 'zero'),
  CHECK((restoration_type='face' AND (cost_credits IS NULL OR cost_credits IN (0,1,5,10,20))) OR (restoration_type='old_photo' AND cost_credits IS NOT NULL AND cost_credits IN (0,4)))
);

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

CREATE TABLE credit_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL UNIQUE REFERENCES jobs(job_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  event TEXT NOT NULL CHECK(event='generation_succeeded'),
  delta_credits INTEGER NOT NULL CHECK(delta_credits IN (1,-1,-4,-5,-10,-20)),
  tier TEXT NOT NULL CHECK(tier IN ('sd','hd','hd_premium')),
  source TEXT NOT NULL CHECK(source IN ('trial','subscription','pack')),
  created_at INTEGER NOT NULL
);

CREATE TABLE credit_debit_lots (
  job_id TEXT NOT NULL REFERENCES jobs(job_id),
  lot_id TEXT NOT NULL REFERENCES pack_credit_lots(lot_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  credits INTEGER NOT NULL CHECK(credits>0),
  source TEXT NOT NULL CHECK(source IN ('pack','subscription')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(job_id,lot_id)
);

CREATE TABLE generation_reservations (
  job_id TEXT PRIMARY KEY REFERENCES jobs(job_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  source TEXT NOT NULL CHECK(source IN ('trial','credits')),
  cost INTEGER NOT NULL CHECK(cost IN (0,1,4,5,10,20)),
  status TEXT NOT NULL CHECK(status IN ('reserved','unknown','settled','released')),
  submission_started INTEGER NOT NULL DEFAULT 0 CHECK(submission_started IN (0,1)),
  provider_request_id TEXT,
  created_at INTEGER NOT NULL
, catalog_version TEXT, spec_version TEXT, principal_id TEXT, attempt_no INTEGER NOT NULL DEFAULT 0);

CREATE TABLE free_success_holds (job_id TEXT PRIMARY KEY REFERENCES jobs(job_id), attempt_id TEXT NOT NULL UNIQUE, principal_id TEXT NOT NULL REFERENCES free_principals(principal_id), reserved_at INTEGER NOT NULL);

CREATE TABLE generation_attempts (
 attempt_id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(job_id), attempt_no INTEGER NOT NULL CHECK(attempt_no IN (0,1)), principal_id TEXT REFERENCES free_principals(principal_id),
 catalog_version TEXT NOT NULL, spec_version TEXT NOT NULL, normalized_sha256 TEXT NOT NULL, dispatch_token TEXT NOT NULL UNIQUE, claim_at INTEGER NOT NULL, claim_lease_expires_at INTEGER NOT NULL,
 provider_request_id TEXT UNIQUE, state TEXT NOT NULL CHECK(state IN ('claimed','submitted','unknown','succeeded','failed','not_sent')), terminal_observed_at INTEGER,
 reserved_usd_micros INTEGER NOT NULL CHECK(reserved_usd_micros>0), budget_policy_version TEXT NOT NULL, UNIQUE(job_id,attempt_no)
);

CREATE TABLE generation_outbox (job_id TEXT NOT NULL REFERENCES jobs(job_id), attempt_no INTEGER NOT NULL, class TEXT NOT NULL CHECK(class IN ('free','paid')), not_before INTEGER NOT NULL, expires_at INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('pending','claimed','delivered','canceled','expired')), dispatch_token TEXT, PRIMARY KEY(job_id,attempt_no));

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

-- Copy every original column, including existing old_photo restoration types.

INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id,restoration_type) SELECT quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id,restoration_type FROM release_restoration_quotes_backup;

INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,provider_request_id,provider_status_raw,error_code,debit_outcome,retry_count,created_at,updated_at,input_moderation_passed_at,retention_deadline_at,retention_deleted_at,retention_input_object_key,retention_output_object_key,referrer_host,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at,completed_at,delete_requested_at,restoration_type) SELECT job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,provider_request_id,provider_status_raw,error_code,debit_outcome,retry_count,created_at,updated_at,input_moderation_passed_at,retention_deadline_at,retention_deleted_at,retention_input_object_key,retention_output_object_key,referrer_host,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at,completed_at,delete_requested_at,restoration_type FROM release_jobs_backup;

INSERT INTO audit_events(id,visitor_id,job_id,event,details,actor,created_at,stripe_event_id) SELECT id,visitor_id,job_id,event,details,actor,created_at,stripe_event_id FROM release_audit_events_backup;

INSERT INTO credit_transactions(id,job_id,visitor_id,event,delta_credits,tier,source,created_at) SELECT id,job_id,visitor_id,event,delta_credits,tier,source,created_at FROM release_credit_transactions_backup;

INSERT INTO credit_debit_lots(job_id,lot_id,visitor_id,credits,source,created_at) SELECT job_id,lot_id,visitor_id,credits,source,created_at FROM release_credit_debit_lots_backup;

INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at,catalog_version,spec_version,principal_id,attempt_no) SELECT job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at,catalog_version,spec_version,principal_id,attempt_no FROM release_generation_reservations_backup;

INSERT INTO free_success_holds(job_id,attempt_id,principal_id,reserved_at) SELECT job_id,attempt_id,principal_id,reserved_at FROM release_free_success_holds_backup;

INSERT INTO generation_attempts(attempt_id,job_id,attempt_no,principal_id,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,provider_request_id,state,terminal_observed_at,reserved_usd_micros,budget_policy_version) SELECT attempt_id,job_id,attempt_no,principal_id,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,provider_request_id,state,terminal_observed_at,reserved_usd_micros,budget_policy_version FROM release_generation_attempts_backup;

INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state,dispatch_token) SELECT job_id,attempt_no,class,not_before,expires_at,state,dispatch_token FROM release_generation_outbox_backup;

INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) SELECT job_id,source,lot_id,credits,catalog_version,spec_version FROM release_generation_allocations_backup;

CREATE INDEX idx_jobs_input_moderation_passed_at ON jobs(input_moderation_passed_at, state);

CREATE INDEX idx_jobs_retention_due ON jobs(retention_deadline_at, state);

CREATE UNIQUE INDEX idx_audit_stripe_event_once ON audit_events(stripe_event_id) WHERE stripe_event_id IS NOT NULL;

CREATE INDEX idx_credit_debit_lots_visitor ON credit_debit_lots(visitor_id,created_at);

CREATE UNIQUE INDEX one_active_trial ON generation_reservations(visitor_id) WHERE source='trial' AND status IN ('reserved','unknown');

CREATE UNIQUE INDEX one_r12_ready_quote_per_visitor ON restoration_quotes(visitor_id) WHERE state='ready';

CREATE UNIQUE INDEX one_free_success_hold_per_principal ON free_success_holds(principal_id);

CREATE INDEX idx_generation_outbox_due ON generation_outbox(state,not_before,expires_at);

CREATE INDEX idx_generation_attempts_reconcile ON generation_attempts(state,claim_lease_expires_at,terminal_observed_at);

CREATE INDEX idx_free_holds_principal ON free_success_holds(principal_id,reserved_at);

-- Mode consistency for new intents; old rows (including unusual legacy mode/cost
-- pairs) remain untouched and can still receive state/retention updates.

CREATE TRIGGER restoration_quotes_new_mode_insert BEFORE INSERT ON restoration_quotes WHEN (NEW.cost_credits=0 AND NEW.mode<>'free') OR (NEW.cost_credits IN (1,4) AND NEW.mode<>'paid') BEGIN SELECT RAISE(ABORT,'constraint: invalid restoration mode/cost'); END;

CREATE TRIGGER restoration_quotes_new_mode_update BEFORE UPDATE OF mode,cost_credits,restoration_type ON restoration_quotes WHEN (NEW.cost_credits=0 AND NEW.mode<>'free') OR (NEW.cost_credits IN (1,4) AND NEW.mode<>'paid') BEGIN SELECT RAISE(ABORT,'constraint: invalid restoration mode/cost'); END;

DROP TABLE release_restoration_quotes_backup;

DROP TABLE release_jobs_backup;

DROP TABLE release_audit_events_backup;

DROP TABLE release_credit_transactions_backup;

DROP TABLE release_credit_debit_lots_backup;

DROP TABLE release_generation_reservations_backup;

DROP TABLE release_free_success_holds_backup;

DROP TABLE release_generation_attempts_backup;

DROP TABLE release_generation_outbox_backup;

DROP TABLE release_generation_allocations_backup;

UPDATE sqlite_sequence SET seq=MAX(seq,COALESCE((SELECT seq FROM release_sequence_backup b WHERE b.name=sqlite_sequence.name),0));

INSERT INTO sqlite_sequence(name,seq) SELECT b.name,b.seq FROM release_sequence_backup b WHERE NOT EXISTS(SELECT 1 FROM sqlite_sequence s WHERE s.name=b.name);

DROP TABLE release_sequence_backup;

PRAGMA foreign_key_check;

-- defer_foreign_keys resets automatically at COMMIT; do not clear it early.