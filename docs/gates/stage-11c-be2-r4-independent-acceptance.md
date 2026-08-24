# Stage 11C-BE2 R4 — Independent Backend/Security Acceptance

- Task: `t_1c9cc382`
- Date: 2026-08-24
- Verdict: `DONE_ACCEPTED_PRIVATE_CANDIDATE`
- Scope: local/private candidate only; no production release authorization.

## Independent execution evidence

Executed from `apps/worker`:

```bash
git diff --check
npm test
npm run lint
npm run build
```

Observed:

- `git diff --check`: PASS
- worker tests: 47/47 PASS
- R4 async-state tests included queued → processing → completed, existing request resume, same-request retry, bounded timeout, ambiguous submit failure, persistence rejection, duplicate processing without request id, exact R2 owner checks, and 32-byte secret boundary.
- lint: PASS
- build: PASS
- API contract validator: `CONTRACT_VALIDATION_PASS`
- OpenAI moderation secret was verified present/non-empty without reading or printing its value; no real API call was made.

## Independent semantic review

Confirmed:

1. Provider request id is conditionally persisted immediately after successful submit.
2. Existing request id resumes status/result and bypasses submit.
3. `queued` and `processing` are non-terminal and use injected/configurable sleep with a bounded deadline.
4. Ambiguous submit and request-id persistence failure are non-retryable and zero-debit.
5. Durable terminal redelivery is a no-op; settlement is reached only after durable success state persistence.
6. Input and output grant minting verifies exact R2 `customMetadata.owner`.
7. Grant readiness rejects secrets shorter than 32 UTF-8 bytes.
8. Exact fal API/result host controls remain fail-closed.
9. All six live/release switches remain false in `wrangler.toml`.

## Residual production gates

- Real Cloudflare Queue/D1/R2 parity has not been proven.
- Real fal async latency/status/result behavior has not been proven; the 15-second polling deadline requires sandbox calibration.
- OpenAI moderation input/output behavior has not been live-smoked.
- Current private grant is a short-lived bearer URL whose owner is verified at mint time; before production, re-review whether owner should also be signed into claims and rechecked at fetch time to protect against future object-key reuse/reassignment.
- No deployment, DNS, indexing, payment activation, provider spend, analytics activation or real-user photo processing is authorized.

`STAGE_11C_BE2_R4_DONE_ACCEPTED_PRIVATE_CANDIDATE`
