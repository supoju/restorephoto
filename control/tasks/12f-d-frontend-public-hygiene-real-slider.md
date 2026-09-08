# Stage 12F-D — Frontend public-hygiene and real slider repair

Assignee: `suyy-front` (前端开发)
Workspace: `/home/projects/face-photo-restorer`
Skills: `frontend-site-automation`, `test-driven-development`
Parent: consumer legal-copy candidate `t_5702bc37`.

## Authority

Must read:
- accepted audit `docs/gates/stage-12f-third-party-live-qa.md`
- accepted assets/provenance under `apps/web/public/assets/hero-restore-v2/` and `docs/design/hero-restore-v2-provenance.json`
- copywriter handoff `docs/copy/stage-12f-consumer-legal-copy-repair.md`
- regenerated `docs/copy/legal-public-content-freeze.json`
- Stitch authority `docs/design/stage-12-current-stitch-authority-handoff.md`

Do not rewrite policy facts or visual direction. Keep dark `#131313`, coral `#FF6B4A`, Inter body, Newsreader heading, current layout, `noindex`, disabled production payment/provider/real-user boundaries, and existing slider overlay geometry.

## Allowed production files

- `apps/web/src/pages/Home.tsx`
- generated `apps/web/src/lib/legal-freeze.generated.ts`
- `apps/web/src/entry-server.tsx`
- `apps/web/src/lib/page-meta.ts`
- `apps/web/public/robots.txt`
- `apps/web/public/sitemap.xml`
- focused files under `apps/web/tests/`
- build/prerender output produced by existing scripts

The accepted PNGs are inputs; do not alter their bytes. Do not modify backend/API/data contracts, pricing, compliance contract, deployment config, analytics, DNS, flags, provider/payment settings or unrelated pages.

## Strict TDD

Before production edits, add focused failing tests and run them to prove RED for:
1. Home uses `/assets/hero-restore-v2/before-chatgpt-blurry.png` and `/assets/hero-restore-v2/after-fal-codeformer.png`, not `hero-r3b`.
2. Both hero images are rendered in the same absolute container with identical sizing/crop/object-position; slider changes only overlay clip/reveal and divider position at 0/25/50/75/100.
3. Legal route rendered text and generated public freeze contain zero public-process residue: `*.md`, `*.csv`, `prd-v`, `§`, `Stage`, `Gate`, `Owner G`, `DONE_ACCEPTED`, `[DRAFT`, `Refund draft`, `generation_succeeded`, `job_id`, `DF-11`, `S-06`, `S-16`, `owner_override_not_licensed`, `blocked_at_output`, `Test Mode`, `sczhou`, `S-Lab`, `LICENSE authority`.
4. Served Home HTML comments, `robots.txt`, and `sitemap.xml` contain no internal contract/process language. Neutral comments are allowed.
5. JSON-LD does not reference the missing `/og/brand.png` (remove the optional logo property; do not add a placeholder image).
6. Existing `noindex,follow`, canonical, custom 404 and fail-closed safety behavior remain unchanged.

Run each focused test and capture the expected failure before implementation. Then make the smallest change to GREEN. Do not weaken/delete assertions merely because prior tests pin leaked strings or old image paths; update obsolete tests to the new consumer contract.

## Implementation

1. Run `npm run generate:legal-freeze` to regenerate `legal-freeze.generated.ts` from the accepted copy JSON; never hand-edit generated payload.
2. Update Home slider source URLs only. Preserve the base-after + absolutely overlaid-before + `clip-path` reveal implementation, same `object-fit` and `object-position`, native range semantics and keyboard behavior.
3. Strip the public multi-line internal comment from the SSR `<head>` or replace with one neutral product comment.
4. Rewrite `robots.txt` and `sitemap.xml` comments in natural crawler language while retaining the same noindex hold and empty sitemap behavior.
5. Remove the broken optional Organization `logo` properties that point at `/og/brand.png`.
6. Update focused tests that hard-code `hero-r3b` or leaked legal phrases.

## Required evidence

- focused RED output before production changes;
- focused GREEN output;
- `npm run typecheck`;
- `npm run build` and `npm run prerender`;
- complete `npm test`;
- source + prerender/build scan limited to public output for the banned residue set;
- decoded asset dimensions/hashes unchanged from Manual Gate;
- independent local browser readback at desktop and 390×844: slider 0/25/50/75/100, legal routes, console/network, no horizontal overflow;
- visual face sharpness evidence: center-face Laplacian energy ratio must remain at least `1.8×` (accepted pair measured `2.408865×`); do not use global pixel-change percentage to justify identity/background drift.

Write `docs/gates/stage-12f-frontend-candidate.md` with results. Do not commit, push or deploy. Finish `[DONE] FRONTEND_CANDIDATE`; any failed full-suite or visible residue is `[BLOCKED]`.