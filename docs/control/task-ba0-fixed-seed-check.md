# BA0 Fixed-Seed CodeFormer Fidelity Check Contract

```yaml
stage: BA0-fixed-seed-fidelity-check
owner: suyy-pm / 苏策
parent_candidate: t_e6f60cb3
authorization:
  - control/owner-decisions/owner-fixed-seed-codeformer-check-2026-08-20.md
inputs:
  - assets/private-pilot/blurred-inputs/src01__blur_strong.png
  - assets/private-pilot/blurred-inputs/src02__downsample_jpeg.png
required_new_outputs:
  - assets/private-pilot/fixed-seed-grid/
  - assets/private-pilot/contact-sheets/fixed-seed-fidelity-contact-sheet.png
  - docs/benchmark/private-pilot-fixed-seed-results.csv
  - docs/benchmark/private-pilot-fixed-seed-metrics.json
  - docs/benchmark/private-pilot-fixed-seed-report.md
  - docs/benchmark/_pilot_fixed_seed_counters.json
  - scripts/private_pilot/run_fixed_seed_check.py
  - scripts/private_pilot/evaluate_fixed_seed_check.py
  - scripts/private_pilot/validate_fixed_seed_check.py
request_contract:
  model: fal-ai/codeformer
  correct_fields:
    image_url: per-input data URI
    fidelity: [0.3, 0.5, 0.8]
    upscale_factor: 2
    face_upscale: true
    seed: 20260820
  inputs: 2
  exact_grid_size: 6
hard_caps:
  additional_calls_max: 6
  additional_spend_usd_max: 0.10
acceptance_gate:
  - Preserve all original invalid-run and corrected-grid assets, ledgers, counters and reports unchanged.
  - Load FAL_KEY from /root/.hermes/.env without printing/hashing/persisting it.
  - Verify the live schema includes seed before request 1.
  - Send exactly the same seed=20260820 for every call and verify every response_seed equals 20260820. Any mismatch means BLOCKED and no winner.
  - Send only image_url, fidelity, upscale_factor, face_upscale and seed; forbidden aliases remain prohibited.
  - Record raw request/response hashes, returned seed, output dimensions, PNG and decoded-pixel hashes, latency and projected cost.
  - Compare fidelity effects at fixed seed using decoded pixel differences and synthetic-reference metrics. Do not infer identity fidelity from L1/PSNR/SSIM alone.
  - Produce a compact readable contact sheet containing source reference, degraded input and all three fixed-seed fidelity outputs for each input; no blank panels.
  - Recommend one candidate default and at most one alternative only if fixed-seed evidence and visual review support the tradeoff; otherwise return BLOCKED.
  - Mark every new ledger/report owner_override_not_licensed=true and NOT_PUBLIC_RELEASE_CLEARED.
  - Secret scan, exact-row-count, exact-seed, hash, cap and prior-run-preservation checks must pass.
prohibited:
  - No GPT Image calls, request 7, spend over $0.10, real-user images, formal BA1 claim, production/public-use claim, implementation, deployment, DNS, indexing, payment or public release.
  - Do not edit accepted PRD, pricing, compliance, copy, Owner decisions, or any prior pilot artifact.
terminal_state: DONE_CANDIDATE | BLOCKED
```

Final summary must report exact request/response seeds, actual calls/spend, fixed-seed pixel/visual evidence, recommendation and limitations.