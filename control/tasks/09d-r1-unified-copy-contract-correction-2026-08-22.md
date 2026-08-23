# Stage 09D-R1 — Unified repair contract correction and legal public-content freeze

Assignee: `suyy-ui`  
Skill: `site-copywriting-student`  
Scope: revise the existing Copy contract and create machine-checkable Copy artifacts only. No app implementation.

## Binding authorities

- `docs/gates/stage-04b-r4-legal-draft-sync.md` including R4.1 addendum
- `docs/compliance/compliance-contract.md` §8.0 / §8.0.1 / §8.0.2 / §8.1
- `docs/compliance/legal/privacy-draft.md`
- `docs/compliance/legal/terms-draft.md`
- `docs/compliance/legal/refund-draft.md`
- `docs/compliance/claims-and-forbidden-language.md` §2.1
- `docs/gates/stage-09b-r1-seo-recheck.md`
- `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`
- Existing rejected contract `docs/copy/stage-09-unified-repair-copy-contract.md`

## Required corrections

1. Revise the existing contract in place. State that this R1 supersedes its incomplete contract body; keep useful findings but remove contradictions.
2. Every implementation acceptance item must be unchecked `[ ]`. Do not claim any app change, test, screenshot, route or scan already passes because this task performs no implementation.
3. Cover all three public legal pages:
   - Privacy draft sections §1–§14;
   - Terms draft sections §1–§16;
   - Refund draft sections §1–§12.
   Exclude each draft's internal §0 Document control from public body, but retain the required visible effective-date placeholder according to Compliance Contract §8.0.
4. Implement the exact fidelity semantics from Compliance Contract §8.0 in the Copy artifact: paragraphs semantically faithful; lists/tables row-for-row; heading text/hierarchy exact; backtick/code tokens preserved as code; Owner placeholders literal; provider/model identifiers allowed only under §2.1 legal disclosure pairing; stale language forbidden.
5. Do not use incomplete `// ...` arrays or pretend Markdown is plain paragraphs. Create `docs/copy/legal-public-content-freeze.json` containing a complete structured representation for Privacy/Terms/Refund. It must encode, in order, all public headings, paragraphs, unordered/ordered list items, tables including headers and every row, and inline code/placeholder tokens without dropping content. Include source path + SHA-256 for each draft and schema version.
6. Create `docs/copy/scripts/validate_legal_public_freeze.py` that independently reads the three Markdown authorities and the JSON freeze, excludes §0, canonicalizes both into the same structural model, and fails on any missing/reordered/changed heading, paragraph, list item, table cell, code token or Owner placeholder. It must also fail on stale charge/recurring-free phrases and assert current `generation_succeeded`, one-time trial, pricing accepted-private/paid-live boundary where those authorities require them.
7. The frontend handoff must require either importing a generated typed copy of this JSON or deterministically generating an app-local artifact from it; runtime code must not scrape Markdown. Require source-hash verification and fail closed when hashes drift.
8. Define the legal-vs-marketing scanner split from the authoritative claims policy without a naive substring list that rejects legally required negated phrases. Require context/source-scope aware validation and explicit tests.
9. Preserve the four SEO repairs exactly and the ops-resource serving repair from 09B-R1.
10. Keep all Owner placeholders unresolved. Pricing remains `PRICING_DONE_ACCEPTED_PRIVATE` / paid-live `PROPOSAL_PENDING_OWNER`; no live checkout/provider/payment/public release.
11. Add Deliverables, Acceptance, P0/P1/P2, and downstream file-by-file handoff. End `COPY_REPAIR_CONTRACT_READY` only if the new validator passes on the complete JSON freeze; otherwise `COPY_REPAIR_NEEDS_REVIEW` or `COPY_REPAIR_BLOCKED`, then `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`.

Allowed edits only under `docs/copy/**`. Do not edit apps, compliance authority, PRD, Pricing, SEO, Kanban/control or Owner decisions. No API/spend/payment/deploy/DNS/index/public action or real-user data.