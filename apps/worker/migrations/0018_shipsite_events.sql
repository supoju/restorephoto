-- The application migrations through 0017 do not provision this table.
-- Shipsite may already have provisioned either the original five-column
-- table or its six-column session-aware successor outside that history.
-- SQLite has no ADD COLUMN IF NOT EXISTS. Keep the original intact under
-- a migration-specific name, and copy by column name, never by position.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  props TEXT,
  occurred_at TEXT
);

ALTER TABLE shipsite_events RENAME TO shipsite_events_before_0018;

CREATE TABLE shipsite_events (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

-- SQLite resolves the first sid in this derived table. If the old table
-- has no sid, the appended empty string is the only column of that name.
-- A conflicting id or incompatible required value aborts the migration;
-- do not ignore, overwrite or delete a historical event.
INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid)
SELECT id, name, path, props, occurred_at, COALESCE(sid, '')
FROM (SELECT legacy.*, '' AS sid FROM shipsite_events_before_0018 AS legacy);

CREATE INDEX idx_shipsite_events_0018_occurred_at ON shipsite_events(occurred_at);

-- No retention trigger or event deletion. Rate counters are independent
-- of the owner's event history and contain only a keyed window digest.
CREATE TABLE shipsite_event_rate_windows (
  bucket TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts > 0)
);
CREATE INDEX idx_shipsite_event_rate_window ON shipsite_event_rate_windows(window_start);
