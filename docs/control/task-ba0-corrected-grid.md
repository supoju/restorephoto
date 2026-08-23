# BA0 Corrected CodeFormer 12-Call Grid Contract

```yaml
stage: BA0-corrected-grid
owner: suyy-pm / 苏策
parent_candidate: t_1358f873
authorization:
  - control/owner-decisions/owner-corrected-codeformer-grid-2026-08-20.md
allowed_existing_inputs:
  - assets/private-pilot/blurred-inputs/src01__blur_strong.png
  - assets/private-pilot/blurred-inputs/src02__downsample_jpeg.png
required_new_outputs:
  - assets/private-pilot/corrected-grid/
  - assets/private-pilot/contact-sheets/corrected-grid-contact-sheet.png
  - docs/benchmark/private-pilot-corrected-results.csv
  - docs/benchmark/private-pilot-corrected-metrics.json
  - docs/benchmark/private-pilot-corrected-report.md
  - docs/benchmark/_pilot_corrected_counters.json
  - scripts/private_pilot/run_corrected_grid.py
  - scripts/private_pilot/evaluate_corrected_grid.py
  - scripts/private_pilot/validate_corrected_grid.py
request_contract:
  model: fal-ai/codeformer
  correct_fields:
    - image_url
    - fidelity
    - upscale_factor
    - face_upscale
  forbidden_fields:
    - fidelity_weight
    - upscale
    - face_upsample
    - background_enhance
    - codeformer_fidelity_weight
  inputs: 2
  fidelity: [0.3, 0.5, 0.8]
  upscale_factor: [1, 2]
  face_upscale: true
  exact_grid_size: 12
hard_caps:
  additional_calls_max: 12
  additional_spend_usd_max: 0.20
acceptance_gate:
  - Preserve all original invalid-run assets, ledgers and counters unchanged.
  - Securely load FAL_KEY from /root/.hermes/.env without printing/hashing/persisting it.
  - Verify the live fal schema before request 1 and fail closed if correct fields differ.
  - Record exact intended request fields, raw request hash, returned seed/request identifier when available, output dimensions/hash/latency and projected cost per row.
  - Prove parameter sensitivity using decoded pixel hashes/differences, not PNG byte hashes alone. If all corrected variants remain pixel-identical, report BLOCKED rather than recommending a winner.
  - Produce a clear contact sheet with both inputs and all six variants for each input; no large blank regions.
  - Compare quality only to synthetic references and state that PSNR/SSIM do not establish identity fidelity.
  - Recommend a candidate default and one alternative only if corrected results show meaningful differences; explain degradation-specific tradeoffs and visual artifacts.
  - Mark every new ledger/report owner_override_not_licensed=true and NOT_PUBLIC_RELEASE_CLEARED.
  - Secret scan and hash/row-count/cap validator must pass.
prohibited:
  - No GPT Image calls, no request 13, no extra spend above $0.20.
  - No real-user images, formal BA1 claim, production/public-use claim, implementation, deployment, DNS, indexing, payment or public release.
  - Do not edit accepted PRD, pricing, compliance, copy, original pilot ledgers/counters or Owner decisions.
terminal_state: DONE_CANDIDATE | BLOCKED
```

Final summary must report actual extra calls/spend, exact parameter fields, pixel-sensitivity evidence, metrics, visual review, recommendation/limitations and terminal state.