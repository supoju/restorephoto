# G2 Payment Technical Preflight — RestorePhoto

**Scope:** production-payment technical readiness only. This is a read-only preflight; no deploy, live Stripe API call, dashboard mutation, secret change, checkout enablement, or charge was performed.

## 1. Authority and verdict

The only pricing authority used here is:

- `docs/pricing/stage-1-pricing-and-entitlement-contract.md`
- `docs/gates/stage-1-pricing-compliance-manual-acceptance-2026-09-02.md`

Frozen Stage 1 catalog: `pack_small` $4.99 / 15 credits / up to 3 SD, `pack_family` $14.99 / 75 credits / up to 15 SD, `sub_starter_monthly` $7.99 / 60 credits, and `sub_standard_monthly` $14.99 / 250 credits. Debit is 5/10/20 credits for SD/HD/HD-premium only at durable `generation_succeeded`; downloads and re-downloads are zero-debit. All five Stage 1 plans remain `PROPOSAL_PENDING_OWNER`; live activation requires Owner G3 dated signoff, Compliance release freeze, and BA1 paid-benchmark calibration.

**Go/no-go: NO-GO for a controlled one-person live payment smoke.** The payment safety primitives are locally evidenced, but the implementation and UI do not implement the frozen Stage 1 catalog and the production payment switches remain explicitly disabled. This report is a preparation gate, not a release authorization.

## 2. Inspected payment paths

### Worker (`apps/worker`)

- `src/index.js`: `POST /api/billing/checkout`, `POST /api/billing/portal`, and `POST /api/billing/webhook`.
- `src/stripe-client.js`: server-created Stripe Checkout/Portal requests, allowlisted price IDs, Test-mode key guards, HMAC signature verification, invoice identity extraction.
- `src/store/d1.js`: Stripe event claim/finalize, invoice entitlement application, persisted payment-owner links, refund/dispute risk handling, 300-second crash-recovery lease.
- Migrations `0001_fpr_foundation.sql` through `0004_stripe_processing_lease.sql`: subscriptions, idempotency, Stripe event state, payment links, audit linkage, and lease columns.

Current webhook behavior is:

- `invoice.paid`: verify identity and allowlisted price, then idempotently grant the catalog credits.
- `charge.refunded`: resolve the exact persisted payment owner and apply a 24-hour cooldown/audit action.
- `charge.dispute.created`: resolve the exact owner, clear the cooldown/audit action according to current implementation.
- Other signed non-live events are finalized as applied without entitlement mutation. Production webhook configuration must therefore send only the explicitly supported event list above until an intentional event-policy change is reviewed.

### Web (`apps/web`)

- `src/pages/Pricing.tsx` renders six paid subscription CTAs (three monthly, three annual) and posts server plan slugs to `/api/billing/checkout`.
- `src/lib/api-client` supplies session handling and idempotency keys.
- `tests/stage-12c-clean-checkout.test.tsx` validates the unrelated clean-checkout/home visual contract; it does not prove payment correctness.

## 3. Exact production prerequisites (names only)

### Stripe objects and mapping

Create and independently verify live Stripe Products/Prices only after the release gates authorize it. The live mapping must be recorded without accepting client amounts or credits:

| Frozen plan | Price | Credits | Required Worker env name |
|---|---:|---:|---|
| `pack_small` | 499 cents one-time | 15 | `STRIPE_PRICE_PACK_SMALL` |
| `pack_family` | 1499 cents one-time | 75 | `STRIPE_PRICE_PACK_FAMILY` |
| `sub_starter_monthly` | 799 cents/month | 60 | `STRIPE_PRICE_SUB_STARTER_MONTHLY` |
| `sub_standard_monthly` | 1499 cents/month | 250 | `STRIPE_PRICE_SUB_STANDARD_MONTHLY` |

The mapping must include product/price IDs, currency, billing mode/cadence, and a checked relationship to the frozen catalog. No annual or Family Monthly price may be enabled for Stage 1.

### Required environment names

