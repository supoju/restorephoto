# Stage 09D-R3 — Unified Copy / Compliance / SEO Repair Contract

- Date: 2026-08-22
- Stage: 09D-R3 — Unified Copy / Compliance / SEO repair contract (authoring only; no implementation edits performed by this task)
- Role: 苏笔 / `suyy-ui` (with explicit cross-role acceptance points called out)
- Skills: `site-copywriting-student` (primary) + `site-seo-geo-aeo-foundation` + `site-page-aeo-content-blocks`
- Workspace: `dir` @ `/home/projects/face-photo-restorer`
- Status of THIS contract: `COPY_REPAIR_CONTRACT_READY` (the contract is ready; this is NOT a claim that any application change, test, screenshot, route, or scan has passed — those remain unchecked until executed by downstream Frontend / 苏盾 / 苏引 / 苏运维)

## R3 supersession notice (READ FIRST)

This Stage 09D-R3 contract supersedes the Stage 09D-R2 contract body that lived in this same file path. The R2 body is RETIRED in the three places R3 corrects (Refund verbatim render; naive legal substring scanner; whole-artifact hash pin). Other R2 content (the four SEO/ops repairs, the R2 hardening of the JSON freeze builder + primary full-block validator, and the R2 acceptance / risk items not affected by the three R3 corrections) is PRESERVED verbatim. Per-draft source hashes and `inputs_combined_sha256` remain as validation metadata only; the only app-artifact pin is the whole-JSON SHA-256.

R3 corrects three R2 contract defects (named in the task body):

1. **Refund is in this implementation.** The R2 §3.2 / §5.5 language ("`/refund` keep current … visible page text is unchanged in this iteration") is REMOVED. The frontend iteration MUST render the complete typed `LEGAL_FREEZE.drafts.refund` public body (Refund §1–§12, including §2.1; §0 excluded) with the effective-date placeholder visible, exactly like Privacy and Terms. The `Refund.tsx unchanged` and `future re-open` wording is REMOVED from scope, handoff, tests, screenshots, acceptance, risk, and downstream sections.

2. **No naive legal substring scanner.** The R2 §3.3 `BANNED_PHRASES_LEGAL` list + `findBannedPhrasesLegal()` `includes()` helper is REMOVED from this contract. The R2 claim that this helper is "context-aware" is RETRACTED — it is a naive substring scan. The binding split is source/surface scoped: marketing / product surfaces continue through the existing marketing `BANNED_PHRASES` list and negation-aware logic; legal surfaces are allowed exact identifiers only because the typed artifact is hash-pinned to the Compliance-approved JSON freeze; legal integrity is enforced at build time by the accepted targeted / full-block validators, including provider/model pairing and stale-language checks. An app-local `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` (or equivalent whole-artifact trust check) is the binding runtime gate for legal text. The marketing surface still uses `findBannedPhrases` against `BANNED_PHRASES`. Tests prove: (a) marketing rejects identifier promotion, (b) legal rendering equals the hash-pinned freeze, (c) required identifier+limitation pairs are present per `claims-and-forbidden-language.md` §2.1, and (d) negated legal disclosures are not rejected by the marketing scanner because they never reach the marketing scanner.

3. **Correct hash contract.** The R2 §5.2 Path A "first 16 bytes of `source_sha256`" pin is REMOVED. The binding constant `LEGAL_FREEZE_SOURCE_HASH` (or equivalent) MUST equal the SHA-256 of the entire `docs/copy/legal-public-content-freeze.json` bytes: `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`. Per-draft `source_sha256` and `inputs_combined_sha256` remain as validation metadata only; the app does NOT pin to any of them. There is no top-level `source_sha256` field on the JSON; the only stable whole-artifact identity is the file-bytes SHA-256.

R2 supersession (preserved from the prior body) is re-stated here for any reader loading this file fresh:

- The four 09B-R1 SEO defects (one P0 + three P1 copy drifts) and the four-corner repair scope from `docs/gates/stage-09b-r1-seo-recheck.md`:
  - P0 `SEO-RISK-09B-R1-01` — preview server does not serve `/robots.txt` / `/sitemap.xml` / `/llms.txt` as static files.
  - P1 `SEO-RISK-09B-R1-02` — `/` and `/faq` FAQ Q2 visible body + JSON-LD drift (`evidence-grade image` → `forensic image` in `apps/web/src/lib/page-meta.ts:77`).
  - P1 `SEO-RISK-09B-R1-03` — `/about` meta description drift (`not evidence-grade, ID-grade, or legal` → `not forensic, ID, or legal` in `apps/web/src/lib/page-meta.ts:388`).
  - P1 `SEO-RISK-09B-R1-04` — `/pricing` visible "What's not in scope" bullets (`not a forensic-grade, ID-grade, legal, or immigration tool` → `not a forensic, ID, legal, or immigration tool`; `No unconstrained plan;` → `No "unlimited" plan;` in `apps/web/src/pages/Pricing.tsx:111`).
- The 09C-10 contract-vs-marketing scanner split — preserved as a source/surface split; see §3.3.
- The fail-closed verbatim-render path for `/privacy`, `/terms`, AND NOW `/refund` with a context-aware allowlist for legally-required processor disclosures (the allowlist is the hash-pinned JSON freeze; the runtime scanner is whole-artifact trust).
- The R2 hardening of the JSON freeze builder (deterministic; no `now()`; verified three times with different `PYTHONHASHSEED` values).
- The R2 primary full-block validator (`docs/copy/scripts/validate_legal_full_block.py`) with M4 ordinary-paragraph mutation.
- The dependency on `monthly-subscription-pricing-gate-2026-08-22.md` (`PRICING_DONE_ACCEPTED_PRIVATE`) for the private-only acceptance boundary.

## R2 hardening (binding — preserved verbatim from R2)

- Builder determinism: `generated_at_utc=now()` removed; replaced with static `builder_identity` + per-draft `source_byte_count` + top-level `inputs_combined_sha256`. Two consecutive builds on unchanged sources produce byte-identical JSON and identical SHA-256 (verified three times with different `PYTHONHASHSEED` values; see `docs/copy/stage-09d-r2-evidence.md`).
- Primary full-block validator: `docs/copy/scripts/validate_legal_full_block.py` re-implements the Markdown parser independently (no `import` from `build_legal_public_freeze`) and compares the complete ordered structure against the JSON — every heading, paragraph, blockquote, fenced-code block, ordered/unordered list and item text, table header / row / cell, and block order. Exact text after the documented canonical whitespace rule is required.
- M4 mutation: ordinary-paragraph alteration in Refund §8 (no table/list/code/Owner placeholder) flips the primary full-block check to FAIL. M1/M2/M3 preserved in the existing targeted validator.

Removed contradictions / verified-claim markers (carried over from R2, reaffirmed by R3): every prior `[x]` (PASS) marker in the acceptance section is REMOVED. This contract is authoring-only; no implementation edit has happened; no screenshot has been captured; no test has been executed under this contract's name. Every implementation acceptance item is `[ ]` (UNCHECKED) and MUST remain unchecked until the named downstream executor runs it and reports PASS evidence.

> This contract authorizes one bounded implementation iteration under the Owner override (internal authoring pipeline only). It does NOT authorize paid-live, DNS, deployment, public release, real-user photos, fal API spend, Stripe live, indexing, or any public-facing action. All paid-live values remain `PROPOSAL_PENDING_OWNER`; all Owner placeholders remain literal `{...}` tokens. No new Owner placeholder is invented.

---

## 1. Purpose and one-line verdict

`COPY_REPAIR_CONTRACT_READY` — 苏笔 issues a self-contained, frontend-executable contract that (a) brings the four recheck-flagged defects (one SEO P0 + three SEO P1 copy drifts + the two 09C P0 legal-text fidelity items 09C-01 / 09C-02 plus the 09C-10 contract-vs-marketing split) into a single, atomic implementation iteration, (b) reconciles the rendered Privacy / Terms / Refund with the frozen legal drafts through a fail-closed verbatim-render path with whole-artifact trust (`assertLegalFreezeTrusted`) for the legally-required provider/model disclosures, and (c) preserves every unresolved Owner token literally. R3 supersedes the R2 "Refund keeps current" deferral and the R2 naive `BANNED_PHRASES_LEGAL` substring scanner.

The single machine-checkable public-content freeze is the binding public-render contract for the user-facing legal pages. It is generated from the three authoritative `docs/compliance/legal/{privacy,terms,refund}-draft.md` sources, encodes every public heading / paragraph / list / table / blockquote / fenced-code block / backtick / Owner placeholder in order, surfaces the §0 effective-date placeholder per draft so the public body still carries the visible effective-date marker required by Compliance Contract §8.0 rule 7 last sentence, and is independently validated by TWO Python validators that fail closed on any missing / reordered / changed heading, paragraph, list item, table cell, code token, Owner placeholder, or stale charge / recurring-free phrase:

1. `docs/copy/scripts/validate_legal_public_freeze.py` — the targeted validator (schema, source-hash, source-path, §0 exclusion, doc-control-keyword absent, effective-date placeholder, headings-present-and-ordered, tables, lists, backticks, owner placeholders, provider-model legal pairing, stale phrases, generation_succeeded + one-time trial cadence, pricing boundary; mutations M1/M2/M3).
2. `docs/copy/scripts/validate_legal_full_block.py` — the primary validator (independent Markdown parser, full ordered block-by-block equivalence; mutation M4).

Frontend can execute this contract in one PR; Compliance and SEO recheck validators can independently verify the result without 苏笔 further involvement.

## 2. Scope — what this contract repairs and what it does NOT

### 2.1 In scope (one bounded iteration)

- 09B-R1 SEO defects, all four:
  - P0 `SEO-RISK-09B-R1-01` — preview server does not serve `/robots.txt` / `/sitemap.xml` / `/llms.txt` as static files.
  - P1 `SEO-RISK-09B-R1-02` — `/` and `/faq` FAQ Q2 visible body + JSON-LD drift: `evidence-grade image` → `forensic image` in `apps/web/src/lib/page-meta.ts:77`.
  - P1 `SEO-RISK-09B-R1-03` — `/about` meta description drift: `not evidence-grade, ID-grade, or legal` → `not forensic, ID, or legal` in `apps/web/src/lib/page-meta.ts:388`.
  - P1 `SEO-RISK-09B-R1-04` — `/pricing` visible "What's not in scope" bullets: `not a forensic-grade, ID-grade, legal, or immigration tool` → `not a forensic, ID, legal, or immigration tool`; `No unconstrained plan;` → `No "unlimited" plan;` in `apps/web/src/pages/Pricing.tsx:111`.
