# Stage 11B compliance release sync — independent review 2

Date: 2026-08-23
Worker: `t_cc10144b`, run `#172`
Automated evidence: 45/45 compliance harness PASS; mutation guard PASS; false-positive guard PASS; canonical structure PASS.
Verdict: `COMPLIANCE_RELEASE_SYNC_NEEDS_SEMANTIC_REPAIR`

## Accepted strengths

- Seven known harness failures closed without losing hosted-fal hard bans.
- Stripe Test Mode/non-live and unverified email posture retained.
- Required Owner sheet and Gate report exist.
- No external action occurred.

## Semantic Gate failures not caught by the harness

1. **Conflicting indexing authority in the same current contract.** `compliance-contract.md` §8.1 first says `/privacy`, `/terms`, `/refund` are HTTP 200 with no `noindex` and in sitemap; the next SEO-hold bullet says `public_indexing=false`. §13 again says legal pages must be in sitemap. These cannot coexist during the Owner SEO hold.
2. **Wrong robots directive in the new hold.** Gate report/current contract use `noindex,nofollow`; the production contract requires `noindex,follow` so crawlers can observe the noindex directive and links remain crawlable. The current pre-indexing contract must consistently use `noindex,follow` and an empty sitemap while machine resources remain HTTP 200.
3. **Owner sheet contains ungrounded or misleading defaults.** It recommends Cayman/England/Singapore without the actual operating entity; describes age 13 as generically consistent with GDPR/COPPA; suggests a zero liability cap for free users; maps ordinary moderation-verdict retention to §2258A(h); gives a 13-month GA4 default; says processor ToS is generally enough instead of obtaining/recording DPAs where applicable; calls Cloudflare Web Analytics self-hostable; and describes a simple Cloudflare R2 EU region switch without verified product authority. These are not safe defaults and must not be presented to Owner as factual recommendations.
4. **The sheet is not yet a true minimum-decision card.** It should ask actual operator/entity facts and separate product-policy decisions from qualified legal/provider verification. Unknown facts must remain unknown, not replaced by invented jurisdiction or provider settings.
5. **Gate report overstates acceptance.** It must be revised after semantic consistency and owner-sheet quality are repaired; automated PASS alone is insufficient.

## Required repair

- Reconcile §8.1 and §13 to one fail-closed pre-indexing posture: every HTML route `noindex,follow`; sitemap HTTP 200 with zero public URLs; robots.txt and llms.txt HTTP 200/crawlable; no submission.
- Rewrite the Owner card concisely. Do not propose an entity/jurisdiction the Owner does not have. Clearly label legal choices as requiring actual facts and lawyer confirmation. Remove unsupported provider/legal claims. Keep a recommended product-policy lane only where risk can be explained without pretending it is legal advice.
- Extend deterministic tests to fail on contradictory SEO clauses, `noindex,nofollow`, non-empty sitemap requirements during hold, and the identified unsafe Owner-sheet phrases.
