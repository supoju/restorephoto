-- Forward-only Shipsite measurement migration. Wrangler owns the transaction.
-- The repository has no earlier event migration. Bootstrap the original
-- five-column layout so a fresh database and a pre-sid database use the
-- same copy path. Keep the source until the complete copy succeeds.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  props TEXT,
  occurred_at TEXT
);

CREATE TABLE shipsite_events_0018 (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(props) AND json_type(props) = 'object'),
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

-- SQLite assigns distinct names to duplicate result columns in a subquery.
-- Existing columns precede the fallback aliases, so an existing sid wins;
-- on the five-column layout the empty fallback supplies it instead. The
-- same projection accommodates older event_name/props_json/created_at names.
WITH source AS (
  SELECT *, NULL AS id, NULL AS name, NULL AS event_name,
    NULL AS path, NULL AS props, NULL AS props_json,
    NULL AS occurred_at, NULL AS created_at, '' AS sid
  FROM shipsite_events
), normalized AS (
  SELECT CAST(id AS TEXT) AS event_id,
    COALESCE(name, event_name) AS event_name,
    COALESCE(path, '/') AS page_path,
    COALESCE(props, props_json, '{}') AS payload,
    COALESCE(occurred_at, created_at) AS event_time,
    COALESCE(sid, '') AS visit_id
  FROM source
)
INSERT INTO shipsite_events_0018(id, name, path, props, occurred_at, sid)
SELECT COALESCE(event_id, 'evt_' || lower(hex(randomblob(8)))),
  event_name,
  page_path,
  CASE WHEN json_valid(payload) THEN
    CASE WHEN json_type(payload) = 'object' THEN CAST(payload AS TEXT)
      ELSE json_object('legacy_value', json(payload)) END
    ELSE json_object('legacy_value', CAST(payload AS TEXT)) END,
  CASE WHEN typeof(event_time) IN ('integer','real') OR
    (CAST(event_time AS TEXT) <> '' AND CAST(event_time AS TEXT) NOT GLOB '*[^0-9]*')
    THEN strftime('%Y-%m-%dT%H:%M:%fZ',
      CASE WHEN CAST(event_time AS REAL) >= 100000000000 THEN CAST(event_time AS REAL) / 1000.0
        ELSE CAST(event_time AS REAL) END, 'unixepoch')
    ELSE strftime('%Y-%m-%dT%H:%M:%fZ', event_time) END,
  CAST(visit_id AS TEXT)
FROM normalized;

-- Never silently skip a conflicting or unconvertible historical row.
-- The constraints above abort the migration before replacing the source.
DROP TABLE shipsite_events;
ALTER TABLE shipsite_events_0018 RENAME TO shipsite_events;
CREATE INDEX idx_shipsite_events_occurred_at ON shipsite_events(occurred_at);
