# FPR 11C-BE3 — Stripe Test Mode, credits, webhook and API contract close

Assignee: 后端开发 / `suyy-back`
Parent: BE2 accepted candidate.
Skills: `backend-auto-site-cloudflare-workers`, `test-driven-development`.

Implement handoff steps 7–8 and close backend/API parity. Write only `apps/worker/**`, additive `docs/api/openapi.yaml`, additive `docs/api/error-codes.json`, focused tests and `docs/implementation/backend/stage-11c-be3-handoff.md`. Do not alter frozen data/state contracts, frontend, release/copy/compliance/PRD/pricing/Owner or Git.

Strict TDD slices:

1. Thin Stripe client with injected transport and explicit Test Mode allowlist. Default export has `paymentEnabled=false`, `stripe_live_mode=false`, `stripe_webhook_live=false`; cannot call Stripe without all safe prerequisites. Reject live-key patterns and never log keys/signatures/customer payloads.
2. `POST /api/billing/checkout` and `/portal`: session-bound, plan/price allowlist from accepted proposal, idempotency, no client-supplied amount/credits, honest PAYMENT_DISABLED when off.
3. `POST /api/billing/webhook`: raw-body verification using the official Stripe verification path required by contract (or exact compatible implementation proven by fixtures), bad/missing `Stripe-Signature` → 400 `WEBHOOK_SIGNATURE_INVALID`; event ID primary-key idempotency; grants credits once only after accepted paid event; refund/dispute states are auditable and fail closed.
4. Credits ledger: unique generation-succeeded debit per job, 5/10/20 by tier, one lifetime free trial per pseudonymous visitor (never refresh), no debit for failed or download paths, concurrent/idempotent tests.
5. Additive OpenAPI/error-code parity and full end-to-end local worker tests with fake bindings/transports only.

Capture RED→GREEN. Run full backend tests/lint/build, side-effect-free Wrangler dry-run if possible, all root contract/compliance/copy validators, path/secret scan. No external API, resource creation, live payment, charges, deploy, DNS or Git. Finish `STAGE_11C_BE3_IMPLEMENTATION_READY` + `[DONE]`.
