# FPR 11C-BE2 R1 — Complete production D1/R2/Queue/moderation lifecycle parity

Review of `t_44f818d4` run #194 rejects the current candidate as incomplete despite 25/25 tests. The candidate supplies scaffolding only: consumer is a re-export, production routes remain Map-only and return 503 with D1, moderation is not in upload/consumer flow, R2 is not used by lifecycle, download uses fake URL, and contact idempotency/rate limit are process-local. Repair these concretely with strict RED→GREEN tests.

## Required production-parity slices

1. Define one async repository interface used by router and consumer; implement both `MemoryStore` test adapter and `D1Repository` production adapter. Upload/quota/poll/retry/delete/contact/idempotency must operate with fake D1 binding tests and must not access `.jobs/.visitors/.idempotency` Maps when D1 is bound.
2. Add deterministic D1 migration(s) for durable contact rate windows/idempotency if needed. Contact rate limit and idempotency must be durable in D1; enforce accepted text-only schema and **2000-char** message cap from contract §3.7 (not 5000). Validate email structurally, not only length. Invalid attempts must not consume valid-message quota.
3. Implement real `queue(batch, env, ctx)` entry and consumer orchestration with injected adapters: load owned job from D1, state transition queued→processing, input R2 read, pre/output moderation fail-closed, hosted fal adapter submit/status/result only behind explicit safe gates, output R2 write, durable state succeeded, then `settleGeneration(job_id)` exactly once. All failure/timeout/moderation/output-block paths remain zero debit. No default/live network during tests.
4. Wire upload to private R2 input write + durable D1 job + Queue send only after magic/MIME/dimension/consent and input moderation. Enqueue failure must leave a stable failed zero-debit state and idempotent replay.
5. Poll/retry/delete/download must use D1/R2 ownership. Delete cascades input/result/thumb/cache and audit. Download requires injected signer/grant service; no `private.invalid`/`local.invalid` fake production URL. Missing signer or expired object returns stable fail-closed envelope. TTL ≤900 and zero debit.
6. Readiness must require all D1, both R2, Queue and moderation key bindings per accepted contract; return only `{ok}`. Provider key presence acknowledged without calling provider.
7. OpenAPI/errors/state parity remains additive and frozen validators green. Add adversarial fake-binding tests for cross-owner enumeration, duplicate queue messages, concurrent settlement, moderation malformed/unavailable, enqueue failure, signer missing, R2 missing, invalid contact quota behavior and no secret/image/body logs.

## Boundaries

Write backend Worker source/tests/migrations, additive Stage 07 API/error artifacts and BE2 handoff only. Preserve fal adapter file and frozen contracts/copy/compliance/frontend/Git. No external calls, real keys/photos/resources, deploy/DNS/payment/indexing. End `STAGE_11C_BE2_R1_READY` + `[DONE]` for independent review; do not self-accept known P1 gaps.