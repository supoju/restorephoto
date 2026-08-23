# Task — Compliance release sync focused continuation R1

Assignee: 苏盾 / `suyy-devops`
Parent authority: accepted private GitHub Gate `t_259bbcee`
Partial review: `docs/gates/stage-11b-compliance-release-sync-partial-review-1.md`
Write boundary: `docs/compliance/**`, `docs/gates/stage-11b-compliance-*`, and existing compliance validator scripts only

Continue from the exact current filesystem. Do not restart or broadly rewrite.

## Remaining work only

1. Close current harness failures T5, T11, T32, T37, T38, T39 and T42 without weakening checks.
2. Remove every current-authority `LICENSED_BLOCKED_DEFAULT` residue for hosted-only fal API use. Preserve upstream license facts and hard bans on download/self-host/modify/redistribute/fine-tune; state Owner override is not a third-party license grant.
3. Ensure Privacy/Terms/Refund/Cookie and compliance contract uniformly state Stripe Test Mode/non-live and no working checkout/payment claim.
4. Ensure SEO hold explicitly contains `public_indexing=false`, GSC/Bing/IndexNow/search submission false, while machine files remain HTTP 200/crawlable.
5. Preserve coarse privacy-safe `referrer_host`; no precise URL path/query, images, filenames, free text or precise IP in Analytics.
6. Produce `docs/compliance/release-owner-inputs-minimal.md` in concise Chinese, with only unresolved facts and recommended defaults: operator legal name, jurisdiction, minimum age, liability cap, legal effective date, retention/deletion, refund/appeal windows, and final DPA/data-residency confirmation. Domain and provider facts must not be re-asked.
7. Produce `docs/gates/stage-11b-compliance-release-sync.md` with changed files, exact test counts, remaining Owner inputs, and explicit no-side-effect statement.
8. Run canonical structure validator, full negative harness, mutation guard, false-positive guard and any new focused mutations. Report actual counts. Required current target: all tests PASS; no stale count claims.

Do not edit apps, release contract, PRD, pricing, copy, control, Kanban or Git state. No deploy/DNS/email routing/payment/provider call/indexing/submission/public action. End `COMPLIANCE_RELEASE_SYNC_READY` + `[DONE]` only when all required outputs exist and all checks pass.
