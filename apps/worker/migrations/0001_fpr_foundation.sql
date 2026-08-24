PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS visitors (
  visitor_id TEXT PRIMARY KEY,
  ip_hash_key_version TEXT NOT NULL DEFAULT 'v1',
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  free_trial_succeeded_total INTEGER NOT NULL DEFAULT 0 CHECK (free_trial_succeeded_total BETWEEN 0 AND 1),
  credits_balance INTEGER NOT NULL DEFAULT 0 CHECK (credits_balance >= 0),
  subscription_id TEXT,
  cooldown_until INTEGER,
  abuse_tokens_used_total INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS jobs (
  job_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  state TEXT NOT NULL CHECK (state IN ('created','upload_validated','queued','processing','succeeded','failed','timed_out','moderation_rejected','blocked_at_output','downloaded','deleted','expired')),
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
  CHECK ((state = 'succeeded') OR output_object_key IS NULL),
  CHECK ((state = 'succeeded') OR debit_outcome = 'zero')
);
CREATE TABLE IF NOT EXISTS credit_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL UNIQUE REFERENCES jobs(job_id),
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  event TEXT NOT NULL CHECK (event = 'generation_succeeded'),
  delta_credits INTEGER NOT NULL CHECK (delta_credits IN (1,-5,-10,-20)),
  tier TEXT NOT NULL CHECK (tier IN ('sd','hd','hd_premium')),
  source TEXT NOT NULL CHECK (source IN ('trial','subscription')),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL UNIQUE REFERENCES visitors(visitor_id),
  price_id TEXT NOT NULL,
  status TEXT NOT NULL,
  current_period_start INTEGER,
  current_period_end INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0 CHECK (cancel_at_period_end IN (0,1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  response_body TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (key, method, path)
);
CREATE INDEX IF NOT EXISTS idx_idempotency_expiry ON idempotency_keys(key, expires_at);
CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT REFERENCES visitors(visitor_id),
  job_id TEXT REFERENCES jobs(job_id),
  event TEXT NOT NULL,
  details TEXT NOT NULL,
  actor TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS support_messages (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id),
  topic TEXT NOT NULL,
  name TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'received'
);
CREATE TABLE IF NOT EXISTS stripe_events (
  event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  processed_at INTEGER,
  result TEXT
);
