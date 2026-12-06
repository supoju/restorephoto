# Backend candidate — bounded 4K Face / aggregate operating budget

## Current state and Owner stop instruction

- Current geometry code is complete. Owner then explicitly stopped additional tests/model experiments: **no further regression, build, live call or deployment was started after that instruction**. Parent owns independent inspection and any separately authorized build/release.
- Latest already-completed focused run: **50 tests, 50 pass, 0 fail, 0 skipped**. It covers the final bounded-Face implementation, real SQLite/default runtime, native whole-photo padding/crop, prepare/confirm consistency, and Archive funding. Full output: `qa-artifacts/bounded-face-focused.tap`.
- The earlier full **469/469 + three SQLite probe suites + build** outputs in `qa-artifacts/production-budget-offline.tap` and `qa-artifacts/production-budget-build.txt` are **historical evidence from before the latest bounded-Face change**, not a full regression certification of the current tree. No full suite was run for this last geometry revision because Owner stopped further testing.
- No paid provider experiment, actual Stripe mutation, deployment, commit, web change, secret or central `.env` access performed by this backend agent. Production config remains parent-owned; any concurrent parent config changes were not overwritten.

## Input/output contract

- Both tools and free/paid modes prepare a copy at original actual dimensions when longest edge <=4096; above4096, proportionally reduce to4096. Never pre-enlarge the input or change the user's original local file.
- New production prepares require `target_long_side=4096` and use `processing_policy=original_4096_v1`. Financial identity remains `catalog_version=r12_20260911`, `spec_version=r12_pixels_v1`, `quote_version=1`; credits remain Face1 / OldPhoto4.
- **New Face:** longest processing edge <=2048 requests integer `upscale_factor=2`; above2048 requests integer `1`. Thus 3072 input produces expected3072 output, and4096 produces4096, rather than generating8192 and throwing it away. Small-input output upscaling is not input pre-enlargement.
- Face quote JSON exposes `upscale_factor`; persisted quote, persisted job, provider request, job envelope and `expected_output` agree. The adapter permits only integer1/2; all other strict field/value checks remain.
- New-policy upstream outputs are rejected above4096/16Mi-pixels. Larger historical output validation remains available for **legacy jobs only**, whose factor2 and geometry are preserved.
- Whole-photo keeps a supported-ratio padded canvas <=4096, validates native4K output, then removes only deterministic padding. A1024x768 frame retains expected4096x3072 native output, not a forced2x1024 result. No second model call. Non-square777x531 padding/crop was exercised through the real runtime/SQLite consumer with real local codecs.
- Source Images input limit remains20,000,000 bytes. New source metadata bounds are64Mi-pixels and32768 per edge; ordinary8000x6000 scans reduce to4096x3072. PNG validation is bounded streaming. New4K padding/thumbnail/crop uses Images, not a full4K Worker JS canvas; only a validated <=32px thumbnail is locally decoded. Existing encoded-output caps remain fail-closed.

## Budget / financial behavior retained

- One asserted atomic D1 batch shares UTC daily/lifetime estimated reservations across normalization, free, paid and legacy model admission. Backfill preserves old normalization/provider counters and unresolved attempts without double-counting their duplicate representations. Undated history is conservatively charged to migration UTC day and lifetime.
- Failed/unknown reservations are not automatically refunded; request-ID resume neither submits nor reserves again. Current default paid cost-map1/4 and historical5/10/20 remain supported.
- New sales check selected-SKU funding against outstanding unexpired pack/current-period credits and pending payable checkouts atomically. Browser cancellation/local expiry timers do not release funding; only bound provider-confirmed expired/unpaid sessions do. Unknown sessions without a persisted ID remain held for manual reconciliation.
- Existing invoice/webhook grants, auto-renew semantics, portal, refunds and customer remediation remain independent of the new-sale budget fence. Valid paid invoices are not rejected because the local operating cap is exhausted. No recurring-billing automation was added in this bounded revision.

## Proposed production vars — parent-owned, NOT applied by this agent

Zero new variable names; reuse existing slots within the64-variable ceiling.

```toml
RESTORE_BUDGET_POLICY_VERSION = "operating-usd-5d-30total-output4096-v2"
RESTORE_MAX_RESERVED_USD_MICROS_TOTAL = "30000000"
RESTORE_MAX_RESERVED_USD_MICROS_PER_UTC_DAY = "5000000"
RESTORE_RESERVE_USD_MICROS_FREE = "50000"
RESTORE_RESERVE_USD_MICROS_1024 = "5000"
RESTORE_RESERVE_USD_MICROS_1536 = "75000"
RESTORE_RESERVE_USD_MICROS_2048 = "50000"
FREE_MAX_ATTEMPTS_PER_UTC_DAY = "100"
FREE_MAX_ATTEMPTS_PER_PRINCIPAL_WINDOW = "3"
GENERATION_WINDOW_SECONDS = "86400"
GENERATION_MAX_GLOBAL_SUBMITS = "6000"
GENERATION_MAX_VISITOR_SUBMITS = "10"
GENERATION_MAX_INPUT_PIXELS = "16777216"
NORMALIZATION_MAX_ATTEMPTS_GLOBAL = "6000"
NORMALIZATION_MAX_ATTEMPTS_PER_PRINCIPAL_WINDOW = "10"
NORMALIZATION_RESERVE_USD_MICROS = "5000"
new_checkout_paused = "true" # parent controls the independent release/business gate
```

