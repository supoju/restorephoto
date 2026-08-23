# Face Photo Restorer — Release Readiness Authority Correction

Date: 2026-08-22
Status: CURRENT_AUTHORITY_CORRECTION

## Superseded blocker

The previous requirement for a separate S-Lab/sczhou written commercial grant or model migration is superseded for the selected **fal-hosted API** path.

Independent first-party readback on 2026-08-22:

- `https://fal.ai/models/fal-ai/codeformer` visibly labels `fal-ai/codeformer` as **Commercial use**.
- fal Terms of Service §4(b) permits API integration into a Customer Solution and allowing End Users to use the Services through that integration, subject to fees, documentation and lawful use.
- The project does not download, self-host, modify or redistribute CodeFormer source code or weights.

Therefore model authorization is not an active release blocker for this architecture.

## Actual current release blockers

1. Final domain/brand and production canonical configuration.
2. Production implementation is incomplete:
   - `apps/web/src/components/UploadTool.tsx` renders a selected-file CTA without a submit/click implementation.
   - `apps/worker/src/index.js` defaults to `providerEnabled=false`, uses `MemoryStore`, and has no production D1/R2/Queue/Auth bindings.
   - `apps/worker/wrangler.toml` explicitly contains no production bindings and has `workers_dev=false`.
3. Production anonymous identity/session issuance and abuse-control path are not implemented; API currently requires a `__Host-fpr_session` cookie but no production issuer is present.
4. Legal placeholders must be replaced with truthful operator/jurisdiction/contact/minimum-age/effective-date/retention-deletion values.
5. Cloudflare production resources/secrets, fal credit readiness, deploy configuration and end-to-end live fal smoke are not completed.
6. Public SEO release debt remains: duplicate JSON-LD, correct HTTP 404 behavior for forbidden routes, and missing OG assets.
7. Repository/release provenance is incomplete at project root (no Git repository detected); release requires a frozen commit/push/deploy chain.
8. Analytics must be configured without disabling coarse privacy-safe referrer-domain attribution.

## Not blockers for a free public launch

- Stripe/payment/paid checkout can remain disabled.
- Contact form can remain disabled if a working published support/privacy email exists.
- Bulk albums, HD print output and Pro API are later-scope features.

No deployment, DNS, indexing, payment, real-user processing or public action was performed by this correction.
