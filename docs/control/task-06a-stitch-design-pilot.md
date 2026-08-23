# 06A Stitch Design Pilot Contract — Face Photo Restorer

```yaml
stage: 06A-stitch-design-pilot
owner: suyy-design / 苏设计
project: face-photo-restorer
owner_authorization:
  source: control/owner-decisions/owner-build-and-billing-override-2026-08-19.md
  permitted_external_writes:
    - create exactly one new PRIVATE Stitch project titled "Face Photo Restorer — Private Design Source"
    - create and apply exactly one project design system
    - generate one authoritative Home desktop screen and one authoritative Home mobile screen
  unrelated_stitch_projects: READ_ONLY
manual_gate: to-be-created-by-orchestrator
```

## Authoritative inputs

- `docs/prd/prd-v7.md`
- `docs/prd/acceptance-matrix-v7.csv`
- `docs/pricing/monthly-subscription-pricing-proposal.md`
- `docs/compliance/compliance-contract.md`
- `docs/compliance/claims-and-forbidden-language.md`
- `docs/copy/site-copy-freeze.md`
- `docs/copy/route-copy-matrix.csv`
- `docs/copy/design-handoff.md`
- `docs/control/ba0-fixed-seed-manual-gate-evidence.md`
- `docs/benchmark/private-pilot-fixed-seed-report.md`

## Required local outputs

- `docs/design/visual-style-rationale.md`
- `docs/design/DESIGN.md`
- `docs/design/stitch-ledger.json`
- `docs/design/stitch-pilot-handoff.md`
- `docs/design/stitch-pilot-validation.md`

## Required workflow

1. Load `site-design-student` and `stitch-web-design`.
2. Use the already-successful orchestrator `list_projects` preflight as proof the MCP connection is available. Then call Stitch list/read from `suyy-design`; retry once only on idle disconnect.
3. Confirm no matching Face Photo Restorer project exists. Do not reuse or modify unrelated projects.
4. Write a Visual Style Rationale comparing three evidence-based directions, then select one. Recommended strong-fit direction: **Archival Restoration Desk** — warm photographic paper, charcoal archival ink, restrained oxide/sepia accent plus desaturated teal success; editorial serif headline + legible sans body; before/after inspection rail; subtle grain/registration cues; no generic purple gradient, floating glass cards, fake metrics, fake reviews or generic AI sparkle motifs.
5. Write a valid `docs/design/DESIGN.md`; upload it and create/apply the project design system. Suggested Stitch-compatible tokens: LIGHT mode, `NEWSREADER` headline, `WORK_SANS` body/label, warm ivory neutral, dark charcoal text, oxide-red primary, muted teal secondary, roundness 8. Document rationale; do not silently invent brand/domain/legal values.
6. Generate the Home `/` DESKTOP screen using exact frozen Home copy blocks from `site-copy-freeze.md`; generate the matching MOBILE screen. Do not paraphrase claims, prices, safe-hats, FAQ answers or CTA state labels.
7. Both screens must visibly include the primary hero, upload/restore interaction shell as design-only state, direct-answer/explainer, restoration examples rail, how-it-works, limitations/safe-hat, pricing teaser, FAQ, and footer/legal links required by frozen copy. Keep SEO/AEO text visibly crawlable in eventual frontend; do not render required copy only inside an image.
8. Represent local fixed-seed assets only as **private handoff bindings**:
   - source: `assets/private-pilot/sources/src01.png`, `src02.png`
   - degraded input: `assets/private-pilot/blurred-inputs/src01__blur_strong.png`, `src02__downsample_jpeg.png`
   - default output: `assets/private-pilot/fixed-seed-grid/src01__blur_strong__f5_up2.png`, `src02__downsample_jpeg__f5_up2.png`
   - alternative output: corresponding `f8_up2.png`
   If Stitch cannot ingest local assets, use clearly labeled image wells/placeholders and record exact bindings in handoff; do not claim the real assets were uploaded or visible when they were not.
9. Preserve `owner_override_not_licensed=true`; never show CodeFormer, fal.ai, OpenAI, internal task IDs, local filesystem paths or internal audit labels in user-facing screen copy. Private design ledger may record them.
10. After each generation, call `get_screen`; then `get_project`/`list_screens`. Verify source-screen HTML, screenshot and Project Canvas instance. An unmounted screen is not authoritative.
11. Ledger must contain exactly one authoritative screen per route/device and list all failed/intermediate screens under `auditOnly` with `mustNotImplement=true`.
12. Run `/root/.hermes/skills/site-design-student/scripts/validate_design_handoff.py` on the final handoff if compatible; otherwise record exact structural checks. Save project id, design system asset id, screen instance ids, source screen ids, device/dimensions, screenshot/HTML resource identifiers, token summary, asset bindings, unresolved placeholders and deferred routes.

## Pilot acceptance

- One new private project only; one applied design system.
- Home desktop and mobile each have exact frozen copy and compliance boundaries.
- HTML/screenshot/Project Canvas evidence all agree.
- No unrelated project edits.
- No public publication, implementation, API/Data Contract, deployment, DNS, indexing, payment, real-user data or production model calls.
- Finish `DONE_CANDIDATE` for independent 06A Gate. Do not generate remaining route screens until the orchestrator accepts this Pilot.
