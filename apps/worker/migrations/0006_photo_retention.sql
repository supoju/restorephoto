-- Durable photo retention: every newly-created job receives a deadline and
-- the scheduled sweep converts it to a minimal tombstone after R2 deletion.
ALTER TABLE jobs ADD COLUMN retention_deadline_at INTEGER;
ALTER TABLE jobs ADD COLUMN retention_deleted_at INTEGER;
UPDATE jobs SET retention_deadline_at = created_at + 86400 WHERE retention_deadline_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_retention_due ON jobs(retention_deadline_at, state);