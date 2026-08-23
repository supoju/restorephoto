# Task — Production/paid delta mechanical close R2

Assignee: 苏策 / `suyy-pm`
Parent authority: `t_259bbcee`
Review: `docs/gates/stage-11b-production-paid-delta-partial-repair-review-2.md`
Write boundary: `docs/release/**` only

Continue from current files. Do exactly these items:

1. Make `check_seo_noindex_follow_hold` whitespace-safe (normalize whitespace or regex) while still requiring all four prohibitions: no GSC, no Bing, no IndexNow, no sitemap ping.
2. Correct every runnable handoff command from `apps/web` and `apps/worker` to `../../docs/...` / `../../scripts/...`; reject remaining wrong prefixes.
3. Run baseline validator to exit 0.
4. Enumerate all registered mutations and run every one; expected set includes `np.session.missing_turnstile_siteverify_call`; each must prove the mutated candidate is rejected.
5. Run strict matrix check: 144 rows, 9 columns each, zero duplicate IDs.
6. Run `python3 docs/api/scripts/validate_contract.py` and all path-existence probes.
7. Update candidate tail/evidence without calling the earlier rejected reviews accepted. The independent Gate is external to this worker.

No new feature, route, table, provider, price, legal claim or Owner decision. No app/control/compliance/Git/external action. Finish only with exact command evidence and `PRODUCTION_PAID_DELTA_READY` + `[DONE]`.
