# Stage 09E Frontend implementation — independent final evidence

Date: 2026-08-22  
Workspace: `/home/projects/face-photo-restorer`  
Coordinator verdict: `FRONTEND_STAGE09E_DONE_ACCEPTED_PRIVATE`

## 1. Scope and safety

This evidence covers only local/private frontend implementation and read-only verification of the accepted Stage 09 Copy R3 contract.

No production deployment, DNS, indexing submission, payment enablement, real fal call/spend, real-user image processing, secret disclosure, external posting, or public release occurred.

The whole legal freeze JSON identity remains pinned to:

`6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`

## 2. Kanban execution history

- `t_85e1314f` — first implementation task; iteration budget exhausted after material implementation; archived as `SUPERSEDED_AUDIT_ONLY`.
- `t_f71d428d` — narrow inline/scanner closeout; iteration budget exhausted after bringing the implementation to a green automated baseline; archived as `SUPERSEDED_AUDIT_ONLY`.
- `t_6b724c3e` — mobile overflow and final evidence closeout; iteration budget exhausted after completing the CSS repair and fresh machine evidence but before writing this report.

A worker `blocked` status was not treated as acceptance. The coordinator independently reran every final gate below against final files.

## 3. Implemented contract

Final implementation includes:

- build-time legal-freeze generator with checked-in generated TypeScript;
- normal build uses fail-closed `--check` and does not silently regenerate;
- whole JSON actual SHA-256 must equal the accepted pinned SHA-256;
- browser runtime consumes generated constants and does not read `docs/**` or use `node:fs`;
- Privacy, Terms and Refund render their corresponding typed freeze blocks;
- §0 document-control metadata is not rendered;
- Effective Date Owner placeholder remains visible on all three legal pages;
- Markdown inline code and `**strong**` are rendered as safe React elements without `dangerouslySetInnerHTML`;
- default banned-claim scan is marketing-only and excludes the trusted generated legal body artifact;
- scanner is fail-closed for hard violations, safe-hat misses and malformed/missing inputs;
- FAQ Q2, About meta and Pricing R3 frozen strings are implemented;
- preview serves `robots.txt`, `sitemap.xml` and `llms.txt` with correct MIME types, including query-string requests.

## 4. Final modified-file inventory

Principal product and test files introduced or changed for Stage 09E:

- `apps/web/package.json`
- `apps/web/scripts/build.mjs`
- `apps/web/scripts/generate-legal-freeze.mjs`
- `apps/web/scripts/preview.mjs`
- `apps/web/src/lib/legal-freeze.generated.ts`
- `apps/web/src/lib/legal-freeze-trust.ts`
- `apps/web/src/lib/legal-text.tsx`
- `apps/web/src/lib/copy-guards.ts`
- `apps/web/src/pages/Privacy.tsx`
- `apps/web/src/pages/Terms.tsx`
- `apps/web/src/pages/Refund.tsx`
- `apps/web/src/pages/Home.tsx`
- `apps/web/src/pages/Faq.tsx`
- `apps/web/src/pages/About.tsx`
- `apps/web/src/pages/Pricing.tsx`
- `apps/web/src/styles/app.css`
- Stage 09E Jest regressions under `apps/web/tests/**`
- `apps/web/tests/test_banned_claim_scan.py`
- `apps/web/tests/test_mobile_legal_geometry.py`
- `apps/web/tests/capture_legal_screenshots.py`
- `apps/web/banned_claim_scan.py`
- `apps/web/banned_claim_scan.json`

The scanner regression was moved from the repository-root `tests/` directory to `apps/web/tests/`; the obsolete root file/directory no longer exists.

The accepted Copy JSON, Copy builder and two Copy validators were not changed by the R3/Stage 09E closeout.

## 5. TDD evidence

### 5.1 Inline legal rendering

Earlier RED evidence captured raw backtick and placeholder/Markdown mismatches. After the safe `LegalText` implementation and per-draft test correction, the final Jest suite is green.

Historical RED file:

- `docs/implementation/frontend/evidence/stage-09e/red-legal-text-backticks.txt`

### 5.2 Scanner behavior

Regression coverage:

1. `No &quot;unlimited&quot; plan` is recognized as negated;
2. generated legal body is excluded from marketing scan;
3. controlled positive mutation returns nonzero;
4. clean repository returns PASS and exit zero;
5. malformed/missing input returns nonzero.

Final result: `5/5 PASS`.

### 5.3 Mobile legal geometry

RED before CSS repair:

- Privacy document width: 792px at 390px viewport;
- Terms document width: 752px at 390px viewport;
- Refund document width: 782px at 390px viewport.

Evidence: `docs/implementation/frontend/evidence/stage-09e/mobile-geom-red.json`.

GREEN after the CSS-only repair:

| Route | document scroll/client | grid right | TOC right | body right | tables | header/H1 |
|---|---:|---:|---:|---:|---:|---|
| `/privacy` | 390/390 | 390 | 370 | 370 | 3 bounded | PASS |
| `/terms` | 390/390 | 390 | 370 | 370 | 0 | PASS |
| `/refund` | 390/390 | 390 | 370 | 370 | 1 bounded | PASS |

