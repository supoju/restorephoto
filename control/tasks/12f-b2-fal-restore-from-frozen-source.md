# Stage 12F-B2 — One bounded FAL restore from frozen ChatGPT source

Assignee: `suyy-design`
Workspace: `/home/projects/face-photo-restorer`
Skills: `site-design-student`, `cloudflare-ai-media-pipeline-release`
Supersedes archived task `t_8e35fd23`.

## Frozen input and authorization

ChatGPT generation is already complete. Do not open ChatGPT and do not generate another image.

Exact local source:
- `/tmp/fpr-chatgpt-before-original.bin`
- MIME: `image/png`
- dimensions: `1536x1024`, RGB
- bytes: `1683128`
- SHA-256: `dfe7bd34f2ad016748ac9f31914081d61b5a4dc879c7d9f917c5dd53db866624`
- frozen prompt: `/tmp/fpr-chatgpt-image-prompt.txt`
- coordinator visual gate: PASS — one fictional adult woman, color/faded 1970s print look, whole image and face visibly soft/out of focus, no cracks/tears/scratches/text/logo/watermark, horizontal 3:2.

The Owner authorizes exactly one successful restore request using `fal-ai/codeformer` on this exact input. Do not call any other provider/model and do not run a parameter grid. Check current first-party schema before submission. Read `FAL_KEY` only from `/root/.hermes/.env`; never print it, log it, put it in a command result, source, evidence or commit. If a request fails before successful billable completion, do not blindly repeat; report non-secret request state and BLOCK.

## Required outputs

- `apps/web/public/assets/hero-restore-v2/before-chatgpt-blurry.png`
- `apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png`
- `docs/design/hero-restore-v2-provenance.json`
- `docs/design/hero-restore-v2-contact-sheet.png`

Normalize before and after to the same 1536x1024 RGB canvas without changing crop, pose or composition. The fal result must be the restoration of this exact before file, not a newly generated image. Use deterministic local conversion only when needed.

Provenance JSON may contain only: UTC timestamps, exact prompt text, provider=`ChatGPT`, source hash/dimensions/bytes, restore provider/model, non-secret request ID if permitted, submitted parameter names/values, output hash/dimensions/bytes, pixel diff bbox, mean absolute RGB difference, thresholded pixel percentages, SSIM/perceptual metric, and visual assertions. No signed URL, API key, cookie, bearer token or raw provider payload.

## Acceptance

- both PNGs decode and have identical 1536x1024 RGB geometry;
- SHA-256 hashes and decoded pixel arrays differ;
- same adult/person/pose/background/crop;
- before is visibly blurry and after visibly clearer at normal web size;
- difference is concentrated in clarity/detail, not identity or scene drift;
- no cracks, labels, watermark or generated second scene;
- contact sheet independently reviewed;
- no React/CSS/tests/deploy edits.

Finish `[DONE] ASSET_CANDIDATE` with exact file paths and non-secret evidence only.