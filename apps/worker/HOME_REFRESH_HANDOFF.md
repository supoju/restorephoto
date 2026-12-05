# Home refresh backend candidate

Local-only implementation; no deploy, remote migration, Stripe mutation, secret/cron change, or live model call.

## Consumer contract

- Offer version: `shared_monthly_20261205`. Processing/accounting protocol remains `r12_20260911` / `r12_pixels_v1` deliberately: preserve historical ledgers and already-frozen job envelopes. A new public offer version and new plan/Price-env identities do not reinterpret historical Prices.
- `monthly_family_20261205`: Family, USD 599 cents, 120 credits, subscription/month.
- `monthly_archive_20261205`: Archive, USD 999 cents, 240 credits, subscription/month.
- `oneoff_small_20261205`: Small, USD 299 cents, 24 credits, payment.
- `oneoff_album_20261205`: Album, USD 699 cents, 64 credits, payment.
- Env names: `STRIPE_PRICE_MONTHLY_FAMILY_20261205`, `STRIPE_PRICE_MONTHLY_ARCHIVE_20261205`, `STRIPE_PRICE_ONEOFF_SMALL_20261205`, `STRIPE_PRICE_ONEOFF_ALBUM_20261205`. All four must have independently verified matching registry rows; no fallback or replacement of historical Prices.
- Generated frontend plans retain `amountCents`, `credits`, `slug`, `group: monthly|one_time`, and existing consumer fields. Existing generator is unchanged.
- Free prepare supports `face` and `old_photo`, `mode=free`, `target_long_side=512`, zero credits. Both use the same verified-Google principal, one active hold and rolling 30-day success cooldown, no accumulation. Paid face=1, old_photo=4 at 1024. Strict prepare/confirm/idempotency remains required.
- Quota advertises the first verified Google opportunity before prepare. `free.available` includes daily settled+held capacity, not merely account cooldown eligibility.
- Whole-photo jobs preserve aspect-ratio padding, complete output decode, exact padded 2x output geometry, crop back to original frame, output moderation and one restoration endpoint; no model chaining. Local tests cover 512x341 and 341x512 inputs and reject free 513 inputs.

## Forward migrations and checkout safety

- `0013_shared_free_old_photo.sql`: rebuilds affected existing tables transactionally to permit zero-credit old-photo rows; preserves existing types, rows, ledgers, FKs, indices and sequence high-water marks. Tests exercise populated old-photo upgrade and interrupted rollback.
- `0014_subscription_checkout_guard.sql`: durable owner-unique subscription checkout admission. New subscription checkout returns `SUBSCRIPTION_CHECKOUT_BLOCKED` (409) if another subscription or pending/unknown subscription checkout exists. Details expose `management_path: /api/billing/portal`. One-time purchases are unaffected.
- Same-key successful requests replay their original receipt. Ambiguous subscription transport preserves pending idempotency plus the owner guard, rather than permitting a new renewable charge under a different key.
- `0015_subscription_provider_reconciliation.sql` removes the permanent re-subscription gate while preserving all subscription periods/payment links. It adds the guard's exact Stripe session binding and immutable terminal-evidence records; old owner/customer lifetime uniqueness becomes active-only uniqueness. The populated migration and interrupted rollback are tested.
- On a new checkout attempt, the default Worker Stripe client reads the persisted Checkout/Subscription IDs via its existing authenticated Stripe GET transport. Only exact owner/plan/Price/livemode matches with an expired Checkout and explicit null subscription, or a terminal canceled/incomplete-expired subscription with `ended_at`, release admission. Open/active/past-due, `cancel_at_period_end`, missing objects, read failures and locally elapsed timers never suffice. Normal abandoned/ended users automatically proceed under a new key after provider confirmation; no manual unlock is required.
- Reconciliation commits terminal evidence, local canceled status and old-guard removal using an exact key/plan/session compare-and-swap transaction. Concurrent reconciliation cannot erase a replacement guard; the subsequent owner-unique INSERT admits one winner only. Confirmed historical rows are retained and do not count toward the bounded provider-read limit. Same-key receipts remain intact; a guard alone never authorizes another Stripe submission after either idempotency window expires.
- Narrow unresolved case: if transport failed without persisting any provider session ID or exact successful receipt, the outcome remains genuinely unknown and is not unlocked by TTL. Likewise provider outages/mismatched evidence keep the account held until a later read can prove terminal state. No fabricated proof or unsafe customer-search inference is used. The production restricted key must permit reading Checkout Sessions and Subscriptions; remote permissions were not exercised in this local task.
- Current-subscription portal customer selection prefers the active/latest subscription, not the historical canceled customer. Paid historical periods remain available to their actual period end; invoice-only grants, no rollover and old-period history remain unchanged. A provider-confirmed retired subscription cannot be reactivated by a late invoice.
- Subscription credit grants reuse the existing confirmed `invoice.paid` path only. Invoice/period replay, monotonic renewal, current-period expiry, no rollover, cancellation-period access and historical-record preservation are tested for both new monthly offers.

## Verification

Latest reconciliation-focused suite (`node --test --test-reporter=spec test/subscription-reconciliation.test.js`): 12/12 passed. Earlier combined ledger/offers/reconciliation focus: 37/37 passed (before the additional lifetime-history regression). Tests use real SQLite and injected HTTP transports only. The lifecycle E2E uses `createCloudflareRuntime` with the normal Worker Stripe binding, authenticated HTTP checkout and signed webhook requests; it checks Checkout acknowledgement grants zero, `invoice.paid` grants exactly once, active-subscription blocking, cancellation/re-subscription, same-key replay, renewal expiry/no rollover and current portal customer selection. No function-valued environment hooks were added.

Latest full `npm test`: **439 tests, 439 passed, 0 failed**, Node duration **184990.904331 ms**, exit **0**; all three Python SQLite probe suites also passed. Worker build/lint and the new test's `node --check` passed. Node emits its existing experimental `node:sqlite` warning. Earlier frontend generated-offer parity remains unchanged; this follow-up modified only Worker files.

This delegated follow-up was explicitly local-only: it performs no remote migration, deployment, Stripe operation, production-config/secret change or commit. Parent release can consume migration 0015 and these verified artifacts under its separate authorization.
