# Owner decision — domain, paid-release preparation, GitHub, SEO hold

Date: 2026-08-23
Owner: hunter
Project: Face Photo Restorer

## Accepted facts

- Final production domain purchased at Namecheap: `restorephoto.org`.
- Continue the unfinished product/release preparation work.
- Prepare the paid product path, including payment implementation work, before search-engine submission.
- Submit the project source to the Owner's GitHub organization `supoju`; repository target: `supoju/restorephoto`.
- Repository visibility defaults to **private** during incomplete production work. Public visibility requires a later explicit Owner decision.
- The fal-hosted `fal-ai/codeformer` path is treated as commercially usable for this hosted-only architecture, per the current authority correction in `docs/control/release-readiness-correction-2026-08-22.md`.

## Exact authorization scope

```yaml
release_lane: PREPARE_PAID_LIVE
final_domain: restorephoto.org
domain_registrar: Namecheap
github_push: true
github_org: supoju
github_repo: restorephoto
github_visibility: private
production_implementation: true
payment_implementation: true
seo_technical_repairs: true
seo_submission: false
public_indexing: false
gsc_submission: false
bing_submission: false
indexnow_submission: false
dns: false
deploy: false
payment_activation: false
provider_spend: false
analytics_activation: false
real_user_data: false
external_publication: false
```

## Interpretation

This decision unlocks contracts, source-control setup, production-path implementation, payment code in non-live/test-safe form, technical SEO repair, tests, and private QA.

It does **not** authorize production deployment, Namecheap DNS changes, public indexing, GSC/Bing/IndexNow submission, live Stripe/payment activation, provider spend, processing real-user photos, analytics activation, or public launch. Those remain separate G3 release booleans after implementation, payment, compliance, and QA are complete.

## Required pipeline

1. Freeze a production-release delta contract for `restorephoto.org`, including session/auth, upload/restore/download, Cloudflare persistence/queue, Stripe checkout/webhook/credit ledger, retention/deletion, analytics attribution, and fail-closed moderation.
2. Synchronize current legal/compliance authority with the hosted fal commercial-use correction and enumerate only genuinely missing Owner/legal facts.
3. Create and push a private GitHub repository under `supoju`, after secret/build/cache/generated-evidence hygiene checks.
4. Implement frontend/backend/payment against the accepted contract.
5. Run PM/SEO/compliance rechecks and independent QA.
6. Stop at the final Owner Release Gate. Do not submit SEO or enable indexing until payment and all related release work are accepted and hunter explicitly authorizes indexing/submission.
