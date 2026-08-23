# Task — Release compliance and legal authority synchronization

Project: Face Photo Restorer / `restorephoto.org`
Assignee: 苏盾 / `suyy-devops`
Authority parent: GitHub baseline Gate `t_259bbcee`
Owner decision: `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`
Current correction: `docs/control/release-readiness-correction-2026-08-22.md`
Write boundary: `docs/compliance/**` and `docs/gates/stage-11b-compliance-*` only

## Goal

Synchronize the current compliance/legal release authority for the hosted-only `fal-ai/codeformer` architecture, final domain, Stripe paid-path preparation, support mailbox intent and SEO hold. Remove stale false blockers while keeping genuinely unknown Owner/legal facts fail-closed.

## Required outputs

1. Update current authoritative Privacy, Terms, Refund and Cookie/Analytics drafts in place.
2. Update compliance contract, third-party matrix, data-flow inventory and claims policy where needed.
3. `docs/compliance/release-owner-inputs-minimal.md` — short Chinese decision sheet containing only unresolved facts and recommended defaults.
4. `docs/gates/stage-11b-compliance-release-sync.md`
5. Update/add deterministic validators and negative tests.

## Mandatory corrections and boundaries

- `restorephoto.org` is final domain; intended support/privacy/legal/billing aliases use the domain. Intended support delivery is `support@restorephoto.org` forwarded to the Owner Gmail, but do not claim it works until DNS/email routing and inbound smoke are verified.
- Hosted fal endpoint is commercially usable under current first-party fal model label/terms for API integration. Remove current-authority statements requiring separate S-Lab/sczhou grant for hosted-only public/commercial use. Preserve prohibition on downloading, self-hosting, modifying or redistributing CodeFormer source/weights.
- Stripe is selected for implementation preparation but remains Test Mode/non-live; do not claim checkout/payment is active.
- OpenAI input and output image moderation remains fail-closed; ChatGPT Plus is not API credit.
- Reconcile retention, deletion, account/session, credits, refunds, disputes, chargebacks, provider disclosures, analytics and cookie claims against actual not-yet-live implementation state.
- Analytics must retain a coarse privacy-safe referrer domain; do not describe referrer as disabled or always empty.
- SEO technical files may be repaired, but public indexing and all GSC/Bing/IndexNow submissions remain false until a later Owner Gate.
- Do not invent operator legal name, jurisdiction, minimum age, liability cap, final retention/deletion windows or legal effective date. Put them in the minimal Chinese Owner sheet with concise recommendations and consequences.
- Remove repair-history narration from current public legal bodies and current compliance authority where it would confuse users; historical audit files may remain untouched.
- No public-facing placeholder should be described as production-ready.

## Validation

Run current compliance validators plus focused fail-closed checks. Add negative mutations proving failure on: stale S-Lab hosted-API blocker, false claim that payment is active, unsupported retention number, missing coarse referrer, public indexing/search submission enabled, working-email claim without smoke, self-host/redistribution permission, or missing output moderation.

Output exactly `COMPLIANCE_RELEASE_SYNC_READY`, `COMPLIANCE_RELEASE_SYNC_NEEDS_REPAIR`, or `COMPLIANCE_RELEASE_SYNC_BLOCKED_OWNER_INPUTS`; then `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`. Do not edit apps, PRD, pricing, release contract, control, Kanban or Git state. No deploy, DNS, API call/spend, payment activation, indexing/submission, email routing change or public action.
