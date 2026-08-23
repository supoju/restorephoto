# 06-Asset-R3B 苏设计：确定性非生成 Hero 对比素材

```yaml
stage: 06-asset-r3b-deterministic-hero-pair
owner: suyy-design / 苏设计
authorization: control/owner-decisions/owner-hero-r3-deterministic-restoration-2026-08-21.md
source:
  path: assets/private-design/hero-r3/before-stitch-mobile-old-woman.png
  sha256: 164926d9bef81143c45a099758d32e0daec7193084bc298100cba6a615bddc98
  decoded_size: 512x279
required_outputs:
  - assets/private-design/hero-r3b/before-aligned.png
  - assets/private-design/hero-r3b/after-deterministic.png
  - assets/private-design/hero-r3b/hero-slider-contact-sheet.png
  - scripts/private_design/build_deterministic_hero_r3b.py
  - docs/design/hero-r3b-asset-ledger.json
  - docs/design/hero-r3b-visual-review.md
terminal_state: DONE_CANDIDATE | BLOCKED
```

## Allowed processing only

Use deterministic local image operations with fixed parameters and no network/model calls:

- luminance/chroma-aware denoise;
- restrained CLAHE/local contrast or equivalent;
- mild unsharp mask/high-pass sharpening;
- conservative tonal/fade correction;
- limited scratch/noise suppression that does not inpaint facial structures;
- deterministic resize only when required, applied consistently to both layers.

## Hard acceptance

- Before and After have exactly identical width, height, crop and canvas coordinates.
- No generative model, diffusion, face restoration network, inpainting, face replacement, colorization, beautification or de-aging.
- Face shape, eyes, nose, mouth, expression, apparent age, hair, clothing, hands, pose, background, border and damage geometry remain recognizable as the same pixels; only processing strength differs.
- Keep improvement intentionally restrained. If a parameter creates halos, waxy skin, lost film grain or changed facial edges, reduce it.
- Script must reproduce byte-identical outputs from the same source and fixed parameters; run twice and verify output hashes match.
- Ledger records source/output hashes, dimensions, exact operations and parameters, deterministic rerun evidence, and zero network/model calls.
- Contact sheet must make alignment review easy at full canvas and face crop.
- Mark `PRIVATE_DESIGN_ASSET`, `owner_override_not_licensed=true`, `NOT_PUBLIC_RELEASE_CLEARED`.

## Prohibited

No fal or other API/model calls, no Stitch write in this task, no real-user images, implementation, deployment, DNS, indexing, payment, public publication, or secret access.
