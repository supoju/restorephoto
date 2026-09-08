# FPR G4 — Google OAuth foundation

状态：**NEEDS_REVIEW；默认关闭，未配置凭据、未登录、未部署、未执行远端迁移。**

## Contract
- `GET /api/auth/google/begin`: requires the existing `__Host-fpr_session`; when disabled/unconfigured returns `401 AUTH_REQUIRED`. When enabled, creates a one-time 10-minute transaction and redirects to Google Authorization Code + PKCE.
- `GET /api/auth/google/callback`: exact callback URI `https://restorephoto.org/api/auth/google/callback`; requires the same session cookie, matching one-time state, code exchange, and injected ID-token verifier. Any mismatch/replay/expiry/malformed response/claim failure returns `401 AUTH_REQUIRED`.
- `GET /api/auth/account`: machine-readable unauthenticated contract.
- `POST /api/auth/logout`: expires the existing host-only session cookie; it does not silently merge identities.

Scopes are exactly `openid email profile`; no Google API scopes are requested. Google documents that ID tokens must be signature-verified using Discovery `jwks_uri`, and claims must validate `iss` (`https://accounts.google.com` or `accounts.google.com`), `aud`, `exp`, `sub`, and verified email. The Worker path now performs this verification itself; transport injection exists only for deterministic tests, and opaque userinfo cannot authorize an account.

## Data / migration
- `migrations/0007_google_oauth_foundation.sql`: `account_identities` with `UNIQUE(provider, subject)` and visitor cascade; `oauth_transactions` with unique state digest, expiry, consumed timestamp, session/visitor binding and no token columns; `account_audit_events` for future link auditing. This is the only `0007` migration.
- Migration lineage audit: the repository has historical duplicate prefixes `0002` (`stripe_billing_fields` / `contact_rate_windows`) and `0005` (`stripe_pack_entitlements` / `input_moderation_provenance`). They are not renamed in this repair. Before any remote write, Owner must perform the read-only discovery in both environments and capture the output: `npx wrangler d1 migrations list restorephoto-staging-db --remote --config wrangler.toml` and `npx wrangler d1 migrations list restorephoto-prod-db --remote --config wrangler.production.toml`. If Wrangler rejects duplicate discovery or shows an already-applied divergent lineage, stop; do not run `migrations apply`, and resolve with a separately reviewed forward-only plan. If the list is healthy, apply the exact discovered pending sequence only after Gate acceptance, with `0007_google_oauth_foundation.sql` discovered once.
- Code stores only authorization transaction PKCE verifier (short-lived) and identity claims. Access, refresh and ID tokens are never persisted. Production callback verifies signed Google JWTs with RS256 and a bounded response-cache-semantics JWKS cache; issuer, audience/azp, exp, iat, nbf, nonce, subject shape and verified email are enforced. Unknown algorithms, malformed JWT/JWKS, key misses and transport/cache failures fail closed. Google remains default-off.
- Existing visitor identity/entitlements remain authoritative. Linking is explicit and subject-based; email alone never merges accounts. A subject already linked to another visitor fails closed.

## Environment split
Non-secret template values in `apps/worker/.dev.vars.example`:
- `GOOGLE_OAUTH_ENABLED=false`
- `GOOGLE_OAUTH_REDIRECT_URI=https://restorephoto.org/api/auth/google/callback`
- `GOOGLE_OAUTH_CLIENT_ID=` (owner fills locally later)

Cloudflare Secrets only after review and deployment candidate:
- `GOOGLE_OAUTH_CLIENT_SECRET`
- `GOOGLE_OAUTH_STATE_SECRET` (dedicated >=32-byte random secret; never reuse `SESSION_SECRET`)
- `GOOGLE_OAUTH_TRANSACTION_SECRET` (dedicated >=32-byte random secret; Cloudflare Secret only; never reuse state/session/client secret)

Google Console later: Authorized JavaScript origin `https://restorephoto.org`; Authorized redirect URI `https://restorephoto.org/api/auth/google/callback`.

## Threat model / retention
CSRF and login injection are addressed by HMAC state, PKCE S256, one-time atomic consume, 10-minute expiry, and exact session binding. Replay, cross-session callback, missing credentials, disabled flag and unverified claims fail closed. OAuth transactions should be swept after expiry; identity records retain minimum account data (provider subject, verified email, optional display name) until account deletion, with no provider token retention. PII deletion must cascade identity and transaction rows while preserving only necessary aggregate billing/audit records per the existing legal policy.

## Owner handoff (later, not authorized by this task)
1. Independent G4 gate reviews this diff and accepts migration/runtime evidence.
2. Owner creates Google OAuth Web application with the exact origin/redirect above and fills only local placeholders; never sends secrets in chat.
3. After final candidate review, owner enters the two Cloudflare Secrets and explicitly confirms controlled configuration. Keep `GOOGLE_OAUTH_ENABLED=false` until the independent Gate accepts JWKS signature verification/cache and end-to-end non-network tests.
4. Run the read-only migration list commands above first; apply remotely only after acceptance and a recorded lineage decision. Then perform a controlled login smoke test and rollback/disable plan.

## Evidence / limitations
Official source consulted: https://developers.google.com/identity/openid-connect/openid-connect (issuer, audience, expiry, subject, signature/JWKS and scopes). No Google network login or Google Console mutation was performed. This is implementation evidence only and is not a production sign-in approval until the independent Gate and Owner configuration review complete.

Local verification run: Worker suite **92/92**, SQLite probes **R1/R2/R3 pass**, lint/build pass, and `npx wrangler deploy --dry-run --config wrangler.toml` pass (Wrangler 4.102.0; no deployment). The focused adversarial suite covers RS256 valid signature, invalid signature, issuer/audience/azp, exp/iat/nbf, nonce, subject shape, verified email, malformed JWT, unknown algorithm, key miss/rotation, cache semantics/expiry and JWKS transport failure. Read-only remote migration evidence (2026-09-04): both `npx wrangler d1 migrations list ... --remote` commands completed and independently reported pending `0005_stripe_pack_entitlements.sql` and `0007_google_oauth_foundation.sql`; no migration was applied. Because duplicate historical `0002`/`0005` prefixes remain a lineage risk, remote apply is still blocked pending Gate decision.
