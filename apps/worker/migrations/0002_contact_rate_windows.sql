PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS contact_rate_windows (
  visitor_id TEXT PRIMARY KEY REFERENCES visitors(visitor_id) ON DELETE CASCADE,
  window_started_at INTEGER NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0)
);
CREATE INDEX IF NOT EXISTS idx_contact_rate_window_expiry ON contact_rate_windows(window_started_at);
