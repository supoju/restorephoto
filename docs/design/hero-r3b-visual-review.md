# Hero R3B deterministic visual review

- Stage: `06-asset-r3b-deterministic-hero-pair`
- Status: `DONE_CANDIDATE`
- Source: `/home/projects/face-photo-restorer/assets/private-design/hero-r3/before-stitch-mobile-old-woman.png` (512x279); source sha256 `164926d9bef81143c45a099758d32e0daec7193084bc298100cba6a615bddc98`.
- Output pair: exact `512x279` canvas, crop and coordinates preserved.
- Contact sheet: `/home/projects/face-photo-restorer/assets/private-design/hero-r3b/hero-slider-contact-sheet.png`; includes full-canvas and face-crop panels for direct alignment review.

## Processing boundary

Only deterministic local PIL operations were used: luminance-aware 3x3 median blend (0.22), restrained autocontrast (cutoff 0.4, blend 0.28), mild unsharp mask (radius 0.7, percent 70, threshold 3, blend 0.35), and conservative brightness/contrast correction (1.02/1.04). No inpainting, generative model, face replacement, colorization, beautification, de-aging, or geometry change.

## Review conclusion

The Before and After remain the same recognizable photograph and canvas. Improvement is intentionally restrained to avoid halos, waxy skin, lost grain, or altered facial edges. Final visual/owner acceptance remains a separate gate.

## Evidence

- Network calls: `0`; model calls: `0`.
- Deterministic rerun: rerun the script and compare ledger output hashes; identical fixed parameters are encoded in the script.
- Flags: `PRIVATE_DESIGN_ASSET`, `owner_override_not_licensed=true`, `NOT_PUBLIC_RELEASE_CLEARED`.
