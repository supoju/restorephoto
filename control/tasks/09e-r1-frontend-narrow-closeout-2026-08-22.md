# Stage 09E-R1 — Frontend narrow closeout after iteration-budget block

Assignee: `suyy-front`  
Skills: `frontend-site-automation`, `test-driven-development`  
Workspace: `/home/projects/face-photo-restorer`

## Context

`t_85e1314f` is `SUPERSEDED_AUDIT_ONLY`: two iteration-budget timeouts, not an Owner blocker. Its partial implementation remains in the real workspace. Independent baseline after the block:

- typecheck PASS;
- Jest 14 suites: 11 pass / 3 fail; 132 tests: 119 pass / 13 fail;
- legal targeted validator 57/57 PASS;
- full-block validator 4/4 PASS;
- preview resource focused suite PASS;
- no Stage 09E evidence report or screenshots yet;
- `banned_claim_scan.py` writes FAIL with 2 hard hits but incorrectly exits 0.

Continue the current implementation; do not redo accepted upstream work.

## Required narrow fixes

1. `apps/web/src/lib/legal-text.tsx`
   - safely render inline `` `code` `` without visible backticks as `<code>`;
   - preserve `{Owner-placeholder}` and `/path` as `<code>`;
   - render `**strong**` as `<strong>` without visible `**`;
   - never use `dangerouslySetInnerHTML`;
   - add/retain focused RED→GREEN tests for multiple mixed tokens and malformed/unclosed delimiters (malformed text remains safe literal text, never HTML injection).
2. `apps/web/tests/legal-verbatim.test.tsx`
   - derive placeholder tokens independently per draft from that draft's sections, then assert only that draft's placeholders on its corresponding page;
   - do not require the global union on every page;
   - continue asserting all three effective-date placeholders visibly and complete section counts.
3. `apps/web/tests/legal-text.test.tsx`
   - replace stale hard-coded Stage 08 placeholder expectations with R3/current freeze-derived per-page expectations;
   - remove stale `{legal-effective-date}` expectation; current effective token is `pending-Owner-Release-Gate` and must be visible as code on each legal page;
   - About/Contact tests remain honest to their actual contract, not forced to contain every legal-draft placeholder.
4. `apps/web/banned_claim_scan.py`
   - default mode remains marketing-only; explicitly exclude the trusted generated legal artifact and other legal-body-only artifacts from marketing scan input, without adding `--scope legal`;
   - HTML-decode scanned TSX text before phrase classification so `No &quot;unlimited&quot; plan` is recognized as negated; HTML entity semicolons must not become clause boundaries;
   - preserve scanning of real marketing pages/components and safe-hat checks;
   - exit 0 only on PASS; exit 1 when hard banned hits or safe-hat misses exist; malformed/missing inputs must be nonzero;
   - add a focused regression proving the current Pricing phrase is negated, the generated legal artifact is excluded, a temporary positive marketing mutation returns nonzero, and the unmutated repo returns PASS + exit 0.
5. Do not weaken production text to satisfy tests. Tests must follow the accepted R3 source/surface contract.

## Finish the original Stage 09E deliverable

After the fixes, run from the final source state:

```bash
cd /home/projects/face-photo-restorer/apps/web
npm run typecheck
npm test -- --runInBand
npm run build
cd /home/projects/face-photo-restorer
python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet
python3 docs/copy/scripts/validate_legal_full_block.py
python3 docs/copy/scripts/scan_r3_consistency.py
python3 scripts/05_copy_validator.py
python3 apps/web/banned_claim_scan.py
```

The final banned scan must print PASS, report `hard_banned_total=0`, `safe_hat_misses_total=0`, and exit 0. Prove a controlled positive marketing mutation exits nonzero and restore the source afterward.

Start built preview on a bounded temporary localhost port and record real HTTP status/MIME for all routes/resources required by original Stage 09E, including query-string static resources. Stop the server afterward.

Capture real Chrome screenshots after the final edit:

- Privacy, Terms, Refund;
- 1280×900 and 390×844;
- save under `docs/implementation/frontend/evidence/stage-09e/`;
- assert no horizontal overflow, no overlap, legal tables remain usable on mobile, effective-date placeholder visible, no visible raw backticks/`**`, and no console errors.

Create `docs/implementation/frontend/stage-09e-evidence.md` with:

- modified files;
- original task block reason;
- actual RED→GREEN commands/output;
- final exact suite/test counts;
- validator and scanner outputs;
- HTTP table;
- screenshot inventory and measured overflow/console results;
- private-only limitations;
- verdict `FRONTEND_STAGE09E_DONE_PRIVATE` only if every check passes.

## Allowed edits

- `apps/web/**`
- `scripts/05_copy_validator.py` only if needed for accepted exact-copy assertions
- `docs/implementation/frontend/stage-09e-evidence.md`
- `docs/implementation/frontend/evidence/stage-09e/**`

Do NOT edit `docs/copy/**`, `docs/compliance/**`, `docs/pricing/**`, `docs/gates/**`, backend/worker code, Kanban DB or project-control.

## Safety

No deploy, DNS, indexing, payment, real fal call/spend, real-user photo, secrets, public release or external posting.

End with `[DONE]` only on complete real evidence; otherwise `[BLOCKED]` with exact remaining command/error.
