# BA0 Fixed-Seed Final Manual Gate Evidence

Gate: `t_b601b3d7`
Date: 2026-08-20
Decision: `DONE_ACCEPTED`

## Mandatory criteria

1. **PASS — exactly 6-or-fewer extra calls:** `docs/benchmark/_pilot_fixed_seed_counters.json` records `codeformer_calls=6`; cap is 6.
2. **PASS — cost <= USD 0.10:** the same counter records `spend_projected_usd=0.0528` and `spend_observed_usd=0.0`; `$0.0528 <= $0.10`.
3. **PASS — exact request and response seeds:** all six rows in `private-pilot-fixed-seed-results.csv` have `params_request_seed=20260820`, `response_seed=20260820`, and `seed_match=true`.
4. **PASS — correct fields only:** `run_fixed_seed_check.py` constructs the request dict with exactly `image_url`, `fidelity`, `upscale_factor`, `face_upscale`, and `seed`. The validator and runner prohibit `fidelity_weight`, `upscale`, `face_upsample`, `background_enhance`, and `codeformer_fidelity_weight`.
5. **PASS — decoded-pixel comparison:** both inputs have 3/3 unique decoded pixel hashes. Fixed-seed cross-fidelity L1 values are src01 `1.466/2.771/1.780` and src02 `1.302/2.558/1.630` for `0.3→0.5/0.3→0.8/0.5→0.8`.
6. **PASS — compact complete contact sheet:** `assets/private-pilot/contact-sheets/fixed-seed-fidelity-contact-sheet.png` is 1512×740 with two rows and five panels per row: source, degraded input, f=0.3, f=0.5, f=0.8. Independent visual review confirmed 10/10 nonblank panels and no obvious face collapse, ghosting, or eye/mouth misalignment.
7. **PASS — prior-run preservation:** independent validator exit 0; original invalid-run grid remains 30 PNGs, corrected grid remains 12 PNGs, fixed-seed grid contains 6 PNGs. Original counters remain 30 CodeFormer/4 image-generation/$0.52 projected; corrected counters remain 12/$0.1056; fixed-seed counters remain 6/$0.0528.
8. **PASS — secret check:** `python3 scripts/private_pilot/validate_fixed_seed_check.py` exit 0; its secret scan found no persisted real `FAL_KEY`.
9. **PASS — hash check:** the same validator recomputed all six PNG SHA-256 values, decoded-pixel hashes, and full serialized request hashes from on-disk input bytes. All matched the ledger. Same-fidelity cross-input request hashes are distinct (`2/2` at f=0.3, f=0.5, f=0.8).
10. **PASS — cap check:** validator exit 0 confirms calls `6 <= 6` and projected spend `$0.0528 <= $0.10`; no additional calls were issued by provenance repair.
11. **PASS — bounded recommendation:** exactly one default and one alternative are accepted for private design only: default `fidelity=0.5, upscale_factor=2, face_upscale=true`; alternative `fidelity=0.8, upscale_factor=2, face_upscale=true`. No third recommendation and no formal BA1 claim.
12. **PASS — owner_override_not_licensed=true:** ledger, metrics and report retain this exact boolean. It is not third-party license evidence.
13. **PASS — NOT_PUBLIC_RELEASE_CLEARED:** ledger, metrics, report and contact sheet retain `not_public_release_cleared=true` / `NOT_PUBLIC_RELEASE_CLEARED`. No public release is authorized.
14. **PASS — prohibited downstream scope remains closed:** no formal BA1 acceptance, real-user processing, implementation, deployment, DNS, indexing, payment or public use is authorized.

## Decision

`DONE_ACCEPTED` for BA0 private design-candidate handoff only. The minimum BA1 sample floor of 23 is not met; identity fidelity is not established.
