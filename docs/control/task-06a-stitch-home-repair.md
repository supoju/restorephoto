# 06A Stitch Home Repair Contract — Face Photo Restorer

```yaml
stage: 06A-stitch-home-repair
owner: suyy-design / 苏设计
supersedes_candidate: t_40497372
failed_gate: t_d0d534b5
paid_or_model_api_calls_authorized: 0
stitch_scope:
  project: projects/4545679284011617135
  design_system: assets/2468165404121442087
  preferred_action: edit existing authoritative source screens in place
  desktop: a945b8f83bd642b3a24fe44611e014e2
  mobile_candidate: 55afd5e1f49e4ac4b902c6f73252a71a
  new_project: forbidden
  new_design_system: forbidden
  other_routes: forbidden
```

## Independent Gate findings to repair

1. DESKTOP screenshot is only header + hero + definition + upload shell + footer, with a large blank middle; blocks 2–12 are absent.
2. MOBILE screenshot is also incomplete: hero + example wells + definition + footer; blocks 4–12 are absent or collapsed. FAQ answers, pricing teaser and Key Facts are not delivered.
3. Both downloaded HTML resources are partial stubs and do not contain the complete frozen Home content.
4. The MOBILE screen could not be independently read through `get_screen` and `list_screens` returned no mounted inventory; do not claim it is canvas-mounted without direct evidence.
5. Screenshot footer leaks an invented user-facing label/year: `© 2024 Archival Restoration Desk`. `Archival Restoration Desk` is an internal design-direction name, not the frozen brand. Replace with the exact frozen `{Brand}` / `{Year}` treatment; do not invent 2024, 2026, brand or legal identity.

## Required repair

- First call `edit_screens` on the existing screen IDs, not `generate_screen_from_text`.
- Force a full long-scroll Home on DESKTOP and MOBILE with all 13 frozen blocks in order from `docs/copy/site-copy-freeze.md` §4.1:
  1. Hero + upload shell
  2. Before / after
  3. What is an AI face photo restorer?
  4. How it works
  5. Identity preservation + strength tiers
  6. Common use cases
  7. Multi-face / black-and-white capability preview
  8. Privacy / auto-delete
  9. Honest limitations
  10. FAQ: all 10 questions and answers
  11. Pricing teaser + `Failed jobs are never charged.`
  12. AI-citable Key Facts
  13. Footer + legal links
- Use exact frozen copy and exact safe-hat placement. Do not paraphrase or omit content to shorten the page.
- No large blank canvas gap; every section must have visible content and reasonable vertical rhythm.
- Keep the approved design system and neutral Before/After image wells. Do not upload or expose BA0 private assets.
- Remove user-facing `Archival Restoration Desk`, `2024`, internal IDs/paths/model names and all invented brand/domain/legal values.
- Preserve `{Brand}`, `{Year}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}` exactly where the frozen copy uses them.
- HTML resource must contain the 13 block headings/content, not only a theme/header/footer stub.

## Persistence and ledger rules

After the edit:

1. Call `get_screen` for each final source screen and `get_project`; query screen inventory.
2. Download/read HTML and Screenshot for both.
3. Confirm Project Canvas instance evidence. A generated-but-unmounted source is not authoritative.
4. If Stitch returns replacement IDs, mark replaced IDs `auditOnly=true` and `mustNotImplement=true`; declare exactly one final source per route/device.
5. If the MOBILE candidate cannot be retrieved or mounted, record `BLOCKED` rather than claiming sibling mounting.
6. Update:
   - `docs/design/stitch-ledger.json`
   - `docs/design/stitch-pilot-handoff.md`
   - `docs/design/stitch-pilot-validation.md`
7. Rerun the handoff validator and add exact HTML substring/count checks for all 13 blocks and 10 FAQs.

## Hard boundaries

No new Stitch project/design system, no unrelated project edits, no other routes, no implementation, API/Data Contract, deployment, DNS, indexing, payment, public publication, real-user photos or production inference.

Finish `DONE_CANDIDATE` only if all criteria pass. Otherwise finish `BLOCKED` with the exact persistence/tool limitation.
