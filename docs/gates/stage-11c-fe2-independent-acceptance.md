# Stage 11C FE2 — Independent Cloudflare site Worker acceptance

Date: 2026-08-24
Reviewer: 大内总管 / default profile
Candidate tasks: `t_118fc50c` (partial), `t_ff3f331f` (closeout)
Decision: `DONE_ACCEPTED_STAGING_CANDIDATE`

## Independent execution evidence

- Web suite: 26/26 suites, 272/272 tests.
- Web build and prerender: PASS; 8 routes plus custom `404.html`.
- Site Worker suite: 16/16 tests.
- Site Worker syntax lint: PASS.
- Wrangler site deployment dry-run: PASS; 29 static files, `ASSETS` and `API -> restorephoto-staging-api` bindings resolved.
- `git diff --check`: PASS.

## Reviewer findings and repair

The candidate was not accepted unchanged. Independent review found:

1. `preview_urls=false` was missing from the Site Worker config.
2. HTML security headers required by the task were not implemented or tested.

The reviewer added RED tests, observed both failures, then implemented and verified:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `preview_urls=false`

The repaired focused suite returned 16/16 PASS and Wrangler dry-run remained green.

## Accepted architecture

- Site Worker: `restorephoto-staging` on workers.dev only.
- Static Assets: deterministic `apps/web/dist-static` output.
- Exact `/api` and `/api/*`: Service Binding `API` to `restorephoto-staging-api`.
- No browser API key and no CORS fallback.
- HTML staging responses: `X-Robots-Tag: noindex,follow`; custom 404: `noindex,noarchive` with actual 404.
- Non-API paths never reach API binding.
- Preview URLs disabled; no custom route/domain.

## Boundary

Accepted for temporary synthetic-data staging deployment only. This is not authorization for DNS, custom domain, public indexing, analytics, Stripe Live, real user photos or external launch.
