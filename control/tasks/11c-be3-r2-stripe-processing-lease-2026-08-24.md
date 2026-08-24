# FPR 11C-BE3 R2 — Recover abandoned Stripe webhook processing leases

Assignee: 后端开发 / `suyy-back`
Skills: `backend-auto-site-cloudflare-workers`, `test-driven-development`
Parent: `t_9ff3ee6e` R1 candidate rejected by independent review.
Scope: focused Stripe webhook/D1/memory/test/handoff repair only; no deploy, external calls, DNS, Git write, payment activation or real user data.

## Independent P0 finding

R1 only reclaims `state='failed'`. A Worker crash/termination after `claimStripeEvent()` inserts or reclaims the event but before `applyStripeInvoice`, `applyStripeRiskEvent`, or catch/finalize runs leaves the event in `processing` forever. Every Stripe retry receives non-2xx but can never reclaim, so paid-credit fulfillment can be permanently lost.

## Required repair

1. Add an additive migration and explicit processing lease/claim timestamp or equivalent durable CAS invariant.
2. First claimant obtains a bounded lease. A concurrent duplicate inside the lease does not apply and returns retryable non-2xx.
3. An expired abandoned `processing` event is atomically reclaimable exactly once; increment attempt count and renew lease.
4. `applied` is never reclaimable. `failed` remains immediately reclaimable.
5. Lease duration must be server-owned, documented, and safely exceed the synchronous D1 mutation path while remaining below Stripe's practical retry horizon. No client input may influence it.
6. Successful/failed finalization clears or makes the lease irrelevant. State updates must be guarded by the exact processing attempt/claim token where needed so a stale worker cannot finalize after a newer claimant. Prefer a random claim token or monotonic attempt guard; mere timestamp-only reclaim must prove stale finalizers cannot win.
7. Add executable MemoryStore and SQLite/D1-compatible probes for:
   - crash after first claim;
   - duplicate inside lease;
   - reclaim after lease expiry;
   - two concurrent expired-lease contenders with one winner;
   - stale first claimant cannot mark applied/failed after reclaim;
   - active new claimant applies once;
   - applied is terminal;
   - populated migration and `PRAGMA foreign_key_check`.
8. Rerun full Node suite (59+), SQLite probes, lint, build, Wrangler dry-run, API/production/compliance/copy/legal validators, scoped secret/path scan and `git diff --check`.

Finish with `STAGE_11C_BE3_R2_READY` + `[DONE]` or `[BLOCKED]` with exact evidence.
