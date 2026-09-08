# FPR G3-BE-R4 — final operational candidate

状态：`[NEEDS_REVIEW]`。API/site 已部署为 operational candidate；未执行 Checkout、Payment Link、Charge、Refund、Stripe 对象创建、DNS 或公开索引变更。Owner 仍必须亲自执行一次最小可退款支付 smoke，之后才能决定 GA/GO。

## Deployment evidence

- API Worker: `restorephoto-api`
  - Wrangler production deploy succeeded.
  - Version ID: `de5c2864-3a11-4cf3-aa92-e7d43638e198`
  - Config: `apps/worker/wrangler.production.toml`
- Site Worker: `restorephoto-site`
  - Wrangler production deploy succeeded.
  - Version ID: `3ab7cb1e-f1c3-477f-af3d-15671f371d05`
  - Custom domains: `restorephoto.org`, `www.restorephoto.org`
- API/site dry-runs passed with production bindings and candidate flags.
- Note: an earlier command used the staging site config and deployed `restorephoto-staging`; production deployment was then explicitly run with `apps/site-worker/wrangler.production.toml` and is the evidence for this candidate.

## Candidate flags (deployed)

| flag | value |
|---|---:|
| `provider_live` | `true` |
| `real_api_spend` | `true` |
| `licensed_hosted_boundary_accepted` | `true` |
| `moderation_live` | `true` |
| `payment_enabled` | `true` |
| `stripe_live_mode` | `true` |
| `stripe_webhook_live` | `true` |
| `GOOGLE_OAUTH_ENABLED` | `true` |
| `accounts_allow_anonymous_no_turnstile` | `false` |
| `public_indexing` | `false` |

## Binding and migration evidence

Binding names confirmed by dry-run/secret-list only; secret values were never read or printed.

- Durable bindings: `fpr_db`, `fpr_input`, `fpr_output`, `fpr_jobs`
- Secret names: `FAL_KEY`, `OPENAI_MODERATION_KEY`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_STATE_SECRET`, `GOOGLE_OAUTH_TRANSACTION_SECRET`, `IP_HASH_HMAC_SECRET`, `PRIVATE_GRANT_HMAC_SECRET`, `SESSION_SECRET`, `STRIPE_API_KEY`, four `STRIPE_PRICE_*` names, `STRIPE_WEBHOOK_SECRET`
- Remote D1: `npx wrangler d1 migrations list restorephoto-prod-db --remote --config wrangler.production.toml` returned `No migrations to apply!`
- Upstream accepted Stripe endpoint fact: exactly one live webhook endpoint with exactly four required events and signing secret binding. This task did not mutate or list Stripe objects.

## Verification

- Worker `npm test`: 95/95 Node tests; SQLite R1/R2/R3 probes passed.
- Worker `npm run build`: passed.
- Web test suite: all 40 isolated Jest files passed.
- `git diff --check`: passed.
- Production API smoke against `https://restorephoto.org`:

| request | observed result | side effect |
|---|---|---|
| `GET /api/healthz` | `200 {"ok":true}` | none |
| `GET /api/readyz` | `200 {"ok":true}` | none |
| `GET /api/auth/google/begin` without session | `401 AUTH_REQUIRED`, `details.reason=session_required` | no Google auth completion |
| unsigned `POST /api/billing/webhook` | `400 WEBHOOK_SIGNATURE_INVALID` | no event claim/mutation |
| unauthenticated `POST /api/billing/checkout` | `401 AUTH_REQUIRED` | no Checkout Session |
| unauthenticated negative `POST /api/uploads` | `401 AUTH_REQUIRED` | no provider/moderation call |
| `GET /` | `200`, `X-Robots-Tag: noindex,follow` | no indexing change |

Authenticated checkout was deliberately not called: obtaining a production session without completing auth would require an additional controlled credential/session path, and any authenticated checkout request could create a Stripe Checkout Session. Owner payment smoke remains the explicit handoff.

## Known limitations / owner handoff

1. Google redirect readiness is confirmed only to the session gate (`401` without cookie); no user authentication was completed. Owner/QA must perform a controlled login smoke after review.
2. No real FAL/OpenAI synthetic request was sent; provider boundary remains governed by deployed live flags and must be exercised only under the separately approved harmless synthetic smoke.
3. Stripe endpoint event-set boolean is recorded from accepted upstream evidence, not re-read through Stripe API in this task.
4. Do not interpret this candidate as GA/GO. Owner must review versions, perform the one smallest refundable payment smoke, verify webhook entitlement/replay/refund evidence, and decide the next gate.
