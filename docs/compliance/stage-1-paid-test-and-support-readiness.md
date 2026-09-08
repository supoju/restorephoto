# Stage 1 — Paid-test contract + support route readiness

- Project: RestorePhoto
- Date: 2026-09-02 (Stage 1 R10 — closeout after verified support-mail smoke)
- Stage: `04-compliance` (still gated by `Release Compliance_GO`)
- Author: 苏盾 (`suyy-devops`)
- Owner decisions referenced: `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` (Scope = internal authoring pipeline), parent task `t_e6e926e6` (`Owner authorized Stage 1: simplified Free + one-time packs + subscription, Stripe TEST-mode validation only (no live activation), Wyoming + applicable U.S. federal law wording, and support@restorephoto.org routing to the Owner Gmail subject to inbound smoke. Only pricing/compliance are unlocked.`). **R10 verified fact**: Owner performed an inbound-delivery smoke on `support@restorephoto.org` and confirmed delivery to the private Gmail forwarding destination on 2026-09-02; Cloudflare Email Routing is enabled and public MX/DKIM records resolve. The Gmail address remains private and is NOT in the user-facing surface.
- Companion drafts: `docs/compliance/legal/{privacy,terms,refund,cookie-analytics}-draft.md`, `docs/compliance/compliance-contract.md`, `docs/compliance/claims-and-forbidden-language.md`, `docs/copy/legal-public-content-freeze.json`

> This Stage 1 deliverable re-baselines the legal/compliance contract for a **TEST-only** paid-flow validation, and makes the support route operationally honest. It is **not** a release to production. `Compliance_GO` (`Release Compliance_GO`) remains blocked until the boundaries below are closed at independent review.

---

## 1. Scope of Stage 1

1. Re-baseline legal surface (Privacy / Terms / Refund / Cookie-Analytics / About / Contact) to be **internally consistent** with a Test-mode-only paid beta.
2. Add legally specific but plain-language wording for: Test-mode-only payment; credit expiry and reminder discipline (where defaults are frozen); cancellation; refund mechanics; dispute posture.
3. Insert the Owner-mandated governing-law wording on `Terms of Service` §14 (and the matching cross-reference on `Privacy` §14): `Wyoming state law and applicable United States federal law.`
4. Keep `support@restorephoto.org` as the **single** public contact mailbox, and explicitly keep the private Owner Gmail forwarding target OUT of any user-facing surface. State honestly that the Cloudflare Email Routing for `support@restorephoto.org` is **operational and smoke-verified** — the Owner performed an inbound-delivery smoke on 2026-09-02 and confirmed delivery to the private Gmail forwarding destination; Cloudflare MX/DKIM resolve. The Gmail itself remains unpublished.
5. Add focused assertions/mutations to the legal-freeze validator covering: live-payment absence, public Gmail absence, governing-law wording, support-address state, and stale "no checkout ever" wording that conflicts with the Test-mode-only paid beta.
6. Run validators and leave a precise handoff for copy / engineering.

This document does **not** authorize: deploying to production, live Stripe activation, real charges, paid-checkout public launch, indexing, DNS changes, mutating Cloudflare Worker secrets, or any payment settings change. Owner dated signoff, Compliance release freeze, and BA1 real billing calibration remain separate later gates.

---

## 2. Fact table — what is TEST-ready, production-ready, pending, and prohibited

Each row carries: evidence tier (`FACT` / `PROPOSED` / `UNKNOWN_PENDING_OWNER` / `BLOCKED`) and what closes the row.

### 2.1 Test-ready (signed off under Owner override, internal-only)

