# FPR G6 — first-visit Google OAuth and release hygiene

## Status

[NEEDS_REVIEW]

This candidate removes the fresh-visitor OAuth dead end without weakening the explicit
`accounts_allow_anonymous_no_turnstile=false` policy. A direct fresh visitor request to
`GET /api/auth/google/begin` now redirects to Google's authorization host and issues only
bounded, Secure, HttpOnly, SameSite=Lax OAuth transient cookies (`__Host-fpr_return_to`
and `__Host-fpr_oauth`); it does not issue the general `__Host-fpr_session` cookie before
the callback. The app-session bootstrap remains Turnstile-protected.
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
- Worker GREEN: `npm test` — 105 Node tests passed; all three SQLite probes passed
  (`BE3_R1_SQLITE_PROBES_PASS`, `BE3_R2_SQLITE_PROBES_PASS`,
  `BE3_R3_SQLITE_PROBES_PASS`).
- OAuth-only repair GREEN: `node --test test/google-oauth.test.js` — 16 tests passed;
  the direct fresh GET contract verifies the Google 302, both 10-minute Secure/
  HttpOnly/SameSite=Lax transient cookies, and no pre-callback app-session cookie.
- Worker quality: `npm run lint && npm run build` passed; `git diff --check` passed.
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
- Direct OAuth bootstrap is available without a Turnstile-backed app session. It returns
  a 302 to the Google authorization host and sets only the two 10-minute OAuth transient
  cookies; the general app-session cookie remains unavailable until callback completion.
- The existing app-session bootstrap remains Turnstile-protected, and the web header's
  verification flow remains the supported path for creating a general app session.

## Owner authorization and execution — 2026-09-08

Hunter authorized the pending owner-controlled work in the general conversation.
The coordinator then:

- created one managed Turnstile widget restricted to `restorephoto.org`,
  `www.restorephoto.org`, `localhost`, and `127.0.0.1`;
- registered its private verification material in the production API Worker's secret
  store and committed only its public site-key binding;
- ran API `npm test` (100 tests plus three SQLite probes), API lint/build, and web
  `npm run verify` (42 isolated Jest files); all passed;
- pushed the reviewed candidate and deployed API Worker version
  `61e0b88c-2a76-4916-abda-61ea40df475c` plus site Worker version
  `9cb170dd-aba1-4da3-8194-8c5f130e0d6d`;
- confirmed live `GET /` and `GET /cookies/` return 200 and `X-Robots-Tag:
  noindex,follow`, while an unauthenticated `POST /api/session/start` fails closed
  with `turnstile_rejected`.

No secret value is recorded in this repository or this gate record. Public indexing
remains held (`public_indexing = "false"`), and no real payment, upload, DNS, or
public-growth action was performed.

## Remaining blocker — OAuth GA

Turnstile is provisioned, but the Google OAuth runtime credential contract is not
fully registered in the production Worker. A browser login can therefore not yet be
accepted as a release condition. The remaining owner action is to create or select a
Google OAuth web client whose authorized redirect URI is exactly
`https://restorephoto.org/api/auth/google/callback`, then provide its client details
through the approved secret-store path. Google password, consent, and CAPTCHA flows
remain owner-operated; after configuration, independent QA must complete a visible
browser login smoke before OAuth GA can be claimed.
