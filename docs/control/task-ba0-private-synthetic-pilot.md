# BA0 Private Synthetic Parameter Pilot Task Contract

```yaml
stage: BA0-private-synthetic-parameter-pilot
owner: suyy-pm / 苏策
skills:
  - product-definition-prd
authoritative_inputs:
  - control/owner-decisions/owner-private-synthetic-codeformer-pilot-2026-08-20.md
  - docs/prd/model-benchmark-contract-v6.md
  - docs/prd/prd-v7.md
  - docs/pricing/monthly-subscription-pricing-proposal.md
  - docs/compliance/compliance-contract.md
  - docs/compliance/fal-codeformer-commercial-use-verification.md
required_outputs:
  - assets/private-pilot/sources/
  - assets/private-pilot/blurred-inputs/
  - assets/private-pilot/codeformer-grid/
  - assets/private-pilot/contact-sheets/
  - docs/benchmark/private-pilot-provenance.csv
  - docs/benchmark/private-pilot-results.csv
  - docs/benchmark/private-pilot-report.md
  - scripts/private_pilot/generate_sources.py
  - scripts/private_pilot/degrade_inputs.py
  - scripts/private_pilot/run_codeformer_grid.py
  - scripts/private_pilot/evaluate_grid.py
acceptance_gate:
  - Securely load FAL_KEY from /root/.hermes/.env without printing, hashing, copying or persisting the secret.
  - Use fal model ID openai/gpt-image-2 for at most 4 synthetic fictional adult portraits; no minors, celebrities, public figures, real users or third-party family photos.
  - Prefer generating clean synthetic references and applying deterministic local degradations so each blurred input has a known reference. Include at least blur, downsample/compression and low-contrast/noise degradation with fixed seeds.
  - Call fal-ai/codeformer for no more than 30 requests and stop before total projected/observable spend exceeds USD 1.00.
  - Evaluate a compact parameter grid centered on fidelity and upscale behavior. Record every request model, input hash, parameter set, output hash, dimensions, latency and request ID if returned.
  - Keep assets private. Add explicit owner_override_not_licensed=true and NOT_PUBLIC_RELEASE_CLEARED to every ledger/report handoff.
  - Produce objective reference comparisons where technically valid plus visual contact sheets. Do not claim identity fidelity from PSNR/SSIM alone.
  - Recommend candidate default/alternative parameters and list observed failures/unknowns. Do not claim formal BA1 acceptance or production threshold freeze: this pilot is below the 23-unique-sample contract floor.
  - Verify scripts contain no secret and rerun a local deterministic ledger/hash validator.
explicitly_prohibited:
  - No public upload except request payloads to the two explicitly authorized fal endpoints.
  - No real-user photos, no production integration, no stage 07/08/09/10, no deployment, DNS, indexing, payment activation, marketing or public release.
  - Do not edit accepted PRD, pricing, compliance, copy or owner-decision artifacts.
  - Do not exceed 4 GPT Image 2 calls, 30 CodeFormer calls or USD 1.00.
terminal_state: DONE_CANDIDATE | WAITING_OWNER | BLOCKED
```

Final summary must report actual call counts, any available request/cost evidence, exact assets and ledgers, parameter grid, validator outputs, recommendation, limitations and terminal state. Never include secret material.