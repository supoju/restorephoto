# Stage 08A — Frontend implementation

## Task identity

- Assignee: `suyy-front`
- Required skills: `frontend-site-automation`, `test-driven-development`
- Write boundary: `apps/web/` and frontend-specific evidence under `docs/implementation/frontend/`
- Do not modify `apps/worker/`, accepted authority files, or Stage 07 contracts.

## Authoritative inputs

1. `control/owner-decisions/owner-g2-design-implementation-gate-2026-08-21.md`
2. `docs/prd/prd-v7.md`
3. `docs/copy/site-copy-freeze.md`
4. `docs/copy/route-copy-matrix.csv`
5. `docs/copy/design-handoff.md`
6. `docs/pricing/monthly-subscription-pricing-proposal.md`
7. `docs/compliance/compliance-contract.md`
8. `docs/design/stitch-r3-hero-reference-repair-2026-08-21.md`
9. `docs/api/openapi.yaml`
10. `docs/api/frontend-state-map.json`
11. `docs/api/error-codes.json`
12. accepted Stitch Desktop source `beda02428fd849cc8c0d056b36ed10e2`
13. accepted Stitch Mobile source `567311c06d874176803edc376d088d5d`

## Goal

Implement a real, buildable, responsive frontend from the accepted dark design and frozen copy. No deployment.

## Hard requirements

- Preserve near-black, high-contrast, Inter/modern sans-serif design; never use old light root theme.
- Use only deterministic Hero assets `assets/private-design/hero-r3b/before-aligned.png` and `after-deterministic.png`.
- Real accessible Before/After slider: pointer/touch/keyboard, visible divider, >=44px handle, ARIA.
- Desktop Hero approximately 56:44 comparison/upload; Mobile vertical comparison then compact upload card.
- Implement the complete frozen homepage/route matrix, not the previously incomplete five-section Mobile Stitch HTML.
- Upload UI validates type/size and maps all Stage 07 states/errors; provider-disabled local state must be honest, not fake success.
- One lifetime trial language only; only success consumes; no weekly/monthly reset language.
- Pricing remains proposal/disabled where required; no real checkout.
- Privacy-safe coarse referrer-domain attribution contract; never force referrer null.
- Metadata, canonical, schema, sitemap/robots strategy must remain private/no-public-deploy appropriate.
- Tests first for slider behavior, upload validation, state mapping, copy invariants and 390px geometry.
- Build and local browser smoke required; capture Desktop and 390x844 evidence.
- No literal Material Symbols names such as `unfold_more` or `upload_file`.

## Explicitly prohibited

No deploy, DNS, indexing, payment activation, model/API spend, real-user data, or public release. Do not create fake production URLs or claim provider availability.

## Terminal output

Return `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]` with changed files, tests/build commands and evidence paths.
