# Review: strat-2026-12-02-eba38696

Status: pass

This artifact records a source-snapshot review only. It does not claim that a preview, commit, or deploy occurred, and it does not claim that tests were executed.

Reviewed snapshot pin: `b4966aced49dd5f58d4a00d08d4098c26bfab2ba`.

Reviewed files:

- `apps/web/src/lib/growth-content.ts`
- `apps/web/src/pages/Growth.tsx`
- `apps/web/src/lib/page-meta.ts`
- `apps/web/tests/growth-pages.test.tsx`
- `apps/web/public/sitemap.xml`
- `apps/site-worker/src/index.js`
- `docs/compliance/claims-and-forbidden-language.md`

Change checked: one guide URL, `/guides/how-to-restore-old-photos/`; title and H1; variants `restore old photos`, `restore old photos online free`, and `ai restore old photos`; protect-and-digitize, working-copy, problem-based choice, compare-before-save, and lost-detail limitation; homepage upload and pricing links plus scan, family, and blurry-face links; lastmod `2026-12-02`.

## Verdicts

| Check | Result |
|---|---|
| Single URL | pass |
| Required copy | pass |
| Links | pass |
| lastmod | pass |

## Single URL — pass

The restore guide is defined once, at `/guides/how-to-restore-old-photos/`.

- `GROWTH_PAGES` has one restore-guide key, `/guides/how-to-restore-old-photos`.
- `Growth.tsx` renders that body only when `path==='/guides/how-to-restore-old-photos'`.
- `apps/web/public/sitemap.xml` contains one `<loc>`: `https://restorephoto.org/guides/how-to-restore-old-photos/`.
- The site worker lists `/guides/how-to-restore-old-photos/` once in `PUBLIC_PATHS` / `HTML_PATHS`, and attaches lastmod only to that path.
- The growth test source expects the title `How to Restore Old Photos | RestorePhoto` and the variant `ai restore old photos` on that path alone, and expects `/how-to-restore-old-photos`, `/restore-old-photos`, `/guides/restore-old-photos`, and `/guides/ai-restore-old-photos` to render a 404 title.
- A no-slash request redirecting to the trailing-slash canonical is canonicalization, not a second guide URL.

No second restore-guide URL appears in the loaded sources.

## Required copy — pass

- Title: `How to Restore Old Photos | RestorePhoto`.
- H1: `How to restore old photos`.
- Body contains `restore old photos`, `restore old photos online free`, and `ai restore old photos`.
- Workflow is present: protect and digitize the original; save a working copy and keep the unmodified master; choose face enhancement or full-image repair by problem; compare with the unmodified original before saving; AI cannot reconstruct detail that is already lost.
- The same body also says AI restoration may add plausible details not in the original, to compare before sharing, and not to use the result as proof of a past appearance.
- The page is a guide under `/guides/` with Article JSON-LD. That schema has no `aggregateRating`, `review`, `price`, or `userCount`.
- Loaded claims policy: this copy does not use a hard-banned warranty, forensic, unlimited, or “restore any photo” claim. The free variant is named as a search phrase, next to a free-quota limit and a pricing link, not as an always-free promise.

## Links — pass

Body and growth-record links match the change:

- Homepage upload tool: `href="/#restore-photo"`, with text to complete one restoration on the working copy.
- After the free quota is used: `href="/pricing/"`.
- Scan guide: `href="/guides/how-to-scan-old-photos/"`.
- Family photos: `href="/restore-old-family-photos/"`.
- Blurry face: `href="/restore-blurry-face-photo/"`.

Page chrome also links non-local upload CTAs to `/#restore-photo` and links pricing. Those are the same destinations, not another URL.

## lastmod — pass

`2026-12-02` agrees in all three loaded places and matches the change date:

- `apps/web/public/sitemap.xml` `<lastmod>2026-12-02</lastmod>`
- `GROWTH_PAGES['/guides/how-to-restore-old-photos'].lastmod`
- site-worker sitemap markup, only for `p === '/guides/how-to-restore-old-photos/'`

The static sitemap comment and the worker use that same lastmod for this URL.

## Notes

- Step 3 names full-image repair and then says scratches, tears, missing sections, and color are not reconstructed. That matches the product limit already stated on the blurry-face page and the claims policy. It is recorded as present and qualified, not as a missing step or a second capability.
- `page-meta.ts` does not define this guide. Canonical metadata is built by `growthMeta` as `https://restorephoto.org/guides/how-to-restore-old-photos/`. That is sufficient and is not a fail.
- Pass/fail above is a reading of the loaded source snapshot. This review did not run the growth test file, and it does not claim that a preview, commit, or deploy occurred.