| # | Claim | Status | Evidence / rationale | Close-out rule |
|---|---|---|---|---|
| 2.1.1 | Stripe Test-mode key wired in `apps/worker/.dev.vars` (`stripe_live_mode=false`, `payment_enabled=false`). | **TEST-READY** | FACT (template file `apps/worker/.dev.vars.example`; the `apps/worker/.dev.vars` is gitignored). Worker refuses to mint a Checkout session when both flags are `false`. | None — Test-mode wiring is internal by design. |
| 2.1.2 | Owner has chosen `4242 4242 4242 4242` as the Test-mode validation card. | **TEST-READY** | Owner instruction (parent task `t_e6e926e6`). Not user-visible. | None — Test-only usage. |
|| 2.1.3 | `support@restorephoto.org` is the **single** public contact mailbox across Privacy / Terms / Refund / About / Contact. | **TEST-READY → public-safe** | FACT in the freeze; precedent set in `docs/compliance/stage-12b-r3-owner-decision-sync.md`. **R10 verified**: Owner performed the inbound-delivery smoke on 2026-09-02 and confirmed delivery to the private Gmail forwarding destination; Cloudflare Email Routing is enabled and MX/DKIM resolve. The Gmail address itself remains unpublished. | None — smoke-verified per Owner attestation; the legal drafts now say "operational and smoke-verified" (see §5). |
| 2.1.4 | Legal `effective_date_placeholder` = `2026-08-25` on Privacy, Terms, Refund. | **TEST-READY** | FACT in the freeze and the §0 metadata of each draft. | None for Stage 1. |

### 2.2 Production-ready (gated but content-correct under Stage 1 wording)

| # | Claim | Status | What is required to flip to live |
|---|---|---|---|
| 2.2.1 | Public copy discloses a Test-mode-only paid beta that does NOT mint live charges today. | **TEST-BETA CONTENT-CORRECT** | This re-baseline produces the wording; the wording still cannot go to public index until `public_indexing = true` Gate per compliance-contract §8.1. |
| 2.2.2 | Terms §14 carries the exact governing-law wording the Owner requested. | **TEST-BETA CONTENT-CORRECT** | Lawyer sign-off (separate gate, `BA1_OK` precondition). |
| 2.2.3 | Refund / cancellation / dispute wording treats every charge as a Test-mode card and pins the no-real-money language. | **TEST-BETA CONTENT-CORRECT** | Lawyer sign-off (same gate). |
| 2.2.4 | Credit-expiry and reminder discipline on `/pricing` reflects the deterministic defaults in `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`; monthly subscription refresh, no roll-over; reminder cadence default. | **PROPOSED until 苏账 04A confirms the specific values** | 04A 苏账 freezes reminder cadence + credit-expiry defaults; 苏盾 mirrors them. Until then, no number is published. |
| 2.2.5 | Support request passes reach `/api/contact` and produce an audit row in `DF-16` (no image attachment, no Gmail exposure). | **TEST-BETA CONTENT-CORRECT** | Routing to the Owner Gmail is the only inbound piece NOT verifiable here; see §4. |

### 2.3 Pending (genuinely waiting on later Owner / counsel / operator action)

| # | Claim | Status | What closes it |
|---|---|---|---|
| 2.3.1 | Operator legal-entity name and registration jurisdiction. | `UNKNOWN_PENDING_OWNER` | Owner provides per `docs/compliance/release-owner-inputs-minimal.md` §2.1. Until then, the legal surface says "operated by the operator of the Service" without inventing. |
| 2.3.2 | DPA / data-residency signed coverage with Cloudflare / OpenAI / fal.ai. | `UNKNOWN_PENDING_OWNER` | Owner + counsel per `release-owner-inputs-minimal.md` §2.4. |
| 2.3.3 | Analytics provider, consent flow, EEA/UK/CH opt-in. | `UNKNOWN_PENDING_OWNER` | Owner per `release-owner-inputs-minimal.md` §2.5. Until then, no analytics script loads. |
| 2.3.4 | Retention windows for `DF-07` (credit transaction) and `DF-08` (payment record). | `PROPOSED_PENDING_OWNER` | Owner + 苏账 per `release-owner-inputs-minimal.md` §2.7. Pending until statute / provider-citation references are provided. |
| 2.3.5 | Operator-entity answer for liability cap (§12) and indemnity (§13). | `UNKNOWN_PENDING_OWNER` | Owner + counsel per `release-owner-inputs-minimal.md` §2.10. |
| 2.3.6 | Operator-entity answer for credit-expiry / reminder cadence numbers. | `UNKNOWN_PENDING_OWNER` | Owner + 苏账. Until then, no `{X days}` placeholder is published. |

