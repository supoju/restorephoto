# Stage 11B production/paid delta — independent review 3

Date: 2026-08-23
Worker: `t_1fa2b5fd`, run `#174`
Verdict: `PRODUCTION_PAID_DELTA_NEEDS_VALIDATOR_REPAIR`

## Accepted repairs

- Main validator exits 0 and reports `PRODUCTION_PAID_DELTA_READY`.
- Stage 07 validator passes.
- Matrix is 144 rows × 9 columns, zero duplicate IDs.
- Handoff relative paths and 8/8 existence probes pass.
- Brand/domain, SEO hold, coarse analytics and current hosted-fal authority read correctly.

## Independent mutation flaw

The claimed 14-mutation proof is invalid because the strict mutation baseline is already RED. Ten unrelated mutations report the same first failure:

`FAIL: F-01 invariant: UploadTool must wire onSubmit → fetch(/api/uploads)`

This occurs for analytics-referrer, debit-on-download, debit-on-failed, trial cadence, public-indexing, search-submission, Turnstile and webhook mutations, among others. Therefore those mutations are not proving their named invariant; they are merely inheriting a pre-existing strict-check failure. The handoff evidence tail records these unrelated failures as if they were valid per-mutation evidence.

## Required repair

1. Before applying any mutation, assert the original candidate passes the exact same strict `_is_green` chain.
2. Align the F-01 strict check with the frozen contract so the unmutated strict candidate is green.
3. Add/repair dedicated strict checks so every named mutation fails its intended invariant, including Turnstile siteverify, analytics referrer, debit states/events, public indexing, search submission and webhook signature.
4. `--mutation` must fail closed if the mutation is a no-op, if pre-mutation baseline is RED, or if the expected named invariant is not the rejection cause.
5. Regenerate the handoff evidence tail from actual commands; do not retain unrelated F-01 failures as proof.