Names found in the current Worker/runtime configuration:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_STARTER_MONTHLY`
- `STRIPE_PRICE_STANDARD_MONTHLY`
- `STRIPE_PRICE_FAMILY_MONTHLY`
- `STRIPE_PRICE_STARTER_ANNUAL`
- `STRIPE_PRICE_STANDARD_ANNUAL`
- `STRIPE_PRICE_FAMILY_ANNUAL`
- `PUBLIC_ORIGIN`
- `payment_enabled`
- `stripe_live_mode`
- `stripe_webhook_live`

Names required by the frozen Stage 1 implementation to be added/renamed before live enablement are `STRIPE_PRICE_PACK_SMALL`, `STRIPE_PRICE_PACK_FAMILY`, `STRIPE_PRICE_SUB_STARTER_MONTHLY`, and `STRIPE_PRICE_SUB_STANDARD_MONTHLY` (or an explicitly reviewed equivalent mapping). Values are intentionally omitted.

Production must use Worker secrets for secret values; no secret belongs in `wrangler*.toml`, source, browser bundles, logs, or this report. The current production and staging Wrangler files explicitly set `payment_enabled`, `stripe_live_mode`, and `stripe_webhook_live` to `"false"`.

### Webhook route and event policy

Configure the Stripe endpoint at:

- `POST https://<production-origin>/api/billing/webhook`

Supported event list for the current code path:

- `invoice.paid`
- `charge.refunded`
- `charge.dispute.created`

The endpoint must preserve the raw request body, require `Stripe-Signature`, enforce one `t` timestamp and a valid `v1` HMAC within the 300-second tolerance, reject live events while Test Mode is selected, and return retryable non-2xx when durable application fails.

### Entitlement, idempotency, refund and dispute requirements

- Entitlement grant must be server-derived from the verified Price ID and frozen plan mapping; client `amount`, `credits`, and arbitrary Price IDs must never be trusted.
- `invoice.paid` must be claimed by unique Stripe event ID, guarded by the claim token/lease, and applied atomically with subscription/payment-link persistence. Replays must not grant again.
- Generation debit remains separate: only durable `generation_succeeded` debits one job once; failed/timed-out/rejected/blocked jobs and downloads never debit.
- Refunds must resolve the exact stored payment owner from invoice/payment-intent/charge linkage, execute the approved refund/credit policy, freeze or revoke affected entitlements as specified by the final legal decision, and write one auditable event. Current code only applies cooldown/audit state; it does not perform an outbound Stripe refund or a complete credit reversal.
- Disputes/chargebacks must resolve the exact owner, preserve evidence, suspend/restrict access per the accepted policy, and record the case. The current `charge.dispute.created` path is a risk marker, not a complete dispute lifecycle.
- Pack expiry and the mandatory 30-day/7-day notices are not implemented. The 12-month pack-expiry policy is still `PENDING_04B_COMPLIANCE_LEGAL_DECISION`; do not activate packs or publish expiry wording until 04B freezes it.

### Safe rollback

Before enabling any payment path, capture the last known-good Worker version, D1 migration state, plan/Price mapping, webhook endpoint configuration, and redacted readiness evidence. Rollback must be: set payment switches false, stop accepting checkout while keeping webhook handling retry-safe, redeploy the known-good version, verify `/api/health`/readiness and payment-disabled behavior, and reconcile any Stripe events received during the window from durable `stripe_events`. Never delete event rows, manually edit balances without an auditable compensating transaction, or rotate secrets in chat.

## 4. Blocking implementation/test gaps