- `_1024` is now a conservative **output-Mi-pixel unit**, not an input size cap: Face reserve is `max(per-cost floor, ceil(input_width*input_height*actual_factor^2/1048576)*unit)`. Free also retains its conservative floor. `_2048` supplies the whole-photo flat reserve and a historical floor; `_1536` preserves a historical floor. No historical spend counter is reset by changing policy version.
- Official displayed CodeFormer rate is$0.0021 per decimalMP. Input-versus-output invoice basis is not independently proven here; reserving against the larger bounded output is conservative for either basis, not an assertion of an actual invoice. Maximum new Face output4096-square is16Mi-pixels /16.777216 decimalMP: displayed output-based upper estimate$0.0352321536; chosen reservation **16*$0.005=$0.08**. This prefers5000 rather than3000 micros for additional headroom while staying within approved$30.
- Whole-photo displayed price remains$0.04/image; local reserve$0.05. Normalization/transform allowance separately reserves$0.005. They are local estimates, **not provider account/invoice hard caps**.
- Worst current spendable-credit funding is **$0.085** including one normalization: Small24=$2.04; Album64=$5.44; Family120=$10.20; **Archive240=$20.40**, individually below$30 before historical spend/other obligations. Actual runtime accepted one synthetic Archive checkout with a20400000-micro funding hold and rejected a second unfunded buyer before a second Stripe submission.
- An actual120-credit invoice period plus a new240-credit sale needs$30.60 and is rejected. Daily limits, history and other obligations can still close sales.6000 minimum-cost generation admissions and6000 normalizations each derive from$30/$0.005, but **share one aggregate ceiling**, not two budgets.

## Remaining business / production boundaries

- A checkout funding check covers current admitted obligations, not unlimited failed attempts, an SLA, provider balance or future automatic monthly renewals. A finite$30 lifetime cap cannot guarantee future renewals; that remains the parent's paid-activation business/monitoring boundary. Valid invoice fulfillment and auto-renew behavior intentionally remain unchanged.
- Parent must inspect the exact candidate/migrations and read back chosen production vars before opening payment. Keep parent-controlled checkout pause until its independent gate closes. No new Owner budget/credit change is required merely to fit one Archive allowance under the revised estimate.
- Production Images border/trim/thumbnail/resize resource/permission parity and restricted Stripe read permissions were not exercised live here. Local Pillow is real codec/geometry evidence, not Cloudflare remote binding parity. Reconciliation read failures retain funding holds safely.

## Files and already-executed verification

- Unreleased `migrations/0017_original_4096_policy.sql` now rebuilds only jobs and its inbound dependency closure to replace SQLite's factor2-only CHECK safely, retaining IDs, opaque provider fields, financial rows, indexes and AUTOINCREMENT high-water marks. It defaults historical jobs/quotes tolegacy policy/factor2, permits new bounded Face factor1 and adds the quote factor column.0016 budget backfill remains unchanged. Parent must use this corrected unreleased0017, not an earlier local copy.
- Bounded-Face source changes: `src/resolution-policy.js`, `src/fal-codeformer.js`, `src/store/d1.js`, `src/store/operating-budget.js`, `src/index.js`, `src/image-normalizer.js`, `src/queue/consumer.js`, `src/queue/scheduler.js`.
- Added `test/face-bounded-upscale.test.js`; updated `test/production-budget.test.js`, `test/resolution-4096.test.js`, `test/restoration-runtime-catalog.test.js`, `test/budget-env-fixture.mjs`, `test/fal-codeformer.test.js`, `test/credits-store-release.test.js`.
- TDD observed missing quote factors, incorrect3072 expectations, adapter rejection of1, under-reserved output pixels and acceptance of unwanted8192 output before repair. The populated migration and bounded-factor focused run passed before the final focused integration run.
- Last completed command before Owner's stop instruction:

```sh
node --test --test-concurrency=3 test/face-bounded-upscale.test.js test/production-budget.test.js test/resolution-4096.test.js test/restoration-runtime-catalog.test.js
```

Actual result: **50/50 PASS;0 failed;0 skipped**. Includes actual default runtime Face3072/4096 factor1 requests and settlement, shared free, non-square whole-photo padding/native output, no double submission/reservation, rejection of8K new output with legacy compatibility, quote/confirm factor consistency and$30 Archive funding. No further tests/build/model experiments were started after Owner explicitly stopped them.