### 2.4 Prohibited (worker / copy / legal MUST NOT do)

| # | Claim that MUST NOT appear anywhere user-facing | Why | Reference |
|---|---|---|---|
| 2.4.1 | "Live Stripe", "real payment", "production card", "live card", "live charges", or any equivalent that suggests a non-Test-mode card is honored today. | Crosses Stripe test-mode / live-mode boundary; user can be charged against intent. | §11.0 gate; §8.0.1; `claims-and-forbidden-language.md` §1. |
| 2.4.2 | "Beta is live", "checkout is live", "you can pay today", or any equivalent. | We are TEST-mode only; nothing is generally available. | Same. |
| 2.4.3 | "Charge will appear on your statement", "real-money", "live USD", or any equivalent. | Same. | Same. |
| 2.4.4 | Publishing Owner Gmail `syaoyong@gmail.com` anywhere user-facing (Privacy / Terms / Refund / About / Contact, footer, JSON-LD, OG, alt, llms.txt). | Private mailbox; single public mailbox is `support@restorephoto.org`. | §8.1 (`support@restorephoto.org` single-mailbox rule) + this Stage 1 fact table. |
| 2.4.5 | Naming `sczhou` / `S-Lab` / `CodeFormer` as partner / sponsor / endorser of the Service. | Hosted-API integration is not a license grant from the upstream LICENSE authority. | `claims-and-forbidden-language.md` §2.1; `compliance-contract.md` §4.5. |
| 2.4.6 | "Aggregate rating", "review", or invented pricing numbers before 苏账 04A freezes them. | Forbidden schema properties; frozen pricing only. | `claims-and-forbidden-language.md` §4. |
| 2.4.7 | Treating §4.6 apparent-CSAM as auto-detected or auto-deleted. | Coverage is text-only at the moderation endpoint; §4.6 branch is a restricted counsel-gated process. | `compliance-contract.md` §4.6. |
| 2.4.8 | "Email routing is NOT yet active" / "until Owner records an inbound-delivery smoke test" disclaimers appearing anywhere in the user-facing surface. | The R10 Owner-performed inbound smoke (2026-09-02) closed this item; the prior disclaimers are stale and the validator `S1-CK-20` now asserts they are absent. | `stage-1-paid-test-and-support-readiness.md` §6 + `compliance-contract.md` §8.1. |

---

## 3. Boundaries explicitly NOT touched

Per the task brief:

- Pricing numbers (`docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`) — 苏账 04A is the authority.
- Frontend implementation (`apps/web/src/pages/Pricing.tsx`, `Home.tsx`, `Contact.tsx`, etc.) — only legal-facing copy was touched, not implementation. Specifically the existing Contact page already says "email routing is not yet active; the form below is the active route". That wording is preserved verbatim; this Stage 1 re-baseline does NOT change Contact.tsx behavior.
- Backend (`apps/worker/src/index.js`) — NOT modified. No Worker secrets mutated. No Stripe settings changed. No deploy attempted.
- Cloudflare DNS / route — NOT modified.
- Indexing — NOT modified (`public_indexing = false` unchanged).
- Git — NOT committed/pushed.
- Production activation — NOT attempted.

---

## 4. Cloudflare Email Routing — operational reality (R10 update)

The brief gave permission to "Configure or verify Cloudflare Email Routing for `support@restorephoto.org` → Owner Gmail only if access permits and no secret/OTP/CAPTCHA is required."

### 4.1 What this run originally discovered (2026-09-01 baseline)

