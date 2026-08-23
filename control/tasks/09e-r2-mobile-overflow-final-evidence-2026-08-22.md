# Stage 09E-R2 — Mobile legal overflow fix and final evidence only

Assignee: `suyy-front`  
Skills: `frontend-site-automation`, `test-driven-development`  
Workspace: `/home/projects/face-photo-restorer`

## Accepted implementation baseline

Independent coordinator run on current final source:

- typecheck PASS;
- Jest 17/17 suites, 148/148 tests PASS;
- build PASS including legal-freeze `--check`, actual/pinned whole JSON SHA equal;
- scanner regression 5/5 PASS;
- legal validator 57/57 PASS;
- full-block 4/4 PASS;
- consistency 0 residual PASS;
- Copy validator PASS;
- marketing scan PASS, hard=0, safe-hat miss=0.

Do not rewrite these accepted behaviors.

## One remaining product defect

The current 390×844 Privacy, Terms and Refund screenshots visibly show a horizontal scrollbar and clipped TOC content. Screenshot mtimes precede the last LegalText source edit and cannot be final evidence anyway. Fix mobile legal layout and recapture evidence.

## Required work

1. Write a failing regression before CSS changes. The regression must launch/use real Chrome at viewport 390×844 against the built preview and assert for each `/privacy`, `/terms`, `/refund`:
   - `document.documentElement.scrollWidth <= document.documentElement.clientWidth`;
   - `.legal-grid`, `.legal-toc`, `.legal-body` right edges do not exceed viewport;
   - any `.legal-table` is contained in a bounded horizontal scroller or fits the page; table may scroll internally, but the page/document must not;
   - header/navigation does not overlap the H1.
   Save RED output proving current failure.
2. Make the smallest CSS-only fix in `apps/web/src/styles/app.css`. Likely measures include `min-width: 0` on grid/body/sections, mobile wrapping/overflow-wrap for long code and TOC entries, and a bounded mobile table scroller. Do not hide the defect with global `body { overflow-x:hidden }`; page geometry must truly fit.
3. Re-run the geometry regression and save GREEN output for all three pages.
4. Re-capture Privacy/Terms/Refund at 1280×900 and 390×844 AFTER the final CSS/code edit. Overwrite stale screenshots under `docs/implementation/frontend/evidence/stage-09e/chrome_{1280,390}/`. Save machine-readable geometry + console results under the same evidence directory. Require zero console errors and visible effective-date placeholder. Scan rendered legal HTML/body for zero raw backticks and zero raw paired `**` Markdown delimiters.
5. The scanner regression test was created outside the allowed app scope at `/home/projects/face-photo-restorer/tests/test_banned_claim_scan.py`. Move it without semantic weakening to `apps/web/tests/test_banned_claim_scan.py`; remove the root file. Run it at its new path and record 5/5 PASS.
6. Re-run final gates after the CSS/test move:

```bash
cd /home/projects/face-photo-restorer/apps/web
npm run typecheck
npm test -- --runInBand
npm run build
python3 tests/test_banned_claim_scan.py
cd /home/projects/face-photo-restorer
python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet
python3 docs/copy/scripts/validate_legal_full_block.py
python3 docs/copy/scripts/scan_r3_consistency.py
python3 scripts/05_copy_validator.py
python3 apps/web/banned_claim_scan.py
```

7. Re-run the required HTTP smoke from the final build on a bounded temporary localhost port and stop it. Required routes: `/`, `/faq`, `/about`, `/pricing`, `/privacy`, `/terms`, `/refund`; required ops + query variants: `/robots.txt`, `/sitemap.xml`, `/llms.txt`. This card does not expand scope to unknown-route behavior.
8. Create `docs/implementation/frontend/stage-09e-evidence.md` with:
   - current modified-file inventory;
   - Stage 09E/R1 budget-block history;
   - RED→GREEN evidence from implementation tasks;
   - exact final counts and commands;
   - HTTP table;
   - screenshot paths and mtimes after final source edit;
   - geometry numbers per route/viewport and console results;
   - no raw Markdown scan;
   - private-only limitations;
   - verdict `FRONTEND_STAGE09E_DONE_PRIVATE` only if every final check is green.

## Allowed edits

- `apps/web/src/styles/app.css`
- `apps/web/tests/**` for mobile geometry and relocated scanner test
- remove `/home/projects/face-photo-restorer/tests/test_banned_claim_scan.py`
- `docs/implementation/frontend/stage-09e-evidence.md`
- `docs/implementation/frontend/evidence/stage-09e/**`

Do not edit other application files, Copy/Compliance/Pricing/Gate authorities, backend/worker, Kanban DB or project-control.

## Safety

No deploy, DNS, indexing, payment, real fal call/spend, real-user photo, secrets, public release or external posting.

End `[DONE]` only with fresh final evidence; otherwise `[BLOCKED]` with exact remaining failure.
