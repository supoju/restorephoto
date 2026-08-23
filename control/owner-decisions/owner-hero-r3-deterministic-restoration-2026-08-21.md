# Owner Hero R3 Recovery Decision — Deterministic Non-generative Restoration

- project: `face-photo-restorer`
- date: `2026-08-21`
- owner: hunter
- source: Telegram project thread
- status: `ACTIVE_OWNER_DECISION`

## Decision

Owner selected the deterministic non-generative recovery path for the Hero comparison asset.

- Keep the exact Stitch Mobile old-woman photo as the source and visual identity authority.
- Do not make additional fal or other generative-model calls.
- Produce the `After` only with deterministic image processing: denoise, restrained local contrast/levels, mild sharpening/deblur, tonal/fade correction, and conservative scratch suppression.
- Do not synthesize, inpaint, hallucinate, reconstruct, colorize, beautify, de-age, replace facial features, or alter pose, expression, clothing, background, frame, crop, or canvas geometry.
- Before and After slider layers must have identical dimensions and pixel alignment.
- Improvement may be modest; identity/canvas preservation has priority over dramatic marketing contrast.
- The two rejected CodeFormer outputs remain private audit-only artifacts and must not be used in Stitch or implementation.

## Scope

Authorized:

- one deterministic private Hero asset task;
- independent visual/pixel-alignment Gate;
- after accepted Copy + Hero Gates, private Stitch R3 design generation in the existing project.

Still not authorized:

- additional paid/model calls;
- API/Data Contract, frontend/backend implementation, deployment, DNS, indexing, payment activation, real-user processing, publication, or G2 acceptance.
