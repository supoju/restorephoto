# Owner Decision Addendum — Corrected CodeFormer 12-Call Grid

- project: `face-photo-restorer`
- decision_date: `2026-08-20`
- owner: hunter
- source: explicit Telegram choice
- parent_decision: `control/owner-decisions/owner-private-synthetic-codeformer-pilot-2026-08-20.md`
- authorization_type: `LIMITED_PRIVATE_CORRECTED_PARAMETER_GRID`
- owner_override_not_licensed: `true`

Owner authorizes exactly one corrected private CodeFormer grid under these limits:

- Model: `fal-ai/codeformer`.
- Maximum additional calls: `12`.
- Maximum additional projected/observable spend: `$0.20 USD`.
- Use only existing private synthetic inputs; no new GPT Image calls and no real-user or third-party photos.
- Correct request fields must be `image_url`, `fidelity`, `upscale_factor`, and `face_upscale`; unsupported aliases from the invalid run are forbidden.
- Grid: two representative degraded inputs × `fidelity ∈ {0.3, 0.5, 0.8}` × `upscale_factor ∈ {1, 2}` with `face_upscale=true` = 12 requests.
- Preserve the original 30-call invalid run and ledgers as immutable audit evidence. Write corrected outputs and ledgers to clearly separate paths.
- Stop before request 13 or before the extra `$0.20` cap is exceeded.
- Never print, persist, copy or hash `FAL_KEY`.

This addendum does not change `owner_override_not_licensed=true`, does not grant formal BA1 acceptance, and does not authorize real-user data, production integration, public asset use, deployment, DNS, indexing, payment activation or public release.
