CREATE TABLE shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX idx_shipsite_events_occurred_at ON shipsite_events(occurred_at);

-- Short-lived counters, separate from event rows. Never store the input IP or QA header.
CREATE TABLE shipsite_event_rate_windows (
  window_start INTEGER NOT NULL,
  visitor_key TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (window_start, visitor_key)
);
