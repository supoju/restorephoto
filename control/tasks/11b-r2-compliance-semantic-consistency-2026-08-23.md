# Task — Compliance semantic consistency repair R2

Assignee: 苏盾 / `suyy-devops`
Parent authority: `t_259bbcee`
Review: `docs/gates/stage-11b-compliance-release-sync-independent-review-2.md`
Write boundary: `docs/compliance/**`, `docs/gates/stage-11b-compliance-*`, existing compliance validators only

Continue from current files; surgical semantic repair:

1. Reconcile all current compliance clauses during `public_indexing=false`: every HTML route emits `noindex,follow`; sitemap.xml returns HTTP 200 with zero public URL entries; robots.txt and llms.txt return HTTP 200/crawlable; no GSC/Bing/IndexNow/sitemap submission. Remove/qualify §8.1 and §13 claims that legal pages have no noindex or must be in sitemap before Owner flip. Replace every `noindex,nofollow` in the current hold with `noindex,follow`.
2. Rewrite `docs/compliance/release-owner-inputs-minimal.md` into a concise actual-decision card. Remove Cayman/England/Singapore suggestions; generic GDPR/COPPA age equivalence; zero-cap suggestion; §2258A(h) as ordinary moderation-retention authority; unverified 13-month GA4 default; “ToS is enough” DPA claim; “Cloudflare Web Analytics self-hostable”; and unverified simple R2 EU-region setting. Ask for actual entity/jurisdiction facts and flag lawyer/provider verification separately.
3. Do not invent replacements. Product-policy recommendations may be offered only as clearly non-legal choices with consequences; recommended launch-default minimum age may be `18+` for operational simplicity, pending Owner/lawyer decision.
4. Extend deterministic checks to fail on contradictory legal-route indexability/sitemap clauses during hold, `noindex,nofollow`, non-empty sitemap requirements, and the unsafe Owner-sheet phrases above.
5. Rerun 45-test harness, mutation guard, false-positive guard, canonical validator and new semantic checks. Update `docs/gates/stage-11b-compliance-release-sync.md` to candidate-ready evidence but do not self-accept the independent Gate.

No apps/release/PRD/pricing/copy/control/Git edits; no deploy/DNS/email/payment/provider/indexing/public action. Finish `COMPLIANCE_RELEASE_SYNC_READY` + `[DONE]` only with all checks green.
