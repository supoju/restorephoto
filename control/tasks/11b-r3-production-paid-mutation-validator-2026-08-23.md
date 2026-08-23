# Task — Production/paid mutation validator correctness R3

Assignee: 苏策 / `suyy-pm`
Parent: `t_259bbcee`
Review: `docs/gates/stage-11b-production-paid-delta-independent-review-3.md`
Write boundary: `docs/release/**` only

Repair validator correctness, not the product contract:

1. Make the unmutated candidate pass the complete strict `_is_green` chain used by mutation mode; explicitly assert this before any mutation.
2. Align F-01 strict matcher with the current frozen submit wording without weakening the upload-submit requirement.
3. Each mutation must declare an expected named invariant/error token. Mutation mode must verify: original strict baseline GREEN; mutation changed content; mutated strict candidate RED; rejection contains that mutation's expected invariant token. Any no-op, red baseline or unrelated rejection exits nonzero.
4. Add missing dedicated checks, especially Turnstile siteverify, analytics `referrer_host`, debit-on-failed, debit-on-download/re-download, trial cadence, public-indexing, search submission, secrets and webhook signature.
5. Run all 14 mutations and report for each its own expected first rejection. No unrelated F-01 failure may be accepted outside `np.upload.cta_without_submit`.
6. Regenerate only the inaccurate evidence tail in `production-paid-handoff.md`; preserve contract features, routes, prices and all external booleans.
7. Baseline validator, Stage 07 validator, CSV, path probes remain green.

No app/compliance/control/Git/external action. End `PRODUCTION_PAID_DELTA_READY` + `[DONE]` only with strict pre-baseline GREEN and 14 target-specific mutation proofs.
