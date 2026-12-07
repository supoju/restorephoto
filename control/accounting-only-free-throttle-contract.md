# Accounting-only costs and slower free queue

## Latest Owner override: one-minute free queue, no public timing promotion
Owner requested removal of the public two-minute/artificial-delay copy and reduced the actual added free wait to one minute. Set both FREE_MIN_QUEUE_SECONDS and FREE_DISPATCH_INTERVAL_SECONDS to60, so an old180-second throttle does not defeat the shorter wait. Remove numerical wait and intentional-slowdown marketing from Home/FAQ/schema/Pricing/quote/waiting copy; keep truthful ordinary queued/processing states, no instant or fixed-completion promise. Paid behavior and accounting-only mode remain unchanged. The earlier120/180 values and disclosure requirements below are superseded historical context.

## Owner authorization
Owner explicitly removed the local USD5/day and USD30/cumulative model-spend limits, requested slower free usage/processing, and kept paid behavior unchanged. This supersedes prior local monetary-budget authorizations. fal.ai balance/billing remains independent and is not modified by this release.

## Implementation contract
- Deploy `RESTORE_BUDGET_LIMITS_ENABLED="false"` as an explicit runtime switch. Missing/malformed values retain safe monetary enforcement; do not simulate removal using an enormous numeric ceiling.
- Continue estimated-spend accounting and historical/unknown reservations. Monetary ceilings and monetary checkout-funding vetoes become inactive across normalization/free/paid/legacy paths; pending payment identity/idempotency/reconciliation records remain intact.
- Disable budget-derived cumulative global pilot attempt kill-switches with monetary enforcement off; retain actual abuse prevention, ownership, moderation, per-user/per-window throttles, free attempt/day and success/day capacity, and free rolling30-day eligibility.
- New free jobs wait at least120seconds before dispatch; global free dispatch cadence becomes180seconds. Persist timing in durable scheduling. Do not sleep in a Worker, claim the provider slot during the extra wait, or fake completed processing/progress. Congestion may add more wait. Already-submitted/unknown jobs resume the same provider request rather than re-submit.
- Paid jobs get no new minimum queue delay. Prices, credits(Face1/OldPhoto4), 4096 input policy, provider models, quality, output validation, existing paid anti-abuse controls and subscription semantics remain unchanged.
- English free-queue disclosure appears in Pricing, shared FAQ, pre-confirmation quote, and free waiting status. Do not promise instant paid execution or a guaranteed free completion time.

## Scope and evidence
No new paid model/Stripe experiments or broad regression campaign. Run bounded offline checks of the changed scheduling/budget switch plus frontend build; report their exact scope. Commit/push and deploy API+site from the same source, verify live runtime flag, checkout/provider availability, current versions and delivered assets. Do not claim a new real payment or real-provider end-to-end acceptance.