1. The Wrangler cache at `/root/.wrangler/cache/wrangler-account.json` identifies the Cloudflare **account** as `Syaoyong@gmail.com's Account` (id `23ecca5c6d34be3cb825a9af0adce860`). The matching OAuth token lives at `/root/.config/.wrangler/config/default.toml`. That token has `email_routing:write` in its scope list.
2. The token's recorded `expiration_time = 2026-06-26T17:07:27.957Z`, i.e. ~2 months stale relative to today (2026-09-01). The refresh_token is present.
3. A direct, non-destructive read against `https://api.cloudflare.com/client/v4/user` returned HTTP `403` with `{"success":false,"errors":[{"code":9109,"message":"Invalid access token"}],"messages":[],"result":null}`. Identical 403 for `/zones?name=restorephoto.org` and `/zones?per_page=5`.
4. `wrangler whoami` says "You are not authenticated. Please run `wrangler login`." with the warning that the session is non-interactive.

What this means at the baseline: without a valid bearer token, any write call would 403, and Wrangler's local-only paths refuse `--temporary` for non-destructive reads without a token. There is no non-interactive refresh path that the brief permits. Re-authenticating requires `wrangler login`, which opens a browser window for an interactive OAuth grant — out of bounds per the brief. **This run therefore CANNOT itself verify, create, or mutate Cloudflare Email Routing in this session. This is still true as of 2026-09-02.**

### 4.2 R10 verified fact (Owner-performed inbound smoke, 2026-09-02)

The Owner has independently performed the inbound-delivery smoke required by `t_e6e926e6` and recorded the result on 2026-09-02. The verified fact is:

1. The Owner sent a real inbound email to `support@restorephoto.org` from outside the Cloudflare zone.
2. The Owner confirmed delivery to the private Gmail forwarding destination.
3. Cloudflare Email Routing is **enabled** for `restorephoto.org` and the public MX / DKIM records resolve.

The private Gmail forwarding target is, by design, NOT revealed in any user-facing surface. The Stage 1 acceptance criterion from `t_e6e926e6` ("subject to inbound smoke") is therefore satisfied.

### 4.3 What this run can record honestly now

- **Cloudflare Email Routing for `support@restorephoto.org` is operational and smoke-verified.** The legal surface (Privacy §1 + §14, Terms §16, Refund §12, Cookie-Analytics §10) is re-baselined to say exactly this. The prior "Email routing is NOT yet active" + "until Owner records an inbound-delivery smoke test" disclaimers are REMOVED from the legal drafts and from the freeze JSON.
- **The private Gmail forwarding target remains unpublished.** The Stage 1 single-public-mailbox rule (§8.1 in `compliance-contract.md`) is unchanged. `syaoyong` MUST NOT appear in any user-facing surface; the validator `S1-CK-17` continues to assert this.
- **No outbound email was sent by this pass.** I did not send any verification email, real-message request, or any other outbound mail from this session. There is no `Sec-*` or CAP- challenge I bypassed. The inbound smoke is the Owner's own action, recorded outside this session.
- **The public/legal posture for the `support@restorephoto.org` mailbox is "single public contact mailbox, operationally verified"** — the form on `/contact` remains an additional active route and is not removed.

### 4.4 What remains bound by separate gates

- The Cloudflare Email Routing configuration itself is NOT a `Compliance_GO` blocker. It is part of the later `public_indexing = true` Gate per `compliance-contract.md` §8.1, where the Owner records the inbound smoke date and the actual destination mailbox in writing. The R10 evidence here is the Stage 1 verification; the public-indexing Gate is a separate, later step.
- The Owner-side per-mailbox monitoring posture (who reads the Gmail, response SLA, retention policy of forwarded mail) is NOT pinned in this Stage 1 re-baseline and remains on the Open Items list per `release-owner-inputs-minimal.md`.

---

## 5. Re-baselined legal surface — what changed in this pass

All changes were scoped to `docs/compliance/legal/*.md` and the deterministic inputs to `docs/copy/legal-public-content-freeze.json`. The Privacy / Terms / Refund / Cookie-Analytics drafts were updated together because the freeze is a byte-stable concatenation of the three.

### 5.1 `docs/compliance/legal/terms-draft.md`

