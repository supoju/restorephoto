# FPR 12B-R2 backend handoff — exact-key durable 24-hour photo retention

## 当前结论
- 状态：`NEEDS_REVIEW`
- Durable retention sweep now passes the persisted `input_object_key` and nullable `output_object_key` directly to R2. It no longer reconstructs extension allowlists for scheduled retention.
- R2 deletion remains before the conditional D1 expiry tombstone. Any deletion error or stale/no-op deadline CAS leaves the row eligible for a later 15-minute retry; already-missing R2 objects are idempotent under the R2 delete contract.
- User `DELETE /api/jobs/:id` keeps its existing job-id compatibility path and is not changed into a retention-only API.

## 交付物
- `apps/worker/src/retention.js`
  - Passes the full persisted job record to `assets.deleteJob`.
- `apps/worker/src/store/r2.js`
  - Object form deletes exactly the two persisted keys, skips null output, and preserves the legacy string/job-id deletion path for immediate user deletion compatibility.
- `apps/worker/src/index.js`
  - MemoryStore exact-key parity for scheduled retention.
- `apps/worker/wrangler.toml`
  - First-party `[triggers]` table with `crons = ["*/15 * * * *"]`.
- `apps/worker/test/retention.test.js`
  - Covers uncommon exact keys, null output, deletion failure fail-closed behavior, no-op CAS, expired-row guard, scheduled runtime, and trigger syntax.

## 不变量
1. Exact persisted keys are the only scheduled retention deletion targets.
2. Null output is ignored; input is still deleted.
3. D1 tombstone is never committed after deletion failure, and a false CAS result is reported as failed for retry.
4. `retention_deadline_at` remains server-owned and minimum 86400 seconds for new jobs; the conditional deadline predicate prevents stale sweeps from expiring newer rows.
5. Immediate user deletion remains compatible with `deleteJob(jobId)` legacy behavior.

## 实际验证
- TDD RED: focused retention tests initially failed for undefined exact keys and invalid trigger syntax; GREEN after implementation: `node --test test/retention.test.js` — 8/8 PASS.
- Full `npm test`, fresh/populated SQLite migration replay, lint, build, Wrangler 4.102 dry-run, and `git diff --check` remain required before acceptance; do not treat an unexecuted command as PASS.

## 风险与待复核
- P1: no remote D1/R2 migration or deployment was performed.
- P1: scheduled trigger platform evidence is local config/runtime evidence only until an authorized staging dry-run/smoke is completed.
- P2: deletion failure can defer cleanup until the next scheduled sweep; no exact-minute deletion SLA is implied.

## 下游交接
- 交给 reviewer/QA：复核 `R2PrivateStore.deleteJob(object)` 的 exact-key semantics、legacy immediate-delete compatibility、D1 CAS and migration replay, then run the required command matrix.
- 不能假设：remote resources migrated, production deployed, provider/payment called, or real photos processed.

[NEEDS_REVIEW]
