# Stage 08B backend implementation evidence

Status: local/private implementation complete; production provider, payment, deployment and real-user data are disabled.

## Artifacts

- `apps/worker/src/index.js`: Cloudflare Worker-compatible fetch contract, in-memory D1/R2-shaped repositories for tests, upload gate, owner scoping, job state, deletion cascade, deterministic local signed-grant boundary, and exactly-once settlement ledger.
- `apps/worker/src/fal-codeformer.js`: server-only fal hosted `fal-ai/codeformer` adapter with injected transport, queue submit/status/result boundaries, allowlisted five-field request mapping, state/error mapping, and no default network transport.
- `apps/worker/test/worker.test.js`: six preserved negative and invariant tests.
- `apps/worker/test/fal-codeformer.test.js`: nine deterministic adapter boundary tests; no real provider calls or secrets.
- `apps/worker/wrangler.toml`: dry-run-safe Worker manifest with no remote bindings.

## Verification

From `apps/worker/`:

```text
npm test       # 15/15 passed
npm run lint   # node --check passed
npm run build  # node --check passed
```

The test suite covers stable auth envelopes, MIME/magic/dimension/body/consent rejection, disabled provider fail-closed behavior, settlement idempotency under repeated settlement, zero-debit downloads, ownership enumeration resistance, cascade deletion, payment-disabled signaling, plus adapter allowlisting, numeric provider input boundaries, server-auth boundary, deterministic REST queue submit/status/result paths, unknown/empty state rejection, malformed and completed-with-error result rejection, 401/403/429/5xx/timeout mapping, and transport failure behavior.

## First-party provider evidence (retrieved 2026-08-22)

- Schema authority: https://fal.ai/models/fal-ai/codeformer/llms.txt
  - Tested `fidelity: 0.5`; provider contract is numeric float in `[0.0, 1.0]`, default `0.5`.
  - Tested `upscale_factor: 2`; provider contract is numeric/float, default `2`.
- Queue authority: https://docs.fal.ai/model-endpoints/queue
  - Submit: `POST https://queue.fal.run/fal-ai/codeformer`.
  - Status: `GET https://queue.fal.run/fal-ai/codeformer/requests/{request_id}/status`.
  - Result: `GET https://queue.fal.run/fal-ai/codeformer/requests/{request_id}`.
- Product restriction (not provider enum): v0 exposes only numeric `upscale_factor: 2`; values `1` and `4` are rejected by the product adapter until Owner/API/benchmark authorities amend the frozen preset. The outbound allowlist remains exactly `image_url`, `fidelity`, `upscale_factor`, `face_upscale`, `seed`.

`wrangler deploy --dry-run` was not run: the repository has no wrangler dependency and this stage explicitly prohibits network/resource/deployment actions. No external provider, payment, Cloudflare resource, secret, or real-user data is used.

## Known release blockers / assumptions

- Provider remains `PROVIDER_DISABLED_LICENSE_GATE` until written commercial licensing and later gates authorize integration.
- Payment remains disabled; no Stripe products, checkout, webhook activation, or charge path exists.
- MemoryStore is a deterministic local substitute, not durable D1/R2. Production bindings, retention, IP HMAC key versioning, rate limiting, moderation, and queue worker require separate gated implementation.
- Fake download URL is marked `local.invalid` and `non-production`; TTL is capped at 900 seconds.
- Face detection is intentionally not claimed by this local upload gate; provider-disabled jobs fail closed before any model call.
