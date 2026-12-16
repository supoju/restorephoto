-- 0018 already established the six TEXT columns, the primary key, sid and
-- the occurred_at index. Do not add sid again or replay its legacy backup.
-- Preserve the original representation of every row requiring conversion.
CREATE TABLE shipsite_events_0019_originals AS
SELECT id, name, path, props, occurred_at, sid
FROM shipsite_events
WHERE CASE WHEN json_valid(props) THEN json_type(props) <> 'object' ELSE 1 END
   OR occurred_at NOT GLOB '????-??-??T??:??:??.???Z'
   OR julianday(occurred_at) IS NULL;

-- A malformed legacy payload must not break JSON readers. Its complete
-- original value remains available in the migration-specific archive.
UPDATE shipsite_events
SET props = '{}'
WHERE CASE WHEN json_valid(props) THEN json_type(props) <> 'object' ELSE 1 END;

-- Normalize recognizable legacy Unix seconds, milliseconds and SQLite
-- date strings. The existing NOT NULL constraint aborts on an unknown
-- timestamp rather than inventing an event time or discarding an event.
UPDATE shipsite_events
SET occurred_at = CASE
  WHEN length(occurred_at) = 13 AND occurred_at NOT GLOB '*[^0-9]*'
    THEN strftime('%Y-%m-%dT%H:%M:%fZ', CAST(occurred_at AS INTEGER) / 1000.0, 'unixepoch')
  WHEN length(occurred_at) BETWEEN 1 AND 10 AND occurred_at NOT GLOB '*[^0-9]*'
    THEN strftime('%Y-%m-%dT%H:%M:%fZ', CAST(occurred_at AS INTEGER), 'unixepoch')
  ELSE strftime('%Y-%m-%dT%H:%M:%fZ', occurred_at)
END
WHERE occurred_at NOT GLOB '????-??-??T??:??:??.???Z'
   OR julianday(occurred_at) IS NULL;

-- Keep the existing chronological index and support per-event funnel reads.
CREATE INDEX IF NOT EXISTS idx_shipsite_events_0019_name_time
  ON shipsite_events(name, occurred_at);
