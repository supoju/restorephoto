-- Forward-only repair for an authorized event database. Historical migrations
-- remain immutable. Preserve the source table, including unrecognized values,
-- and let constraint failures abort rather than silently discard events.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

ALTER TABLE shipsite_events RENAME TO shipsite_events_before_0020;

CREATE TABLE shipsite_events (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL CHECK (CASE WHEN json_valid(props) THEN json_type(props) = 'object' ELSE 0 END),
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

-- As in 0018, SQLite resolves the first matching column in a derived table.
-- Supply defaults only for absent columns, not by ordinal position. Support
-- canonical five/six-column rows and common legacy aliases. Unknown required
-- names or times fail closed; never manufacture an occurrence or its time.
WITH legacy AS (
  SELECT original.*, NULL AS id, NULL AS event_id,
    NULL AS name, NULL AS event_name, NULL AS event,
    NULL AS path, NULL AS page_path,
    NULL AS props, NULL AS props_json, NULL AS properties,
    NULL AS occurred_at, NULL AS created_at, NULL AS timestamp,
    NULL AS sid, NULL AS session_id
  FROM shipsite_events_before_0020 AS original
), normalized AS (
  SELECT CAST(COALESCE(id, event_id) AS TEXT) AS event_key,
    COALESCE(name, event_name, event) AS event_name_value,
    COALESCE(path, page_path, '/') AS event_path,
    CAST(COALESCE(props, props_json, properties, '{}') AS TEXT) AS payload,
    CAST(COALESCE(occurred_at, created_at, timestamp) AS TEXT) AS event_time,
    COALESCE(sid, session_id, '') AS visit
  FROM legacy
)
INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid)
SELECT event_key, event_name_value, event_path,
  CASE WHEN json_valid(payload) THEN
    CASE WHEN json_type(payload) = 'object' THEN payload ELSE '{}' END
    ELSE '{}' END,
  CASE
    WHEN length(event_time) = 13 AND event_time NOT GLOB '*[^0-9]*'
      THEN strftime('%Y-%m-%dT%H:%M:%fZ', CAST(event_time AS INTEGER) / 1000.0, 'unixepoch')
    WHEN length(event_time) BETWEEN 1 AND 10 AND event_time NOT GLOB '*[^0-9]*'
      THEN strftime('%Y-%m-%dT%H:%M:%fZ', CAST(event_time AS INTEGER), 'unixepoch')
    ELSE strftime('%Y-%m-%dT%H:%M:%fZ', event_time)
  END,
  visit
FROM normalized;

CREATE INDEX idx_shipsite_events_0020_occurred_at ON shipsite_events(occurred_at);
CREATE INDEX idx_shipsite_events_0020_name_time ON shipsite_events(name, occurred_at);

-- A separately provisioned event target also needs the existing rate limiter.
CREATE TABLE IF NOT EXISTS shipsite_event_rate_windows (
  bucket TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts > 0)
);
CREATE INDEX IF NOT EXISTS idx_shipsite_event_rate_window ON shipsite_event_rate_windows(window_start);
