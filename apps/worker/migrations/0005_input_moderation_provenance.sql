-- Input moderation provenance for the durable queue handoff.
-- A positive timestamp proves the upload request completed the fail-closed
-- input moderation gate before its R2 object and job were committed.
ALTER TABLE jobs ADD COLUMN input_moderation_passed_at INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_jobs_input_moderation_passed_at
  ON jobs(input_moderation_passed_at, state);