1. **Frozen catalog mismatch (P0):** `apps/worker/src/stripe-client.js` defines only legacy `starter_monthly`/`standard_monthly`/`family_monthly` plus annual plans, with credits 100/250/800/1200/3000/9600. It has no `pack_small`, `pack_family`, `sub_starter_monthly`, or `sub_standard_monthly` mapping and forces `mode=subscription`. This cannot safely represent the frozen one-time packs or frozen $7.99/$14.99 monthly plans.
2. **Frontend contract mismatch (P0):** `apps/web/src/pages/Pricing.tsx` exposes six legacy/annual paid offers and displays $4.99/$9.99/$19.99 monthly values, while the frozen authority requires exactly two packs and two monthly subscriptions. The browser surface therefore cannot be used for a live smoke.
3. **Webhook entitlement coverage is incomplete (P0):** current implementation grants subscription invoice credits only. There is no one-time pack checkout/grant path, no verified customer/subscription lifecycle handling for cancellation/renewal state, no approved refund execution/reversal, and no complete dispute/chargeback lifecycle.
4. **Schema/behavior coverage is incomplete (P1):** existing tests prove Test Mode signature, event idempotency, lease recovery, owner linkage, and 5/10/20 generation settlement, but no test proves the frozen four-plan catalog, one-time checkout, exact frozen prices/credits, pack precedence, pack expiration decision, 30/7-day notices, subscription cancellation, or refund/reversal accounting.
5. **Controlled live-smoke gate is absent (P0):** no safe fixture/acceptance procedure exists that proves a single authorized live test customer can complete the exact frozen offer, receive the expected entitlement, verify webhook replay safety, and cleanly refund/revoke it without exposing secrets or affecting other users. This procedure needs Owner/Compliance approval and real-payment authorization before execution.
6. **Legal/public reconciliation remains required:** the task’s known deployed public legal pages are stale on support-mail wording. Current source freeze and accepted manual gate identify `support@restorephoto.org` as the sole public mailbox and the app Contact page must be synchronized; do not publish or deploy this report’s finding as part of this task.
7. **Existing web full-suite evidence is not clean:** the targeted Stage 12C clean-checkout test passed, but the full web runner failed in `tests/legal-freeze-generator.test.ts` with 3 failures caused by the test’s expected old pinned hash `d1cf9e…` versus the current generated/source hash `457ff013…`. This is a release hygiene blocker until the test authority is reconciled; no change was made here.

## 5. Local evidence (no external secrets)

Commands were run from the existing worktree; no external API or secret was used:

```text
cd apps/worker && npm test
1..76
# tests 76
# pass 76
# fail 0
BE3_R1_SQLITE_PROBES_PASS first duplicate concurrent reclaim rollback populated_migration refund_owner foreign_keys
BE3_R2_SQLITE_PROBES_PASS crash inside_lease expired_reclaim concurrent_one_winner stale_finalize stale_mutation active_applied_once applied_terminal populated_migration foreign_keys

cd apps/worker && npm run lint && npm run build
exit 0

cd apps/worker && node --test test/be3-billing.test.js test/be3-r1-stripe-semantics.test.js test/be3-r2-stripe-processing-lease.test.js
1..16
# tests 16
# pass 16
# fail 0

cd apps/web && npm run generate:legal-freeze:check && npm run typecheck && npm run build
exit 0
# generator --check OK; pinned hash = actual hash = 457ff0132e3b5f165a8130a973e212af65eb040e46a743c317f56f64038f8118
# build OK

cd apps/web && ./node_modules/.bin/jest tests/stage-12c-clean-checkout.test.tsx --runInBand
Test Suites: 1 passed, Test Suites: 1 passed
Tests: 81 passed, 81 passed

cd apps/web && npm run test -- --runInBand
Test Suites: 1 failed, 36 passed
Tests: 3 failed, 4 passed in the failing legal-freeze-generator suite
# failure: expected old pinned hash d1cf9ec7…; received/current 457ff013…
```

The abbreviated full-run counts above are the runner’s final summary; the dedicated Worker payment suite and targeted web suite are the authoritative green payment-adjacent evidence for this preflight.

## 6. Next owners and order

- **苏策 / Owner:** decide whether to authorize the separate G3 live-payment release gate; do not infer authorization from this report.
- **后端开发:** reconcile the Worker plan catalog, pack/subscription modes, schema, webhook grants, refund/dispute accounting, and controlled-smoke fixtures after the contract is approved.
- **前端开发:** replace legacy six-plan Pricing UI with the frozen four-offer Stage 1 catalog and honest disabled/Test-Mode states.
- **苏盾 / 合规:** freeze 04B pack expiry/cancellation/refund language and reconcile the deployed support-mail wording before any public payment release.
- **苏策QA:** add contract, mutation, replay, refund/dispute, and one-person-smoke tests after implementation.

**[DONE]**
