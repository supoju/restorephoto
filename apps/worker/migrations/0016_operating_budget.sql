-- Append-only local estimated spend. Never release failed/unknown reservations.
CREATE TABLE operating_budget (
 id INTEGER PRIMARY KEY CHECK(id=1), total_reserved INTEGER NOT NULL CHECK(total_reserved>=0),
 utc_day INTEGER NOT NULL, day_reserved INTEGER NOT NULL CHECK(day_reserved>=0)
);
-- Counters are authoritative even if historical attempts have been cleaned up.
-- Undated normalization and any unaccounted historical provider reservations
-- are conservatively charged to the migration UTC day, not erased.
INSERT INTO operating_budget(id,total_reserved,utc_day,day_reserved)
SELECT 1,MAX(
 COALESCE((SELECT SUM(reserved_usd_micros) FROM safety_budget_counters WHERE (scope='restore_total' AND action='provider') OR (scope='normalization_global' AND action='normalize')),0),
 COALESCE((SELECT SUM(reserved_usd_micros) FROM generation_attempts),0)+COALESCE((SELECT reserved_usd_micros FROM safety_budget_counters WHERE scope='normalization_global' AND action='normalize'),0)
),CAST(strftime('%s','now') AS INTEGER)/86400*86400,MAX(
 COALESCE((SELECT SUM(reserved_usd_micros) FROM safety_budget_counters WHERE (scope='restore_total' AND action='provider') OR (scope='normalization_global' AND action='normalize')),0),
 COALESCE((SELECT SUM(reserved_usd_micros) FROM generation_attempts),0)+COALESCE((SELECT reserved_usd_micros FROM safety_budget_counters WHERE scope='normalization_global' AND action='normalize'),0)
);
CREATE TABLE operating_checkout_holds (
 hold_key TEXT PRIMARY KEY,visitor_id TEXT NOT NULL,plan TEXT NOT NULL,credits INTEGER NOT NULL CHECK(credits>0),
 reserve_per_credit INTEGER NOT NULL CHECK(reserve_per_credit>0),session_id TEXT UNIQUE,created_at INTEGER NOT NULL,released_at INTEGER
);
-- Holds have no local expiry. A payable/unknown Stripe session can complete late.
-- A fulfilled checkout is represented by its real credit lots/periods instead.
