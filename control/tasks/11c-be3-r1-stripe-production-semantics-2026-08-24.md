# FPR 11C-BE3 R1 — Stripe production webhook semantics and retry safety

Assignee: 后端开发 / `suyy-back`
Skills: `backend-auto-site-cloudflare-workers`, `test-driven-development`
Parent: BE3 candidate `t_d77df919` rejected by independent review.
Scope: repair only BE3 Stripe/D1/API/tests/handoff; no external Stripe calls, deploy, DNS, Git, payment activation, or real user data.

## Independent P0 findings

1. **Failed webhook processing is permanently poisoned.** Current `claimStripeEvent` inserts the event before applying it. If application fails, `finalizeStripeEvent(..., 'failed')` leaves the row present; every Stripe retry then sees a duplicate and returns 200 without reprocessing. This can permanently lose paid credit fulfillment.
2. **Checkout metadata does not reach the object being read.** Checkout creation writes only top-level Session metadata, while `invoice.paid` reads Invoice top-level `metadata`. Stripe documents that Session → Subscription propagation requires `subscription_data.metadata`, and subscription invoice snapshots expose it under the current Invoice subscription-details structure. Production invoices can therefore be marked applied without `visitor_id/plan` and grant zero credits.
3. **Silent applied outcome.** Invalid/missing plan or `applyStripeInvoice()` returning false still finalizes the event as `applied` and returns 200. A paid invoice must not be acknowledged until its allowlisted identity and durable credit refresh are proven.
4. **Refund/dispute identity is ungrounded.** `charge.refunded` and `charge.dispute.created` read Charge/Dispute top-level metadata as if it necessarily carried Checkout Session metadata. Implement a deterministic, testable mapping through persisted Stripe customer/subscription/payment identifiers or injected test-safe retrieval; absence must fail closed and remain retryable/manual-reviewable, not claim a freeze occurred.
5. **Webhook signature rotation unsupported.** Current `Object.fromEntries` keeps only one `v1`. Stripe can include multiple `v1` signatures during secret rotation. Accept when any valid `v1` matches, keep the five-minute tolerance, reject malformed/duplicate timestamps, and preserve raw-body verification.

## Required repair

1. Checkout subscription mode must set both top-level Session metadata and exact `subscription_data[metadata][visitor_id|plan|price_id]` values from server allowlists; no client amount/credits.
2. Parse the current official invoice subscription metadata location (and only explicitly supported fallback shapes documented in the handoff). Require exact allowlisted plan, visitor, subscription, customer and non-live event semantics before mutation.
3. Replace insert-once poison behavior with a durable state machine such as `processing/applied/failed` plus conditional reclaim of `failed` events. Concurrent deliveries may have one claimant; `applied` duplicates return 200; `processing` duplicates must not double-apply; `failed` retries can reprocess. Additive migration only; prove fresh and populated upgrade.
4. Credit refresh + subscription upsert + event applied state must be atomic in real SQLite/D1 semantics or use a recovery design that cannot acknowledge success after partial fulfillment. A thrown mutation must return non-2xx so Stripe retries.
5. Invalid/missing metadata, unknown plan, visitor not found, subscription/customer mismatch, and mutation false/zero changes must not finalize `applied`.
6. Refund/dispute mapping must freeze the exact persisted visitor and write an audit event exactly once; missing linkage remains non-2xx or explicit manual-review state, never false applied.
7. Signature verifier must support multiple `v1` values and exact constant-time comparison. Add official-shape fixtures for one valid among multiple signatures, stale/future timestamps, malformed segments, bad signature, and raw-byte/body drift.
8. Add executable SQLite/D1 probes: first success, duplicate, concurrent claim, fail-after-claim then retry success, partial-mutation rollback/recovery, populated migration, refund/dispute exact owner, and `PRAGMA foreign_key_check`.
9. Rerun full 53+ worker suite, lint/build, Wrangler dry run, API/production/compliance/copy/legal validators, secret/path scan and `git diff --check`.

## Official evidence anchors

- Stripe Metadata docs: top-level Checkout Session metadata stays on Session; `subscription_data.metadata` propagates to Subscription.
- Stripe Subscription invoice docs: subscription metadata is exposed through invoice subscription details at invoice creation.
- Stripe Webhook docs: default tolerance is five minutes; retries receive a new timestamp/signature; endpoint secret is per endpoint/mode.

Finish only with `STAGE_11C_BE3_R1_READY` + `[DONE]` for independent review.
