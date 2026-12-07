# Uncapped monetary policy + durable free throttle handoff

## Scope / release status

Implemented locally on source baseline `5d37606`. No commit, remote calls, deployment, production-config edits, web edits, paid model calls, live Stripe calls, or quality experiments performed by this backend writer. Other concurrent parent-owned web/config edits are outside this handoff.

This is focused offline backend evidence, **not** full paid acceptance, visual/quality acceptance, full backend regression, or a production release claim.

## Activation contract (parent owns config)

Add exactly one environment slot:

```toml
RESTORE_BUDGET_LIMITS_ENABLED = "false"
```

Only the exact environment string `"false"` disables monetary/pilot-global vetoes. Missing, `"true"`, `"FALSE"`, `"0"`, boolean `false`, and other malformed values retain enabled behavior. Runtime factories convert this into a boolean `budgetLimitsEnabled` on free, paid, normalization, funding, and legacy submission policies. Direct repository/scheduler fixture policies disable only with boolean `false`; omitted/malformed policy fields continue enforcing the old limits.

Existing positive reserve amounts, ceiling values, policy version, and abuse configuration remain required/validated even when ceilings are disabled. Do not replace values with huge sentinels or remove them. Accounting still needs valid rates. Existing budget-less fixtures preserve their prior behavior.

Disabled mode bypasses:

- aggregate UTC daily $5 / lifetime $30 operating ceilings;
- duplicated free/paid provider monetary ceilings and normalization monetary ceilings;
- cumulative global provider pilots in both `restore_total` and legacy `provider_submit_budgets`;
- cumulative normalization global pilot (6000);
- public catalog / checkout monetary funding-obligation admission vetoes;
- budget-derived predicates in paid/free fairness arbitration.

It does **not** bypass accounting storage, atomic assertions, principal/visitor window limits, reservation/allocation integrity, provider idempotency, financial risk gates, protective guards, provider readiness, catalog registry checks, checkout opt-in, or moderation.

Keep production `FREE_MAX_ATTEMPTS_PER_UTC_DAY="100"` unchanged; it remains enforced. Daily 200 successful free results including unresolved capacity holds, rolling 30-day opportunity, and per-principal window abuse protection remain enforced. No price, credit (Face 1 / Old Photo 4), 4K, model, provider, or paid polling/processing changes.

## Durable scheduling behavior

- A newly confirmed free job has `generation_outbox.not_before = confirmation_time + 120` seconds.
- An explicitly retried free job gets a new durable `not_before = retry_time + 120`. Queue redelivery, Worker recreation, and outbox recovery do not reset/bypass it.
- Paid outbox rows keep immediate `not_before` and no artificial delay.
- Free global cadence is 180 seconds (previously 90), persisted in `restore_scheduler.next_dispatch_at`, including terminal release/settlement paths.
- Pending delayed free rows cannot claim the provider slot, create an attempt/hold, or consume the paid fairness allowance. Once due, actual free admission predicates govern fairness, including the disabled monetary policy.
- Submitted/unknown requests resume their persisted provider request without a new model submission; unknown holds remain unresolved.
- No queue-delay Worker sleep and no synthetic finished/progress state. Existing poll envelope remains `queued` / `waiting`, cancelable, with existing `poll_after_ms=1000`; there is no queue completion ETA field to misrepresent. A minimum delay is not a completion-time guarantee.
- Existing waiting/outbox TTL remains up to 86400 seconds, bounded by photo retention, substantially longer than 120/180 seconds. Existing already-pending jobs are not backfilled with a new 120-second wait; new confirmations and retries receive it.

## Exact backend files

Source modified:

1. `apps/worker/src/index.js` — strict env flag factory wiring for all source policies, including legacy submission policy.
2. `apps/worker/src/store/operating-budget.js` — explicit boolean SQL guard helper; accounting updates remain unconditional with respect to monetary ceilings in disabled mode.
3. `apps/worker/src/store/d1.js` — normalization/global pilot and sales/checkout funding bypass; free confirmation/retry durable delays.
4. `apps/worker/src/store/ledger.js` — bypass cumulative global provider pilot only, preserving visitor window guard and financial operations.
5. `apps/worker/src/store/free-policy.js` — 120-second new free minimum / 180-second free cadence constants.
6. `apps/worker/src/queue/scheduler.js` — free/paid monetary and global-pilot bypass, matching fairness monetary policy; no entitlement/capacity gate removed.

