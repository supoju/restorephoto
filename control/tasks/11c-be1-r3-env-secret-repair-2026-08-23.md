# FPR 11C-BE1 R3 — Cloudflare env-string and secret fail-closed micro-repair

Independent review of BE1 R2 found two residual production-config defects. Do only this bounded repair with tests.

1. Cloudflare `[vars]` arrive as strings. Default export must treat anonymous no-Turnstile opt-in as enabled only for exact string `"true"` (optionally also literal boolean `true` in injected tests), and reject `"false"`, missing, mixed case, `1`, etc. Current strict boolean-only check makes the accepted TOML contract impossible.
2. Session start must fail with stable `SESSION_UNAVAILABLE` when either `SESSION_SECRET` OR `IP_HASH_HMAC_SECRET` is missing. It must never allow the `createSessionIssuer` compatibility default to merge these secrets in production or throw an uncaught 500.
3. Add default-export tests for exact string true success, all false-like values rejected, and missing IP hash secret stable 503. No secrets logged.
4. Re-run complete worker test/lint/build, Stage 07 and production-paid validators, `git diff --check`, secret scan. Update BE1 handoff evidence accurately.

Write boundary: existing BE1 worker/test/handoff files only. No queue/provider/payment, external calls, deployment/resources, Git write. End `STAGE_11C_BE1_R3_READY` + `[DONE]` for independent review.