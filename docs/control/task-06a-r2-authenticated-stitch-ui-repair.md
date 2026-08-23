# 06A-R2 Authenticated Stitch UI Targeted Repair Contract

```yaml
stage: 06A-R2-authenticated-stitch-ui-repair
owner: suyy-design / 苏设计
model_required: gpt-5.6-luna
reasoning_effort_required: medium
provider_required: openai-codex
owner_authorization: control/owner-decisions/owner-authenticated-stitch-ui-repair-2026-08-20.md
project: projects/4545679284011617135
project_url: https://stitch.withgoogle.com/projects/4545679284011617135
visibility: PRIVATE
existing_design_system: assets/2468165404121442087
route_scope: Home / only
paid_or_product_model_calls: 0
production_actions: forbidden
stop_after: independent_Re-Gate_then_Owner_G2
```

## Objective

Use the server's already-authenticated Chrome/Stitch UI—not another project and not another broad whole-screen regeneration—to repair the latest Home Desktop/Mobile candidates section by section. The model has been changed to `gpt-5.6-luna` with `medium` reasoning; verify that from the active profile before editing.

## Existing targets

- Desktop R1 source: `e25850f6706d42a4ac144adb6a209ae8`
- Mobile R1 source: `ad17120dd54f482c82e784f8f2911c6f`
- Project Canvas browser evidence: `docs/design/evidence/stitch-ui-canvas-2026-08-20.png`
- Frozen copy authority: `docs/copy/site-copy-freeze.md`
- Corrected checker: `docs/design/check_verbatim.py`

## Required workflow

1. Load `computer-use`, `stitch-web-design`, and `site-design-student`.
2. Confirm active profile reports `openai-codex / gpt-5.6-luna / medium` without printing OAuth material.
3. Use the already-authenticated Chrome/Stitch tab/session. Prefer `computer_use` background control. If that driver cannot see Chrome, use the existing Chrome CDP endpoint `127.0.0.1:9222` as an authenticated-UI fallback. Do not launch a clean unauthenticated browser.
4. Open only `https://stitch.withgoogle.com/projects/4545679284011617135` and visually confirm the two latest long-scroll targets on Canvas.
5. Edit one target and one bounded section at a time. Do not send another vague whole-page prompt. If direct text/code editing is available, paste exact frozen copy there. If only AI Edit is available, use narrowly scoped prompts for one missing block/FAQ answer at a time and read back after each edit.
6. Prioritize Mobile missing Blocks 4–12, then Desktop exact-copy defects. Preserve the accepted Archival Restoration Desk visual direction.
7. After each meaningful edit, read back the resulting source via Stitch and check screenshot + HTML. Intermediate versions are `auditOnly=true`, `mustNotImplement=true`.
8. Run the corrected `docs/design/check_verbatim.py` against final Desktop and Mobile HTML. The old validator's plain `2026` forbidden check was logically incompatible with required `Last updated: 2026-08-20`; the corrected check forbids only fixed footer substitution `© 2026`.
9. Verify final screens are visibly present on Project Canvas through the authenticated UI. `thumbnailScreenshot` alone is not mounting evidence.
10. Update:
   - `docs/design/stitch-ledger.json`
   - `docs/design/stitch-pilot-validation.md`
   - `docs/design/stitch-pilot-handoff.md`
   - new `docs/design/stitch-ui-r2-evidence.md`

## Acceptance requirements

Both Desktop and Mobile must visibly and semantically include all Home blocks:

1. Header
2. Hero/upload/safety notice
3. Before/After + exact provenance caption
4. Definition
5. How it works
6. Identity preservation + three strengths
7. Common uses
8. What's coming after launch
9. Privacy
10. Honest limits
11. FAQ with 10 complete Q/A pairs
12. Pricing teaser + Key Facts
13. Footer + exact safe-hat/microcopy

Exact placeholders must remain:

- `{Brand}`
- `{Year}`
- `{max-mb-pending-Owner}`
- `{max-pixel-pending-Owner}`

Forbidden user-facing text:

- `2024`
- fixed footer `© 2026`
- `Archival Restoration Desk`
- `CodeFormer`
- `fal.ai`
- `OpenAI`
- local paths or secret/provider labels

Other hard requirements:

- Keep BA0 wells as placeholders with exact local path/provenance notes; do not claim private files were uploaded.
- Preserve `PRIVATE_DESIGN_CANDIDATE`, `NOT_PUBLIC_RELEASE_CLEARED`, and `owner_override_not_licensed=true` in handoff/ledger.
- No new project or design system. If Stitch necessarily emits replacement screen IDs from an edit, record exact lineage and mark all predecessors audit-only.
- No other SEO routes.

## Fail closed

Return `[BLOCKED]` and make no further edits if:

- login, permission, password, OTP or CAPTCHA is encountered;
- the authenticated UI cannot expose or edit the target screens;
- direct text/code editing is unavailable and bounded AI edits still rewrite frozen copy after one targeted retry per section;
- Screenshot, HTML and Canvas cannot be reconciled;
- any action would cross the Owner authorization boundary.

A terminal `done` is not Gate acceptance. Final status must include exact screen IDs, validator results, UI Canvas evidence, and residual mismatches.
