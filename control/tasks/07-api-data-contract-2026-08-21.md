# Stage 07 — API / Data Contract

## Task identity

- Project: Face Photo Restorer
- Stage: 07 API / Data Contract
- Assignee: `suyy-back` (后端开发)
- Required skill: `backend-auto-site-cloudflare-workers`
- Owner authorization: `control/owner-decisions/owner-g2-design-implementation-gate-2026-08-21.md`
- Terminal state: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`

## Authoritative inputs

Read all of the following before writing:

1. `docs/prd/prd-v7.md`
2. `docs/copy/site-copy-freeze.md`
3. `docs/copy/route-copy-matrix.csv`
4. `docs/pricing/monthly-subscription-pricing-proposal.md`
5. `docs/compliance/compliance-contract.md`
6. `docs/compliance/third-party-service-matrix.csv`
7. `docs/design/stitch-r3-hero-reference-repair-2026-08-21.md`
8. `control/owner-decisions/owner-g2-design-implementation-gate-2026-08-21.md`

Latest accepted authority wins over historical audit/candidate files.

## Goal

Freeze a machine-consumable API and data contract before implementation. This is a contract-only stage: do not build the production Worker, create Cloudflare resources, call paid models, deploy, activate payment, or process real-user data.

## Required contract semantics

1. Upload validation: accepted image types, byte/pixel/dimension limits, rejection states, privacy-safe metadata handling.
2. Restoration job state machine with explicit states such as accepted/queued/processing/succeeded/failed/timed_out/moderation_rejected.
3. Debit semantics:
   - one lifetime free opportunity per IP/visitor;
   - only `generation_succeeded` consumes the free opportunity or credits;
   - failed, timed-out, cancelled-before-generation, and moderation-rejected jobs consume zero;
   - download consumes zero;
   - idempotent success settlement; retries/webhooks cannot double-debit.
4. Visitor/IP strategy must distinguish pseudonymous visitor key, IP-derived abuse control, retention, deletion, hashing/rotation, and compliance boundaries; do not claim perfect person identity.
5. Paid plans/credits must mirror accepted pricing artifacts without silently activating payment.
6. Error model: stable machine codes, HTTP status, retryability, user-safe message key, debit outcome.
7. Async/polling semantics: job IDs, ownership, status polling, expiry, timeout, retry, duplicate submit/idempotency key.
8. File lifecycle: input/result storage classes, access policy, signed/download URL semantics, retention/deletion, audit metadata.
9. Security and limits: body limits, MIME/magic-byte checks, rate limits, enumeration resistance, logs/redaction, secrets.
10. Explicit licensing fail-closed boundary: commercial CodeFormer/fal authority remains unresolved; contract may expose provider abstraction/disabled state but must not claim release clearance.
11. Analytics contract must preserve privacy-safe coarse source-domain attribution; do not force referrer to null.
12. Frontend state mapping for upload, progress, success, failure, exhausted free opportunity, insufficient credits, provider disabled, and retry.

## Required outputs

Create at minimum:

- `docs/api/openapi.yaml`
- `docs/api/data-contract.schema.json`
- `docs/api/error-codes.json`
- `docs/api/quota-and-job-state-machine.md`
- `docs/api/frontend-state-map.json`
- `docs/api/env-vars.example` (names/placeholders only, no secrets)
- `docs/api/contract-validation.md`
- deterministic validation scripts under `docs/api/scripts/`

## Acceptance gate

- YAML/JSON parse successfully.
- OpenAPI endpoints, schemas, error codes and frontend state map cross-reference without dangling IDs.
- Every terminal job state has explicit debit/no-debit behavior.
- Isolated mutation tests prove the validator rejects at least:
  1. debit on failure;
  2. periodic free reset;
  3. duplicate success double-debit;
  4. unresolved provider marked release-enabled;
  5. secret-like values in example env files.
- No implementation/deploy/spend/network/model-call evidence is required or permitted.
- Output includes a concise handoff for independent Stage 07 Gate and later 08A/08B workers.

## Explicitly prohibited

- No Worker/frontend production code in this task.
- No Cloudflare resource creation.
- No model/API calls or spend.
- No deployment, DNS, indexing, payment activation, real-user data, or public release.
- No modification of accepted PRD/pricing/compliance/copy/design authority files.
