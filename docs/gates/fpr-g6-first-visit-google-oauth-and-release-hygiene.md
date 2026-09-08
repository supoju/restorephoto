# FPR G6 — first-visit Google OAuth and release hygiene

## Status

[NEEDS_REVIEW]

This candidate removes the fresh-visitor OAuth dead end without weakening the explicit
`accounts_allow_anonymous_no_turnstile=false` policy. A fresh visitor now opens an
accessible verification dialog; the browser obtains only the public Turnstile site key,
then the Worker verifies the token before issuing the bound `__Host-fpr_session` cookie.
The existing OAuth Authorization Code + PKCE, encrypted verifier, one-time state,
nonce/JWKS verification, strict claims, explicit-only identity linking, and no-token-
persistence paths remain unchanged.

## Evidence

- Baseline before this repair: `2a68ec61cf9964d0eee4d35af872bab2d721af6e`
  (`docs: record staging release reconciliation [skip ci]`).
- Worker focused RED: `node --test test/google-oauth.test.js` failed at the new
  first-visit flow (`401 !== 302`), exposing that `/api/session/start` did not pass
  the injected clock into its session issuer.
- Web focused RED: `npx jest --runInBand tests/google-sign-in-bootstrap.test.tsx`
  failed because the header rendered an `<a href="/api/auth/google/begin">`.
- Worker GREEN: `npm test` — 100 Node tests passed; all three SQLite probes passed
  (`BE3_R1_SQLITE_PROBES_PASS`, `BE3_R2_SQLITE_PROBES_PASS`,
  `BE3_R3_SQLITE_PROBES_PASS`).
- Worker quality: `npm run lint && npm run build` passed.
- Web GREEN: `npm run verify` passed; 42 isolated Jest files passed, including the
  new bootstrap-entry test. Legal-freeze check, TypeScript, build, and prerender of
  9 routes plus 404 passed.
- Deployment dry-runs: API Worker `npx wrangler deploy --dry-run --config
  apps/worker/wrangler.production.toml` passed (149.42 KiB upload); site Worker
  dry-run passed (42 static assets, 4.37 KiB upload).
- `git diff --check` passed before final staging.
- Secret names only: `wrangler secret list` showed OAuth/session/Stripe/provider
  secrets but no `TURNSTILE_SECRET_KEY`; no secret values were read or written.
- `public_indexing = "false"` remains in both production Worker configurations.

## Changed contract

- `GET /api/auth/google/bootstrap-config` returns only
  `{ "turnstile_site_key": "..." }` when Google OAuth and the public site key are
  configured; otherwise it fails closed with `SESSION_UNAVAILABLE`.
- `POST /api/session/start` still requires a verified Turnstile token whenever
  `TURNSTILE_SECRET_KEY` is bound, and otherwise rejects because anonymous bypass is
  disabled in production. Successful issuance sets HttpOnly, Secure, SameSite=Lax.
- The web header no longer contains a bare OAuth link. It renders a dialog with
  loading, error, expiry, cancel, and live-status states and navigates to Google only
  after successful bootstrap.

## Explicit remaining owner-only action

Configure a dedicated Cloudflare Turnstile site key and matching secret in the
production environment (public `TURNSTILE_SITE_KEY` config plus secret
`TURNSTILE_SECRET_KEY`) and complete the visible-browser Turnstile/Google login smoke.
No CAPTCHA, Google password/OTP, consent, deployment, DNS, payment, upload, or
indexing action was performed by this task. Independent QA and owner browser login
smoke are still required before claiming OAuth GA.
