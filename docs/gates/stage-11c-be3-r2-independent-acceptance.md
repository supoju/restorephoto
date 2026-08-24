# Stage 11C BE3 R2 — Independent Stripe/D1 acceptance

Date: 2026-08-24
Reviewer: 大内总管 / default profile
Candidate task: `t_2225838f`
Decision: `DONE_ACCEPTED_STAGING_CANDIDATE`

## Scope

Independent review of Test-mode Stripe checkout/webhook metadata, retry semantics, D1 atomic fulfillment, refund/dispute ownership and the R2 processing-lease crash recovery. This decision authorizes only the already-approved synthetic-data Cloudflare staging deployment. It does not authorize Stripe Live, real payment, DNS, real user data, public indexing, analytics or external launch.

## Independent evidence

- `cd apps/worker && npm test`: 63/63 Node tests pass.
- R1 SQLite probe: pass.
- R2 SQLite probe: `crash inside_lease expired_reclaim concurrent_one_winner stale_finalize stale_mutation active_applied_once applied_terminal populated_migration foreign_keys` pass.
- `npm run lint`: pass.
- `npm run build`: pass.
- `wrangler deploy --dry-run`: pass; current config remains local placeholders and all live/payment flags false.
- `git diff --check`: pass.
- API contract validator: parse, cross-reference, invariants and five negative mutations pass.
- Source review covered migration 0004, MemoryStore/D1 implementations, HTTP integration tests and SQLite concurrency probe.

## Accepted invariants

1. Processing claims use a server-owned 300-second lease; no request/client field controls it.
2. Every successful claim/reclaim receives a random claim token.
3. Applied events are terminal; failed events are immediately reclaimable; abandoned processing events are reclaimable only after lease expiry.
4. The conditional reclaim `UPDATE` admits exactly one winner and increments attempts only for that winner.
5. The stale claimant is guarded out of every side-effecting invoice statement: visitor credits, subscription, payment-link and event finalization.
6. The stale claimant is guarded out of every refund/dispute statement: freeze, payment-link update, audit insert and event finalization.
7. D1 `batch()` keeps each fulfillment group transactional; a claim-token mismatch produces all no-op statements and is returned as retryable failure rather than acknowledged success.
8. Pre-R2 processing records with null token/lease are intentionally treated as abandoned and recovered after the additive migration.
9. Checkout identity metadata propagation and multi-v1 signature handling from R1 remain covered.
10. Test-mode only and all payment/live gates remain fail-closed by default.

## Remaining staging/production gates

- Apply all migrations to the real staging D1 and verify tables/columns/indexes/foreign keys remotely.
- Exercise real Worker request paths with payment disabled; no Stripe Live or real charge smoke.
- Confirm deployed environment retains `payment_enabled=false`, `stripe_live_mode=false`, `stripe_webhook_live=false`.
- Stripe Live and any real payment require a separate Owner authorization and production webhook/Stripe fixture acceptance.

## Decision

The R2 candidate closes the identified paid-credit loss and stale-worker mutation windows and is accepted for synthetic-data Cloudflare staging deployment only.

`DONE_ACCEPTED_STAGING_CANDIDATE`
