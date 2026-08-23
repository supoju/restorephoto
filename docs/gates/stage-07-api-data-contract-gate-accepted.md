# Stage 07 API/Data Contract — Independent Gate

- Date: 2026-08-21
- Candidate task: `t_c14b7a8b`
- Gate task: `t_d096a634`
- Decision: `DONE_ACCEPTED`

## Independent evidence

Canonical command:

```bash
python3 docs/api/scripts/validate_contract.py
```

Observed result:

- `PASS: parse`
- `PASS: cross-reference`
- `PASS: invariants`
- five required mutation rejections passed
- terminal marker `CONTRACT_VALIDATION_PASS`

Independent semantic probe additionally confirmed:

- 9/9 required files exist and are non-empty;
- 5 OpenAPI paths parsed;
- 16 stable error codes;
- 13 frontend states;
- terminal states are exactly `succeeded`, `failed`, `timed_out`, `moderation_rejected`, `blocked_at_output`, `deleted`, `expired`;
- all non-success terminal states have zero-debit semantics;
- only `generation_succeeded` may debit;
- settlement idempotency binds to `job_id`;
- download debit is zero;
- trial refresh is `never`;
- frontend success debit is `trial_or_credits_once`;
- restoration provider release remains disabled while licensing is unresolved;
- privacy-safe coarse `referrer_host` attribution remains available;
- environment secret variables contain placeholders only;
- no dangling OpenAPI or frontend error-code references;
- modification-time scope from worker start contains only the nine `docs/api/` artifacts; no implementation files changed.

## Accepted outputs

- `docs/api/openapi.yaml`
- `docs/api/data-contract.schema.json`
- `docs/api/error-codes.json`
- `docs/api/quota-and-job-state-machine.md`
- `docs/api/frontend-state-map.json`
- `docs/api/env-vars.example`
- `docs/api/contract-validation.md`
- `docs/api/scripts/validate_contract.py`
- `docs/api/stage-07-handoff.md`

## Gate scope

This Gate unlocks local/private Stage 08A frontend and Stage 08B backend implementation only. It does not authorize deployment, DNS, indexing, payment activation, model spend, real-user data, or public release.
