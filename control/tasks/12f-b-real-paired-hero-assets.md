# Stage 12F-B — Generate real paired hero restoration assets

Assignee: `suyy-design`
Workspace: `/home/projects/face-photo-restorer`
Skills: `computer-use`, `site-design-student`, `cloudflare-ai-media-pipeline-release`

## Owner authorization
The Owner explicitly requested this exact bounded chain on 2026-08-27:

`ChatGPT image generation → fal restore → paired before/after assets`

This authorizes one synthetic ChatGPT image generation and one completed fal restoration request for this task only. It does NOT authorize public indexing, production activation, real-user data, payment, DNS, analytics, or any other provider grid/spend.

## Asset contract
Generate a fictional adult subject only. Required source image:
- color old-family-photo aesthetic;
- visibly soft/blurry/out-of-focus face and faded print color;
- no cracks, tears, scratches or missing paper;
- simple portrait composition suitable for a horizontal website comparison;
- no real person, celebrity, child, logo, text or watermark.

Use the already logged-in VNC Chrome ChatGPT session via `computer-use`; do not type or reveal credentials. If login, CAPTCHA, payment or permission UI appears, stop `[BLOCKED]` for Owner action. Download the generated source image.

Then retrieve the current first-party fal CodeFormer schema and make exactly one successful restore inference using model `fal-ai/codeformer`. Read `FAL_KEY` only from `/root/.hermes/.env`; never print, log, copy into source, commit, screenshot or evidence. Use the ChatGPT source image as the exact fal input. Do not run parameter grids or unrelated models. If the provider request fails before a billable completion, report the exact non-secret state and BLOCK rather than guessing or submitting repeated calls.

## Required outputs
- `apps/web/public/assets/hero-restore-v2/before-chatgpt-blurry.png`
- `apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png`
- `docs/design/hero-restore-v2-provenance.json`
- `docs/design/hero-restore-v2-contact-sheet.png`

Normalize both output files to identical width, height, color mode and crop without inventing a second scene. Preserve the original generated source in the provenance working record if conversion is needed; no external temporary URL may be treated as durable source.

Provenance JSON must include only non-secret facts: UTC timestamps, exact ChatGPT prompt, source provider=`ChatGPT`, restore provider/model, request ID if policy permits, parameter names/values, original and normalized dimensions, byte sizes, SHA-256, pixel diff bbox, mean absolute RGB difference, SSIM or other perceptual metric, and explicit `same_person_same_composition=true/false` visual review. Do not include signed URLs, cookies, keys or raw provider payloads.

## Acceptance
- hashes differ;
- decoded pixel arrays differ;
- same adult/person/pose/composition and aligned dimensions;
- difference is obvious at normal desktop/mobile display size, concentrated in clarity/detail rather than identity/background drift;
- before is visibly blurry and after visibly clearer;
- no crack effect;
- contact sheet labels Before/After for independent review.

Do not edit React/CSS/tests, commit, push or deploy. Finish `[DONE] ASSET_CANDIDATE` only after loading both files visually and recording truthful evidence.
