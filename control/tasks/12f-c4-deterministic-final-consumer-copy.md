# Stage 12F-C4 — Deterministic final consumer-language patch

Assignee: `suyy-ui`
Workspace: `/home/projects/face-photo-restorer`
Skill: `site-copywriting-student`
Use the current on-disk C3 candidate as input. This is a tiny convergence patch, not a broad rewrite.

## Allowed files only

- `docs/compliance/legal/privacy-draft.md`
- `docs/compliance/legal/terms-draft.md`
- `docs/compliance/legal/refund-draft.md`
- regenerated `docs/copy/legal-public-content-freeze.json`
- `docs/copy/stage-12f-consumer-legal-copy-repair.md`

The C2 repository scanners must remain absent. No React, TypeScript, tests, generator, backend, pricing, deployment or provider-setting changes. Use targeted patch operations, not full-file rewrites.

## Deterministic replacements

### Privacy

1. Rename `Content moderation (fail-closed)` to `Content safety screening`.
2. Replace `safe-hat sentence`, `hard block`, `low-confidence downgrade path`, `absent signal`, and similar implementation wording with one visitor sentence: if the safety check is unavailable, inconclusive or flags an image/result, processing or download is stopped and no charge is made.
3. Replace `Limited internal human review ... restricted back-office` with: a small number of authorized reviewers may handle edge cases; customer support cannot view uploaded images.
4. Remove all readiness/counsel narration: `not yet open to live operation`, `remains blocked until counsel confirms`, special branch/readiness wording. State only that reports involving apparent child exploitation are handled through a restricted legal process where required by law, and the user sees a generic safety message.
5. Rewrite the §8 apparent-child-exploitation paragraph as stable public duties and user protections. Preserve applicable `18 U.S.C. §2258A`, `§2258B`, NCMEC, preservation and no-voluntary-monitoring facts, but do not narrate internal readiness or counsel approval.
6. Simplify deletion wording: when a user requests deletion, originals, restored results, thumbnails and related references are removed. Do not say `cascade`, `analytics layer`, or `engineering data contracts`.

### Terms

1. Provider line must be direct: `Restoration is performed by fal.ai under its terms of service.` Delete all project-name/underlying-model/exposure rationale.
2. Charging bullets must use plain language. Remove `Idempotency`, `durable result`, `successful-creation event`, `signed-URL regeneration`, `signed-URL re-issue`, `paid-debit record`, and `billable event`. Preserve: at most one charge/credit per successful restoration; downloading again is not charged; failed/timed-out/cancelled/safety-blocked attempts are not charged; a new successful retry may be charged once.
3. Replace `before the restoration model is invoked` with `before restoration begins`.
4. Replace `restricted human-review back-office` with `a small number of authorized reviewers may handle edge cases`.
5. Simplify output screening. Remove `primary signal`, `low-confidence UI state`, `safe-hat sentence`, `absent output signal`, and `hard block`. State: flagged, unavailable or inconclusive checks stop processing/display/download and do not charge the user; minimal audit metadata may be retained for the stated period.
6. Keep provider disclosure and no-endorsement sentence. Rename `Provider and partner notices` to `Service providers`.

### Refund

1. Replace the opening summary with ordinary language. No `billable unit`, `successful-creation event`, `signed-URL regeneration`, `human-readable mirror`, `Service-side fault`, or `charging trigger`. Preserve all charge/refund facts.
2. In §2, state directly: one completed restoration may use one credit or charge at most once; downloading the same result again is free; failed, timed-out, cancelled or safety-blocked attempts are not charged; a new retry is charged only if it succeeds. Remove `Idempotency`, `durable output`, replay/event terminology.
3. Rename `One-time trial cadence` to `Using the free preview`.
4. Collapse the technical status table into consumer situations only:
   - restoration has not started;
   - restoration is in progress;
   - image or result is blocked by safety checks;
   - restoration fails or times out;
   - restoration completes but download fails because of a problem on our side;
   - user deletes a result;
   - result expires after retention.
   Remove `pipeline`, `queued`, `queue`, `in flight`, `validation`, `request state`, `durable result`, and internal lifecycle language.
5. Safety rejection reasons must say only: safety screening flags/is unavailable/is inconclusive; file type/size/image dimensions are unsupported; upload rights are not confirmed; third-party rights concern. Remove file-header/raw transport detail.
6. Keep appeal, refund timing, statutory rights, contact paths and dispute mechanics unchanged.

## Required verification

1. Rebuild `legal-public-content-freeze.json` with the existing builder.
2. Run `validate_legal_full_block.py`; it must pass.
3. In `/tmp`, recursively scan every public title/section/block/list/table cell. Zero occurrences, case-insensitive, of the C2/C3 sets plus: `safe-hat`, `back-office`, `live operation`, `counsel confirms`, `low-confidence`, `absent output signal`, `we do not expose`, `underlying model`, `idempotency`, `signed-url`, `durable result`, `successful-creation`, `processing pipeline`, `queued`, `in flight`, `human-readable mirror`, `billable unit`, `paid-debit`, `billable event`, `model is invoked`.
4. Read all three flattened public bodies. No sentence may explain internal implementation, model naming/licensing choice, deployment readiness or project workflow.
5. Handoff must list only allowed files and report no repository scanner artifacts.

Finish `[DONE] FINAL_CONSUMER_COPY_CANDIDATE` only if all checks pass. Otherwise `[BLOCKED]`.
