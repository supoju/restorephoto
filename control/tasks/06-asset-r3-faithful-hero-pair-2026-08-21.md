# 06-Asset-R3 苏设计：Hero 保真 Before/After 私有素材

```yaml
stage: 06-asset-r3-faithful-hero-pair
owner: suyy-design / 苏设计
authorization: control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md
source:
  path: assets/private-design/hero-r3/before-stitch-mobile-old-woman.png
  sha256: 164926d9bef81143c45a099758d32e0daec7193084bc298100cba6a615bddc98
  decoded_size: 512x279
  provenance: extracted from the current private Stitch Mobile HTML background asset
model: fal-ai/codeformer
hard_caps:
  calls_max: 2
  projected_spend_usd_max: 0.10
required_outputs:
  - assets/private-design/hero-r3/after-restored.png
  - assets/private-design/hero-r3/before-aligned.png
  - assets/private-design/hero-r3/after-aligned.png
  - assets/private-design/hero-r3/hero-slider-contact-sheet.png
  - docs/design/hero-r3-asset-ledger.json
  - docs/design/hero-r3-visual-review.md
terminal_state: DONE_CANDIDATE | BLOCKED
```

## Execution contract

1. Load `FAL_KEY` only from the existing approved local env path; never print/hash/persist it.
2. Verify the live fal schema before call 1. Use exactly the project-approved CodeFormer request fields.
3. Call 1 should use the high-fidelity setting supported by existing private evidence (prefer `fidelity=0.8`, `upscale_factor=2`, `face_upscale=true`, fixed seed `20260821` when accepted by schema).
4. A second call is allowed only if call 1 visibly changes identity/pose/crop or fails technically, and must remain within the aggregate call/cost cap. Record why it was needed.
5. Preserve the entire old-photo canvas. Do not crop to a different portrait, replace the person, change clothing/expression/pose/background, colorize, de-age, beautify, or synthesize a new setting.
6. Produce aligned Before/After layers with identical pixel dimensions and crop for a draggable comparison slider. If the model output is upscaled, upscale the Before deterministically to the same dimensions without generative changes.
7. Record request fields (excluding image bytes/data URI), request/response seed, output dimensions, hashes, projected cost, exact call count, and provider response metadata that is safe to persist.
8. Create a contact sheet and perform visual review. Reject the pair if identity, facial geometry, pose, clothing, frame, or background changes beyond restoration.
9. Mark every artifact `PRIVATE_DESIGN_ASSET`, `owner_override_not_licensed=true`, `NOT_PUBLIC_RELEASE_CLEARED`.

## Prohibited

No real-user images, extra benchmark grid, GPT Image/generative replacement, public upload/publication, Stitch edit in this task, implementation, deployment, DNS, indexing, payment, or disclosure of secrets.
