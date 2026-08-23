# Owner Design R3 Decision — One-time Trial, Picsart-inspired Visual Direction, Faithful Hero

- project: `face-photo-restorer`
- date: `2026-08-21`
- owner: hunter
- source: Telegram project thread
- status: `ACTIVE_OWNER_DECISION`

## Binding decisions

1. Free access is a **one-time trial allowance only**. It does not refresh weekly, monthly, or on any recurring cadence.
2. A failed, timed-out, cancelled-before-provider, or moderation-rejected job does not consume the one-time trial. Only a durable `generation_succeeded` consumes it once.
3. All active pricing/copy/design references to `weekly free preview`, `1/week`, or periodic refresh are superseded and must be corrected before the revised Stitch screen is accepted.
4. Continue using Stitch to generate and refine the design template. Do not abandon the Stitch design stage.
5. The current warm archival-paper / oxide-red / muted-teal palette is rejected. Rework the visual direction using `https://picsart.com/ai-image-enhancer/photo-restoration/` as a visual reference: dark high-contrast tool-first composition, modern neutral typography, a restrained vivid CTA accent, large product/result imagery, fewer repetitive cards, and no generic AI gradient/sparkle/glass treatment. Do not copy Picsart branding, logo, proprietary copy, ratings, or trust marks.
6. Hero must include a real draggable before/after comparison slider, on Desktop and Mobile.
7. Use the old black-and-white elderly-woman image extracted from the current Mobile Stitch HTML as the `Before` image. The current generated `After` is rejected because it changes identity, clothing, pose, framing, and background.
8. Generate a new `After` from that exact `Before` using fal's restoration model. Before/After must retain the same canvas, crop, person, pose, clothing, expression, and background. Allowed differences are restoration-only: clarity, denoising, deblurring, fading/contrast recovery, and restrained scratch cleanup.

## Bounded fal override

This decision supersedes the earlier blanket `no paid model/API calls` rule only for this private Hero asset preparation:

- provider/model: fal restoration endpoint already selected for the project (`fal-ai/codeformer` unless the live schema requires the already-approved equivalent)
- input: exactly the extracted Stitch Mobile old-photo asset
- maximum calls: `2`
- maximum projected spend: `USD 0.10`
- use fixed seed where supported and record request/response seed
- no real-user photos
- no public/production inference
- no benchmark expansion
- preserve `owner_override_not_licensed=true`
- preserve `NOT_PUBLIC_RELEASE_CLEARED`
- do not expose provider/model/internal paths in user-facing Stitch copy

## Stage boundary

Authorized now:

- pricing-contract repair for one-time trial semantics;
- Copy Freeze repair after pricing is accepted;
- private Hero asset preparation within the bounded fal override;
- creation/refinement of Desktop + Mobile Home templates in the existing private Stitch project;
- independent Design Re-Gate.

Not authorized:

- API/Data Contract downstream of G2;
- frontend/backend implementation;
- production deployment, DNS, indexing, payment activation, real-user processing, or public promotion;
- Owner G2 acceptance itself.
