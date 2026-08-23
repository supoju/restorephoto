# Stage 11B production/paid delta — independent review 1

Date: 2026-08-23
Worker: `t_1583c6a6`, run `#168`
Verdict: `PRODUCTION_PAID_DELTA_NEEDS_REPAIR`

## Accepted candidate strengths

- Four required artifacts exist under `docs/release/**`.
- Green validator exits 0.
- All 13 currently wired mutations report rejected.
- Stage 07 contract validator remains green.
- Core production gaps, D1/R2/Queue/session/Stripe/moderation/credit exact-once structure and external-action booleans are substantially covered.

## Gate failures

1. **Final brand/domain not frozen as instructed.** The task required `RestorePhoto` / `restorephoto.org`, but the contract keeps `{Brand}` and `{final-domain}` and delays substitution until public indexing. Domain knowledge and index authorization are separate; final domain is known now.
2. **SEO hold is not implemented fail-closed.** While `public_indexing=false`, §6.6 still requires seven routes to emit `index,follow` and keeps seven URLs in sitemap.xml. A boolean written in a document does not stop crawlers. Until the later Owner indexing Gate, all HTML must render `noindex,follow`; sitemap must contain no public URL entries (machine files still HTTP 200/crawlable), and no submission call/task may exist.
3. **Stale fal blocker reintroduced.** `production-paid-handoff.md` says S-06 hosted authorization is still BLOCKED and requires chain closure, contradicting the accepted 2026-08-22 hosted-API authority correction.
4. **Acceptance-matrix CSV is malformed.** Four rows parse with an extra field because commas in requirements are unquoted: DD-04, QU-01, SEO-02, NP-12.
5. **Claimed mutation not implemented.** Contract/handoff list `np.session.missing_turnstile_siteverify_call`, but the validator exposes only 13 mutations and omits this probe.
6. **Analytics violates the task contract.** §8.1 allows `page_path`, while the task explicitly forbids URL path/query in Analytics. Preserve coarse `referrer_host` and coarse route/page category only.
7. **Handoff test paths are wrong.** From `apps/web` and `apps/worker`, `../docs/...` points under `apps/docs`; it must be `../../docs/...` (and similarly for root scripts).
8. **Status/authority mismatch.** The contract says no compliance authority changed while the parallel compliance sync is the required current authority. Handoff must depend on the accepted compliance Gate, not carry stale S-06 text.

## Required repair

Surgical repair only. Do not expand routes/features/pricing, alter apps, or weaken any false authorization boolean. Update validator and mutations so each defect above is machine-enforced and demonstrate isolated RED results.
