# Credits + whole-photo release — 2026-11-30

## Current owner authority

Hunter explicitly delegated the RestorePhoto repair to content-lab, approved execution, then stated: “免费方案对照片和视频进行优化的工作稍后进行，前面的工作可以进行部署上线了，restorephoto-private-review.html的图片可以使用。” Hunter subsequently accepted the independent-model / credit-based recommendation, and requested continuation after quota recovery.

This supersedes the historical private-preview-only restrictions in `docs/qa/old-photo-preview/README.md`. It does not authorize changes to agent identities, model accounts, CAPTCHA bypasses, real card payments, DNS, or unrelated services.

## Frozen product contract

- Face enhancement: `fal-ai/codeformer`; paid 1 credit; existing Google-verified free policy retained (30 days, 512px processing).
- Whole-photo repair: `fal-ai/image-apps-v2/photo-restoration`; paid 4 credits; no free whole-photo processing.
- Each job selects exactly one endpoint. No automatic chaining or silent second provider request.
- Paid normalization: at most 1024px long side; expected result twice the normalized original dimensions. Whole-photo unsupported ratios use white padding before inference and deterministic removal after validation. No pre-model stretching/cropping of the original frame.
- Detected neutral monochrome input disables model color correction. AI results can still change features and details; identity/historical reconstruction is not guaranteed.
- Starter $2.99 / 25 credits; Family $5.99 / 60; Archive $9.99 / 120. One-time payment; 12 calendar months. No newly offered subscriptions.
- Confirmation holds credits; success requires output validation, moderation and private storage before settlement. Uncertain provider outcomes retain holds and resume the same request ID, not another submission.
- Historic credits, quote costs and expiry remain readable without rewriting old money.
- Public model demos use synthetic fictional people and real corresponding model outputs. The original mismatched-aspect picnic output is excluded.
- Browser-local free photo/video optimization is deferred and not part of this release.

## Evidence completed before deployment

- API full suite: 411 tests passed, 0 failed (`api-final-tests.log`).
- API production dry-run passed. PNG output container validation now streams decompressed scanlines instead of allocating two decoded 4K canvases.
- D1 fresh and populated-upgrade tests passed; local Wrangler migrations applied; remote migration `0012_restoration_type_credits.sql` applied and read back.
- Production D1 pre/post migration retained 4 jobs and 4 quotes; `foreign_key_check=[]`.
- Three live Stripe Product/Price identities created idempotently and retrieved from Stripe; amounts, credits, mode and validity metadata checked. Immutable registry rows inserted and retrieved from production D1. This is catalog configuration, NOT payment/credited-entitlement E2E.
- Additional bounded real-provider aspect-safe smoke completed: original 1024x683 → padded1024x768 → real fal4096x3072 → exact cropped2048x1366. Actual production padding/crop functions exercised; visually checked for frame/subject preservation. This is provider/local geometry evidence, NOT Cloudflare auth/upload/Queue E2E.
- Extra smoke reserved $0.04 within original 12-call/$3 pilot cap. Provider invoice amount remains unverified; do not call the reserve an actual bill.

Evidence root: `/root/.hermes/profiles/content-lab/reports/restorephoto-launch/`.

## Cost interpretation

Illustration only: assuming Stripe 2.9% + $0.30 per pack and $0.05 per whole-photo variable-cost allowance, net contribution margin is about 88.00% / 86.40% / 84.04% respectively. Stripe account/country fees, taxes, foreign-card surcharges, refunds, repeated failed calls, storage/support and fixed costs can change this. These are not audited gross margins or guaranteed profits. Existing server spend safety limits remain unchanged.

## Deployed and independently read back

- API Worker `restorephoto-api`: `1fe0d4ed-d5b9-4fc2-afe5-c7ab441216a9`.
- Site Worker `restorephoto-site`: `ea1200a8-77ae-4fde-bc25-6303f707e619`.
- Cloudflare deployment API confirms each exact version receives 100% traffic.
- Final frontend `npm run verify`: 85 isolated Jest files, 811 passing tests; typecheck/build/prerender passed. Site Worker suite: 53/53 passed. API suite: 411/411 passed.
- Browser verified 12 actual page/viewport combinations: HTTP200, one H1, correct canonical, no horizontal overflow, no captured runtime exceptions; mobile header exposes both tools.
- Four public example images decode successfully; their live WebP assets and JS assets return200 with correct MIME.
- Public API exposes exactly 25/$2.99,60/$5.99,120/$9.99 one-time packs; checkout/provider flags are available. Anonymous prepare and checkout POSTs return401 `AUTH_REQUIRED` without model or payment work.
- Updated legal pages have no obsolete 30/75/150-restoration pricing or new monthly subscriptions. The guide is in the live sitemap; robots/llms return200 and unknown routes return a hard404.
- Existing domain routes, indexing configuration, authentication, secrets and spend safety limits were not changed.

## Remaining human acceptance boundary

The current agent browser is not Google authenticated. Real owner login/payment and browser-to-production-Queue download acceptance have NOT been proved. Do not infer these from unit tests, the real-provider geometry smoke, deployment or catalog verification. Hunter must personally perform Google authentication and any real card payment; no credentials should be shared in chat. Deployment and anonymous/public verification are complete, but full signed-in production E2E remains pending.
