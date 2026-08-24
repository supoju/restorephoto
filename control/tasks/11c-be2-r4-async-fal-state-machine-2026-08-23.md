# FPR 11C-BE2 R4 — Async fal state machine and grant ownership

Independent review rejects R3 for one P0 lifecycle defect plus two security hardening gaps. Keep the R3 runtime adapter work; make a narrow RED→GREEN repair.

## P0: real fal async requests are currently terminalized incorrectly

Current `runJob` does `submit()` then calls `status()` once. Real fal normally returns `IN_QUEUE`/`IN_PROGRESS`; current code maps every non-success status to `failed`. This makes the production path unusable and risks duplicate paid submissions on retry.

Implement a durable, resumable state machine:
1. Persist `provider_request_id` and raw provider state immediately after the first successful submit.
2. A job that already has `provider_request_id` must resume status/result polling and MUST NOT call submit again.
3. Treat `queued` and `processing` as non-terminal. Poll with injected/configurable sleep and a bounded deadline compatible with the Queue consumer wall-time; tests use fake sleep/clock. On deadline persist `timed_out`/zero debit. Do not spin or busy-wait.
4. Transient status/result failure may use the existing maximum-one automatic retry, but the retry must reuse persisted `provider_request_id`. Never auto-resubmit after an ambiguous submit transport failure; fail closed/zero-debit and require explicit later operator/user action.
5. A completed provider request fetches result exactly once logically, then output moderation/R2/settlement. Queue redelivery after durable success is a no-op. `IN_QUEUE → IN_PROGRESS → COMPLETED` must reach succeeded rather than failed.
6. Handle a redelivered message for `processing` safely: resume only when a durable `provider_request_id` exists; do not double-submit. An active/ambiguous processing record without request id must not be auto-submitted by a duplicate delivery.
7. Add repository methods/conditional writes needed for a single submission claim and provider request persistence. Use existing migration columns when possible; additive migration only if truly required.

## Security repair
8. `createGrantService.sign` must accept owner and verify `R2.head(key).customMetadata.owner === owner` before minting both provider-input and browser-output grants. Queue already passes owner. Add cross-owner tests proving no URL is minted.
9. Reject weak `PRIVATE_GRANT_HMAC_SECRET`; require at least 32 UTF-8 bytes in runtime readiness and grant constructor. Missing/weak key fails closed. Add exact gate tests.
10. Keep exact host allowlist, redirect/size/MIME controls and all six release switches off. Do not broaden allowed hosts without official evidence.

## Required independent evidence
- Dedicated R4 tests: queued→processing→completed, existing request resume, attempt-2 reuse, timeout, ambiguous submit failure, duplicate processing without request id, cross-owner grant, weak-secret matrix, no debit outside durable success.
- Full worker lint/test/build, API/production/compliance/copy/legal validators, `git diff --check`, frozen fal hash and secret scan.
- No real network/API/photo/resource/payment/deploy/DNS/Git/indexing.

End `STAGE_11C_BE2_R4_READY` + `[DONE]` for independent review.