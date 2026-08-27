# Stage 12E — Noindex staging release and design-authority reconciliation

- Date: 2026-08-27
- Task: `t_3c12cf0d`
- Candidate commit: `9aaa9c81c0194b22da1a04e527c8d8ace4228b9b`
- Staging URL: `https://restorephoto-staging.syaoyong.workers.dev`
- GitHub Actions: `https://github.com/supoju/restorephoto/actions/runs/33073089771`
- CI conclusion: `success`
- Runtime scope: private/noindex staging only

## Incident chronology

1. Before this release, the live staging origin still served the legacy light Pilot theme: body `rgb(244, 239, 230)`, CTA `rgb(166, 83, 60)`, Work Sans body and Newsreader headings.
2. The accepted G2/Stitch authority was already the later dark design, not that live light theme:
   - Desktop source: `beda02428fd849cc8c0d056b36ed10e2`
   - Mobile source: `567311c06d874176803edc376d088d5d`
   - Required body background: `#131313`
   - Required single action accent: `#FF6B4A`
3. Local Stage 12D Re-QA validated the dark candidate, but the orchestrator did not clearly distinguish “local candidate passed” from “current staging still serves the old build.” This allowed a stale live visual to be observed while the deployment task was still running.
4. The Owner reported the mismatch while CI was in progress. The worker was reclaimed and the release card was held for exact source/live reconciliation. The push and CI trigger had already occurred before reclaim.
5. CI completed successfully and deployed the dark candidate. The orchestrator then read back the live origin independently.

## CI evidence

Run `33073089771` completed successfully for commit `9aaa9c81c0194b22da1a04e527c8d8ace4228b9b`.

- `tests-lint-build`: success
- Web test/typecheck/build/prerender: success
- API Worker tests/lint/dry-run: success
- Site Worker tests/lint/dry-run: success
- `deploy-staging`: success
- D1 migrations: success
- fail-closed API Worker deploy: success
- noindex Site Worker deploy: success
- fail-closed online smoke: success

## Exact live-byte readback

After deployment, cache-busted live files exactly matched the local release candidate:

| Artifact | Live SHA-256 | Local SHA-256 | Result |
|---|---|---|---|
| `/` HTML | `55bf0ab9405f0213833c55c03b9236b603070e7b0d6b6db8595e22ba5584e27c` | same | PASS |
| `/build/styles.css` | `27158019661f70c0ac3671b6375e6691dc9a0133d26fe29ded7427b65fb480a3` | same | PASS |

## Browser/runtime readback

Current live computed values:

- body background: `rgb(19, 19, 19)` = `#131313`
- body text: `rgb(229, 226, 225)`
- body font: `Inter, system-ui, sans-serif`
- H1 font: `Newsreader, serif`
- H1 size at desktop: `56px`
- active CTA: `rgb(255, 107, 74)` = `#FF6B4A`
- browser console errors: `0`
- JavaScript errors: `0`
- live slider and local before/after assets rendered
- current visual direction: dark creator-tool / photo-restoration workspace, not the legacy warm-ivory Pilot

## Hold and failure behavior

- Root response: `200`
- `X-Robots-Tag`: `noindex,follow`
- `robots.txt`: root only allowed; pricing/legal/contact/about/FAQ/build/API/private-design paths remain disallowed during the hold
- unknown route: `404`
- unknown route `X-Robots-Tag`: `noindex,noarchive`
- provider, real API spend, moderation, payment and live Stripe activation remain fail-closed/off per Stage 12D and CI smoke

## Design-authority verdict

- The pre-release live site was materially inconsistent with the accepted Stitch dark authority.
- The post-release live site now uses the accepted dark palette, typography direction, centered Hero, comparison workspace, coral slider/action treatment and dark upload panel.
- This evidence proves current direction/token/layout parity and exact candidate/live byte parity. It does not claim pixel-perfect identity to every Stitch-generated coordinate.

## Process correction

Future release reporting must explicitly separate:

1. Stitch/design authority;
2. locally verified candidate commit;
3. remote branch SHA;
4. CI status;
5. current live-origin bytes and computed styles.

A local Re-QA GO must never be summarized as a live-site GO until the live origin is independently read back.

## Explicitly not authorized / not changed

- custom domain or DNS
- public indexing/search submission
- analytics activation
- payment/live Stripe
- provider or moderation live flags
- real-user data
- email routing
- public growth, external posting or directory submission
