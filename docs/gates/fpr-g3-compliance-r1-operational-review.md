# FPR G3-COMPLIANCE-R1 — operational candidate consistency review

Date: 2026-09-06
Reviewer: 苏盾 / Compliance
Scope: read-only review of the deployed operational candidate and repository evidence. No authentication, upload, Checkout, Stripe object creation, payment, DNS, deployment, or indexing change was performed.

## Verdict

`COMPLIANCE_NO_GO`

The production candidate is technically reachable and preserves the private/noindex hold, but its public legal/payment disclosure and entitlement/refund implementation are not consistent with live operational flags. It must not be treated as a paid/public compliance release.

## Evidence reviewed

- Operational-candidate handoff: `docs/gates/fpr-g3-be-r4-final-operational-candidate.md`.
  - Records `payment_enabled=true`, live Stripe flags, Google OAuth, OpenAI moderation, FAL processing, D1/R2/Queue bindings, and `public_indexing=false`.
  - Its own production smoke evidence reports `/api/healthz` and `/api/readyz` as 200, unauthenticated OAuth as `401 AUTH_REQUIRED`, unsigned webhook rejection, and unauthenticated checkout rejection.
- Production read-only probes repeated in this review:
  - `GET /api/healthz` and `GET /api/readyz`: `200 {"ok":true}`.
  - `GET /api/auth/google/begin` without a session: `401 AUTH_REQUIRED` with `session_required`; no OAuth completion attempted.
  - `/`, `/privacy/`, `/terms/`, `/refund/`, `/pricing/`, and `/contact/`: 200 with `X-Robots-Tag: noindex,follow`.
  - `/cookies`: 404 with `X-Robots-Tag: noindex,noarchive`.
- Static/runtime boundaries:
  - `apps/worker/wrangler.production.toml:40-53` enables the live provider, moderation, payment, live Stripe and Google OAuth flags while retaining `public_indexing=false`.
  - `apps/site-worker/src/index.js:60-69` adds the noindex header to HTML.
  - `apps/worker/src/index.js:251-315` verifies webhook signatures before state mutation and makes checkout session-bound, allowlisted and idempotent.
  - `apps/worker/src/queue/consumer.js:93-101` performs output moderation before R2 persistence and only settles after success; unavailable/malformed moderation fails closed through the adapter.
  - `apps/worker/src/stripe-client.js:97-120` refuses unrestricted `sk_live_` keys, requires all live-mode switches, and allowlists only four server-owned Price IDs.

## P0 — must repair before any paid/user-facing release

1. **Public legal copy still says payment is not live, while the deployed candidate enables live payment.**
   - `docs/compliance/legal/privacy-draft.md:111` says payment records are "Not collected today (paid path is not live)".
   - `docs/compliance/legal/refund-draft.md:7` describes the paid path as not live/non-binding until activation.
   - These exact drafts are embedded verbatim by the legal-freeze path (`apps/web/src/pages/Privacy.tsx:1-10`, `Terms.tsx:1-6`, `Refund.tsx:1-6`) and are publicly served. This conflicts with the candidate flags and functional paid CTAs.
   - Repair: replace obsolete Test/non-live language atomically across Privacy, Terms, Refund, legal freeze and tests; disclose Stripe payment data/processor, retention, subscription and refund handling accurately.

2. **Advertised Pack-expiry and source-of-credit contract is not implemented.**
   - Terms and Pricing promise remaining Pack credits expire 12 months after a durable grant and require a pre-expiry notice (`terms-draft.md:67`; `Pricing.tsx:357-361`; pricing contract §4).
   - `apps/worker/src/store/d1.js:107-122` grants Pack credits only into one aggregate `visitors.credits_balance`; `stripe_pack_purchases` stores no expiry. `settleGeneration` (`d1.js:169-186`) debits that aggregate balance with no Pack/subscription source, FIFO, expiry, or expiration check.
   - The promised Pack-first/subscription-second and expiration behavior therefore cannot be truthfully represented at runtime.
   - Repair: implement server-owned credit lots with successful-grant timestamp, expiry, Pack-first FIFO debit, expiry sweep, pre-expiry notice mechanism/evidence, and matching tests; alternatively remove/reframe the offers until that contract is implemented and counsel/Owner accepts the revised terms.

3. **Automatic-refund statements are not backed by a refund-issuance path.**
   - Refund and Terms promise automatic refunds to the original payment method for eligible failure/error states (`refund-draft.md:14, 32-48, 64-73`; `terms-draft.md:71-74`).
   - The Stripe client implements Checkout and Customer Portal creation only (`apps/worker/src/stripe-client.js:118-141`); no outbound Stripe Refund API operation exists. The webhook handler only consumes inbound `charge.refunded` / dispute events and freezes a visitor (`apps/worker/src/index.js:280-290`; `store/d1.js:123-143`).
   - Repair: either implement and evidence server-controlled automatic refund issuance, including idempotency/audit/retry/manual fallback, or change public policy to the actual supported request/review process before accepting paid traffic.

