# 06A-R3 苏设计：Picsart 参考方向 + 保真 Hero + Stitch 模板返修

```yaml
stage: 06A-R3-picsart-inspired-faithful-hero-stitch
owner: suyy-design / 苏设计
parents:
  - accepted 05-R1 one-time-trial Copy Freeze
  - accepted private Hero asset preparation
project: projects/4545679284011617135
visibility: PRIVATE
reference_url: https://picsart.com/ai-image-enhancer/photo-restoration/
route_scope: Home / only
terminal_state: DONE_CANDIDATE | BLOCKED
```

## Owner direction

Continue using Stitch to generate/refine the template. The current archival-paper palette is rejected. Build a new Home Desktop + Mobile template direction in the existing private project, informed by the reference page but not copied.

### Visual system

- dark/near-black high-contrast tool-first canvas;
- modern neutral sans-serif typography; no editorial Newsreader/archive-desk treatment;
- white/near-white text and restrained neutral surfaces;
- one vivid CTA accent inspired by creator-tool interfaces, but do not copy Picsart branding/logo/gradient;
- large result imagery, clear upload interaction, fewer repetitive same-radius cards;
- no purple AI gradient, sparkle iconography, glassmorphism, fake metrics/reviews/trust marks, or generic three-card SaaS composition;
- retain crawlable SEO/AEO copy and all compliance safe-hats from the newly accepted Copy Freeze.

### Hero contract

- Desktop: concise H1/copy/CTA and a large before/after slider above the fold.
- Mobile: the same comparison slider remains prominent and operable; do not replace it with two unrelated images.
- The slider uses exactly the accepted deterministic R3B pair:
  - Before: `assets/private-design/hero-r3b/before-aligned.png`
  - After: `assets/private-design/hero-r3b/after-deterministic.png`
  - Review evidence: `assets/private-design/hero-r3b/hero-slider-contact-sheet.png`
  - Ledger: `docs/design/hero-r3b-asset-ledger.json`
- The rejected CodeFormer outputs under `assets/private-design/hero-r3/` are audit-only and MUST NOT be used in Stitch.
- Both accepted layers are `512x279` and must retain exactly the same dimensions, crop, person, pose, expression, clothing, background, and border.
- Use a draggable vertical divider and visible round handle, with `Before` and `After` labels.
- Restoration-only differences: clarity, denoising, deblurring, restrained contrast/fade/scratch recovery.
- Include an honest sample figcaption/safe-hat; do not claim identity guarantee.

### Stitch persistence rules

- Existing failed/archival screens remain `auditOnly=true`, `mustNotImplement=true`.
- Generate a fresh R3 Desktop Pilot and Mobile Pilot in the same project rather than repeatedly editing a contaminated screen when persistence is uncertain.
- A new/revised design system is allowed inside this same project; do not create another project.
- After every generation/edit, call `get_screen`, then `get_project`; verify HTML resource, screenshot and Canvas instance.
- Record exactly one authoritative R3 source screen per device only if all three truth sources agree.
- Update `docs/design/DESIGN.md`, `visual-style-rationale.md`, `stitch-ledger.json`, `stitch-pilot-handoff.md`, and `stitch-pilot-validation.md`.
- Exact Copy Freeze wording remains authoritative. If Stitch paraphrases long-form copy, mark the screen candidate and document residual mismatches; never falsely declare exact-copy persistence.

## Boundaries

No API/Data Contract, frontend/backend implementation, production deployment, DNS, indexing, payment activation, real-user images, public publishing, or G2 acceptance.
