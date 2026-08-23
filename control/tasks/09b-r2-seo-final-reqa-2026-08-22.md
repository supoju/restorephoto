# Stage 09B-R2 — Final SEO/GEO/AEO Re-QA after accepted frontend implementation

Assignee: `suyy-arch`  
Skills: `seo-launch-workflow`, `site-technical-seo-launch-checklist`, `site-seo-geo-aeo-foundation`  
Workspace: `/home/projects/face-photo-restorer`

## Authoritative inputs

- `docs/gates/stage-09b-r1-seo-recheck.md`
- `docs/copy/site-copy-freeze.md`
- `docs/copy/route-copy-matrix.csv`
- `docs/copy/stage-09-unified-repair-copy-contract.md`
- `docs/implementation/frontend/stage-09e-evidence.md`
- final source/build under `apps/web/**`

## Required independent Re-QA

This is read-only QA. Do not repair source.

1. Independently run typecheck/build and a bounded final preview.
2. Verify R1 P0 is closed by real HTTP evidence, not source presence:
   - `/robots.txt` and query variant: 200 `text/plain`;
   - `/sitemap.xml` and query variant: 200 `application/xml`;
   - `/llms.txt` and query variant: 200 `text/plain`.
3. Verify R1 P1 copy drift is closed from actual SSR HTML/JSON-LD:
   - FAQ Q2 visible and FAQ schema exact accepted sentence;
   - About meta exact accepted sentence;
   - Pricing “What is not in scope” two accepted sentences.
4. Recheck final route matrix, Title/H1/meta/canonical/indexability, JSON-LD parse and visible/schema FAQ parity for all required routes.
5. Recheck robots/sitemap/llms consistency with the private/local release boundary. Do not submit to GSC or enable public indexing.
6. Check no CodeFormer/OpenAI/provider identifiers leaked into marketing surfaces; legal disclosures are not marketing leakage.
7. Record exact commands, HTTP status/MIME/body evidence, PASS/FAIL per prior finding, P0/P1/P2 and residual Owner placeholders.
8. Write only `docs/gates/stage-09b-r2-seo-final-reqa.md`.
9. Verdict must be one of:
   - `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER` if all implementation findings are closed;
   - `SEO_NEEDS_REPAIR` with exact reproducible defects.

## Prohibited

No source edits, deploy, DNS, indexing submission, analytics activation, payment, fal call, real-user data, external posting or public release.
