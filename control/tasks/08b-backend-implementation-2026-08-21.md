# Stage 08B — Backend implementation

## Task identity

- Assignee: `suyy-back`
- Required skills: `backend-auto-site-cloudflare-workers`, `workers-best-practices`, `test-driven-development`
- Write boundary: `apps/worker/` and backend-specific evidence under `docs/implementation/backend/`
- Do not modify `apps/web/`, accepted authority files, or Stage 07 contracts.

## Authoritative inputs

1. `docs/prd/prd-v7.md`
2. `docs/pricing/monthly-subscription-pricing-proposal.md`
3. `docs/compliance/compliance-contract.md`
4. `docs/compliance/third-party-service-matrix.csv`
5. `docs/api/openapi.yaml`
6. `docs/api/data-contract.schema.json`
7. `docs/api/error-codes.json`
8. `docs/api/quota-and-job-state-machine.md`
9. `docs/api/frontend-state-map.json`
10. `docs/gates/stage-07-api-data-contract-gate-accepted.md`
11. `control/owner-decisions/owner-g2-design-implementation-gate-2026-08-21.md`

## Goal

Implement a locally testable Cloudflare Worker-compatible backend matching the accepted Stage 07 contract. No deployment or external provider calls.

## Hard requirements

- Implement contract endpoints and stable error envelopes.
- Implement a server-side hosted fal adapter for endpoint `fal-ai/codeformer`; do not download, self-host, deploy, or redistribute CodeFormer source/model weights.
- The adapter must map only the current fields `image_url`, `fidelity`, `upscale_factor`, `face_upscale`, and `seed`, and support queue submit/status/result or an equivalent injectable transport boundary.
- `FAL_KEY` is server-side only and must never enter client code, fixtures, logs, or evidence. Tests must inject a deterministic mock transport; no real fal/OpenAI calls or spend.
- `restoration_release_enabled=false` remains a release authorization flag, not a development blocker. Local adapter implementation is allowed; production/public calls remain disabled until pre-release Compliance confirms the S-Lab-to-fal hosted-commercial authorization chain.
- Payment adapter disabled; no Stripe product, checkout, webhook activation or real charge.
- Implement upload validation: body limit, MIME + magic bytes, dimensions/pixels, metadata stripping boundary.
- Implement job ownership, idempotency and state machine.
- Only durable `generation_succeeded` may debit exactly once per job; failure/timeout/moderation/output-block/download are zero-debit.
- Implement one-lifetime visitor/IP abuse boundary with explicit limitations; no periodic reset.
- Implement local/test D1/R2 binding abstractions and cascade-deletion semantics without creating remote resources.
- Signed/download URL behavior must be owner-scoped and <=900s; local tests may use deterministic fake grants clearly marked non-production.
- Preserve coarse source-domain analytics while excluding prohibited fields and raw IP.
- Tests first: contract parity, double-debit race/idempotency, retries, ownership enumeration resistance, limits, deletion, disabled provider/payment, and all error codes.
- Run lint/test/build and `wrangler deploy --dry-run` only if it requires no login/network/resource creation; otherwise document skipped preflight. Do not deploy.
- No secrets in source, fixtures, logs or evidence.

## Explicitly prohibited

No external model/moderation calls, spend, Cloudflare resource creation, deployment, DNS, indexing, payment activation, real-user data, or public release.

## Terminal output

Return `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]` with changed files, test/build commands, contract parity evidence and known release blockers.