- 09C Compliance P0 legal-text fidelity items `C-RISK-09C-01` (Privacy) and `C-RISK-09C-02` (Terms) — verbatim rendering of the frozen legal drafts into the user-facing `/privacy` and `/terms` pages via §3 below.
- 09C Compliance R3-ADDED P0 legal-text fidelity item `C-RISK-09C-R3-03` (Refund) — verbatim rendering of the frozen legal draft into the user-facing `/refund` page (R3 supersedes the R2 "Refund keeps current" deferral). Refund §1–§12 (including §2.1; §0 excluded) rendered from the typed `LEGAL_FREEZE.drafts.refund.sections` with the per-draft `effective_date_placeholder` visible in the footer.
- 09C Compliance P1 contract-vs-marketing split `C-RISK-09C-10` — implemented as a source/surface scoped split (R3): marketing surfaces continue through the existing `BANNED_PHRASES` + negation-aware logic; legal surfaces are governed by whole-artifact trust (`assertLegalFreezeTrusted`) at the typed `LEGAL_FREEZE.drafts.{privacy,terms,refund}.sections` layer. No second substring list, no second helper, no `--scope legal` scan path. `claims-and-forbidden-language.md` §2.1 (accepted in R4) is the Compliance authority and is NOT edited by R3.
- 09C P2 finding `C-RISK-09C-11` — Contact form is a private-scope stub; this contract documents that, does not edit the form (no new backend path is in scope).
- Owner placeholder policy (across all changes): every `{...}` token remains literal; no invented value.
- R2 machine-checkable public-content freeze (preserved):
  - `docs/copy/scripts/build_legal_public_freeze.py` (deterministic builder; runs byte-identical on unchanged sources; verified across three runs with different `PYTHONHASHSEED` values).
  - `docs/copy/legal-public-content-freeze.json` (binding public-render contract; whole-JSON SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` is the app-artifact pin).
  - `docs/copy/scripts/validate_legal_public_freeze.py` (independent targeted validator with mutation harness M1/M2/M3).
  - `docs/copy/scripts/validate_legal_full_block.py` (independent primary full-block validator with mutation harness M4 — does NOT import the builder parser for its primary check).
  - Frontend handoff path (R3): import generated typed copy of the JSON OR deterministically generate an app-local artifact from it; runtime code must NOT scrape Markdown. Whole-JSON SHA-256 verification required via `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` where `expectedWholeJsonSha256` is the pinned `LEGAL_FREEZE_SOURCE_HASH = '6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0'`; fail-closed on hash drift. Per-draft `source_sha256` and `inputs_combined_sha256` are validation metadata only.

### 2.2 Explicitly NOT in scope (left to other cards / Owner / 苏盾 04B / future Copy re-opens)

- `C-RISK-09C-03` / `C-RISK-09C-08` — `/pricing` and `/refund` monthly-subscription numbers depend on `monthly-subscription-pricing-gate-2026-08-22.md` (`DONE_ACCEPTED_PRIVATE` from 04A-R1 Gate, but all paid-live values still `PROPOSAL_PENDING_OWNER`). Pricing content remains as rendered in Stage 08A (`apps/web/src/pages/Pricing.tsx` line 100 = `5 / 10 / 20` credit debit, Starter $4.99/100, Standard $9.99/250, Family $19.99/800, 17% annual). No number is edited in this contract.
- `C-RISK-09C-04` — S-Lab → fal hosted commercial authorization chain (Owner G2-A1 vs 2026-08-19 first-party evidence conflict). This is a 苏盾 04B + Owner decision; out of scope for 苏笔.
- `C-RISK-09C-05` — Every Owner placeholder is still literal; this contract does not fill them. The freeze policy in `site-copy-freeze.md` §2 + the `legal-text.tsx` renderer preserve them.
- `C-RISK-09C-06` — `provider_disabled` simulated view wording. Owner + 苏盾 + counsel to decide; left as-is.
- `C-RISK-09C-07` — `/pricing` CTA anchors (`/pricing#subscribe-{tier}`). Owner + 苏账 decision; out of scope (CTAs are design-source labels per freeze §5).
- `C-RISK-09C-09` — Indexability posture for `/` / `/pricing` / `/about` / `/contact`. 苏引 + Owner decision; this contract does not edit `entry-server.tsx`.
- `SEO-RISK-09B-R1-05` (duplicate JSON-LD), `SEO-RISK-09B-R1-06` (og:image asset set), `SEO-RISK-09B-R1-07` (HTTP 404 for forbidden routes) — explicitly not re-litigated per 09B-R1 §10 / task body.
- All Owner placeholders: `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{legal-effective-date}`, retention windows (`{retention-*-pending-OD-XX}` × 8), `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{liability-cap-pending-Owner-and-Legal}`, `{refund-window-pending-04A}`, `{appeal-window-pending-Owner}`, `{refund-request-window-pending-04A}`, `{billing-contact-pending-Owner}`, `{Analytics-Provider-pending-Owner}`, `{pending-Owner-Operator-Entity}`. All remain literal; no invented value.
- No implementation: no `fal` call, no Stripe live, no DNS, no production deploy, no public release, no GSC/Bing/IndexNow submission, no public-facing message, no real-user photo, no API spend, no payment activation, no edit to `/apps/worker/src/index.js` or any backend code.

## 3. Legal-text fidelity policy — verbatim rendering + context-aware claims allowlist

This is the §3 / §4 contract spine. It reconciles the user-facing Privacy / Terms / Refund text with the authoritative `docs/compliance/legal/*.md` drafts without inventing missing legal facts.

### 3.1 Policy decision — fail-closed verbatim render for Privacy and Terms

Decision: **`/privacy` and `/terms` MUST render the frozen `docs/compliance/legal/privacy-draft.md` §1–§14 and `docs/compliance/legal/terms-draft.md` §1–§16 verbatim** with the §0 Document-control block excluded. The current implementation (`apps/web/src/pages/Privacy.tsx`, `apps/web/src/pages/Terms.tsx`) is a 14-section / 13-section in-house rewrite that omits the binding §4 (AI disclosure + license fail-closed), §6 (retention table), §7 (OpenAI image-vs-text moderation + `blocked_at_output` + no `low_confidence`), §8 (§2258A apparent-CSAM branch) of Privacy; and §3 (four-confirmation list), §4 (commercial-launch fail-closed), §7 (image-vs-text moderation + `blocked_at_output`), §8.4 (open-source and model notices), §10 (prohibited uses), §11–§16 (disclaimers, limitation of liability, indemnification, governing law, changes, contact) of Terms.

Why verbatim rather than the Owner + counsel approved-simplification table alternative:

- The Owner override scope (per `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`) is internal authoring pipeline only and explicitly does NOT authorize 苏笔 + 苏盾 + Owner to ship a simplified legal draft into a user-facing release surface without a dated Owner decision.
- A simplification table reduces the contract-to-implementation drift in the wrong direction (drops binding clauses), while verbatim render makes every binding clause visible (raises disclosure; lowers risk).
- Verbatim render is what `site-copy-freeze.md` §4.3 / §4.4 already commits to: "Body sections are the `## 1. Who we are` through `## 14. Contact` sections of `docs/compliance/legal/privacy-draft.md`. They are imported verbatim; Copy Freeze does not rewrite legal text."
- Per `compliance-contract.md` §11.4, the user-facing copy is contractually required to mirror the contract row for row; the current implementation breaches that clause.

Alternative path (not chosen): Owner + counsel could freeze a per-clause simplification table in `legal/privacy-draft.md` and `legal/terms-draft.md` saying "this clause is disclosure-portal-internal only, not user-facing", and reduce the drafts to match the implementation. This requires Owner + counsel signoff and a 苏盾 contract amendment. NOT taken in this iteration.

### 3.2 `/refund` — verbatim render the typed freeze (R3 correction)

`/refund` is rendered today as a 7-section simplification in `apps/web/src/pages/Refund.tsx`. R2 wrote that `/refund` was not a re-write target and that the JSON freeze only bound the legal-draft content "for future re-opens". R3 retracts that decision: the R2 contract was under-binding — the visible page text in `Refund.tsx` paraphrases the legal-draft content, and the Compliance-approved JSON freeze (`docs/copy/legal-public-content-freeze.json`) already contains the complete public body of Refund §1–§12 (13 sections including §2.1; §0 excluded) with the `effective_date_placeholder` (`pending-Owner-Release-Gate`) bound per draft. R3 requires that `/refund` be re-implemented the same way `/privacy` and `/terms` are re-implemented: render the typed `LEGAL_FREEZE.drafts.refund.sections` verbatim, render the per-draft `effective_date_placeholder` visibly in the page footer, do not invent any `{...}` token, and source the visible body from the typed freeze (not from scraping Markdown at runtime).

Decision: **`/refund` MUST render the verbatim text of `docs/compliance/legal/refund-draft.md` §1–§12 (including §2.1; §0 excluded) — sourced from the typed `LEGAL_FREEZE.drafts.refund.sections`, NOT from scraping Markdown at runtime.** The visible page text in `Refund.tsx` MUST be replaced by the typed freeze; the existing 7-section simplification is RETIRED. The visible /refund after the R3 implementation matches the Refund freeze row-for-row (paragraph count, list count, table count, block order).

Why the R3 reversal of the R2 "keep current" decision:

- The R2 "keep current" decision is RETIRED in R3; it left `Refund.tsx` as a paraphrase that drifts from the Compliance-approved `refund-draft.md`. This is the same kind of contract-to-implementation drift that 09C-01 (Privacy) and 09C-02 (Terms) flagged — there is no Compliance justification for treating `/refund` differently from `/privacy` and `/terms` once the same JSON freeze binds all three.
- The R2 "future re-open" qualifier was a planning escape hatch, not a binding decision. R3 closes the escape hatch by binding `/refund` to the same verbatim path as Privacy / Terms in this implementation.
- `C-RISK-09C-03` (Pricing depends on `DONE_ACCEPTED_PRIVATE` not Owner-accepted paid-live) is unaffected: the Refund freeze uses `generation_succeeded` / "Failed, timed-out, and rejected jobs are never charged." / "Refunds go to the original payment method by default, in the original currency." cadence, none of which depends on a specific monthly price ($4.99 / $9.99 / $19.99) that lives in `monthly-subscription-pricing-proposal.md`. The verbatim render keeps the existing pricing posture unchanged.
- The Refund DRAFT (`docs/compliance/legal/refund-draft.md` §1–§12 including §2.1) is fully covered by the JSON freeze (§5.1 of this contract, §11.3 acceptance). The freeze binds the legal-draft content for THIS implementation; no rebuild is needed; the verbatim-render path picks it up.

There is no "future re-open" deferral. If a future 苏盾 cycle revises the Refund draft, the typed freeze is regenerated by `build_legal_public_freeze.py`, `assertLegalFreezeTrusted` is re-asserted, and the frontend re-reads the typed freeze.

### 3.3 Context-aware claims/vendor-name policy (R3 source/surface scoped)

Source: `apps/web/src/lib/copy-guards.ts` (current) + `docs/compliance/claims-and-forbidden-language.md` §1 + §2 + §2.1.

**Marketing / product surface ban stays absolute.** On `/`, `/pricing`, `/about`, `/contact`, `/faq`, the home/result/upload tool, OG/Twitter, llms.txt, and JSON-LD `Organization.description` / `SoftwareApplication.description`:

- `CodeFormer`, `sczhou/CodeFormer`, `fal-ai/codeformer`, `OpenAI`, `omni-moderation-latest`, `ChatGPT` — NEVER appear in user-facing copy. The canonical substitution is `third-party model` (for the restoration model) and `content safety` / `safety review` (for the moderation step). This is the existing `claims-and-forbidden-language.md` §1 + §6 + the freeze's §10 third-party wording rule. No change.

**Legal surfaces — `/privacy`, `/terms`, `/refund`, `/contact` (legal footer), and any future cookie page — MAY name a processor/provider/model only because the visible body is the typed `LEGAL_FREEZE` JSON freeze, hash-pinned at the file-bytes level.** This is the R3 source/surface scoped split. Concretely:

- `legal/privacy-draft.md` §4 says: "The default execution candidate is `fal-ai/codeformer` running on `fal.ai`." This sentence is a legally-required disclosure of the upstream model and host. Rendered verbatim from the typed freeze.
- `legal/privacy-draft.md` §4 says: "The upstream `sczhou/CodeFormer` repository license states `non-commercial use only; commercial use requires contacting contributors`." Rendered verbatim.
- `legal/privacy-draft.md` §7 says: "the Service routes it through `OpenAI omni-moderation-latest`" + the image-vs-text category table + the post-inference output re-check. Rendered verbatim.
- `legal/privacy-draft.md` §8 names `18 U.S.C. §2258A` and `18 U.S.C. §2258B`. Rendered verbatim.
- `legal/terms-draft.md` §4 names `sczhou/CodeFormer`, `fal.ai`, and the `non-commercial use only` LICENSE statement. Rendered verbatim.
- `legal/terms-draft.md` §8.4 names `fal-ai/codeformer`, `OpenAI omni-moderation-latest`, and Cloudflare. Rendered verbatim.
- `legal/refund-draft.md` §5 names `OpenAI omni-moderation-latest` and `fal-ai/imageutils/nsfw` as the moderation signal chain. Rendered verbatim.

**Implementation rules for the R3 source/surface scoped split (R3 binding):**

1. The runtime scanner in `apps/web/src/lib/copy-guards.ts` keeps the existing single list `BANNED_PHRASES` (47 phrases; applied to marketing / product copy). No new list, no new helper, no naive legal-page substring scanner is added. The previous R2 `BANNED_PHRASES_LEGAL` list and `findBannedPhrasesLegal()` `includes()` helper are RETIRED — they are a naive substring scan that cannot honour negation context and cannot prove legal-text fidelity to the typed freeze.
2. Marketing / product surfaces are scanned at the marketing call sites (`/`, `/pricing`, `/about`, `/contact`, `/faq`, `/result`, OG/Twitter, llms.txt, JSON-LD `description` / `name`) using the existing `findBannedPhrases(text)` against `BANNED_PHRASES`. Behaviour is unchanged from Stage 05 + Stage 08A. Negation-aware context for `no / not / without / is not / must NOT / best-effort / designed to prioritize` is the existing pattern from `claims-and-forbidden-language.md` §6 + §9.
3. Legal surfaces (`/privacy`, `/terms`, `/refund`, `/contact` legal footer, future cookie page) DO NOT call `findBannedPhrases` at all. The visible body is sourced from the typed `LEGAL_FREEZE` JSON freeze (Path A or Path B in §5.2), and the legal-integrity gate is the app-local `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` whole-artifact trust check (see §5.2 + §6.2). The check is: `actualWholeJsonSha256` MUST equal the pinned whole-JSON SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`; otherwise the runtime throws `LegalFreezeTrustError` and the build / page render fails closed.
5. The existing `BANNED_PHRASES` list keeps the `weekly / monthly / recurring refresh` ban (binding-correction 05-R1, Owner 2026-08-21). The marketing call sites continue to enforce it; the legal call sites do not need it because the typed freeze is whole-artifact-trust-pinned and the marketing scanner never touches legal surfaces.

**Why R3 deletes the R2 `BANNED_PHRASES_LEGAL` substring list:**

- A naive `lower.includes(phrase)` scan cannot distinguish "100% accurate" (forbidden everywhere) from "We do NOT collect your data" (negated legal disclosure). It cannot honour negation context. It cannot prove legal-text fidelity to the Compliance-approved freeze. It is the wrong tool for the job.
- The right tool is whole-artifact trust: the typed freeze is byte-for-byte derived from the Compliance-approved JSON freeze by `build_legal_public_freeze.py`; the typed freeze is pinned at the whole-JSON SHA-256 level (`6bf105bb...ee0`); the typed freeze has been independently verified by two validators (`validate_legal_public_freeze.py` and `validate_legal_full_block.py`) including provider/model pairing and stale-language checks. If the typed freeze matches its pin, the legal surface is trustworthy as a whole; no per-phrase substring scan is needed.

**Why R3 does NOT edit `docs/compliance/claims-and-forbidden-language.md` §2.1:**

- §2.1 already contains the accepted legal-vs-marketing policy from R4: the legal surface MAY use exact provider / model identifiers paired with limitation / pending-status text; the marketing surface MAY NOT. R3 implements that policy at the runtime layer as a source/surface scoped split rather than as a second substring list.
- Per task requirement, no edit to the Compliance authority (`claims-and-forbidden-language.md`) is required or authorized in this R3 iteration.

### 3.4 Discrepancy resolution precedence (R3 — no naive legal substring list)

R3 does NOT add a second substring list (`BANNED_PHRASES_LEGAL`) nor a parallel `findBannedPhrasesLegal()` helper. Legal surfaces are governed by whole-artifact trust (§5.2 + §6.2) rather than per-phrase scanning. If a legal-draft string contains a phrase that would be flagged by the marketing `BANNED_PHRASES` list (e.g. if a future draft added `instant` somewhere by mistake), the discrepancy is resolved at the source level: the Compliance-approved draft is reviewed by 苏盾, the typed freeze is regenerated by `build_legal_public_freeze.py`, and `assertLegalFreezeTrusted` is re-asserted against the new whole-JSON SHA-256. The runtime legal renderer never applies the marketing `BANNED_PHRASES` list, because legal surfaces never reach a marketing call site.

If a marketing page renders a string that hits `BANNED_PHRASES`, the existing `assertUserCopySafe` throws and the page fails the SSR build. That is unchanged.

(R3 supersedes R2 §3.4 / §3.5. The R2 §3.4 conditional-table rows for `OpenAI`-named / `CodeFormer`-named remain a useful Compliance-authority reference but do NOT need a new code mirror in `apps/web/src/lib/copy-guards.ts`. The R3 implementation enforces the same policy via source/surface scoping and whole-artifact trust.)

### 3.5 No `claims-and-forbidden-language.md` §2 amendment required

The Compliance authority (`docs/compliance/claims-and-forbidden-language.md` §2.1, accepted in R4) already states the source/surface scoped split: the legal surface MAY use exact provider / model identifiers paired with limitation / pending-status text; the marketing surface MAY NOT. R3 implements that policy at the runtime layer (typed freeze + whole-artifact trust for legal; `BANNED_PHRASES` for marketing) and does NOT edit the Compliance authority. If a future 苏笔 / 苏盾 cycle needs to amend §2, that is a separate 苏盾-owned task; not in scope here.

## 4. Frozen SEO copy repairs — exact edits

These four edits are byte-level, single-source-of-truth, and gate-free. Each is verified by independent recheck (09B-R2 or this contract's acceptance script).

### 4.1 `SEO-RISK-09B-R1-02` — FAQ Q2 visible + JSON-LD drift

**File**: `apps/web/src/lib/page-meta.ts`

**Line 77** (the Q2 `acceptedAnswer.text` template literal):

- Current (drift): `` `${BRAND} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not an evidence-grade image.` ``
- Frozen (per `site-copy-freeze.md` §4.1 Block 10 Q2 / line 277 verbatim): `` `${BRAND} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image.` ``

Single token replacement: `not an evidence-grade image.` → `not a forensic image.`

**Why this single source suffices for both `/` visible FAQ body and JSON-LD**: `Home.tsx:248-256` and `Faq.tsx:29-34` render `q.acceptedAnswer.text` from `FAQ_HOME` exported from `page-meta.ts`. There is no separate visible-copy source. The single edit brings visible + schema back to verbatim parity with the freeze.

### 4.2 `SEO-RISK-09B-R1-03` — `/about` meta description drift

**File**: `apps/web/src/lib/page-meta.ts`

**Line 388** (`aboutMeta().description`):

- Current (drift): `` `What ${BRAND} is, what it does, and what it is not. Designed to prioritize identity preservation for old family photos. Best-effort restoration, not evidence-grade, ID-grade, or legal.` ``
- Frozen (per `site-copy-freeze.md` §4.7 / line 1017 verbatim): `` `What ${BRAND} is, what it does, and what it is not. Designed to prioritize identity preservation for old family photos. Best-effort restoration, not forensic, ID, or legal.` ``

Single token replacement: `not evidence-grade, ID-grade, or legal.` → `not forensic, ID, or legal.`

This is the only source for `<meta name="description">`, `og:description`, `twitter:description` on `/about` (all read from `meta.description`). One edit fixes all three tags.

### 4.3 `SEO-RISK-09B-R1-04` — `/pricing` "What's not in scope" visible bullets

**File**: `apps/web/src/pages/Pricing.tsx`

**Line 111** (`block-notinscope` first `<li>`):

- Current (drift): `<li>The Service is best-effort restoration, not a forensic-grade, ID-grade, legal, or immigration tool</li>`
- Frozen (per `site-copy-freeze.md` §4.5 / line 558 verbatim): `<li>The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool</li>`

**Line 112** (`block-notinscope` second `<li>`):

- Current (drift): `<li>No unconstrained plan; the largest tier is Family at 800 credits per month</li>`
- Frozen (per `site-copy-freeze.md` §4.5 / line 560 verbatim): `<li>No "unlimited" plan; the largest tier is Family at 800 credits per month</li>`

Two token replacements. Visible body only; no JSON-LD or FAQ impact. GEO/AEO-visible because the bullets sit in the H2 "What's not in scope" block.

### 4.4 `SEO-RISK-09B-R1-01` — preview server ops-resources

**File**: `apps/web/scripts/preview.mjs`

**Lines 56–67** (the static-files branch):

- Current: branch handles only `/build/`, `/assets/`, `/client.js`. Every other path falls through to SSR, which returns the `noindex,noarchive` 404 HTML shell with `Content-Type: text/html`.
- Frozen (per `seo-ia-strategy.md` §6.6 + `site-copy-freeze.md` §4.14 + `prd-v7.md` AC-P0-OPS-RESOURCES-200): branch also handles `/sitemap.xml`, `/robots.txt`, `/llms.txt`, each with the correct MIME (`application/xml`, `text/plain`, `text/plain`).

**Implementation rules**:

1. Extend the branch predicate from `/^\/build\/|\/assets\/|\/client\.js$/` to also include `req.url === '/sitemap.xml' || req.url === '/robots.txt' || req.url === '/llms.txt'`.
2. Add a small MIME map:

```js
const STATIC_FILE_MIME = {
  '/sitemap.xml': 'application/xml; charset=utf-8',
  '/robots.txt': 'text/plain; charset=utf-8',
  '/llms.txt': 'text/plain; charset=utf-8'
};
```

3. Read the file from `apps/web/public/{basename}` (path resolution same as `/build/`, `/assets/`).
4. Send HTTP 200 with the correct `Content-Type` and `Cache-Control: public, max-age=300` (5 min) — these files change rarely and are not user-content.
5. On `fs.readFile` error (e.g. file missing), fall through to SSR rather than returning a 404 — defensive against future drift.

This is the only `preview.mjs` change in this contract. `entry-server.tsx` is unchanged.

### 4.5 Other SEO items explicitly NOT edited

- `SEO-RISK-09B-R1-05` (duplicate JSON-LD via `<head>` + `<Layout>` emission) — noted in 09B-R1 §3.3 / §10; per the task body, do-not-reopen. Not in this contract.
- `SEO-RISK-09B-R1-06` (og:image asset set) — `apps/web/public/og/` does not exist; asset creation is a 苏设计 + frontend task; not in this contract.
- `SEO-RISK-09B-R1-07` (HTTP 404 for forbidden routes) — P2 today; not in this contract.
- Owner placeholder preservation: confirmed unchanged; no token in this contract substitutes a placeholder.

## 5. Legal-text verbatim render — exact file-by-file + JSON freeze handoff

This is the implementation spine for the two 09C P0 items (`C-RISK-09C-01`, `C-RISK-09C-02`) AND for the R2 machine-checkable public-content freeze.

### 5.1 Machine-checkable public-content freeze (R2 binding)

**Files**:

- `docs/copy/scripts/build_legal_public_freeze.py` (builder; deterministic; this contract requires it to be runnable and idempotent).
- `docs/copy/legal-public-content-freeze.json` (output; this contract requires it to be the binding public-render contract).
- `docs/copy/scripts/validate_legal_public_freeze.py` (independent targeted validator with mutation harness M1/M2/M3).
- `docs/copy/scripts/validate_legal_full_block.py` (independent PRIMARY full-block validator with mutation harness M4; uses its own Markdown parser — does NOT import the builder parser for its primary check).

**Builder behavior**:

- Inputs: `docs/compliance/legal/privacy-draft.md`, `docs/compliance/legal/terms-draft.md`, `docs/compliance/legal/refund-draft.md`. The drafts are the binding authorities; this builder does NOT modify them.
- Output: `docs/copy/legal-public-content-freeze.json` containing, in order, every public heading, paragraph, unordered/ordered list item, table (header + every row), blockquote, fenced code block, and inline code / Owner placeholder token from the three drafts, with `§0` (Document control) excluded.
- Per-draft fields: `source_path` (relative), `source_sha256` (live disk hash), `source_byte_count` (input-derived stable metadata), `sections` (ordered), `effective_date_placeholder` (string, extracted from §0 `Effective date: \`...\`` line — REQUIRED so the public body still carries the visible effective-date marker per Compliance Contract §8.0 rule 7 last sentence even though §0 itself is excluded).
- Top-level fields: `schema_version` (int ≥ 1; current = 1), `builder_identity` (static literal `build_legal_public_freeze.py v1 deterministic` — replaces the prior `generated_at_utc=now()`), `note` (informational), `drafts` (per-draft dict), `owner_placeholders_in_public_body` (sorted list of every `{...}` token in any draft public body), `effective_date_placeholders` (dict of `{key: placeholder_string}` for the three drafts), `inputs_combined_sha256` (sha256 of the three draft bytes concatenated in fixed order privacy + terms + refund).
- Determinism guarantee (R2 binding): two consecutive builds on unchanged sources produce byte-identical JSON and identical SHA-256. No wall-clock, no process-id, no `PYTHONHASHSEED`-dependent ordering. Verified by three builds with `PYTHONHASHSEED` ∈ {default, 0, 12345} all producing SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` (see `docs/copy/stage-09d-r2-evidence.md`).
- Schema rule: paragraphs are semantic-faithful strings; lists/tables are row-for-row; heading text/hierarchy exact; backtick/code tokens preserved as code; Owner placeholders literal; provider/model identifiers allowed only where the source draft places them. No truncation. The JSON is the complete structured representation of all 51 public sections (Privacy 18, Terms 20, Refund 13) and 107 public blocks (Privacy 42, Terms 40, Refund 25).

**Targeted validator behavior** (`docs/copy/scripts/validate_legal_public_freeze.py`):

- Independently reads the three Markdown authorities and the JSON freeze, excludes §0 in both, canonicalizes both into the same structural model.
- Asserts: schema_version ≥ 1; source_path + source_sha256 matches disk on every draft; §0 excluded from every draft; per-draft `effective_date_placeholder` is a non-empty string containing `pending-Owner-Release-Gate` (the locked token from the current drafts); every public heading present in order with same level and title; every table row-for-row; every list (ordered vs unordered) with same item count and items present; every backtick / inline code token present; every Owner placeholder present; provider/model legal identifiers (`OpenAI omni-moderation-latest`, `fal-ai/codeformer`, `sczhou/CodeFormer`, `Cloudflare`) present in the legal freeze AND absent from `site-copy-freeze.md` Block 1..10 marketing surface; no stale charge / recurring-free phrases; `generation_succeeded` and one-time-trial cadence present in Terms §5 and Refund §1 / §2 / §2.1; Terms §5 cites the pricing Gate (`monthly-subscription-pricing-gate-2026-08-22`) and carries the private-only acceptance boundary + the three release prerequisites (`Owner dated signoff`, `Compliance release freeze`, `BA1 real billing calibration`) + `No checkout flow … is authorized` posture + payment/provider `disabled`; document-control internal-metadata keywords (`Last updated:`, `Owner of record:`, `Authoritative upstream:`, `Companion documents:`, `Mirror sources:`) absent from the public body of every draft.
- Mutation harness:
  - **M1** — Inject §0 internal metadata (`Last updated:`, `Owner of record:`, `Mirror sources:`) into Privacy §1 first paragraph and re-parse. Assert: the doc-control-keyword check flips to FAIL.
  - **M2** — Inject `succeeded → downloaded` into Refund §1 first paragraph. Assert: the stale-phrase check flips to FAIL.
  - **M3** — Drop the first body row of Privacy §6 retention table. Assert: the table check flips to FAIL.
- Exit codes: 0 = all checks PASS; 1 = one or more checks FAIL; 2 = unable to run (missing input file).

**Primary full-block validator behavior** (`docs/copy/scripts/validate_legal_full_block.py`):

- Re-implements the Markdown parser independently in this file (`parse_public_blocks` function). Does NOT import `build_legal_public_freeze._parse_draft` for the primary check; only the M4 sanity invariant cross-check uses the builder parser, and the script fails M4 if the two parsers disagree on the same mutated bytes.
- For each draft (Privacy / Terms / Refund), slices the live Markdown to the public body (drops §0), parses it into the same block model the freeze JSON uses, and compares the complete ordered structure block-by-block against the JSON:
  - Every heading (level, number, title).
  - Every paragraph (text exact, after the canonical whitespace rule).
  - Every blockquote (text exact, after the canonical whitespace rule).
  - Every fenced-code block (text exact, after the canonical whitespace rule).
  - Every ordered / unordered list (ordered flag + every item text, after the canonical whitespace rule).
  - Every table (header + every row + every cell, after the canonical whitespace rule).
  - Block order (every section's blocks in the same order).
- Canonical whitespace rule (R2 binding): collapse any run of `[ \t\u00A0]` to a single ASCII space, then strip leading and trailing whitespace on each text. The JSON must be byte-comparable to the live Markdown after this canonicalization.
- Mutation harness:
  - **M4** — Alter an ordinary paragraph in Refund §8 (anchor: "Refunds go to the original payment method by default, in the original currency." → "Refunds do NOT go to the original payment method by default, in the original currency.") — the paragraph contains no table/list/fenced-code/inline-code/Owner-placeholder. The primary full-block check (live-vs-on-disk-freeze) MUST flip to FAIL. The script additionally fails M4 if the INDEPENDENT parser and the BUILDER parser disagree on the same mutated bytes (parser-divergence detector).
- Exit codes: 0 = all checks PASS; 1 = one or more checks FAIL; 2 = unable to run (missing input file).

**Mutation-harness pathlib detail (R2 binding)**: the validator's `_parse_draft` calls happen against tmp files under `/tmp/legal-freeze-m{1,2,3,4}-...`. The builder's `_parse_draft` accepts an explicit `source_path_str` kwarg that overrides `str(path.relative_to(ROOT))` so the recorded `source_path` in the mutated freeze stays at the canonical repo path (`docs/compliance/legal/privacy-draft.md` etc.) even when the parsed bytes live in a tmp dir. The hash check uses the tmp bytes (so mutated bytes hash differently from disk and the `source_sha256` drift is detectable downstream). This avoids the prior `ValueError: ... is not in the subpath of ...` crash and keeps the mutation harness isolated.

### 5.2 `apps/web/src/lib/legal-text.tsx` — typed import of the JSON freeze

The runtime renderer consumes a generated typed copy of `docs/copy/legal-public-content-freeze.json`. Two acceptable implementation paths:

- **Path A (typed import)**: Frontend build step (`apps/web/scripts/build.mjs` or equivalent) imports the JSON at build time and emits a typed object literal `import type { LegalFreeze } from "./legal-freeze.generated"` plus a runtime constant `LEGAL_FREEZE = <frozen JSON>`. The generated file is checked in; the binding constant `LEGAL_FREEZE_SOURCE_HASH` MUST equal the SHA-256 of the entire `docs/copy/legal-public-content-freeze.json` bytes — the canonical whole-JSON identity `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`. The build fails closed if the live JSON file-bytes hash drifts from the pinned hash.
- **Path B (deterministic app-local artifact)**: Frontend writes a per-page object literal (`PRIVACY_SECTIONS`, `TERMS_SECTIONS`, `REFUND_SECTIONS`) generated from the JSON by an offline script. The runtime renderer imports these constants. The offline script computes the whole-JSON SHA-256 from the live `docs/copy/legal-public-content-freeze.json` bytes and pins it in `LEGAL_FREEZE_SOURCE_HASH`. The build fails closed if the live JSON file-bytes hash drifts from the pinned hash.

Either path is acceptable. Both paths MUST:

1. NOT scrape Markdown at runtime. The Markdown is the binding authority; the JSON freeze is the public-render contract; the typed copy / app-local artifact is what the runtime consumes.
2. Pin `LEGAL_FREEZE_SOURCE_HASH` to the SHA-256 of the entire `docs/copy/legal-public-content-freeze.json` bytes (`6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`). Verify the pin on every release build. If the live JSON file-bytes hash drifts from the pinned hash, the build fails closed (no silent regeneration, no in-place drift). Per-draft `source_sha256` and `inputs_combined_sha256` are validation metadata only; the app does NOT pin to them. There is no top-level `source_sha256` field on the JSON; the only stable whole-artifact identity is the file-bytes SHA-256.
3. Render every section in order with the section title as H2/H3, every paragraph as `<p>`, every list as `<ul>` / `<ol>` with each item as `<li>`, every table as `<table>` with header + rows, every blockquote as `<blockquote>`, every fenced code block as `<pre><code>`, every inline code / Owner placeholder token as `<code>` (preserving the `{...}` literal).
4. Render the per-draft `effective_date_placeholder` in a footer / header element so the user-facing page still carries the visible effective-date marker per Compliance Contract §8.0 rule 7 last sentence (e.g. `Effective: pending-Owner-Release-Gate`).
5. Call `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` at module init for each rendered legal page. `assertLegalFreezeTrusted` is the binding app-local whole-artifact trust check. It throws `LegalFreezeTrustError` if `actualWholeJsonSha256 !== expectedWholeJsonSha256`. `expectedWholeJsonSha256` is the pinned `LEGAL_FREEZE_SOURCE_HASH` value `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`. The check is run at build time (for typed-import paths) and at module init (for both paths); build fails closed and runtime throws on any drift.

Reference implementation of `assertLegalFreezeTrusted` (downstream frontend may inline-equivalent — this is illustrative, not a normative patch):

```ts
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const LEGAL_FREEZE_SOURCE_HASH =
  '6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0';

