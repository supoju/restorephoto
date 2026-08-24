# FPR 11C-BE2 — Queue, moderation, job lifecycle, contact and health

Assignee: 后端开发 / `suyy-back`
Parent: BE1 accepted candidate. Same exact Stage 11B base lineage.
Skills: `backend-auto-site-cloudflare-workers`, `test-driven-development`.

Implement handoff order steps 5,6,9,10 after BE1. Write only backend worker source/tests, additive Stage 07 API artifacts where explicitly required, and `docs/implementation/backend/stage-11c-be2-handoff.md`. Preserve `fal-codeformer.js` frozen adapter unless an independent Gate explicitly reopens it.

Strict TDD vertical slices:

1. Queue producer/consumer with injected transports, idempotent job transitions, retry-at-most-once and exact-once `settle(job_id)` after verified `succeeded` only. Failed/timed_out/rejected/moderation-rejected/blocked/deleted/expired and download/re-download all debit zero.
2. OpenAI image moderation pre-check and output re-check adapters; fail closed with stable error contracts; no real calls by default and no secret/body/image logs.
3. Integrate existing hosted fal adapter only behind `providerEnabled && provider_live && bound secret` style gates. Default export cannot reach network; never download/self-host/modify/redistribute model/code/weights/container.
4. Complete job poll/retry/delete/download lifecycle, private object cleanup and signed grant behavior.
5. `POST /api/contact`: text-only allowlist, no image/file attachment, bounds/rate limit/idempotency, D1 row/audit.
6. `GET /healthz` and `GET /readyz`; readyz 503 if D1/R2/Queue binding resolution fails; no sensitive diagnostics.

Capture RED→GREEN. Run worker full tests/lint/build, local dry-run if side-effect free, and all frozen root validators. No frontend/Git/deploy/DNS/payment/real provider or moderation calls/real photos/indexing. Finish `STAGE_11C_BE2_READY` + `[DONE]`.