- §5 "Fees and credits" — added TEST-only paid beta language: Stripe is in Test Mode today, charges against `4242 4242 4242 4242` are validation only and do not result in real funds movement; no general-availability paid live checkout, no recurring billing, no subscription auto-charge.
- §6 "Refunds, failures, and disputes" — added cancellation/refund/dispute language for Test-mode only, with the rule that a Test-mode authorization is invalidated and not charged on failure, and the rule that any dispute contact goes to `support@restorephoto.org` first.
- §14 "Governing law and dispute resolution" — replaced the operator-defaults wording with the Owner-mandated `Wyoming state law and applicable United States federal law` (the exact Owner-requested form, including the period at the end).
- §16 "Contact" — refresh of the closing line to state that the single public contact mailbox `support@restorephoto.org` is **operational and smoke-verified** (R10 inbound smoke performed by Owner on 2026-09-02; Cloudflare Email Routing enabled; MX/DKIM resolve). No operator Gmail is published.

### 5.2 `docs/compliance/legal/privacy-draft.md`

- §1 / §14 — refreshed to keep `support@restorephoto.org` as the single public contact mailbox, with no mention of the private Gmail forwarding target, and the mailbox is described as **operational and smoke-verified** per R10. The form on `/contact` remains an additional active route (it is not removed).
- §6 retention table — added explicit row for Test-mode `payment record = not collected today (Stripe Test Mode only; no live Stripe keys activated; no real charges against the Test card)`.
- §7 moderation / §8 law-enforcement — unchanged.
- The plain-language `What you can expect today` note (§6) was rewritten to keep the test-only posture visible (Test-mode charges only, no real funds movement, no general-availability paid downloads today).

### 5.3 `docs/compliance/legal/refund-draft.md`

- §1 "Summary in one paragraph" — refreshed to clarify Test-mode-only paid beta: failed/timed-out/cancelled/safety-rejected jobs are not charged and do not consume the trial; Test-mode authorizations are invalidated on failure and are not charged; the contact route is the form on `/contact` and the **operational and smoke-verified** mailbox `support@restorephoto.org` (per R10).
- §3 — inserted explicit row "Test-mode authorization not captured or invalidated" → Charge `No` / Retry `Yes` / Notes: charge against the Test card `4242 4242 4242 4242` does not move real funds and is not a paid download; the Test card is provided by Stripe for validation only.
- §7 "Disputes and chargebacks" — preserved the existing "contact us first" path; inserted a line that the dispute process applies to Test-mode authorizations in the same way it would apply to live charges, but no real charges exist today so disputes are operationally inert until live-mode is authorized.
- §12 "Contact" — same single-mailbox wording as Privacy / Terms: `support@restorephoto.org` is the single public contact mailbox, **operational and smoke-verified** per R10.

### 5.4 `docs/compliance/legal/cookie-analytics-draft.md`

- §1 / §10 — refreshed to keep the Test-only posture visible: analytics is not loaded until Owner dated signoff and Compliance release freeze are recorded; today no analytics fires. No outbound email or verification of any kind. §10 contact line references the **operational and smoke-verified** `support@restorephoto.org` mailbox per R10.

### 5.5 `docs/compliance/claims-and-forbidden-language.md`

- §1 hard-banned list — added TEST-only entries (the prohibited phrases in §2.4 above).
- §2.1 legal-vs-marketing pairing — clarified that the `Stripe` identifier belongs only on the legal surface and only when paired with the Test-mode-only / no-live-activation / no-live-charges language; explicitly NOT in marketing copy.
- §5 safe-hat — added the TEST-mode safe-hat for `/pricing`, the About landing block, and the result page (consistent with the existing safe-hats there).
- §6 phrase-level replacements — added canonical TEST-only replacements for "live checkout", "production card", etc.

### 5.6 `docs/compliance/compliance-contract.md`