4. **Cookie disclosure route is absent despite active auth/session and payment capability.**
   - The Cookie & Analytics draft exists but `https://restorephoto.org/cookies` returns 404; no Cookie link is rendered in `apps/web/src/components/Footer.tsx:39-45` and no route exists in `apps/web/src/entry-server.tsx:49-98`.
   - Google OAuth/session use is live-candidate enabled and the site necessarily uses security/session cookies. A non-public draft does not satisfy the required public Cookie disclosure/choice surface.
   - Repair: publish a canonical cookie route (or a clearly linked, working equivalent), link it from the footer, make its cookie/session/Google/Stripe and Cloudflare disclosure match runtime, and separately decide EEA/UK/CH consent applicability before targeting those regions.

## P1 — repair or obtain dated Owner/counsel decision before GA

1. **Operator identity and consumer-business details are incomplete for a live paid service.** Public Privacy and Terms state that the legal entity is not published (`privacy-draft.md:15`, `terms-draft.md:17`) despite a Wyoming governing-law clause (`terms-draft.md:150-152`). Owner/counsel must provide the publishable operator identity, jurisdiction, and required contact/address/tax disclosures for target markets.

2. **Retention/deletion claims exceed demonstrated implementation.** Job object retention is implemented as a 24-hour sweep (`apps/worker/src/retention.js:1-34`), but the public policy also commits to deletion/retention of support messages, account data, audit records, payment records and account deletion. The reviewed D1 methods show support-message storage and job deletion but no demonstrated comprehensive data-subject/account deletion or non-job retention sweep (`apps/worker/src/store/d1.js:145-168`). Either implement the full lifecycle or narrow the public commitment to the verified path with a documented manual workflow and response SLA.

3. **Subscription lifecycle contractual wording is broader than the webhook/event implementation shown.** The pricing contract requires `invoice.payment_failed` and `customer.subscription.deleted` lifecycle handling, while the reviewed webhook execution path expressly applies `invoice.paid`, `checkout.session.completed`, `charge.refunded`, and `charge.dispute.created` only (`apps/worker/src/index.js:268-287`). Confirm the live Stripe event set and implement/reconcile cancellation, failed-renewal, portal return, remaining-credit and customer-notice behavior before GA.

4. **Production smoke remains incomplete by design.** The candidate proof did not complete Google OAuth, a harmless FAL/OpenAI synthetic request, authenticated checkout, webhook entitlement/replay, refund, or cancellation. This is not a reason to make a payment or upload in this review; it remains the Owner-authorized, controlled smoke gate after P0 repair.

## P2 — follow up

- Analytics is represented as not live and source scan found no web analytics provider snippet. Preserve that state until a provider, CSP, consent decision and matching public Cookie/Privacy wording are approved.
- The repository tests include legacy non-live wording in historical compliance documents and comments. After P0 repair, run a scoped semantic scan so historic Test-mode text cannot re-enter any served artifact.

## Positive controls verified

- Noindex hold is effective on all reviewed live core/legal pages; `robots.txt` is restrictive and the sitemap intentionally contains no URLs. This is appropriate for the current private operational candidate, not a public-indexing authorization.
- Live payment/provider operations are guarded at code level: session requirement, allowlisted plan/Price mapping, webhook signature/mode checks, idempotency, payment error envelopes, private R2 grants, input/output moderation, and zero debit unless durable success.
- Worker test suite passed: 95 Node tests plus 3 SQLite probe groups. Web suite passed: 40 isolated Jest files. Legal-freeze generator check passed with matching SHA-256.
- The scoped diff secret heuristic found only key-pattern definitions/test literals, not a credential value. This is not a substitute for a platform-side secret inventory review.

## Required handoff

1. Backend/payment owner: implement P0 entitlement expiry/source tracking and refund issuance, then add deterministic tests for expiry, cancel/failure webhooks, refunds and retries.
2. Legal/copy owner + counsel: reconcile the live paid status and payment/data disclosures; publish the Cookie route; provide operator/jurisdiction decisions.
3. Owner/QA: only after above fixes, run controlled Google OAuth, synthetic moderation/FAL, smallest refundable payment, valid signed webhook, entitlement/replay, cancellation and refund smoke. Record only redacted boolean results.
4. Compliance: rerun public-route, freeze-byte-equality, payment/refund behavior, noindex, and secret-hygiene review after those artifacts are available.