Coordinator rerun evidence:

- `docs/implementation/frontend/evidence/stage-09e/mobile-geom-final-coordinator.json`

The repair uses `min-width: 0`, wrapping and fixed/bounded table geometry. It does not hide the defect with global `body { overflow-x: hidden }`.

## 6. Coordinator final commands and results

Executed from final source:

```bash
cd apps/web
npm run typecheck
npm test -- --runInBand
npm run build
python3 tests/test_banned_claim_scan.py
python3 tests/test_mobile_legal_geometry.py --record ../../docs/implementation/frontend/evidence/stage-09e/mobile-geom-final-coordinator.json
python3 tests/capture_legal_screenshots.py
cd ../..
python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet
python3 docs/copy/scripts/validate_legal_full_block.py
python3 docs/copy/scripts/scan_r3_consistency.py
python3 scripts/05_copy_validator.py
python3 apps/web/banned_claim_scan.py
```

Results:

- TypeScript: PASS;
- Jest: `17/17 suites`, `148/148 tests`, zero failures;
- production build: PASS;
- generator `--check`: PASS;
- actual whole JSON SHA equals pinned whole JSON SHA;
- scanner regressions: `5/5 PASS`;
- legal targeted validator: `57/57 PASS`;
- full-block validator: `4/4 PASS`;
- R3 consistency: zero residual binding instructions;
- Copy validator: PASS, including controlled mutation detection;
- marketing scan: PASS, hard banned `0`, safe-hat miss `0`, negated informational hits `19`.

## 7. Final HTTP smoke

Bounded preview: `127.0.0.1:5197`; stopped immediately after verification.

| Path | Status | MIME | Bytes | Result |
|---|---:|---|---:|---|
| `/` | 200 | `text/html` | 24546 | PASS |
| `/faq` | 200 | `text/html` | 13356 | PASS |
| `/about` | 200 | `text/html` | 7335 | PASS |
| `/pricing` | 200 | `text/html` | 15357 | PASS |
| `/privacy` | 200 | `text/html` | 42189 | PASS |
| `/terms` | 200 | `text/html` | 27697 | PASS |
| `/refund` | 200 | `text/html` | 20837 | PASS |
| `/robots.txt` | 200 | `text/plain` | 348 | PASS |
| `/robots.txt?cache=final` | 200 | `text/plain` | 348 | PASS |
| `/sitemap.xml` | 200 | `application/xml` | 840 | PASS |
| `/sitemap.xml?cache=final` | 200 | `application/xml` | 840 | PASS |
| `/llms.txt` | 200 | `text/plain` | 1278 | PASS |
| `/llms.txt?cache=final` | 200 | `text/plain` | 1278 | PASS |

Machine report:

- `docs/implementation/frontend/evidence/stage-09e/http-smoke-final-coordinator.json`

## 8. Fresh Chrome evidence

Final screenshots were regenerated after the final build/CSS change:

Desktop 1280×900:

- `docs/implementation/frontend/evidence/stage-09e/chrome_1280/privacy.png`
- `docs/implementation/frontend/evidence/stage-09e/chrome_1280/terms.png`
- `docs/implementation/frontend/evidence/stage-09e/chrome_1280/refund.png`

Mobile 390×844:

- `docs/implementation/frontend/evidence/stage-09e/chrome_390/privacy.png`
- `docs/implementation/frontend/evidence/stage-09e/chrome_390/terms.png`
- `docs/implementation/frontend/evidence/stage-09e/chrome_390/refund.png`

Machine capture report:

- `docs/implementation/frontend/evidence/stage-09e/capture-report.json`

Fresh-capture checks:

- console errors: `0`;
- raw backticks in rendered body: `0` on all six captures;
- raw paired `**` Markdown markers: `0` on all six captures;
- effective-date placeholder visible on Privacy, Terms and Refund at both viewports;
- mobile document geometry 390/390 on all three routes;
- no header/H1 overlap.

Coordinator visual review of `contact-sheet-final-coordinator.png`:

- no page-level horizontal scrollbar;
- no TOC/body clipping;
- no broken tables;
- no navigation/title overlap;
- no visible raw Markdown delimiters;
- acceptable legal-page readability at both viewports.

## 9. Private-only limitations and downstream gates

This frontend acceptance does not approve production release. The following remain separate gates:

- final SEO/GEO/AEO Re-QA;
- final Compliance Re-QA;
- fal hosted-commercial terms and upstream CodeFormer commercial-license chain;
- Owner freeze for brand/domain/legal entity/jurisdiction/privacy contact/minimum age/retention/effective date;
- Owner approval of paid-live pricing;
- final independent QA and explicit release authorization.

## 10. Verdict

`FRONTEND_STAGE09E_DONE_ACCEPTED_PRIVATE`

The accepted Stage 09 Copy contract is implemented and independently verified in the local/private frontend. This is not a deployment or public-release approval.