Focused tests:

7. `apps/worker/test/free-throttle-uncapped.test.js` — new bounded SQLite/default runtime coverage.
8. `apps/worker/test/production-budget.test.js` — existing free dispatch fixture clocks moved to persisted 120-second boundary (expensive geometry/success variants not executed in this focused run).
9. `apps/worker/test/r12-provider-singleton-fairness-file-sqlite.test.js` — existing restart/capacity/backlog expectations updated from 90 to 180 seconds.

10. This handoff file.

`test/budget-env-fixture.mjs` was intentionally left unchanged: omitted flag still defaults to enforcement.

## Executed evidence

Node `v22.22.2`, real SQLite transactions applying repository migrations. Default `createCloudflareRuntime` exercised for catalog, multipart normalization, checkout, queue dispatch and unknown-request resume. External HTTP transports were offline stubs; one normalization uses a real small PNG and Pillow codec, **not** a production Cloudflare Images parity/quality claim.

Executed once from `apps/worker`:

```sh
node --test --test-name-pattern='uncapped|R12 file SQLite|normalization atomically|public runtime budget gate|checkout funding claim|checkout reservation only|forward SQLite budget|competing normalization|legacy submissions share|real current-period' test/free-throttle-uncapped.test.js test/production-budget.test.js test/r12-provider-singleton-fairness-file-sqlite.test.js
```

Actual final result:

```text
1..32
# tests 32
# suites 0
# pass 32
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 18012.136281
```

Key assertions passed:

- At historical $40 lifetime / $6 same-day reserved and 4000 provider / 7000 normalization counters, disabled runtime catalog and prepare stay available and reserve/account exactly once. Enabled/missing/malformed flags fail closed.
- Disabled actual checkout route keeps two durable Archive funding holds totaling 40,800,000 estimated micros despite exceeded monetary ceilings; idempotent replay performs no extra offline Stripe transport call. Checkout/session/guard records persist.
- Disabled actual paid runtime dispatch crosses both cumulative provider guards, keeps the exact paid credit reservation, resumes unknown on a recreated runtime with one total submit, and never reserves operating cost twice.
- Free runtime at 0/119 seconds makes no provider claim, no attempt, no hold, and no sleep; at 120 seconds it dispatches. Unknown resume retains its capacity hold.
- Real SQLite paid Face 1 / Old Photo 4 claims at 119 seconds are not blocked by the delayed free row even with a pre-existing fairness burst of four. Due free work does enforce fairness despite exhausted historical monetary counters in disabled mode.
- Normalizer principal window, visitor submission window, free daily 100 attempts / 200 successes, rollback, financial reservation, historical accounting, 30-day quota, idempotency and confirmed-only hold release remain intact.
- File-backed SQLite reopen retains 180-second cadence; 179 seconds rejects, 180 seconds admits; real 100-row backlog and 200th/201st capacity boundary pass.

Syntax checks for edited JavaScript passed through edit-tool checks and explicit `node --check` for scheduler/D1. Final whitespace check is recorded by parent-facing completion output.

## Remaining parent-owned release gates

1. Set the one exact env slot above without exceeding Workers var limit; retain production free daily attempt cap 100, existing policy/reserve fields, checkout-open configuration, and all paid-quality/credit/model settings.
2. Deploy through the authorized parent release path, then read back the actual deployed version and exact env values. This writer did not inspect credentials or production customer records.
3. Read back public catalog/readiness and checkout-open state without purchasing or incurring model spend. Verify durable delay/config behavior through the authorized release verification scope.
4. Frontend disclosure/copy remains parent-owned and is not certified here. No full regression or full paid acceptance is claimed. Do not expand renewal automation; existing invoice/renewal fulfillment code was not changed.
