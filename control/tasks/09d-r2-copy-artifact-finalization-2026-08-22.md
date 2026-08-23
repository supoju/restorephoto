# Stage 09D-R2 — Deterministic freeze, full-block validator, final Copy contract

Assignee: `suyy-ui`  
Skill: `site-copywriting-student`  
Scope: narrow completion of the blocked R1 artifacts under `docs/copy/**` only.

## Existing useful candidate

Preserve and finish:
- `docs/copy/scripts/build_legal_public_freeze.py`
- `docs/copy/legal-public-content-freeze.json`
- `docs/copy/scripts/validate_legal_public_freeze.py`

R1 timed out from iteration budget; no Owner input is needed. Coordinator independently confirmed 57 checks + M1/M2/M3 pass, but rejected acceptance for three concrete gaps.

## Required corrections

1. **Determinism:** remove dynamic `generated_at_utc=now()` or replace it with input-derived stable metadata. Two consecutive builds on unchanged sources must produce byte-identical JSON and identical SHA-256. Add a real deterministic-build test/command and record both hashes.
2. **Full block equivalence:** add a primary validator suite that independently parses the three live Markdown public bodies without importing or calling the builder parser for this primary check, and compares the complete ordered structure against JSON: every heading, paragraph, blockquote, fenced-code block, ordered/unordered list and item text, table header/row/cell, and block order. Exact text after the documented canonical whitespace rule is required. Existing targeted checks remain.
3. Add M4 mutation: delete or alter an ordinary paragraph that contains no table/list/code/Owner placeholder; the new full-block suite must flip to FAIL. Preserve M1/M2/M3.
4. Regenerate the JSON and run syntax checks, two-build determinism check, full validator and all four mutations. `0 fail` is required.
5. Rewrite `docs/copy/stage-09-unified-repair-copy-contract.md` in place. The old body is rejected and must not survive as contradictory requirements. The new contract must:
   - state R2 supersedes the incomplete 09D/R1 contract body;
   - bind the complete JSON freeze and source hashes;
   - cover Privacy §1–14, Terms §1–16, Refund §1–12;
   - exclude internal §0 while requiring the extracted effective-date placeholder visibly rendered;
   - require deterministic app-local generation/import; runtime must not scrape repo Markdown;
   - provide exact frontend file-by-file handoff for legal rendering, legal-vs-marketing scanner scope, tests, preview static resources, and the four SEO repairs from `stage-09b-r1-seo-recheck.md`;
   - contain no incomplete `// ...`, no skipped Refund, and no stale 32/32 test count;
   - use `[ ]` for every implementation/QA acceptance item; `[x]` is forbidden because no app work occurs here;
   - preserve all Owner placeholders, `PRICING_DONE_ACCEPTED_PRIVATE`, paid-live `PROPOSAL_PENDING_OWNER`, provider/payment disabled, fal-license fail-closed;
   - separate P0/P1/P2 and end `COPY_REPAIR_CONTRACT_READY` only if all Copy-artifact checks pass.
6. Write `docs/copy/stage-09d-r2-evidence.md` with real command output summaries, JSON SHA-256, source hashes, section/block counts, all mutation outcomes, and explicit no-side-effect statement.

Do not edit apps, compliance authority, PRD, Pricing, SEO, Kanban/control or Owner decisions. No API/spend/payment/deploy/DNS/index/public action or real-user data. Output `[DONE]` only with `COPY_REPAIR_CONTRACT_READY`; otherwise `[NEEDS_REVIEW]` or `[BLOCKED]`.