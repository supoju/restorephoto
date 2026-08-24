# FPR 11C-BE1 — Worker persistence, private object store and session boundary

Assignee: 后端开发 / `suyy-back`
Exact base SHA: `6e24706dfe4991aedfef00e02271dd695648a11a`
Skills: `backend-auto-site-cloudflare-workers`, `test-driven-development`.

Read `docs/release/production-paid-delta-contract.md` §§0–4,7,10–11; `production-paid-handoff.md` §§2–6; Stage 07 OpenAPI/data/error/state artifacts. Implement contract order steps 1–4 only.

## Write boundary

- `apps/worker/wrangler.toml`
- `apps/worker/migrations/**`
- `apps/worker/src/store/d1.js`, `src/store/r2.js`, `src/session.js`, `src/turnstile.js`
- additive production wiring in `apps/worker/src/index.js`
- focused `apps/worker/test/**`
- `docs/implementation/backend/stage-11c-be1-handoff.md`

Do not edit frontend, frozen contracts/copy/compliance/PRD/pricing/Owner files, fal adapter, Git state. No commit/push/deploy or real resource creation.

## Strict TDD slices

1. Add local-safe D1/R2/Queue binding declarations with `workers_dev=false`, no route/custom domain and no real resource IDs/secrets. Add deterministic migrations exactly matching contract schema/invariants and idempotency indexes.
2. Implement actual D1 repository behavior (jobs, visitors, sessions, transactions, webhook events, contact, audit) with exact-once settlement and no debit outside `generation_succeeded`; keep `MemoryStore` test-only and ensure production export cannot silently use it when bindings exist.
3. Implement private R2 input/result lifecycle, metadata ownership checks, 15-minute download grant/signing abstraction and cascade delete. No public bucket/object URLs.
4. Implement `POST /api/session/start`: Turnstile siteverify called through an injected transport; fail closed; no token logging; HMAC signed `__Host-fpr_session` with Secure/HttpOnly/SameSite and contract TTL; rate-limit/idempotency posture. Default production export remains safe/offline if bindings/secrets absent.

Record focused RED→GREEN evidence. Run worker lint/test/build, `wrangler deploy --dry-run` only if it is purely local/no deployment/no resource creation, and all root frozen validators. Audit paths and secrets. Finish `STAGE_11C_BE1_READY` + `[DONE]`; no network provider/payment/Turnstile calls, deploy, DNS, real data or spend.
