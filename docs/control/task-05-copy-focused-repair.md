# 05 Copy Freeze Focused Repair Contract

```yaml
stage: 05-copy-focused-repair
owner: suyy-ui / 苏笔
parent_candidate: t_0e054637
manual_gate: t_f8aeba9b
allowed_files:
  - docs/copy/site-copy-freeze.md
  - docs/copy/copy-validation.md
  - docs/copy/design-handoff.md
  - docs/copy/scripts/copy_freeze_scan.py
  - docs/copy/scripts/copy_freeze_scan_results.json
required_repairs:
  - Restore the Upload-flow safe-hat exactly to: I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.
  - Restore the Result-page safe-hat exactly to: AI restoration may add plausible details not in the original. Compare with the original before sharing.
  - Remove internal source-filename instructions such as see claims-and-forbidden-language.md from all frozen user-facing copy. Internal audit/handoff references may remain outside frozen visible-copy blocks.
  - Correct authority sequencing everywhere: accepted Copy Gate unlocks 06 Stitch; Stitch is generated and independently verified; then work stops at Owner G2. Owner G2 is NOT required before Stitch generation.
  - Add a durable explicit Risk section to the copy-validation report generator and generated report so validate_handoff.py passes has_risk. Risks must include unresolved Owner placeholders, CodeFormer license status, future-state CTA non-implementation, and the requirement to stop after Stitch at G2.
  - Keep every previously frozen route, pricing, FAQ/schema, debit and compliance boundary unchanged.
verification:
  - Run docs/copy/scripts/copy_freeze_scan.py and require 14/14 PASS.
  - Run audit_copy_quality.py on site-copy-freeze.md, design-handoff.md and copy-validation.md.
  - Run validate_handoff.py on site-copy-freeze.md and copy-validation.md and require exit 0.
  - Run scripts/05_copy_validator.py and require exit 0.
  - Search current user-facing blocks for internal .md filenames and report all remaining occurrences with classification.
prohibited:
  - No edits outside allowed_files.
  - No pricing, route, FAQ/schema, PRD, SEO, compliance or Owner-decision changes.
  - No Stitch, implementation, API, FAL calls, deployment or public action.
terminal_state: DONE_CANDIDATE | BLOCKED
```

Final summary must list exact edits, exact validator exit results, remaining user-facing internal references count, unresolved placeholders, and terminal state.