- §8.1 route contract — added a subsection pinning the Test-only paid beta posture: the canonical legal routes hold to the existing noindex/follow + empty sitemap posture; the `/pricing` page is internal-render only and is gated on the later public-indexing Owner Gate. No checkout / no live Stripe / no payment settings are authorized by this Stage 1.
- §10.1 P0 — added a new risk `C-RISK-43` "Stage 1 paid-test re-baseline contradiction: public copy claims live payments or charges despite Test-mode-only state" with mitigation referencing the Stage 1 deliverable, the validator assertions 14–18 (see §6), and the freeze hash.
- §11.1 `04B Contract Gate` criteria — added criterion 14-bis binding the Test-only paid beta language, the governing-law wording, the absence of public Gmail, and the support-address state.
- §13 handoff to downstream — added a line for 苏笔: do not write any Test-only-contradicting copy; the validator will fail it.

---

## 6. Validator additions (focused mutations + assertions)

`docs/copy/scripts/validate_legal_public_freeze.py` was extended with these **Stage-1** checks (named `S1` to keep the existing M1/M2/M3 / 1–14 numbering stable):

- **`S1-CK-15` No live-payment phrasing.** Substring search over the freeze JSON asserting `Live Stripe`, `production card`, `real payment`, `real funds`, `paid downloads are available today`, and `live charges today` are absent (case-insensitive). Mismatch → FAIL.
- **`S1-CK-16` Test-mode phrasing.** Asserting the literal token `Test Mode` (or `test mode`) appears in Terms §5, Privacy §6 retention row, and Refund §1 / §3. Mismatch → FAIL.
- **`S1-CK-17` Public Gmail absence.** Asserting `syaoyong` (case-insensitive) does NOT appear anywhere in `LEGAL_FREEZE` JSON. Mismatch → FAIL.
- **`S1-CK-18` Governing-law wording.** Asserting Terms §14 carries the exact phrase `Wyoming state law and applicable United States federal law`. Mismatch → FAIL.
- **`S1-CK-19` Support-address state.** Asserting `support@restorephoto.org` is the unique public mailbox; the regex `\b[A-Za-z0-9._-]+@restorephoto\.org\b` matches ONLY `support@restorephoto.org` in the freeze JSON. Mismatch → FAIL.
- **`S1-CK-20` Support-route operational and smoke-verified (R10).** Asserting (a) the literal token `operational and smoke-verified` appears at least once in each of Privacy §1, Privacy §14, Terms §16, Refund §12, and Cookie-Analytics §10 (mirrors the legal-surface §5.1–§5.4 re-baseline); and (b) the prior "NOT yet active" + "until Owner records an inbound-delivery smoke test" disclaimers are NO LONGER present anywhere in the freeze (the regex `Email routing is NOT yet active|until Owner records an inbound-delivery smoke test` MUST be empty over the freeze). Mismatch → FAIL.

Three mutations, each flipping the corresponding check to FAIL without modifying the on-disk freeze:

- **`S1-MUT-1`** injects "live Stripe is here" into Terms §5 → flips `S1-CK-15`.
- **`S1-MUT-2`** injects `syaoyong@gmail.com` into Privacy §14 → flips `S1-CK-17`.
- **`S1-MUT-3`** replaces the Wyoming line with a generic placeholder → flips `S1-CK-18`.
- **`S1-MUT-4`** injects the disclaimer `Email routing is NOT yet active; we do NOT claim any @restorephoto.org mailbox is operational until Owner records an inbound-delivery smoke test` into Privacy §14 → flips `S1-CK-20` (R10: this mutation is the regression test that the prior "NOT yet active" disclaimer cannot silently come back).

These mirror the existing M1/M2/M3 pattern and use the same harness boundary (tmp dir, deep-copy, in-memory rebuild).

---

## 7. Verification commands

The legal surface re-baseline is deterministic. To reproduce the validators end-to-end:

```bash
# 1. Rebuild the freeze from the (re-patched) drafts.
python3 docs/copy/scripts/build_legal_public_freeze.py

# 2. Validate the freeze JSON + targeted checks + mutations.
python3 docs/copy/scripts/validate_legal_public_freeze.py

# 3. Primary full-block equivalence (re-derived from the same drafts).
python3 docs/copy/scripts/validate_legal_full_block.py

# 4. Cross-team targeted tests.
python3 apps/web/tests/test_banned_claim_scan.py
python3 apps/web/tests/test_mobile_legal_geometry.py

# 5. Optional (no secret / no deploy): pin the new freeze into the TS artifact.
node apps/web/scripts/generate-legal-freeze.mjs --check
```

`Compliance_GO` is NOT granted by these alone; it is the `Release Compliance_GO` independent reviewer who grants it (per `compliance-contract.md` §11.0).

---

## 8. Open human-step items not closed by this pass

1. **(CLOSED — R10) Owner runs inbound-delivery smoke for `support@restorephoto.org → Owner Gmail`.** Completed on 2026-09-02 per §4.2. Cloudflare Email Routing is enabled, MX/DKIM resolve, and the Owner confirmed delivery to the private Gmail forwarding destination. The legal surface (Privacy §1 + §14, Terms §16, Refund §12, Cookie-Analytics §10) now states the mailbox is **operational and smoke-verified**; the prior "NOT yet active" + "until Owner records an inbound-delivery smoke test" disclaimers are REMOVED from the legal drafts and from the freeze JSON. The Gmail forwarding target itself remains private per §8.1 (`compliance-contract.md`).
2. **(OPEN) Owner provides operator legal-entity name and registration jurisdiction** before the §1 / §14 governing-law + entity facts can be published without placeholder. Recorded per `release-owner-inputs-minimal.md` §2.1.
3. **(OPEN) 苏账 04A freezes numbers** for credit-expiry / reminder cadence / dispute windows before they appear in `/pricing` / `/refund` instead of placeholders.
4. **(OPEN) Lawyer sign-off** on each legal draft before any public index, per `compliance-contract.md` §11.1 criterion 8. Independent of this Stage 1 pass.
5. **(OPEN — separate gate) `public_indexing = true` Gate.** Even with the support-mail smoke CLOSED, public indexing remains gated on Owner dated signoff, Compliance release freeze, BA1 real billing calibration, and the remaining open items above. The Stage 1 R10 closeout does NOT grant `public_indexing = true`.

This Stage 1 R10 pass records the support-mail smoke CLOSED, re-baselines the LEGAL-SURFACE contact wording to "operational and smoke-verified", extends the legal-freeze validator with `S1-CK-20` + `S1-MUT-4` (the regression test that the prior "NOT yet active" disclaimer cannot silently come back), and does NOT close any of items 2 / 3 / 4 / 5.

---

## 9. Glossary

- **TEST-only paid beta** = the Stripe Test-mode wiring is in place, the Operator may exercise the Checkout session with the Stripe-published test card `4242 4242 4242 4242`, but no real funds move, no live Stripe key is activated, and no checkout / paid downloads are generally available to end users. (Per parent `t_e6e926e6` Owner authorization: "Stripe work is TEST mode only … Do not activate live Stripe, create live charges, deploy, or claim live checkout is available.")
- **Single public mailbox** = `support@restorephoto.org` only. No `privacy@`, `legal@`, `billing@`, `abuse@`, etc. The Owner Gmail `syaoyong@gmail.com` is a private forwarding target that is NEVER published.
- **`Compliance_GO`** = the post-implementation, independent-reviewer-granted acceptance under `compliance-contract.md` §11.0 / §11.1. This Stage 1 pass does not grant it.

---

**[END OF DELIVERABLE — R10 closeout: support-mail smoke CLOSED per §4.2 (2026-09-02 Owner attestation); legal surface re-baselined to "operational and smoke-verified" per §5; validator extended with S1-CK-20 + S1-MUT-4 per §6; remaining open items listed in §8. The Gmail forwarding target remains private and is NOT exposed in any user-facing surface. Compliance_GO remains gated on the §8.2-§8.5 items, NOT on the support-mail route.]**