export class LegalFreezeTrustError extends Error {
  constructor(actual: string, expected: string) {
    super(
      `Legal-freeze whole-JSON SHA-256 mismatch: actual=${actual} expected=${expected}. ` +
        'The typed freeze drifted from the Compliance-approved JSON freeze. ' +
        'Re-run build_legal_public_freeze.py and re-pin LEGAL_FREEZE_SOURCE_HASH, ' +
        'or revert the on-disk docs/copy/legal-public-content-freeze.json.'
    );
    this.name = 'LegalFreezeTrustError';
  }
}

export function assertLegalFreezeTrusted(
  actualWholeJsonSha256: string,
  expectedWholeJsonSha256: string = LEGAL_FREEZE_SOURCE_HASH
): void {
  if (actualWholeJsonSha256 !== expectedWholeJsonSha256) {
    throw new LegalFreezeTrustError(actualWholeJsonSha256, expectedWholeJsonSha256);
  }
}

// Helper for Path A: hash the on-disk JSON at build time / module init.
export function hashLegalFreezeJson(path: string = 'docs/copy/legal-public-content-freeze.json'): string {
  const bytes = readFileSync(path);
  return createHash('sha256').update(bytes).digest('hex');
}
```

The frontend build wires this as follows (Path A example):

```ts
import { hashLegalFreezeJson, assertLegalFreezeTrusted, LEGAL_FREEZE_SOURCE_HASH } from '@/lib/legal-text';
assertLegalFreezeTrusted(hashLegalFreezeJson(), LEGAL_FREEZE_SOURCE_HASH); // throws on drift
```

R3 binding: the `LEGAL_FREEZE_SOURCE_HASH` value above is the authoritative pin. No "first 16 bytes" truncation. No per-draft `source_sha256` pin. No top-level `source_sha256` field (the JSON does not have one).

### 5.3 `apps/web/src/pages/Privacy.tsx` — render the typed freeze

Replace the existing in-file `SECTIONS` array with a thin wrapper over the typed `LEGAL_FREEZE.drafts.privacy.sections`:

- Remove the local `SECTIONS` constant.
- Import `LEGAL_FREEZE` from `@/lib/legal-freeze.generated` (Path A) or the local per-page constants (Path B).
- Map over the imported array in JSX; the existing `<LegalText text={p} />` renderer continues to handle `{placeholder}` and `/path` styling.
- Keep the page hero, H1, safe-hat, and TOC `<aside>` exactly as-is.
- Render the per-draft `effective_date_placeholder` in the page footer (e.g. `<footer>Effective: <code>{LEGAL_FREEZE.drafts.privacy.effective_date_placeholder}</code></footer>`).
- Keep `placeholderBrand()` for the `${BRAND}` token in safe-hat.
- Call `assertLegalFreezeTrusted(hashLegalFreezeJson(), LEGAL_FREEZE_SOURCE_HASH)` at module init. If the check throws during build, the build fails (fail-closed at the whole-artifact-trust level). No per-phrase substring scan.

### 5.4 `apps/web/src/pages/Terms.tsx` — render the typed freeze

Same shape as 5.3 for `TERMS_VERBATIM_SECTIONS` (from `LEGAL_FREEZE.drafts.terms.sections`). Same `assertLegalFreezeTrusted` call at module init.

### 5.5 `apps/web/src/pages/Refund.tsx` — render the typed freeze (R3 correction)

R3 RETIRES the R2 "Refund keeps current 7-section simplification" decision. `Refund.tsx` MUST be re-implemented the same way as `Privacy.tsx` and `Terms.tsx`:

- Remove the local 7-section simplification in `Refund.tsx`.
- Import `LEGAL_FREEZE.drafts.refund.sections` (Path A) or the local `REFUND_SECTIONS` constant (Path B).
- Map over the imported array in JSX; the existing `<LegalText text={p} />` renderer continues to handle `{placeholder}` and `/path` styling.
- Keep the page hero, H1, safe-hat, and TOC `<aside>` exactly as-is.
- Render the per-draft `effective_date_placeholder` in the page footer (e.g. `<footer>Effective: <code>{LEGAL_FREEZE.drafts.refund.effective_date_placeholder}</code></footer>`).
- Call `assertLegalFreezeTrusted(hashLegalFreezeJson(), LEGAL_FREEZE_SOURCE_HASH)` at module init. Same fail-closed behaviour as Privacy / Terms.

The visible /refund after R3 matches the Refund freeze row-for-row (13 sections §1–§12 including §2.1; 25 public blocks; per-draft `effective_date_placeholder` rendered visibly; §0 excluded).

### 5.6 `apps/web/src/pages/Contact.tsx` — keep as-is

The Contact page does not currently render legal-draft text. No edit needed for this iteration.

### 5.7 Existing `LegalText` component

The existing `apps/web/src/lib/legal-text.tsx` `LegalText` component (lines 40–86) is preserved. It continues to render `{placeholder}` and `/path` tokens as `<code>` elements. The new typed freeze constants are passed through this same renderer.

## 6. Claims scanning / whole-artifact trust — exact behavior (R3)

R3 RETIRES the R2 §6.2 / §6.4 / §6.5 `--scope legal` path: there is no second substring list, no second helper, no second scan path. The legal surface is governed by whole-artifact trust (§5.2 + §6.2). Marketing keeps its single scanner.

### 6.1 Existing marketing scan (`apps/web/banned_claim_scan.py`)

- Continues to scan every visible string on `/`, `/pricing`, `/about`, `/contact`, `/faq`, `/result`, OG/Twitter meta, llms.txt, JSON-LD `description` / `name`.
- Continues to apply `BANNED_PHRASES` list (existing 47 phrases).
- Continues to require `hard-banned = 0` for `SSR_DONE_PRIVATE` to flip green.
- Continues to allow `negated` informational hits (the negation-aware context for `no / not / without / is not / must NOT / best-effort / designed to prioritize`).
- Does NOT scan `/privacy`, `/terms`, `/refund`, or `/contact` legal footer body. Those are governed by §6.2.

### 6.2 Legal-freeze whole-artifact trust gate (`assertLegalFreezeTrusted`)

- The legal-surface integrity gate is the app-local `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` call defined in §5.2. `expectedWholeJsonSha256` is the pinned `LEGAL_FREEZE_SOURCE_HASH` value `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`.
- The check is invoked at module init of `Privacy.tsx`, `Terms.tsx`, `Refund.tsx`, and any future cookie page. `actualWholeJsonSha256` is computed by `hashLegalFreezeJson()` over the entire on-disk `docs/copy/legal-public-content-freeze.json` bytes. If the values differ, `LegalFreezeTrustError` is thrown and the build / page render fails closed.
- The marketing `BANNED_PHRASES` list is NEVER applied to legal surfaces. The naive `BANNED_PHRASES_LEGAL` substring list is RETIRED — see §3.3 / §3.4.

### 6.3 Build-time integration

- `assertLegalFreezeTrusted` runs as a build-step before SSR (`apps/web/scripts/build.mjs` or equivalent). A throw / non-zero exit fails the build.
- The marketing scan (`apps/web/banned_claim_scan.py` marketing scope, existing) continues to run as a build-step.
- Both checks must pass for `Stage 09 private build` to be `READY`.
- The independent `docs/copy/scripts/validate_legal_public_freeze.py` AND `docs/copy/scripts/validate_legal_full_block.py` also run as build-steps; non-zero exit fails the build. These two validators are the build-time content-fidelity gates; the app-local `assertLegalFreezeTrusted` is the runtime whole-artifact-trust gate.

### 6.4 CI smoke test (apps/web/tests/legal-verbatim.test.tsx — new)

- For each entry in `LEGAL_FREEZE.drafts.privacy.sections`: assert the rendered HTML contains the section title and at least one body paragraph from the typed freeze.
- For each entry in `LEGAL_FREEZE.drafts.terms.sections`: same.
- For each entry in `LEGAL_FREEZE.drafts.refund.sections`: same (R3 correction — Refund IS rendered verbatim in this iteration, so this assertion runs against the live `/refund` page).
- For each placeholder token in each entry: assert the rendered HTML contains the literal `{...}` token.
- For each provider/model name that the §3.3 policy says is allowed (fal-ai/codeformer, sczhou/CodeFormer, OpenAI, omni-moderation-latest): assert the rendered HTML contains the identifier exactly as the draft writes it (only on `/privacy`, `/terms`, `/refund` — never on `/`, `/pricing`, `/about`, `/contact`, `/faq`, `/result`, OG/Twitter, llms.txt, JSON-LD `description` / `name`).

### 6.5 Legal-vs-marketing split — required tests (R3 binding)

Per task requirement: the legal-vs-marketing scanner split is bound by `claims-and-forbidden-language.md` §2.1 (accepted in R4) and must NOT be a naive substring list that rejects legally-required negated phrases. Required tests:

- **`docs/copy/scripts/validate_legal_public_freeze.py`** — implements the source/surface scoped split: the validator's `check_provider_model_legal_pairing` asserts the four identifiers ARE present in the legal freeze AND absent from `site-copy-freeze.md` Block 1..10. This is the source-scope aware split at the validator level.
- **`assertLegalFreezeTrusted` whole-artifact-trust gate** — when invoked at module init with the live on-disk `docs/copy/legal-public-content-freeze.json` bytes, MUST pass (`hashLegalFreezeJson() === LEGAL_FREEZE_SOURCE_HASH`). When invoked with a mutated JSON (e.g. flip a single byte), MUST throw `LegalFreezeTrustError`. The thrown error MUST contain both the actual and the expected hashes.
- **`apps/web/banned_claim_scan.py` (marketing)** — when run against `LEGAL_FREEZE.drafts.privacy.sections` paragraphs, MUST return the provider/model identifier hits (proves the marketing scan correctly rejects them — they are NOT legal-surface calls). The same scan, when run against `/privacy`, `/terms`, `/refund` visible body, MUST return hits for any `BANNED_PHRASES` phrase present in the freeze (proves the marketing scanner must NOT be wired to legal surfaces in production).
- **Negated-disclosure regression test** — `legal/privacy-draft.md` §3 sentence "We do NOT sell your personal data" MUST NOT trigger a `sell your personal data` ban when scanned by `assertUserCopySafe` (because `assertUserCopySafe` is the negation-aware marketing helper and the negated cue `do NOT` is honoured). The same sentence MUST appear verbatim in the rendered `/privacy` HTML (because the marketing scanner never reaches `/privacy`).
- **Whole-JSON hash drift test** — call `hashLegalFreezeJson('docs/copy/legal-public-content-freeze.json.tampered')` (a tmp copy with one byte flipped) and assert `assertLegalFreezeTrusted(...)` throws `LegalFreezeTrustError`. Test asserts the thrown error includes both hashes and the human-readable drift message.
- **Existing marketing scan contract** — `apps/web/banned_claim_scan.py` keeps the negation-aware context for `no / not / without / is not / must NOT / best-effort / designed to prioritize`; this is unchanged from Stage 05 and is the established pattern from `claims-and-forbidden-language.md` §6 + §9.

## 7. Tests — exact suite changes

### 7.1 Existing tests (kept as-is, must continue to pass)

- `apps/web/tests/UploadTool.test.tsx`
- `apps/web/tests/cta-labels.test.ts`
- `apps/web/tests/state-machine.test.ts`
- `apps/web/tests/legal-text.test.tsx` (backtick regression test)
- `apps/web/banned_claim_scan.py` (existing marketing scan)
- `docs/copy/scripts/validate_legal_public_freeze.py` (targeted validator with M1/M2/M3; exit 0 on current freeze and on every M1/M2/M3 mutation must flip its check)
- `docs/copy/scripts/validate_legal_full_block.py` (NEW in R2; primary validator with M4; exit 0 on current freeze and M4 must flip the primary check)

Note: prior contract body referenced `scripts/04b_r3_negative_tests.py` 32/32 — that count is from a prior Stage 04B-R3 cycle and is NOT the binding count for this contract. The binding verification for THIS contract is: the two validators (`validate_legal_public_freeze.py` and `validate_legal_full_block.py`) exit 0 on the current freeze, and the four mutations (M1/M2/M3/M4) each flip their respective check to FAIL.

### 7.2 New tests added by this contract

- `apps/web/tests/legal-verbatim.test.tsx` (per §6.4) — verifies each Privacy / Terms / Refund section renders verbatim from the typed freeze; Refund now renders verbatim (R3).
- `apps/web/tests/legal-freeze-trust.test.ts` — exercises `assertLegalFreezeTrusted` and `hashLegalFreezeJson` end-to-end:
  - positive case: with the on-disk `docs/copy/legal-public-content-freeze.json`, `assertLegalFreezeTrusted(hashLegalFreezeJson(), LEGAL_FREEZE_SOURCE_HASH)` passes.
  - drift case: copy the JSON to a tmp file, flip one byte, call `assertLegalFreezeTrusted(hashLegalFreezeJson(tmpPath), LEGAL_FREEZE_SOURCE_HASH)`, assert it throws `LegalFreezeTrustError` and that the error message contains both hashes.
  - identifier-and-limitation pairing test (per `claims-and-forbidden-language.md` §2.1): assert that for each provider/model identifier mentioned in the typed freeze, the adjacent paragraph contains the required limitation / pending-status text (`non-commercial use only`, `LICENSED_BLOCKED_DEFAULT`, `free of charge`, `image-supported ≠ text-supported`, `ChatGPT Plus does not include the API`).
- `apps/web/tests/seo-q2-regression.test.tsx` — assert `/` and `/faq` FAQ Q2 visible body AND JSON-LD both end with `not a forensic image.` verbatim.
- `apps/web/tests/about-meta-regression.test.tsx` — assert `/about` `<meta name="description">` ends with `not forensic, ID, or legal.` verbatim.
- `apps/web/tests/pricing-notinscope-regression.test.tsx` — assert `/pricing` visible bullets 1 + 2 of the "What's not in scope" block match freeze §4.5 lines 558 + 560 verbatim.
- `apps/web/tests/preview-ops-resources.test.ts` — extend or add: spin up `preview.mjs` on a temp port; `GET /sitemap.xml` → HTTP 200 + `Content-Type: application/xml` + non-empty `<urlset>`; same for `/robots.txt` and `/llms.txt`.
- `apps/web/tests/copy-guards-no-legal.test.ts` (R3) — assert `apps/web/src/lib/copy-guards.ts` does NOT export `BANNED_PHRASES_LEGAL` and does NOT export `findBannedPhrasesLegal`. This is the regression test that prevents the R2 naive scanner from being re-introduced.

### 7.3 Independent verification script

`scripts/05_copy_validator.py` (existing) is extended to assert, in addition to its current checks:

- `/` FAQ Q2 schema + visible body both contain `not a forensic image.` (literal `===` comparison).
- `/about` meta description contains `not forensic, ID, or legal.` (literal substring).
- `/pricing` visible body contains both verbatim bullets from §4.3 of this contract.
- `apps/web/src/lib/page-meta.ts:77` does NOT contain `evidence-grade`.
- `apps/web/src/lib/page-meta.ts:388` does NOT contain `evidence-grade` or `ID-grade`.
- `apps/web/src/pages/Pricing.tsx:111` does NOT contain `forensic-grade` or `unconstrained plan`.

The script continues to exit non-zero on any failure. The extension is additive — existing assertions stay.

### 7.4 Forbidden-claim mutation (binding-correction 05-R1)

The existing 05-R1 mutation (e.g. `$4.99 → $3.99`, `Try free weekly preview` injection) is preserved. A new mutation is added: inject `evidence-grade image` into `page-meta.ts:77` and assert the validator flags it. Inject `forensic-grade, ID-grade` into `Pricing.tsx:111` and assert the validator flags it. The mutation must produce a non-zero exit.

### 7.5 Legal-public-freeze mutation harness (R2 binding)

- `docs/copy/scripts/validate_legal_public_freeze.py` runs the M1/M2/M3 mutation harness on every invocation unless `--no-mutation` is passed.
- `docs/copy/scripts/validate_legal_full_block.py` runs the M4 mutation harness on every invocation unless `--no-mutation` is passed.
- The on-disk freeze is never modified by any harness; the harnesses write mutated bytes to `/tmp/legal-freeze-m{1,2,3,4}-.../`, re-parse them, and assert against the mutated in-memory freeze.

## 8. Screenshots / evidence — what gets captured

`scripts/smoke_routes.py` is extended (additive, not destructive) to capture the following screenshots after the contract edits:

| Route | Capture reason |
|---|---|
| `/` | Confirm Q2 visible FAQ body reads `not a forensic image.` |
| `/pricing` | Confirm "What's not in scope" block reads the verbatim bullets |
| `/about` | Confirm visible meta description reads the canonical sentence (text inspection, not visual) |
| `/privacy` | Confirm verbatim §1–§14 rendering; placeholder tokens visible; `effective_date_placeholder` rendered in footer |
| `/terms` | Confirm verbatim §1–§16 rendering; placeholder tokens visible; `effective_date_placeholder` rendered in footer |
| `/refund` | Confirm verbatim §1–§12 rendering (including §2.1); placeholder tokens visible; `effective_date_placeholder` rendered in footer |
| `/contact` | Confirm unchanged |
| `/faq` | Confirm Q2 visible FAQ body reads `not a forensic image.` |
| `/sitemap.xml` | HTTP 200 + `Content-Type: application/xml` + non-empty `<urlset>` |
| `/robots.txt` | HTTP 200 + `Content-Type: text/plain` + non-empty body matching `seo-ia-strategy.md` §6.6 |
| `/llms.txt` | HTTP 200 + `Content-Type: text/plain` + non-empty body matching `site-copy-freeze.md` §4.14 |

Screenshots / `curl -I` outputs are stored under `docs/implementation/frontend/evidence/stage-09d-repair/` (new directory).

## 9. Owner-only unresolved values (separate list — does NOT block this private repair)

The following remain literal `{...}` placeholders. None is invented in this contract. None blocks the private-scope build. The freeze carries them; the implementation preserves them via `apps/web/src/lib/legal-text.tsx` and `apps/web/src/lib/page-meta.ts`.

### 9.1 Critical for any non-private / public surface (Owner freeze required before public release)

| Placeholder | Where | Decision needed |
|---|---|---|
| `{Brand}` | `apps/web/src/lib/page-meta.ts:22` (BRAND); `<title>`, OG, footer microcopy, JSON-LD `name` | Owner-selected brand name |
| `{final-domain}` | `apps/web/src/lib/page-meta.ts:23` (DOMAIN); every canonical URL, JSON-LD `url`, OG `og:url`, sitemap `<loc>`, `robots.txt` `Sitemap:` line | Owner-selected final production domain |
| `{Operator-Legal-Name}` | `legal/privacy-draft.md` §1; `legal/terms-draft.md` §1 / §16; `apps/web/src/pages/About.tsx` (current text) | Owner-selected operating legal entity |
| `{Jurisdiction}` | same as above | Owner-selected governing-law jurisdiction |
| `{privacy-contact-pending-Owner}` | `legal/privacy-draft.md` §1 / §14; `apps/web/src/pages/Contact.tsx` line 71; cookie-analytics-draft §10 | Owner-wired `privacy@brand-domain` mailbox + smoke-tested inbound |
| `{min-age-pending-Owner-and-Legal}` | `legal/privacy-draft.md` §5 / §12; `legal/terms-draft.md` §2 | Owner + counsel (likely 18 to match fal.ai ToS §2.1.6) |
| `{legal-effective-date}` | every legal page `Effective date:` line | Owner-set legal effective date (must be ≤ go-live date) |
| `S-06 fal-ai/codeformer` LICENSE status | `third-party-service-matrix.csv` S-06; `docs/compliance/fal-codeformer-commercial-use-verification.md`; Owner G2-A1 2026-08-21 vs 2026-08-19 first-party evidence conflict | Owner + counsel: produce fresh first-party evidence with date, OR revise G2-A1 to match 2026-08-19 evidence (S-06 stays BLOCKED) |

### 9.2 Critical for compliance / legal completeness (Owner + counsel required before public release)

| Placeholder | Where | Decision needed |
|---|---|---|
| `{retention-upload-pending-OD-06}` | `legal/privacy-draft.md` §6 | Owner + counsel: original-image retention window |
| `{retention-moderation-pending-OD-07}` | same | Owner + counsel: moderation audit window |
| `{retention-audit-pending-OD-07}` | same | Owner + counsel: audit retention |
| `{retention-account-pending-OD-06}` | same | Owner + counsel: account retention |
| `{retention-payment-pending-OD-07}` | same | Owner + 苏账 + tax-counsel: payment retention |
| `{retention-analytics-pending-Owner}` | same | Owner + analytics provider: analytics retention |
| `{retention-deletion-body-pending-OD-07}` | same | Owner + counsel: deletion-request body retention |
| `{retention-deletion-audit-hash-pending-OD-07}` | same | Owner + counsel: deletion-audit-hash retention |
| `{max-mb-pending-Owner}` | `legal/privacy-draft.md` §2.1 | Owner: max upload MB (current impl = 8 MiB) |
| `{max-pixel-pending-Owner}` | `legal/privacy-draft.md` §2.1 | Owner: max pixel dimension |
| `{liability-cap-pending-Owner-and-Legal}` | `legal/terms-draft.md` §12 | Owner + counsel: liability cap USD |
| `{refund-window-pending-04A}` | `legal/refund-draft.md` §3 / §5 | Owner + 苏账 + counsel: refund processing window (window) |
| `{appeal-window-pending-Owner}` | `legal/refund-draft.md` §4 | Owner + counsel: appeal response window |
| `{refund-request-window-pending-04A}` | `legal/refund-draft.md` §10 | Owner + 苏账: refund request window |
| `{billing-contact-pending-Owner}` | `legal/refund-draft.md` §12 | Owner: `billing@brand-domain` mailbox |
| `{Analytics-Provider-pending-Owner}` | `legal/cookie-analytics-draft.md` §3 | Owner: analytics provider (Plausible / Umami / GA4 / Cloudflare Web Analytics candidate set) |
| `S-09` Auth provider | `third-party-service-matrix.csv` | Owner: auth provider or `none / login-required = false` |
| `S-11` Email provider | same | Owner: transactional email provider |
| `S-12` Stripe + DPA | same | Owner: Stripe vs alternative + DPA sign-off |
| `S-13` Stripe-adjacent (DPA) | same | Owner: DPA sign-off |
| `pending-Owner-Data-Residency-Decision` | `legal/privacy-draft.md` §11 | Owner: data residency for EEA / UK / CH users |
| `S-17` LE-process owner | `legal/privacy-draft.md` §8 default | Owner: LE-request process owner |
| `S-18` Identification-verification for deletion | `compliance-contract.md` C-RISK-21 | Owner: identification-verification default |

### 9.3 Already accepted privately; awaits Owner dated signoff for paid-live

- `monthly-subscription-pricing-proposal.md` numbers (Starter $4.99/100, Standard $9.99/250, Family $19.99/800, 17% annual, 5/10/20 credit debit, durable `generation_succeeded` debit, download/re-download zero debit). Status `DONE_ACCEPTED_PRIVATE` from 04A-R1 Gate (`docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`). NOT in this contract.
- `C-RISK-09C-04` S-Lab → fal hosted commercial authorization chain — Owner + counsel (per §9.1 row).
- Provider / payment integration remains `disabled` until Owner dated signoff and BA1 real billing calibration. This is `PRICING_DONE_ACCEPTED_PRIVATE` for the private build; paid-live is `PROPOSAL_PENDING_OWNER`.
- `S-06 fal-ai/codeformer` LICENSE remains fail-closed (`LICENSED_BLOCKED_DEFAULT` + `owner_override_not_licensed=true`); release requires a written grant OR a commercially licensed alternative model.

### 9.4 What is NOT in this list

- `{Brand}` is the only brand-name placeholder. No invented brand is created.
- `{final-domain}` is the only domain placeholder. No invented domain is created.
- Every numeric placeholder (prices, credits, retention windows, refund windows, liability cap, minimum age) is in §9.1 or §9.2. None is filled in this contract.
- The Owner override scope is unchanged: internal authoring pipeline only (PRD / Copy / Stitch); does NOT authorize paid-live, deployment, DNS, public release, real-user photos, fal API spend, Stripe live, indexing, or any public-facing action.

## 10. Deliverables (file-by-file)

| Deliverable | Location | Status under this contract |
|---|---|---|
| This contract (the document you are reading) | `docs/copy/stage-09-unified-repair-copy-contract.md` | `READY` (rewritten in place for R2; supersedes prior incomplete bodies) |
| Machine-checkable public-content freeze (BUILDER) | `docs/copy/scripts/build_legal_public_freeze.py` | `READY` (deterministic; verified across 3 builds with different `PYTHONHASHSEED`) |
| Machine-checkable public-content freeze (OUTPUT) | `docs/copy/legal-public-content-freeze.json` | `READY` (51 sections, 107 blocks across 3 drafts; 22 Owner placeholders; per-draft `effective_date_placeholder` extracted from §0; `builder_identity` static literal; `inputs_combined_sha256` input-derived) |
| Targeted validator | `docs/copy/scripts/validate_legal_public_freeze.py` | `READY` (schema, source-hash, source-path, §0-excluded, doc-control-keyword-absent, effective-date-placeholder, headings, tables, lists, backticks, owner-placeholders, provider-model legal pairing, stale-phrases, generation_succeeded, one-time-trial cadence, zero-debit, pricing-boundary; mutation harness M1/M2/M3) |
| Primary full-block validator (NEW in R2) | `docs/copy/scripts/validate_legal_full_block.py` | `READY` (independent Markdown parser; full ordered block-by-block equivalence; mutation harness M4; parser-divergence detector) |
| R2 evidence report | `docs/copy/stage-09d-r2-evidence.md` | `READY` (real command output, hashes, section/block counts, mutation outcomes, no-side-effect statement) |
| Updated SEO recheck report (after re-execution) | `docs/gates/stage-09b-r2-seo-recheck.md` (target) | NOT in this contract (downstream 苏引) |
| Updated Compliance recheck report (after re-execution) | `docs/gates/stage-09c-r1-compliance-recheck.md` (target) | NOT in this contract (downstream 苏盾) |
| Implementation diff | `apps/web/src/lib/page-meta.ts` (lines 77, 388); `apps/web/src/lib/copy-guards.ts` (UNCHANGED from R2 — no `BANNED_PHRASES_LEGAL` list added; R3 deletes that instruction); `apps/web/src/lib/legal-text.tsx` (typed import + `assertLegalFreezeTrusted` whole-JSON SHA-256 pin); `apps/web/src/pages/Privacy.tsx` (typed freeze render + footer); `apps/web/src/pages/Terms.tsx` (same); `apps/web/src/pages/Refund.tsx` (R3: typed freeze render + footer — replaces 7-section simplification); `apps/web/src/pages/Pricing.tsx` (lines 111–112); `apps/web/scripts/preview.mjs` (lines 56–67 static-files branch) | NOT in this contract (downstream Frontend) |
| Updated scanner | `apps/web/banned_claim_scan.py` — UNCHANGED from R2 (no `--scope legal` path added; R3 deletes that instruction). Marketing scope is the only scope. | NOT in this contract (downstream Frontend) |
| Updated claims policy | `docs/compliance/claims-and-forbidden-language.md` — UNCHANGED from R2 (R3 does not edit the Compliance authority; §2.1 from R4 is the binding policy) | NOT in this contract (downstream 苏盾 — outside 苏笔 edit scope per task body) |
| New tests | `apps/web/tests/legal-verbatim.test.tsx` (R3: also asserts `/refund` verbatim §1–§12); `apps/web/tests/legal-freeze-trust.test.ts` (R3 NEW: `assertLegalFreezeTrusted` + `hashLegalFreezeJson` + identifier+limitation pairing); `apps/web/tests/copy-guards-no-legal.test.ts` (R3 NEW: regression-blocks reintroduction of `BANNED_PHRASES_LEGAL` / `findBannedPhrasesLegal`); `apps/web/tests/seo-q2-regression.test.tsx`; `apps/web/tests/about-meta-regression.test.tsx`; `apps/web/tests/pricing-notinscope-regression.test.tsx`; `apps/web/tests/preview-ops-resources.test.ts` | NOT in this contract (downstream Frontend) |
| Updated validator | `scripts/05_copy_validator.py` (new assertions for §4.1–§4.3 + §4.4) | NOT in this contract (downstream Frontend) |
| Smoke screenshots / `curl -I` outputs | `docs/implementation/frontend/evidence/stage-09d-repair/` (new) | NOT in this contract (downstream Frontend + QA) |
| Updated SMOKE summary | `docs/implementation/frontend/evidence/smoke_summary.json` (regenerated) | NOT in this contract (downstream Frontend + QA) |

## 11. Acceptance (UNCHECKED — downstream executors must run and verify)

This contract is `DONE_ACCEPTED_PRIVATE` when ALL of the following are true. Every item below is currently `[ ]` and MUST remain `[ ]` until the named executor runs it and reports PASS evidence.

### 11.1 SEO mechanics (per 09B-R1 §3 / freeze)

- [ ] `/` FAQ Q2 visible body AND JSON-LD both end with `not a forensic image.` (literal `===` match).
- [ ] `/faq` FAQ Q2 visible body AND JSON-LD both end with `not a forensic image.` (literal `===` match).
- [ ] `/about` `<meta name="description">` ends with `not forensic, ID, or legal.` (literal substring).
- [ ] `/about` `og:description` and `twitter:description` mirror `<meta name="description">` and end with the same substring (both read from `meta.description`).
- [ ] `/pricing` visible "What's not in scope" first bullet reads `The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool` verbatim.
- [ ] `/pricing` visible "What's not in scope" second bullet reads `No "unlimited" plan; the largest tier is Family at 800 credits per month` verbatim.
- [ ] `/sitemap.xml` returns HTTP 200 + `Content-Type: application/xml` + non-empty `<urlset>` from `apps/web/scripts/preview.mjs`.
- [ ] `/robots.txt` returns HTTP 200 + `Content-Type: text/plain` + non-empty body matching `seo-ia-strategy.md` §6.6.
- [ ] `/llms.txt` returns HTTP 200 + `Content-Type: text/plain` + non-empty body matching `site-copy-freeze.md` §4.14.
- [ ] `apps/web/src/lib/page-meta.ts:77` does NOT contain `evidence-grade`.
- [ ] `apps/web/src/lib/page-meta.ts:388` does NOT contain `evidence-grade` or `ID-grade`.
- [ ] `apps/web/src/pages/Pricing.tsx:111` does NOT contain `forensic-grade` or `unconstrained plan`.
- [ ] `scripts/05_copy_validator.py` exits 0 after running with all new assertions.
- [ ] `scripts/05_copy_validator.py` exits non-zero after the §7.4 mutation (injected `evidence-grade image` into `page-meta.ts:77`).
- [ ] Forbidden-claim mutation (binding-correction 05-R1 — `$4.99 → $3.99`, `Try free weekly preview` injection) still exits non-zero (preserved regression).

### 11.2 Compliance text fidelity (per 09C §3.1 / freeze / R3)

- [ ] `apps/web/src/pages/Privacy.tsx` renders the verbatim text of `docs/compliance/legal/privacy-draft.md` §1 through §14 (paragraph count + title order matches the freeze) — sourced from the typed `LEGAL_FREEZE.drafts.privacy.sections`, NOT from scraping Markdown at runtime.
- [ ] `apps/web/src/pages/Terms.tsx` renders the verbatim text of `docs/compliance/legal/terms-draft.md` §1 through §16 (paragraph count + title order matches the freeze) — sourced from the typed `LEGAL_FREEZE.drafts.terms.sections`, NOT from scraping Markdown at runtime.
- [ ] `apps/web/src/pages/Refund.tsx` renders the verbatim text of `docs/compliance/legal/refund-draft.md` §1 through §12 (including §2.1; §0 excluded) (R3 correction — `/refund` is re-implemented, not "unchanged"). Sourced from the typed `LEGAL_FREEZE.drafts.refund.sections`, NOT from scraping Markdown at runtime. The previous 7-section simplification is RETIRED.
- [ ] Every `{placeholder}` token in the legal-draft text renders as a literal `<code>` token (not substituted, not invented) on `/privacy`, `/terms`, and `/refund`.
- [ ] `apps/web/src/lib/copy-guards.ts` does NOT export `BANNED_PHRASES_LEGAL` and does NOT export `findBannedPhrasesLegal` (R3 regression; per `apps/web/tests/copy-guards-no-legal.test.ts`).
- [ ] `findBannedPhrases(joinedPrivacyDraft)` returns the provider/model hits (proves the marketing scan correctly rejects identifiers when run against legal text — they are NOT legal-surface calls; per `claims-and-forbidden-language.md` §2.1).
- [ ] The provider/model names appear in the rendered `/privacy`, `/terms`, AND `/refund` HTML only where the legal drafts place them (per §3.3 enumeration).
- [ ] `apps/web/banned_claim_scan.py` (marketing scope, existing) exits 0. No `--scope legal` path is required or present (R3 retracts the R2 `--scope legal` path).
- [ ] Negated legal disclosures are not rejected by the marketing scanner (e.g. `legal/privacy-draft.md` §3 "We do NOT sell your personal data" — the marketing scanner is not invoked on `/privacy`, so the negation-aware context is irrelevant to legal surfaces).
- [ ] `assertLegalFreezeTrusted(hashLegalFreezeJson(), LEGAL_FREEZE_SOURCE_HASH)` passes at module init of `Privacy.tsx`, `Terms.tsx`, and `Refund.tsx` (R3 whole-artifact-trust gate).
- [ ] `assertLegalFreezeTrusted` throws `LegalFreezeTrustError` when `hashLegalFreezeJson()` is called against a JSON copy with one byte flipped (per `apps/web/tests/legal-freeze-trust.test.ts`).

### 11.3 Machine-checkable public-content freeze (R2 binding)

- [ ] `docs/copy/scripts/build_legal_public_freeze.py` runs deterministically from repo root and exits 0; two consecutive runs produce byte-identical JSON and identical SHA-256.
- [ ] `docs/copy/legal-public-content-freeze.json` carries the binding public-render contract: `schema_version` = 1; `builder_identity` = static literal; `inputs_combined_sha256` matches sha256 of (privacy + terms + refund) bytes; per-draft `source_path` + `source_sha256` matches disk; per-draft `effective_date_placeholder` non-empty and contains `pending-Owner-Release-Gate`; 18/20/13 sections across privacy/terms/refund; 22 Owner placeholders; matches `docs/compliance/legal/{privacy,terms,refund}-draft.md` byte-for-byte (headings + level in order; tables row-for-row; lists items in order; backticks + Owner placeholders literal; blocks in order).
- [ ] `docs/copy/scripts/validate_legal_public_freeze.py` exits 0 on the current JSON freeze (no `--no-mutation`); 57 targeted checks PASS.
- [ ] `docs/copy/scripts/validate_legal_public_freeze.py --no-mutation` exits 0 on the current JSON freeze.
- [ ] `docs/copy/scripts/validate_legal_full_block.py` exits 0 on the current JSON freeze (no `--no-mutation`); 3 primary checks PASS (one per draft).
- [ ] `docs/copy/scripts/validate_legal_full_block.py --no-mutation` exits 0 on the current JSON freeze.
- [ ] M1 mutation: §0 metadata leak into Privacy §1 → targeted validator flips the §0-exclusion + doc-control-keyword check to FAIL.
- [ ] M2 mutation: `succeeded → downloaded` injection into Refund §1 → targeted validator flips the stale-phrase check to FAIL.
- [ ] M3 mutation: Privacy §6 first table row dropped → targeted validator flips the table check to FAIL.
- [ ] M4 mutation: ordinary paragraph in Refund §8 altered ("Refunds go to" → "Refunds do NOT go to") → primary full-block validator flips the live-vs-on-disk-freeze comparison to FAIL; the INDEPENDENT parser and BUILDER parser MUST NOT disagree on the same mutated bytes (parser-divergence detector fails M4 if they do).
- [ ] All three drafts' `effective_date_placeholder` field is a non-empty string containing `pending-Owner-Release-Gate`.
- [ ] `owner_placeholders_in_public_body` is non-empty (22 entries) and matches the union of `{...}` tokens in the live public body of the three drafts.

### 11.4 Frontend handoff (typed import / deterministic app-local artifact)

- [ ] Frontend has either a `legal-freeze.generated.ts` typed import (Path A in §5.2) OR a per-page artifact (`PRIVACY_SECTIONS` / `TERMS_SECTIONS` / `REFUND_SECTIONS` constants) generated from the JSON freeze (Path B in §5.2).
- [ ] The pinned `LEGAL_FREEZE_SOURCE_HASH` equals the SHA-256 of the entire `docs/copy/legal-public-content-freeze.json` bytes: `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`. The build fails closed if the live JSON file-bytes hash drifts from the pinned hash. NOT pinned from per-draft `source_sha256`, NOT pinned from `inputs_combined_sha256`, NOT pinned from "first 16 bytes" of any hash, NOT pinned from any non-existent top-level `source_sha256` field (the JSON does not have one). The whole-JSON file-bytes SHA-256 is the single binding pin.
- [ ] `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` (or an inline-equivalent whole-artifact trust check) is invoked at module init of `Privacy.tsx`, `Terms.tsx`, and `Refund.tsx`. The check throws `LegalFreezeTrustError` on any drift and the build fails closed.
- [ ] Runtime code does NOT scrape `docs/compliance/legal/*.md` Markdown at runtime.
- [ ] Every section is rendered in order with the section title as H2/H3 (Privacy §1–§14, Terms §1–§16, Refund §1–§12 including §2.1).
- [ ] Every paragraph renders as `<p>`; every list renders as `<ul>` / `<ol>` with `<li>` items; every table renders as `<table>` with header + rows; every blockquote renders as `<blockquote>`; every fenced code block renders as `<pre><code>`; every inline code / Owner placeholder renders as `<code>` (preserving `{...}` literal).
- [ ] The per-draft `effective_date_placeholder` is rendered in the page footer / header (visible to the user per Compliance Contract §8.0 rule 7 last sentence) on `/privacy`, `/terms`, AND `/refund`.

### 11.5 Negative-test regression

- [ ] `apps/web/banned_claim_scan.json` shows `hard-banned = 0`, `safe-hat-miss = 0`, `negated` informational only.
- [ ] `scripts/smoke_routes.py` exits `SMOKE_OK` for all routes including the 3 new ops-resource smoke cases.
- [ ] `apps/web/tests/legal-text.test.tsx` (backtick regression) still passes.

### 11.6 Owner placeholder preservation (no invented values)

- [ ] `apps/web/src/lib/page-meta.ts` lines 22 + 23 still export `BRAND = '{Brand}'` and `DOMAIN = '{final-domain}'` literal.
- [ ] Every rendered HTML page contains the literal `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{legal-effective-date}`, and every `{retention-*-pending-OD-XX}` placeholder as a literal text node or `<code>` element.
- [ ] `apps/web/src/components/Footer.tsx` line 44 placeholder is unchanged.

### 11.7 Out-of-scope non-changes (negative assertions)

- [ ] `apps/worker/src/index.js` is unchanged (providerEnabled / paymentEnabled gates unchanged; both `disabled`).
- [ ] `apps/web/src/pages/Pricing.tsx` pricing numbers are unchanged (Starter $4.99/100, Standard $9.99/250, Family $19.99/800, 17% annual, 5/10/20 credit debit).
- [ ] `docs/pricing/monthly-subscription-pricing-proposal.md` is unchanged.
- [ ] `docs/compliance/legal/*.md` drafts are unchanged (this contract renders the existing text verbatim, does not edit the drafts).
- [ ] `docs/compliance/claims-and-forbidden-language.md` is unchanged (R3 does NOT edit the Compliance authority; §2.1 from R4 is the binding policy).
- [ ] `apps/web/src/lib/copy-guards.ts` is unchanged — it does NOT add `BANNED_PHRASES_LEGAL` or `findBannedPhrasesLegal`; existing `BANNED_PHRASES` + `findBannedPhrases` are unchanged (per `apps/web/tests/copy-guards-no-legal.test.ts` regression).
- [ ] `apps/web/banned_claim_scan.py` does NOT add a `--scope legal` path; marketing scope is the only scope.
- [ ] `docs/copy/legal-public-content-freeze.json` is unchanged from the R2 binding output (SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`; this contract is authoring-only).
- [ ] `docs/copy/scripts/build_legal_public_freeze.py` is unchanged from R2 (deterministic builder; this contract is authoring-only).
- [ ] `docs/copy/scripts/validate_legal_public_freeze.py` is unchanged from R2.
- [ ] `docs/copy/scripts/validate_legal_full_block.py` is unchanged from R2.
- [ ] `docs/copy/site-copy-freeze.md` is unchanged (the freeze is the contract; this repair contract is downstream of the freeze).
- [ ] `docs/seo/seo-ia-strategy.md` is unchanged.
- [ ] `docs/seo/route-contract.csv` is unchanged.
- [ ] `docs/seo/keyword-page-map.csv` is unchanged.
- [ ] No `fal` API call, no Stripe live key, no DNS change, no production deploy, no GSC/Bing/IndexNow submission, no public release, no real-user photo, no payment activation.

## 12. P0 / P1 / P2 risk

### 12.1 P0 — must hold to keep this contract green

| ID | Risk | Mitigation |
|---|---|---|
| P0-RC-01 | Frontend accidentally paraphrases the legal drafts while pasting them into the typed freeze / per-page constants | The freeze is generated by `build_legal_public_freeze.py` byte-for-byte from the drafts. The whole-artifact-trust gate (`assertLegalFreezeTrusted`) at module init throws on any drift between the live JSON and the pinned whole-JSON SHA-256 (`6bf105bb...ee0`). The smoke test reads each rendered paragraph back and byte-compares against the source freeze via a `legal-verbatim.test.tsx` test. The primary full-block validator (§5.1) fails closed on any block-level drift. |
| P0-RC-02 | Frontend wires the marketing `BANNED_PHRASES` scanner to the legal body | The marketing scanner is intentionally NOT wired to `/privacy`, `/terms`, `/refund`, or `/contact` legal footer. The legal-surface integrity gate is `assertLegalFreezeTrusted` (whole-JSON SHA-256 pin), not a substring scan. `apps/web/tests/copy-guards-no-legal.test.ts` regression-asserts that `BANNED_PHRASES_LEGAL` and `findBannedPhrasesLegal` are NOT exported from `copy-guards.ts` — preventing reintroduction. |
| P0-RC-03 | Frontend accidentally re-introduces `evidence-grade image` after this contract | The mutation regression test injects `evidence-grade image` into `page-meta.ts:77` and asserts the validator flags it. Same for `forensic-grade` and `unconstrained plan` on `Pricing.tsx:111`. |
| P0-RC-04 | A future 苏笔 cycle re-introduces `weekly free preview` / `monthly refresh` / `1/week` wording | The 05-R1 `BANNED_PHRASES` list (with all 11 weekly/monthly/recurring phrases) is unchanged. The mutation regression test for `Try free weekly preview` injection is preserved. |
| P0-RC-05 | Frontend accidentally substitutes an Owner placeholder with an invented value | The `legal-text.tsx` renderer preserves `{placeholder}` and `/path` tokens literally. The build-time scan asserts every `{placeholder}` in the source draft is present as a literal `<code>` element in the rendered HTML. |
| P0-RC-06 | Frontend edits `entry-server.tsx` to flip a route's robots meta | This contract explicitly does not authorize that edit. Out of scope; 苏引 + Owner decision per `C-RISK-09C-09`. |
| P0-RC-07 (R2) | Frontend scrapes Markdown at runtime instead of importing the typed freeze | This contract explicitly forbids runtime Markdown scraping (§5.2 rule 1). The build-time whole-JSON SHA-256 pin (§5.2 rule 2 + §6.2) catches hash drift before any release build ships. The `apps/web/tests/legal-verbatim.test.tsx` test asserts the rendered HTML matches the typed freeze, NOT the live Markdown draft at runtime. |
| P0-RC-08 (R2) | The `build_legal_public_freeze.py` builder drops a table row, list item, paragraph, heading, backtick, or Owner placeholder from the public body without telling anyone | Two validators catch this: the targeted validator (§5.1) fails closed on any missing / reordered / changed heading, paragraph, list item, table cell, code token, or Owner placeholder. The PRIMARY full-block validator (§5.1) re-parses the live Markdown independently and compares block-by-block, including block order. The mutation harness M3 explicitly tests row-drop detection on Privacy §6 retention table; M4 explicitly tests ordinary-paragraph drift on Refund §8. |
| P0-RC-09 (R2) | The legal public-body freeze loses the visible effective-date marker after §0 is excluded | The builder extracts `Effective date: \`...\`` from §0 and surfaces it as per-draft `effective_date_placeholder` field. The validator asserts the field is a non-empty string containing `pending-Owner-Release-Gate`. The frontend renders it in the page footer (§5.3 + §5.4 + §5.5 — including Refund after R3). |
| P0-RC-10 (R3) | The legal-vs-marketing scanner split degrades into a naive `BANNED_PHRASES_LEGAL` substring list that rejects legally-required negated phrases | R3 deletes the R2 `BANNED_PHRASES_LEGAL` list and `findBannedPhrasesLegal()` helper. The split is implemented at the source/surface layer: marketing surfaces (`/`, `/pricing`, `/about`, `/contact` non-legal-footer, `/faq`, `/result`, OG/Twitter, llms.txt, JSON-LD `description` / `name`) are scanned by `findBannedPhrases` against `BANNED_PHRASES` with the existing negation-aware context; legal surfaces (`/privacy`, `/terms`, `/refund`, `/contact` legal footer, future cookie page) are governed by whole-artifact trust (`assertLegalFreezeTrusted`) and NEVER touch the marketing scanner. `apps/web/tests/copy-guards-no-legal.test.ts` regression-asserts the helpers are absent from `copy-guards.ts`. The §6.5 tests verify the split end-to-end. |
| P0-RC-11 (R2) | The `build_legal_public_freeze.py` builder produces non-deterministic JSON across runs (the prior `generated_at_utc=now()` regression) | R2 binding determinism: two consecutive builds on unchanged sources MUST produce byte-identical JSON and identical SHA-256. The `builder_identity` field is a static literal; `source_byte_count` is a filesystem stat; `inputs_combined_sha256` is a sha256 of the concatenated input bytes; no wall-clock, no process-id, no PYTHONHASHSEED-dependent ordering. Verified across three builds with `PYTHONHASHSEED` ∈ {default, 0, 12345} all producing identical SHA-256. |
| P0-RC-12 (R2) | The PRIMARY full-block validator silently agrees with the BUILDER parser on corrupted bytes (parser-divergence) | The M4 mutation harness includes a parser-divergence detector: it re-parses the mutated bytes with the BUILDER parser and asserts the INDEPENDENT parser and the BUILDER parser agree on the same mutated bytes. If they diverge, M4 fails. This catches any future regression where one parser silently drifts from the other. |
| P0-RC-13 (R3) | `/refund` retains the R2 7-section simplification (paraphrasing the Refund legal draft) instead of rendering the typed freeze verbatim | R3 RETIRES the R2 "Refund keeps current" decision. The R3 frontend handoff (§5.5 + §13.1) requires `Refund.tsx` to import `LEGAL_FREEZE.drafts.refund.sections` (Path A) or the local `REFUND_SECTIONS` constant (Path B) and render all 13 sections §1–§12 (including §2.1) with the per-draft `effective_date_placeholder` in the footer. The `apps/web/tests/legal-verbatim.test.tsx` test now runs against the live `/refund` page and asserts verbatim section-by-section equality. The `apps/web/tests/legal-freeze-trust.test.ts` exercises `assertLegalFreezeTrusted` on Refund module init. |
| P0-RC-14 (R3) | The `LEGAL_FREEZE_SOURCE_HASH` pin drifts away from the whole-JSON SHA-256 (e.g. is set to a per-draft `source_sha256`, to `inputs_combined_sha256`, or to a "first 16 bytes" slice) | R3 binding: the pinned `LEGAL_FREEZE_SOURCE_HASH` value is hard-coded to `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` (whole-JSON file-bytes SHA-256). Per-draft `source_sha256` and `inputs_combined_sha256` are validation metadata only. There is no top-level `source_sha256` field on the JSON. `apps/web/tests/legal-freeze-trust.test.ts` drift-case asserts a one-byte flip throws `LegalFreezeTrustError`. |
| P0-RC-15 (R3) | A future 苏笔 / Frontend cycle re-introduces `BANNED_PHRASES_LEGAL` or `findBannedPhrasesLegal` in `apps/web/src/lib/copy-guards.ts` | R3 binding: the R2 helper / list are RETIRED. The regression test `apps/web/tests/copy-guards-no-legal.test.ts` asserts both exports are absent. Any reintroduction fails CI. |

### 12.2 P1 — should hold; if it slips, the contract is still DONE but flagged

| ID | Risk | Mitigation |
|---|---|---|
| P1-RC-01 | A future 苏盾 / 苏笔 re-amendment tries to bring back a naive `BANNED_PHRASES_LEGAL` substring list to "scrub" legal text | R3 deletes the list / helper. Whole-artifact trust (`assertLegalFreezeTrusted`) is the binding gate; legal-text fidelity to the Compliance-approved freeze is enforced by `validate_legal_public_freeze.py` + `validate_legal_full_block.py` at build time, not by a substring scan. `apps/web/tests/copy-guards-no-legal.test.ts` regression-blocks reintroduction. |
| P1-RC-02 | `preview.mjs` ops-resource serving breaks for non-canonical paths (e.g. `/sitemap.xml?foo=bar`) | The branch predicate matches the exact path, not a prefix. Future 苏运维 may continue to query-string handling; not in this contract. |
| P1-RC-03 | The verbatim Privacy / Terms render introduces very long paragraphs that visually overflow mobile | The existing `legal-grid` CSS + `scrollWidth <= clientWidth` smoke assertion still gates horizontal overflow. If the verbatim render introduces overflow, 苏设计 + frontend re-tune the CSS; not a Copy contract change. |
| P1-RC-04 | The `/sitemap.xml`, `/robots.txt`, `/llms.txt` MIME is `text/plain` but a strict linter expects `text/plain; charset=utf-8` | The MIME is set to `text/plain; charset=utf-8` per §4.4 step 2 of this contract. |
| P1-RC-05 | Frontend forgets the `Cache-Control: public, max-age=300` header on ops resources | The header is required per §4.4 step 4. The smoke test asserts its presence. |
| P1-RC-06 (R2) | The `validate_legal_public_freeze.py` mutation harness hits the `path.relative_to(ROOT)` crash when running on a tmp dir under `/tmp` | The builder's `_parse_draft` accepts an explicit `source_path_str` kwarg (§5.1) that overrides `str(path.relative_to(ROOT))` so the mutated freeze records the canonical repo path even when the parsed bytes live in a tmp dir. The hash check uses the tmp bytes (so the `source_sha256` drift is detectable downstream). |
| P1-RC-07 (R2) | The primary full-block validator's canonical whitespace rule disagrees with the builder's whitespace handling | Both parsers strip `line.strip()` and collapse soft-wrap to single spaces; the canonical whitespace rule collapses `[ \t\u00A0]+` to a single ASCII space. The M4 sanity invariant catches any future divergence by comparing INDEPENDENT and BUILDER parsers on the same mutated bytes. |

### 12.3 P2 — does not block this contract

| ID | Risk | Owner |
|---|---|---|
| P2-RC-01 | `/pricing` monthly-subscription numbers depend on `DONE_ACCEPTED_PRIVATE` but paid-live values remain `PROPOSAL_PENDING_OWNER` | 苏账 + Owner |
| P2-RC-02 | S-Lab → fal hosted commercial authorization chain conflict (`C-RISK-09C-04`) | Owner + counsel |
| P2-RC-03 | OG / Twitter asset set creation (`SEO-RISK-09B-R1-06`) | 苏设计 + frontend |
| P2-RC-04 | HTTP 404 for forbidden routes (`SEO-RISK-09B-R1-07`) | 苏运维 |
| P2-RC-05 | Duplicate JSON-LD emission (`SEO-RISK-09B-R1-05`, do-not-reopen) | 苏设计 + frontend (future Copy re-open) |
| P2-RC-06 | Retention window freezes (8 Owner placeholders) | Owner + counsel |
| P2-RC-07 | `/about` independent-review link omission (freeze §11.4) | 苏笔 + Owner |
| P2-RC-08 | Indexability posture for `/about` / `/contact` (`C-RISK-09C-09`) | 苏引 + Owner |

## 13. Downstream handoff (file-by-file)

### 13.1 Frontend

- Read §3, §4, §5, §6 of this contract.
- Apply the edits in this single iteration:
  - `apps/web/src/lib/page-meta.ts` lines 77 + 388 (§4.1 + §4.2).
  - `apps/web/src/lib/copy-guards.ts` — DO NOT add `BANNED_PHRASES_LEGAL` or `findBannedPhrasesLegal` (§3.3 R3 supersession). Existing `BANNED_PHRASES` + `findBannedPhrases` are unchanged.
  - `apps/web/src/lib/legal-text.tsx` add typed import or per-page artifact path (§5.2); add `assertLegalFreezeTrusted`, `hashLegalFreezeJson`, `LEGAL_FREEZE_SOURCE_HASH`, `LegalFreezeTrustError` per §5.2. Pin `LEGAL_FREEZE_SOURCE_HASH = '6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0'`.
  - `apps/web/src/pages/Privacy.tsx` replace local `SECTIONS` with the typed freeze (§5.3); call `assertLegalFreezeTrusted(hashLegalFreezeJson(), LEGAL_FREEZE_SOURCE_HASH)` at module init.
  - `apps/web/src/pages/Terms.tsx` replace local `SECTIONS` with the typed freeze (§5.4); same `assertLegalFreezeTrusted` call.
  - `apps/web/src/pages/Refund.tsx` replace local 7-section simplification with the typed freeze (§5.5 — R3 correction); same `assertLegalFreezeTrusted` call.
  - `apps/web/src/pages/Pricing.tsx` lines 111 + 112 (§4.3).
  - `apps/web/scripts/preview.mjs` lines 56–67 (§4.4).
- Add the tests in §7.2 (including `legal-verbatim.test.tsx` R3-refund assertion + `legal-freeze-trust.test.ts` + `copy-guards-no-legal.test.ts`).
- Run the existing tests; all must continue to pass.
- Capture the screenshots / `curl -I` outputs in §8 (including `/refund` verbatim §1–§12).
- DO NOT edit any file listed in §11.7 (negative-assertion list).
- DO NOT substitute any `{placeholder}` with an invented value.
- DO NOT scrape Markdown at runtime. Import the typed freeze or per-page artifact only.
- DO NOT add a `--scope legal` path to `apps/web/banned_claim_scan.py` (R3 retracts the R2 path).

### 13.2 苏盾 (Compliance)

- Re-run `apps/web/banned_claim_scan.py` (marketing scope, existing); assert exit 0. No `--scope legal` path is required (R3 retracts the R2 `--scope legal` path).
- Re-run `docs/copy/scripts/validate_legal_public_freeze.py`; assert exit 0 (57 targeted checks + M1/M2/M3).
- Re-run `docs/copy/scripts/validate_legal_full_block.py`; assert exit 0 (3 primary checks + M4).
- Re-execute `stage-09c-r1-compliance-recheck.md` recheck with the updated implementation; expect `C-RISK-09C-01` (Privacy verbatim), `C-RISK-09C-02` (Terms verbatim), AND `C-RISK-09C-R3-03` (Refund verbatim — R3 adds this finding) to flip to CLOSED; `C-RISK-09C-10` to flip to MITIGATED (source/surface scoped split in place); remaining P0 items (`C-RISK-09C-03` monthly numbers, `C-RISK-09C-04` S-Lab → fal authorization, `C-RISK-09C-05` Owner placeholders) unchanged in scope (Owner + 苏账 + 04B 苏盾).
- The 苏盾 04B contract posture (S-06 license, S-Lab → fal authorization chain) is unchanged; out of scope for this iteration.

### 13.3 苏引 (SEO)

- Re-run the SEO mechanics recheck against the final `apps/web/dist/server.cjs` (or fresh SSR snapshot if the implementation is not built yet).
- Expect `SEO-RISK-09B-R1-01` (P0), `SEO-RISK-09B-R1-02` (P1), `SEO-RISK-09B-R1-03` (P1), `SEO-RISK-09B-R1-04` (P1) to all flip to CLOSED.
- The duplicate-JSON-LD item (`SEO-RISK-09B-R1-05`) remains noted per task body; do-not-reopen.
- OG/Twitter asset set (`SEO-RISK-09B-R1-06`) and HTTP-404 for forbidden routes (`SEO-RISK-09B-R1-07`) remain P2; out of scope for this iteration.
- Indexability posture for `/about` / `/contact` (`C-RISK-09C-09`) is a 苏引 + Owner decision; out of scope.

### 13.4 苏账 (Pricing)

- This contract does not change any pricing number.
- The `/pricing` visible text was corrected for SEO drift (`SEO-RISK-09B-R1-04`) without touching pricing numbers; the existing numbers (`$4.99 / 100`, `$9.99 / 250`, `$19.99 / 800`, `17% annual`, `5 / 10 / 20` credit debit) remain as-rendered in Stage 08A.
- The 04A-R1 Gate verdict (`PRICING_DONE_ACCEPTED_PRIVATE`) is the binding pricing contract; this 苏笔 contract is downstream of it.
- `C-RISK-09C-03` (Pricing depends on `DONE_ACCEPTED_PRIVATE` not Owner-accepted paid-live) remains 苏账 + Owner; out of scope for this iteration.

### 13.5 苏设计 (Visual)

- The verbatim render introduces long paragraphs in Privacy / Terms / Refund. If the existing `legal-grid` CSS causes horizontal overflow on mobile, 苏设计 re-tunes the CSS; this is a CSS-only fix, not a Copy contract change.
- OG / Twitter asset set creation (`SEO-RISK-09B-R1-06`) remains a 苏设计 + frontend task; out of scope.

### 13.6 QA (Stage 10)

- Re-run `scripts/smoke_routes.py` (extended per §8); assert all routes including `/refund` verbatim §1–§12 plus the 3 ops resources.
- Re-run `apps/web/banned_claim_scan.py` (marketing scope only — no `--scope legal` per R3).
- Re-run `docs/copy/scripts/validate_legal_public_freeze.py` (assert exit 0).
- Re-run `docs/copy/scripts/validate_legal_full_block.py` (assert exit 0).
- Re-run `scripts/05_copy_validator.py` (extended per §7.3).
- Re-run the new tests in §7.2 (including `legal-freeze-trust.test.ts` and `copy-guards-no-legal.test.ts`).
- Stage 10 reviewer accepts when all checks exit 0 AND the screenshots in §8 confirm the visible text matches the freeze row-for-row on `/privacy`, `/terms`, AND `/refund`.

### 13.7 苏运维 (Ops)

- `/sitemap.xml`, `/robots.txt`, `/llms.txt` static-serving (§4.4) is the only ops-impacting change in this contract.
- Forbidden-route HTTP 404 (`SEO-RISK-09B-R1-07`) is out of scope for this iteration.
- Production HTTPS 301 + DNS + GSC/Bing/IndexNow submission are out of scope for this iteration (Owner authorization required).

### 13.8 Owner + 大内总管 (Coordinator)

- The verdict of this contract is `COPY_REPAIR_CONTRACT_READY`. Implementation is one bounded iteration per §10 + §13.1.
- After implementation, 苏盾 + 苏引 recheck verdicts should flip from `COMPLIANCE_NEEDS_REPAIR` + `SEO_NEEDS_REPAIR` to `COMPLIANCE_GO_PRIVATE` + `SEO_GO_PRIVATE` (with the four 09B-R1 items closed and 09C-01 / 09C-02 / 09C-10 closed).
- The remaining P0 items (`C-RISK-09C-03` pricing numbers, `C-RISK-09C-04` S-Lab → fal authorization, `C-RISK-09C-05` Owner placeholders) require Owner + counsel + 苏账 decisions; they are out of scope for 苏笔.
- This contract does NOT authorize paid-live, deployment, DNS, public release, real-user photos, fal API spend, Stripe live, indexing, or any public-facing action. The Owner override scope is unchanged.

## 14. End marker

This contract is `COPY_REPAIR_CONTRACT_READY` and is bounded by the gates above. It does NOT claim acceptance of the implementation; it is the contract under which the implementation can be accepted when §11 is green. The Copy-artifact checks are all green today (determinism + 57 targeted checks + 3 primary checks + 4 mutations all pass on the current freeze); only the implementation acceptance items remain `[ ]` for downstream executors. The R3 corrections (Refund verbatim render; no naive `BANNED_PHRASES_LEGAL` substring scanner; whole-JSON SHA-256 `LEGAL_FREEZE_SOURCE_HASH` pin) are verified by the §15 internal consistency scan.

## 15. R3 internal consistency scan (must pass before contract emits `COPY_REPAIR_CONTRACT_READY`)

R3 binding: the contract emits `COPY_REPAIR_CONTRACT_READY` only when an internal consistency scan confirms that no residual R2 instructions or R2 references remain as binding policy. The scan is a literal-substring search across this single file (`docs/copy/stage-09-unified-repair-copy-contract.md`) for the residual phrases named in the task body. The scan is INTERNAL — it does not depend on external scripts or databases; it is a literal-substring search inside this contract body. The following residual phrases MUST NOT appear as binding instructions (they MAY appear inside the R3 supersession notice at the top of the file, inside `【RETIRED】` / `REMOVED` markers, inside `findBannedPhrasesLegal` symbol references in test names + risk-table IDs, or inside R3 supersession / retraction language):

|| Residual phrase (R2 binding instruction) | Where it may still legitimately appear |
|---|---|
| `Refund.tsx unchanged` | only inside R3 supersession / retraction language; never as a binding instruction |
| `keep current` | only inside R3 retraction language (e.g. "the R2 'keep current' decision is RETRACTED") |
| `future re-open` | only inside R3 supersession language |
| `findBannedPhrasesLegal` | only as a regression-test symbol reference (test file `copy-guards-no-legal.test.ts`) or inside R3 supersession / retraction language |
| `BANNED_PHRASES_LEGAL` | only as a regression-test symbol reference or inside R3 supersession / retraction language |
| `first 16 bytes` | only inside R3 supersession / retraction language |
| App pin to per-draft `source_sha256` | only inside R3 supersession / retraction language |

Mechanics: the scan reads this file as UTF-8 text, splits each occurrence by line, and asserts every line containing any of the seven residual phrases is either (a) inside the `## R3 supersession notice` block, (b) inside a R3 retraction sentence that contains `REMOVED` / `RETRACT` / `RETIRED` / `supersede` / `deletes`, (c) a regression-test symbol reference (test names like `copy-guards-no-legal.test.ts`), or (d) inside an `apps/web/tests/...` filename reference. Any other occurrence fails the scan.

The scan is performed as part of the R3 evidence addendum (see `docs/copy/stage-09d-r2-evidence.md` §R3-3). Result is recorded there. The contract emits `COPY_REPAIR_CONTRACT_READY` only when the scan result is `PASS: 0 residual binding instructions found`.

```
COPY_REPAIR_CONTRACT_READY

[DONE]
```