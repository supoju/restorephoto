# Owner Decision Addendum — Fixed-Seed CodeFormer Fidelity Check

- project: `face-photo-restorer`
- decision_date: `2026-08-20`
- owner: hunter
- source: explicit Telegram choice
- parent_decision: `control/owner-decisions/owner-corrected-codeformer-grid-2026-08-20.md`
- authorization_type: `LIMITED_PRIVATE_FIXED_SEED_CHECK`
- owner_override_not_licensed: `true`

Owner authorizes one final fixed-seed private comparison:

- Model: `fal-ai/codeformer`.
- Maximum additional calls: `6`.
- Maximum additional projected/observable spend: `$0.10 USD`.
- Inputs: the same two existing private synthetic degraded inputs used by the corrected grid.
- Grid: two inputs × `fidelity ∈ {0.3, 0.5, 0.8}` × `upscale_factor=2` × `face_upscale=true` = 6 calls.
- Request the same explicit `seed=20260820` for every call and verify the returned seed equals the requested seed. If fal ignores or changes the seed, stop and report BLOCKED; do not recommend a fidelity winner.
- Preserve both previous runs and ledgers unchanged; write outputs/counters/report to separate fixed-seed paths.
- No GPT Image calls, no real-user or third-party images, no request 7, and no spend above `$0.10`.
- Never print, persist, copy or hash `FAL_KEY`.

This addendum does not change `owner_override_not_licensed=true`, does not grant formal BA1 acceptance, and does not authorize production integration, public asset use, deployment, DNS, indexing, payment activation or public release.
