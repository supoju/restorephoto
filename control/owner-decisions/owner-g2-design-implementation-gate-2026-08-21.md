# Owner G2 — Design accepted and private implementation pipeline unlocked

- Date: 2026-08-21
- Owner: hunter
- Decision: ACCEPTED
- Owner statement: `stitch新增的黑色页面被接受，可以进行下一步工作。`

## Accepted design authority

- Stitch project: `4545679284011617135`
- Design system: `Pro-Creative Utility` (`assets/0126835464504ebe8a5de76c0389df77`)
- Desktop Canvas instance: `e25850f6706d42a4ac144adb6a209ae8`
- Desktop source screen: `beda02428fd849cc8c0d056b36ed10e2`
- Mobile Canvas instance: `ad17120dd54f482c82e784f8f2911c6f`
- Mobile source screen: `567311c06d874176803edc376d088d5d`
- Desktop local render: `docs/design/evidence/r3-hero-reference/desktop-render.png`
- Mobile accepted Hero render: `docs/design/evidence/r3-hero-reference/mobile-polished-render.png`
- Hero implementation audit: `docs/design/stitch-r3-hero-reference-repair-2026-08-21.md`

## Immutable visual/product constraints

1. Keep the accepted near-black, high-contrast, modern sans-serif tool-first design. Do not fall back to the old light/Newsreader/ivory theme.
2. Hero uses only:
   - `assets/private-design/hero-r3b/before-aligned.png`
   - `assets/private-design/hero-r3b/after-deterministic.png`
3. Desktop Hero: centered heading/subheading; approximately 56:44 comparison/upload workspace; real accessible slider.
4. Mobile Hero: vertical comparison then compact upload card; real touch/keyboard slider; no horizontal overflow.
5. One-time trial: one lifetime opportunity per IP/visitor; only `generation_succeeded` consumes it; failure/timeout/moderation rejection does not consume it; no weekly/monthly reset wording.
6. Do not treat the old root light `designTheme` or isolated screens `1ca6b605ee1f43fba0e154d3db8a703e` / `13e7522a788445399b712c400c5d4fbd` as authority.

## Scope unlocked by G2

G2 unlocks the frozen-contract pipeline only:

1. Stage 07 API/Data Contract.
2. After independent Stage 07 acceptance, local/private Stage 08A frontend and Stage 08B backend implementation may run in parallel.
3. Implementation must remain within accepted PRD, pricing, compliance, copy, and design contracts.

## Not authorized

G2 does **not** authorize:

- production or public deployment;
- custom domain or DNS changes;
- indexing or sitemap submission;
- payment activation or real charges;
- real-user uploads/data;
- public release, external posts, directory submissions, or growth actions;
- claims that CodeFormer/fal commercial licensing is resolved.

These require later Gates and explicit Owner authorization.
