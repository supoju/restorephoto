# RestorePhoto GitHub → Cloudflare automatic production deployment

## Current verified state
Native Cloudflare Workers Builds is connected to private GitHub repository `supoju/restorephoto`. Automatic production builds listen only to `feat/home-restoration-subscriptions`, the branch containing the already-released production source. The GitHub default branch remains `main`; existing `.github/workflows/staging-cd.yml` is still a separate staging workflow. Do not assume a push to main now publishes production.

Two production triggers share the existing repository connection:
- `restorephoto-site`: trigger `e136f5b4-8741-453b-9c93-82a6f1485e2f`; builds frontend dependencies/typecheck/legal+offer parity/client+server/prerender, then runs pinnedWrangler with `apps/site-worker/wrangler.production.toml` inside Cloudflare.
- `restorephoto-api`: trigger `6025a3d6-7c59-4b31-b2a9-9fbadad33269`; installs backend dependencies/lints, then reads production migration records through `scripts/ci-production-schema.mjs` before pinnedWrangler deploys `apps/worker/wrangler.production.toml` inside Cloudflare.

Frontend path filters: apps/web/**, apps/site-worker/**, docs/copy/**, apps/worker/src/restoration-offers.js. Backend path filters: apps/worker/src/**, apps/worker/package*.json, apps/worker/wrangler.production.toml, apps/worker/migrations/**, scripts/ci-production-schema.mjs. Documentation-only evidence commits outside these filters do not redeploy. Branches other than the configured production branch have no production deploy trigger; no preview trigger was created.

## Normal release procedure
1. Make and validate the intended scoped change. Keep generated legal/offer artifacts aligned. Preserve runtime payment/provider/identity/privacy protections.
2. Commit/push to the configured branch. Do not follow the push with a localmanualWrangler deploy merely out of habit; that bypasses the tested pipeline and obscures provenance.
3. Read Cloudflare build metadata: exact headSHA, branch and `build_trigger_source=push_event`. Inspect actual success/failure, not just config creation or queued status.
4. Read active100%Cloudflare version and correlate it to CurrentVersionID in that build's log. CF deployments still say sourceWrangler because Workers Builds runs Wrangler in its own container; that field alone does not distinguish local/manual from CI.
5. Read exact production URLs/assets and catalog availability. Build success is not by itself proof the public domain updated. If deployment fails after upload, inspect active versions before any retry or rollback.

## Database and credential boundaries
The API gate only SELECTs d1_migrations and checks local/applied filename sets. It does not prove every physical column is correct, apply migrations, rewrite data or reset history. Migration names must be append-only and applied/reviewed separately; missing/unexpected records or unreadable credentials block the deploy command. Coordinate schema rollout explicitly before retrying a blocked API build.

Build-time Cloudflare account ID/Node/registry variables are separate from the API Worker's64runtime text/secret bindings. Existing Cloudflare-managed build token was reused; no runtime model/payment secrets were copied to GitHub or rotated. Runtime plain variables and secret names were read back unchanged after the API test. Dashboard emergency flags must be reconciled with versioned production config before a later automatic deploy so stale config cannot silently reverse an operational pause.

## Actual push tests
- Frontend commit28d0dfffa28fb3caf9ef5b7078780a6406437759 automatically started build93d60a15-5929-45c6-826a-8f386ab14ee7, succeeded and activated568369d5-4a39-4cce-a9f0-1c91e0784b57. `/assets/ci-deploy-probe.json` changed from404to200 with the exact committed non-sensitive marker.
- Backend commite120422802e68f025057a675943a3766c91879a9 automatically started build4a6eaa2f-8895-493c-9014-2442bff76c66, succeeded and activatedb949d6c8-ca99-4f09-8cc5-b63a22da9df5. Build log confirms19migration records matched, no DBwrites. No localmanualWrangler deployment was used for either test.
- Public homepage/Pricing/About/three scenario pages returned200; checkout/provider availabletrue. No real payment or model request was run.

Structured evidence: `docs/release/github-auto-deploy/verified-receipt.json`. This verifies automatic build/deploy capability and the stated gates, not a fresh full application/payment/model regression.
