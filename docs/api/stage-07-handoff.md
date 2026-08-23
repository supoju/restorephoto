# Stage 07 API/Data Contract handoff

## Status
`DONE_CANDIDATE` for independent Stage 07 Gate. Contract artifacts are frozen locally; no Worker/frontend implementation, provider/model call, payment activation, deployment, DNS, indexing, public release, or real-user data was used.

## Read first
- `openapi.yaml`
- `data-contract.schema.json`
- `error-codes.json`
- `quota-and-job-state-machine.md`
- `frontend-state-map.json`
- `env-vars.example`
- `scripts/validate_contract.py`

## Gate evidence
`python3 docs/api/scripts/validate_contract.py` returned `CONTRACT_VALIDATION_PASS` with parse, cross-reference, invariant checks and five mutation rejections.

## Key decisions
- Upload: JPEG/PNG/WEBP, 20 MiB, 16,777,216 pixels, 8,192px max dimension, magic-byte + MIME + metadata stripping.
- States include accepted/queued/processing/succeeded/failed/timed_out/moderation_rejected/blocked_at_output/deleted/expired.
- Only durable `generation_succeeded` debits; idempotency binds to `job_id`; failure/timeout/moderation/output-block/download are zero-debit.
- Free trial is one lifetime opportunity at the pseudonymous IP/visitor boundary; no periodic reset and no perfect person-identity claim.
- R2 objects private; signed URLs <=900 seconds; deletion cascades all assets/references.
- Coarse `referrer_host` attribution is allowed; image URL, filename, embeddings, moderation fields and signed URLs are forbidden in analytics.
- CodeFormer restoration provider is explicitly disabled/fail-closed because commercial rights remain unresolved; pricing remains proposal-only.

## Downstream constraints
08A/08B may use these contracts only after independent Stage 07 acceptance. They must not infer provider clearance, payment activation, retention numbers, or production authorization from this handoff. Compliance must resolve pending retention/processor/legal fields before release gates.
