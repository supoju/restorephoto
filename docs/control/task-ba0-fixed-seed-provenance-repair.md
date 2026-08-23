# BA0 Fixed-Seed Provenance Repair Contract

```yaml
stage: BA0-fixed-seed-provenance-repair
owner: suyy-pm / 苏策
parent_candidate: t_463a75d0
manual_gate: t_b601b3d7
paid_calls_authorized: 0
allowed_files:
  - docs/benchmark/private-pilot-fixed-seed-results.csv
  - docs/benchmark/private-pilot-fixed-seed-metrics.json
  - docs/benchmark/private-pilot-fixed-seed-report.md
  - scripts/private_pilot/run_fixed_seed_check.py
  - scripts/private_pilot/evaluate_fixed_seed_check.py
  - scripts/private_pilot/validate_fixed_seed_check.py
required_repairs:
  - Recompute each raw_request_sha256 over the exact serialized request arguments actually sent, including the per-input data URI. Never persist or print the data URI; hash it in memory only. This must yield input-distinct hashes for the same fidelity.
  - Stop substituting response seed into request_id. If fal returned no request_id/requestId, request_id must be empty; response_seed remains its own field.
  - Replace the corrupted authorization path `contr....md` with the exact existing Owner decision path.
  - In prose, call the live API field `fidelity`; if discussing upstream CodeFormer internals, explicitly distinguish upstream `fidelity_weight` from fal.ai API `fidelity` so readers cannot copy the wrong request name.
  - Extend validate_fixed_seed_check.py to recompute every request hash from input bytes + parameters, require equality, require same-fidelity rows across different inputs to have different hashes, and reject request_id==response_seed when no real request ID was returned.
  - Regenerate metrics/report from the repaired ledger and rerun all validators. Preserve image files, counters, calls, seeds, metrics conclusions and private/release labels.
prohibited:
  - No fal.ai/GPT Image/network model calls and no extra spend.
  - No changes to accepted PRD, pricing, compliance, copy, Owner decisions, or prior pilot artifacts.
terminal_state: DONE_CANDIDATE | BLOCKED
```

This is provenance-only repair. It must not strengthen the model-quality claim or expand scope.