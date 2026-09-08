-- Google OIDC foundation. Tokens are intentionally never persisted.
CREATE TABLE IF NOT EXISTS account_identities (
  identity_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider = 'google'),
  subject TEXT NOT NULL,
  email TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0,1)),
  profile_name TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(provider, subject)
);
CREATE INDEX IF NOT EXISTS idx_account_identities_visitor ON account_identities(visitor_id);

CREATE TABLE IF NOT EXISTS oauth_transactions (
  transaction_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider = 'google'),
  state_digest TEXT NOT NULL UNIQUE,
  code_verifier_ciphertext TEXT NOT NULL,
  visitor_id TEXT NOT NULL REFERENCES visitors(visitor_id) ON DELETE CASCADE,
  session_binding TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  created_at INTEGER NOT NULL,
  CHECK (expires_at > created_at),
  CHECK (consumed_at IS NULL OR consumed_at >= created_at)
);
CREATE INDEX IF NOT EXISTS idx_oauth_transactions_expiry ON oauth_transactions(expires_at, consumed_at);

CREATE TABLE IF NOT EXISTS account_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT REFERENCES visitors(visitor_id) ON DELETE CASCADE,
  identity_id TEXT REFERENCES account_identities(identity_id) ON DELETE SET NULL,
  event TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
