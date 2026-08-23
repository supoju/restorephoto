# Stage 04B-R4 — Legal Draft Contract Synchronization Gate

- Date: `2026-08-22`
- Reviewer: `suyy-devops` (苏盾 second-party Compliance)
- Stage: `04B-R4` — Legal draft contract synchronization (read-only review of `docs/compliance/**`)
- Verdict: `LEGAL_DRAFT_SYNC_READY`
- This is a 苏盾 Compliance call against the binding contract (PRD v7 + 04A monthly-subscription Gate `PRICING_DONE_ACCEPTED_PRIVATE` + Owner `build-and-billing-override-2026-08-19` + Owner `design-r3-one-time-trial-picsart-hero-2026-08-21` + Owner `G2-A1 fal hosted API development boundary-2026-08-21`), not a `Release Compliance_GO`.

---

## 1. Verdict

`LEGAL_DRAFT_SYNC_READY`

The four legal drafts (`privacy-draft.md`, `terms-draft.md`, `refund-draft.md`, `cookie-analytics-draft.md`) plus the compliance master contract (`compliance-contract.md`) and the claims policy (`claims-and-forbidden-language.md`) now mirror the accepted private contract on every binding charge, trial, license-fail-closed, document-control, simplification, and provider-identification dimension called out by the binding inputs. The defect that would have re-introduced a contract drift if the 09D verbatim-rendering proposal had landed unmodified — `terms-draft.md` §5 saying `succeeded → downloaded` and `refund-draft.md` §1 saying `succeeds AND is downloaded` — is closed. Every Owner/legal placeholder is preserved literally; no retention, refund, liability, identity, jurisdiction, contact, age, provider, analytics, tax, or residency value was invented.

The Stage 09C P0 `C-RISK-09C-03` (paid-live numbers depending on the not-yet-accepted `monthly-subscription-pricing-proposal.md`) is **NOT** closed by this R4 pass; it remains an explicit P0 for 苏账 (independent Pricing Gate) + Owner per the 09C recheck and the 04A gate verdict. This R4 pass closes the legal-draft synchronization subset of the 09C findings (`C-RISK-09C-01 / 02 / 10` partial) and is necessary (but not sufficient) for any future `Compliance_GO_PRIVATE` / `Compliance_GO`.

The verdict is `LEGAL_DRAFT_SYNC_READY` (not `NEEDS_REPAIR`, not `BLOCKED_OWNER_INPUTS`) because:

- every P0 / P1 wording / structural defect identified by the 04B-R4 task body is closed in the authoritative drafts;
- every Owner / 苏盾 place remains literal — none is silently resolved;
- the S-Lab → fal hosted commercial authorization chain is preserved fail-closed; the Owner G2-A1 boundary decision is recorded as **development-stage permission**, NOT as a release-license grant;
- the public-render contract (`compliance-contract.md` §8.0) is now the binding downstream rule for 苏笔 / Stitch / QA / 苏盾, including the Owner-approved simplification-table format for any future compression;
- the legal-vs-marketing provider/model name allowlist (`claims-and-forbidden-language.md` §2.1) is now the binding split between the legal surface (which may name `OpenAI omni-moderation-latest` / `fal-ai/codeformer` / `sczhou/CodeFormer` paired with limitations) and the marketing surface (which still cannot);
- the deterministic negative-test harness now runs **36/36 PASS** (T1..T36), including 4 new R4-specific tests that catch stale `succeeded → downloaded` charge semantics (T33) and recurring-free / 1-per-week language (T34) plus the legal-vs-marketing split (T35) plus the public-render contract structure (T36);
- the 04B-R9 mutation guard, the 04B-R9 false-positive guard, the canonical structure validator, and the Stage 09 smoke routes all PASS with the production `compliance-contract.md` sha256 unchanged.

The verdict is **not** `BLOCKED_OWNER_INPUTS` because no public surface is currently proposed for activation by this Gate. The Owner placeholder set is intentionally wide open (per 09C §5 and §6) and the placeholders are preserved literally; an Owner signoff is required for any non-`COMPLIANCE_GO_PRIVATE` Gate but is not required to close this R4 pass.

---

## 2. What changed

| File | Type | What changed | Verified by |
|---|---|---|---|
| `docs/compliance/legal/terms-draft.md` §4 | edit | Strengthened the commercial-launch fail-closed clause to **explicitly distinguish Owner G2-A1 development permission from release licensing**: `It is NOT a release-license grant. The 2026-08-19 first-party evidence … LICENSE field "Check model page for current terms" … S-06 stays LICENSED_BLOCKED_DEFAULT with owner_override_not_licensed=true preserved verbatim.` Authorization chain stays `NOT closed by G2-A1` until Path A (written `sczhou` / S-Lab grant) or Path B (commercially licensed alternative model) closes the gap. | T28 (regression guard), T32 (mutation guard), T36 (public-render contract presence) |
| `docs/compliance/legal/terms-draft.md` §5 | edit | **Closed the central defect.** Removed `We charge only on \`succeeded → downloaded\` of a billable unit.` Replaced with the binding charge semantics: debit exactly once on durable `generation_succeeded`, idempotency by `job_id`; download / re-download / signed-URL regeneration = zero-debit; failed / timed_out / rejected / moderation-rejected / `blocked_at_output` / cancelled-before-provider = zero-debit + no trial consumption; new retry creates a new billable event; **free = one-time trial, 1 per IP per lifetime, never refreshes on any weekly / monthly / recurring cadence**. The `pending-苏账-04A-Gate-Accepted` framing is preserved; all paid-live numbers stay `PROPOSAL_PENDING_OWNER`; payment + provider integrations remain `disabled`; no checkout / no live fal call is implied. | T33 (R4 stale `succeeded → downloaded` removed + new `generation_succeeded` semantics present), T34 (recurring-free absent + one-time trial cadence present) |
| `docs/compliance/legal/refund-draft.md` §1 | edit | Removed `A job is only charged when it succeeds AND is downloaded.` Replaced with the binding semantics: billable unit debited exactly once on durable `generation_succeeded`, idempotency by `job_id`; download is **not** the charge trigger and is zero-debit; re-downloads and signed-URL regeneration are zero-debit; failed / timed_out / rejected / moderation-rejected / `blocked_at_output` / cancelled-before-provider are not charged and do not consume the one-time trial. | T33, T34 |
| `docs/compliance/legal/refund-draft.md` §2 | edit | Replaced the three-prong "we charge only when all of these are true: `succeeded` in state machine + signed download URL issued + not reversed" with the binding semantics: `generation_succeeded` reached; not reversed; idempotency by `job_id` (replay of same `job_id` does not debit again). Download / re-download / signed-URL regeneration are explicitly zero-debit. | T33 |
| `docs/compliance/legal/refund-draft.md` §2.1 (new) | add | **New sub-section** recording the one-time trial cadence: 1 per IP per lifetime, never refreshes on any weekly / monthly / recurring cadence; only a durable `generation_succeeded` consumes the trial once; failed / timed_out / cancelled-before-provider / rejected / moderation-rejected / `blocked_at_output` jobs do **not** consume the trial; trial counter is pseudonymous (per IP / abuse-boundary key, not real-world identity). | T34 |
| `docs/compliance/legal/refund-draft.md` §3 table | edit | Reworded the `succeeded but user could not download` row so the charge rule reads `No (charge reversed at \`generation_succeeded\` if no durable result was actually delivered; zero-debit on download side)`. The rest of the table was already aligned with the binding contract. | T33 |
| `docs/compliance/legal/privacy-draft.md` §4 | edit | Added a bullet **distinguishing Owner G2-A1 development-stage permission from release licensing** — same wording as Terms §4. The 09C P0 `C-RISK-09C-04` (S-Lab → fal hosted commercial authorization chain conflict) is now recorded in the user-facing privacy surface as **not closed by G2-A1**, with `owner_override_not_licensed=true` preserved verbatim and Path A / Path B framing intact. | T28, T32, T36 |
| `docs/compliance/compliance-contract.md` §8.0 (new) | add | **New public-render contract** — 8 binding fidelity rules: (1) plain paragraphs = semantic fidelity, byte-for-byte rendering NOT required; (2) tables / lists = row-for-row fidelity required; (3) subheadings = heading text + hierarchy must match; (4) code / backtick tokens = render as `<code>` not inline italics / bold; (5) provider / model identifiers = bound by §2.1 legal-vs-marketing split; (6) Owner placeholders = render as literal `<code>`; (7) document-control metadata = MUST NOT appear in public body; effective-date placeholder MUST remain; (8) stale language = FORBIDDEN. | T36 |
| `docs/compliance/compliance-contract.md` §8.0.1 (new) | add | **Stale charge-semantics — required invariant.** Codifies the binding charge semantics as a contract-level rule and lists the forbidden phrases (`succeeded → downloaded`, `succeeds AND is downloaded`, `1 per week`, `weekly free preview`, `refresh on the same day each month`, etc.). | T33, T34, T36 |
| `docs/compliance/compliance-contract.md` §8.0.2 (new) | add | **Owner-approved simplification table — format.** Defines the exact Markdown format Owner / counsel must use to approve any future compression that drops table rows. A simplification that is NOT recorded in this table is `Compliance_NO_GO`. | T36 |
| `docs/compliance/claims-and-forbidden-language.md` §2.1 (new) | add | **Legal-vs-marketing provider / model name allowlist.** Codifies which processors (`OpenAI omni-moderation-latest`, `fal-ai/codeformer`, `sczhou/CodeFormer`, `Cloudflare Pages / Workers / R2 / D1 / Queues`) may be named in the legal surface (paired with limitation / pending-Owner / fail-closed / `BLOCKED` posture) and which phrasing (`backed by OpenAI`, `CodeFormer-powered`, `Cloudflare-grade security`) is forbidden on the marketing surface. | T35 |
| `scripts/04b_r3_negative_tests.py` | extend | Added T33 (stale `succeeded → downloaded` removed + new `generation_succeeded` semantics), T34 (recurring-free / 1-per-week language removed + one-time trial cadence present), T35 (legal-vs-marketing provider allowlist in `claims-and-forbidden-language.md` §2.1), T36 (public-render contract §8.0 has all 8 fidelity rules + §8.0.1 forbidden phrases + §8.0.2 simplification-table format). Harness now runs **36 tests** (T1..T36). | `python3 scripts/04b_r3_negative_tests.py` 36/36 PASS |
| `scripts/04b_r9_mutation_guard.py` | patch | Updated `make_temp_copy()` to also copy `claims-and-forbidden-language.md` into the temp dir; without this, T35 would FileNotFoundError in the temp baseline. | `python3 scripts/04b_r9_mutation_guard.py` PASS (mutation (a) → T24 fail, mutation (b) → T23 fail) |
| `scripts/04b_r9_falsepos_guard.py` | patch | Updated the file copy list to include `claims-and-forbidden-language.md`; without this, T35 would FileNotFoundError in the temp false-positive injection. | `python3 scripts/04b_r9_falsepos_guard.py` PASS (3/3 false positives tolerated, T31 PASS) |

All paths are absolute from repo root `/home/projects/face-photo-restorer/`.

---

## 3. Binding-input check

Each binding input referenced by the 04B-R4 task body was reviewed against the synchronized drafts.

### 3.1 Owner build-and-billing-override-2026-08-19

| Owner decision | Where recorded |
|---|---|
| §1 Billing event = `generation_succeeded` (durable output available; download not required) | `terms-draft.md` §5 ("We debit credits exactly once on durable `generation_succeeded` of a billable unit … The downloadable output and the durable result are produced at the same `generation_succeeded` event; the debit is not deferred to download."); `refund-draft.md` §1 + §2 + §2.1 |
| §2 Failed / timed-out / moderation-rejected / cancelled-before-provider jobs = zero-debit | `terms-draft.md` §5 bullet 3; `refund-draft.md` §1 + §3 table |
| §3 Idempotency: one successful generation may debit at most once; re-downloads never debit; a user retry that creates a new successful generation is a new billable event | `terms-draft.md` §5 bullets 1–4 ("Idempotency by `job_id`"; "Download, re-download, signed-URL regeneration, and signed-URL re-issue are zero-debit"; "A retry that creates a new `job_id` and reaches durable `generation_succeeded` is a new billable event"); `refund-draft.md` §1 + §2 (idempotency bullet) |
| §4 CodeFormer: Owner accepts `fal-ai/codeformer` for this project | preserved in `terms-draft.md` §4 + `privacy-draft.md` §4 (commercial-launch fail-closed posture intact, `owner_override_not_licensed=true` preserved) |
| §5 License-risk accounting: override does NOT rewrite third-party license evidence; `owner_override_not_licensed=true` preserved verbatim; no public claim | preserved verbatim in `terms-draft.md` §4 + `privacy-draft.md` §4 (R4 §4 edits explicitly added "It is NOT a release-license grant"); `third-party-service-matrix.csv` S-06 / S-16 notes untouched |
| §6 BA1 paid benchmark not authorized | preserved (no edits to `compliance-contract.md` §4.7 / §11.0 gate ordering; §4.7 still hard-bans BA1 paid benchmark); R9 mutation guard PASS |
| §7 Continuation: PRD / contract amendment → pricing and compliance alignment → copy → Stitch/design-source generation → stop at G2 Owner Design Review | preserved verbatim in `compliance-contract.md` §4.7; R9 mutation guard PASS |

### 3.2 Owner design-r3-one-time-trial-picsart-hero-2026-08-21

| Owner decision | Where recorded |
|---|---|
| §1 Free access = one-time trial allowance only; never refreshes weekly / monthly / recurring | `terms-draft.md` §5 bullet 5 ("Free access is a **one-time trial** only. It is **1 per IP per lifetime** and **never refreshes** on any weekly, monthly, or recurring cadence."); `refund-draft.md` §2.1 |
| §2 Failed / timed-out / cancelled-before-provider / moderation-rejected jobs do NOT consume the trial; only a durable `generation_succeeded` consumes it once | `terms-draft.md` §5 bullet 5; `refund-draft.md` §2.1 |
| §3 All active references to `weekly free preview`, `1/week`, or periodic refresh superseded; must be corrected before revised Stitch screen accepted | T34 enforces: 8 forbidden phrases (`1 per week`, `1/week`, `once per week`, `weekly free`, `refresh on the same day each month`, `weekly refresh`, `weekly reset`, `recurring free`) grep-clean across all four legal drafts |
| §4 Continue using Stitch; do not abandon | not in scope of this pass (preserved) |
| §5 Visual direction rework (picsart / dark / neutral typography / no generic AI gradient / sparkles / glass) | not in scope of this pass (苏设计 territory) |
| §6 Hero must include real draggable before/after comparison slider (Desktop + Mobile) | not in scope of this pass (preserved; not legal) |
| §7 Old black-and-white elderly-woman Before image is the project's existing Stitch asset | not in scope of this pass (preserved; 苏设计 / 06 territory) |
| §8 New After generated from that exact Before using fal restoration; allowed differences = restoration-only (clarity / denoising / deblurring / fading / contrast recovery / restrained scratch cleanup) | not in scope of this pass (preserved; 07/08 territory) |

### 3.3 Owner pricing-codeformer-direction-2026-08-19

| Owner decision | Where recorded |
|---|---|
| §1 Commercial model = monthly subscription | preserved (Owner direction note); the legal drafts do NOT publish any specific commercial number (all `pending-苏账-04A-Gate-Accepted`) |
| §2 Free option must remain | preserved (`terms-draft.md` §5; `refund-draft.md` §2.1; one-time trial = the free option) |
| §3 Free may create one fixed-size image per allowed entitlement period; exact cadence + dimensions for Pricing to calculate | preserved as `PROPOSAL_PENDING_OWNER`; legal drafts do NOT publish a specific number |
| §4 Paid plans should display larger credit balances | preserved (out of scope for legal drafts; 苏账 territory) |
| §5 Each successful downloaded image may deduct multiple credits; credit-to-output mapping must stay simple and clearly disclosed | preserved as `PROPOSAL_PENDING_OWNER`; legal drafts do NOT publish a specific number; the binding semantics is `debit exactly once on durable generation_succeeded` (not on download — download is zero-debit) |
| §6 Failed / timed-out / moderation-rejected jobs must not deduct user credits | `terms-draft.md` §5 bullet 3; `refund-draft.md` §1 + §3 table |
| CodeFormer / fal.ai Owner statement (commercial use acceptable input) | preserved in `privacy-draft.md` §4 + `terms-draft.md` §4 with the explicit "Owner G2-A1 boundary decision … It is NOT a release-license grant" framing |

### 3.4 PRD v7 binding references

| PRD v7 § | Reference | Where it appears in legal drafts |
|---|---|---|
| §5.2 (identity-priority default + safe-hat) | `terms-draft.md` §4 (AI restoration limits + safe-hat); `privacy-draft.md` §4; `claims-and-forbidden-language.md` §1 + §5 |
| §5.5 (NOT-DO list) | `claims-and-forbidden-language.md` §1 |
| §6.2 (state machine + idempotency + zero-debit on download) | `terms-draft.md` §5 (full binding semantics); `refund-draft.md` §1 / §2 / §2.1 / §3 |
| §7 (privacy data + IP-truncation + retention) | `privacy-draft.md` §2 / §2.4 / §6; `cookie-analytics-draft.md` §2 |
| §9 (moderation chain) | `privacy-draft.md` §7; `terms-draft.md` §7 |
| §10 (license fail-closed + commercial-launch block) | `terms-draft.md` §4; `privacy-draft.md` §4; `compliance-contract.md` §4.5 |
| §13 (legal boilerplate: liability cap, indemnification, governing law, contact) | `terms-draft.md` §11 / §12 / §13 / §14 / §16 (all `pending-Owner-and-Legal` placeholders preserved) |
| §16 (BA1 prerequisites + override scoping) | `compliance-contract.md` §4.7 (untouched); `terms-draft.md` §4 cross-references §4.7 |

### 3.5 04A monthly-subscription Pricing Gate (PRICING_DONE_ACCEPTED_PRIVATE)

| Pricing Gate posture | Where it appears in legal drafts |
|---|---|
| 100% private, no public release, no paid-live, no real-user photo, no DNS / index / payment | `terms-draft.md` §5 (paid-live numbers remain `PROPOSAL_PENDING_OWNER` regardless of `DONE_ACCEPTED_PRIVATE` math); `privacy-draft.md` §4 (public surface still BLOCKED under `LICENSED_BLOCKED_DEFAULT`) |
| One-time trial = 1/IP/lifetime, never refresh | `terms-draft.md` §5 bullet 5; `refund-draft.md` §2.1 |
| SD / HD / HD-premium credit debit table | not published in legal drafts; `pending-苏账-04A-Gate-Accepted` |

### 3.6 Stage 09C compliance recheck (read-only)

| 09C finding | R4 closure |
|---|---|
| `C-RISK-09C-01` user-facing `/privacy` text does not include §4 / §6 / §7 / §8 verbatim from `privacy-draft.md` | NOT closed by this R4 pass; the binding text is now in `privacy-draft.md` (R4 §4 G2-A1 distinction; prior R3 §4 LICENSE fail-closed + R7 §4 "at runtime" qualifier). The implementation divergence in `Privacy.tsx` is the next 苏笔 task per 09C §3.1. |
| `C-RISK-09C-02` user-facing `/terms` text does not include §3 / §4 / §7 / §8.4 / §10 / §11 / §13 / §14 verbatim | NOT closed by this R4 pass; same as above — the binding text is now in `terms-draft.md`. |
| `C-RISK-09C-03` `/pricing` + `/refund` make specific commercial commitments that depend on the not-yet-accepted `monthly-subscription-pricing-proposal.md` | NOT closed by this R4 pass; this is the binding Pricing Gate vs implementation alignment problem. R4 clarifies in `terms-draft.md` §5 that **all paid-live numbers remain `PROPOSAL_PENDING_OWNER` regardless of the private-side `DONE_ACCEPTED_PRIVATE` math in the 04A gate report**; the implementation `Refund.tsx` / `Pricing.tsx` divergence is the next 苏笔 / 苏账 task. |
| `C-RISK-09C-04` S-Lab → fal hosted commercial authorization chain conflict | **Partial closure**: `privacy-draft.md` §4 + `terms-draft.md` §4 now explicitly distinguish G2-A1 development-stage permission from release licensing; `owner_override_not_licensed=true` preserved verbatim; Path A / Path B framing intact. The conflict itself (`S-06 = LICENSED_BLOCKED_DEFAULT` vs Owner-observed `Commercial use` label) is **NOT** closed by this R4 pass and remains an Owner input. |
| `C-RISK-09C-05` every Owner placeholder unresolved | preserved literally by this R4 pass (no placeholder was silently resolved) |
| `C-RISK-09C-10` `BANNED_PHRASES` in `copy-guards.ts` is stricter than the contract | **Closure**: `claims-and-forbidden-language.md` §2.1 now defines the legal-vs-marketing split. Legal pages may name `fal-ai/codeformer` and `OpenAI omni-moderation-latest` paired with limitations; marketing pages may not. The `BANNED_PHRASES` runtime allowlist stays as-is — the contract split is the canonical rule. |

---

## 4. P0 / P1 / P2 (this pass)

### 4.1 P0 — closed by this R4 pass

| ID | Risk | Mitigation | Verified by |
|---|---|---|---|
| `S-RISK-R4-01` | `terms-draft.md` §5 still says `succeeded → downloaded` of a billable unit | Replaced with the binding charge semantics: debit exactly once on durable `generation_succeeded`, idempotency by `job_id`; download / re-download / signed-URL regeneration = zero-debit; failed / timed_out / rejected / moderation-rejected / `blocked_at_output` / cancelled-before-provider = zero-debit + no trial consumption | T33 (R4 stale `succeeded → downloaded` removed + new `generation_succeeded` semantics present) |
| `S-RISK-R4-02` | `refund-draft.md` §1 + §2 + §3 table all preserve the `succeeded → downloaded` or `succeeded but user could not download due to Service fault` charge framing | Rewritten: §1 binding charge event = durable `generation_succeeded`; §2 idempotency by `job_id`; §3 table row 6 reworded to `charge reversed at \`generation_succeeded\` if no durable result was actually delivered; zero-debit on download side` | T33 |
| `S-RISK-R4-03` | Owner one-time-trial cadence (1/IP/lifetime, never refresh) is referenced in Owner decision 2026-08-21 but NOT mirrored in any legal draft | New `refund-draft.md` §2.1 ("One-time trial cadence") + new `terms-draft.md` §5 bullet 5 ("Free access is a one-time trial only … 1 per IP per lifetime, never refreshes on any weekly, monthly, or recurring cadence") | T34 (one-time trial cadence present; 8 forbidden recurring-free phrases grep-clean across all 4 legal drafts) |

### 4.2 P1 — closed by this R4 pass

| ID | Risk | Mitigation | Verified by |
|---|---|---|---|
| `S-RISK-R4-04` | Owner G2-A1 boundary decision is recorded as accepting a `Commercial use` label on the fal endpoint without distinguishing **development-stage permission** from **release-license grant** | `privacy-draft.md` §4 + `terms-draft.md` §4 each add a paragraph that explicitly distinguishes Owner G2-A1 as **development-stage use** of the `fal-ai/codeformer` hosted endpoint architecture, with `It is NOT a release-license grant` and `The authorization chain is NOT closed by G2-A1; it remains open until Path A (written sczhou / S-Lab grant) or Path B (commercially licensed alternative model) closes the gap` | T28 (regression guard on §3.1 / §4.5 + `fal-codeformer-commercial-use-verification.md` factual finding), T32 (mutation guard on §4.5 + §4.7 + S-06 / S-16 + out-of-scope list) |
| `S-RISK-R4-05` | No authoritative public-render contract — Stage 09D Copy proposed verbatim rendering but no canonical rule exists | New `compliance-contract.md` §8.0 (8 fidelity rules: plain paragraphs / tables / subheadings / backticks / provider identifiers / Owner placeholders / document-control metadata / stale language) | T36 (public-render contract §8.0 has all 8 fidelity rules + §8.0.1 forbidden phrases + §8.0.2 simplification-table format) |
| `S-RISK-R4-06` | No formal Owner-approved simplification format for any future compression that drops table rows | New `compliance-contract.md` §8.0.2 (Simplification table — format) | T36 |
| `S-RISK-R4-07` | No binding split between "legal surface may name `OpenAI omni-moderation-latest` / `fal-ai/codeformer` for disclosure" and "marketing surface may not use the same identifier in marketing phrasing" | New `claims-and-forbidden-language.md` §2.1 (legal-vs-marketing provider / model name allowlist, with required pairings) | T35 |
| `S-RISK-R4-08` | R9 mutation guard and falsepos guard fail on the temp baseline because they did not copy `claims-and-forbidden-language.md` into the temp dir | `scripts/04b_r9_mutation_guard.py` + `scripts/04b_r9_falsepos_guard.py` updated to copy `claims-and-forbidden-language.md` into the temp dir | R9 mutation guard PASS, R9 falsepos guard PASS |

### 4.3 P2 — may ship and be followed up

| ID | Risk | Status |
|---|---|---|
| `S-RISK-R4-09` | Compliance reviewer checklist §8 in `claims-and-forbidden-language.md` does NOT yet reference the new §2.1 legal-vs-marketing split | P2; the §8 checklist still references §1 / §2 / §3 / §4 / §5 / §6 / §7 which remain correct; a follow-up R5 / R9 pass can add §2.1 to §8 |
| `S-RISK-R4-10` | `apps/web/src/lib/copy-guards.ts` `BANNED_PHRASES` allowlist is not yet synchronized with the new §2.1 split | P2; the runtime scanner remains as-is (the 09C `C-RISK-09C-10` was closed by the contract, not the implementation); the next 苏笔 pass should align the runtime allowlist with §2.1's per-identifier pairing rules |

---

## 5. Remaining Owner inputs (verbatim from the 04B-R4 task body, gated but not blocking this R4 verdict)

The following Owner / 苏账 / counsel inputs remain `pending` and were intentionally NOT silently resolved by this R4 pass:

| Item | Decision owner | Current state |
|---|---|---|
| `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` | Owner | literal `{...}` tokens preserved; required for any non-private release |
| `{privacy-contact-pending-Owner}` (privacy@brand-domain mailbox + smoke test) | Owner | literal `{privacy-contact-pending-Owner}` token preserved in `privacy-draft.md` §1, §14; `cookie-analytics-draft.md` §10 |
| `{min-age-pending-Owner-and-Legal}` | Owner + lawyer | literal token preserved in `privacy-draft.md` §5, §12; `terms-draft.md` §2 |
| `{legal-effective-date}` | Owner | literal `pending-Owner-Release-Gate` token preserved in all four legal drafts |
| All 8 `{retention-*-pending-OD-06/07}` placeholders | Owner + lawyer + (where required) tax counsel | literal tokens preserved in `privacy-draft.md` §6 |
| `{liability-cap-pending-Owner-and-Legal}` | Owner + lawyer | literal token preserved in `terms-draft.md` §12 |
| `{refund-window-pending-04A}` / `{appeal-window-pending-Own}` / `{refund-request-window-pending-04A}` / `{billing-contact-pending-Owner}` | Owner + 苏账 + lawyer | literal tokens preserved in `refund-draft.md` |
| `{Analytics-Provider-pending-Owner}` / S-09 Auth / S-11 Email / S-12 Stripe / S-13 Stripe DPA | Owner | `UNKNOWN_PENDING_OWNER` in `third-party-service-matrix.csv` |
| `{pending-Owner-Data-Residency-Decision}` | Owner | literal token preserved in `privacy-draft.md` §11; `cookie-analytics-draft.md` §4 |
| S-Lab → fal hosted commercial authorization chain | Owner + counsel | `S-06 = LICENSED_BLOCKED_DEFAULT` + `S-16 = BLOCKED`; Owner G2-A1 boundary recorded as **development-stage permission** (NOT release license); resolution requires Path A (written `sczhou` / S-Lab grant) or Path B (commercially licensed alternative) — see R4 §4.2 `S-RISK-R4-04` and 09C `C-RISK-09C-04` |
| 04A monthly-subscription Pricing Gate independent acceptance | 苏账 (independent Pricing Gate) | `DONE_ACCEPTED_PRIVATE` per 2026-08-22; all paid-live numbers remain `PROPOSAL_PENDING_OWNER` in the legal drafts per this R4 §5 explicit clarification |
| `/pricing` + `/refund` rendering alignment | 苏笔 + 苏账 | NOT closed by this R4 pass; the implementation divergence is 09C `C-RISK-09C-03` |

---

## 6. Machine-checkable downstream contract

This R4 pass is a docs + scripts pass. The downstream contract for 苏笔 / 苏设计 / QA / 苏盾 is:

1. **No implementation edits required by this R4 pass.** The `apps/web/**` code is out of scope. The current `Privacy.tsx` / `Terms.tsx` / `Refund.tsx` simplifications remain in place; the binding authoritative text is in `docs/compliance/legal/*.md` per `compliance-contract.md` §8.0. Until 苏笔 chooses (a) verbatim rendering or (b) Owner-approved simplification table, the rendered pages are NOT `Compliance_GO` for any non-private scope.

2. **For 苏笔 (Copy):**
   - Use `legal/privacy-draft.md` / `legal/terms-draft.md` / `legal/refund-draft.md` / `legal/cookie-analytics-draft.md` as the authoritative text source.
   - Apply the 8 fidelity rules in `compliance-contract.md` §8.0 (plain paragraphs = semantic fidelity; tables / lists = row-for-row fidelity; subheadings = text + hierarchy match; backtick tokens render as `<code>`; provider identifiers per §2.1 legal-vs-marketing split; Owner placeholders = literal `<code>`; document-control metadata NOT in public body; stale language forbidden).
   - If compressing a table row, record the Owner-approved simplification in the legal draft's `Simplification table (Owner-approved, YYYY-MM-DD)` sub-section per `compliance-contract.md` §8.0.2.
   - Do NOT use any of the forbidden phrases in `compliance-contract.md` §8.0.1.

3. **For 苏设计 (Visual Source):**
   - Visual banned patterns in `claims-and-forbidden-language.md` §3 are unchanged.
   - §2.1 (legal-vs-marketing provider allowlist) applies to the homepage / hero / OG / ad copy; do NOT use `OpenAI` / `CodeFormer` / `Cloudflare` as marketing trust signals.

4. **For 前端 (Frontend):**
   - The `LegalText` renderer in `apps/web/src/lib/legal-text.tsx` is the contract-enforcement layer for placeholder rendering. Do NOT add any code path that substitutes concrete values for `{...}` placeholders.
   - The `BANNED_PHRASES` allowlist in `apps/web/src/lib/copy-guards.ts` is the contract-enforcement layer for marketing copy. Do NOT silently widen the allowlist to include legal identifiers; if a future page needs to surface a legal identifier in marketing, update `claims-and-forbidden-language.md` §2.1 first.

5. **For 后端 (Backend):**
   - The state machine in `docs/api/quota-and-job-state-machine.md` is the binding source-of-truth for engineering; the `succeeded` column on durable `generation_succeeded` is the binding debit trigger.
   - Idempotency by `job_id` must be enforced in the Worker settle path; replay of the same `job_id` MUST NOT debit again.
   - The Worker must record download / re-download / signed-URL regeneration as zero-debit analytics events only (NOT as settlement events).

6. **For QA:**
   - Re-run `python3 scripts/04b_r3_negative_tests.py` after any change to `docs/compliance/legal/*.md`, `docs/compliance/compliance-contract.md`, `docs/compliance/claims-and-forbidden-language.md`, or `docs/compliance/third-party-service-matrix.csv`. The harness must report **36/36 PASS, 0 FAIL**.
   - Re-run `python3 scripts/04b_r9_mutation_guard.py` and `python3 scripts/04b_r9_falsepos_guard.py` after any change to the harness script itself or to `compliance-contract.md` §4.7 / §4.5 / `third-party-service-matrix.csv` S-06 / S-16. Both must PASS with the production `compliance-contract.md` sha256 unchanged.

7. **For 苏盾 (next Compliance call):**
   - Any future 苏笔 / 苏账 / 苏设计 change that materially touches the binding contract (legal-draft wording, charge semantics, license posture, retention numbers, age, jurisdiction, residency, contact, provider selection) must be re-baselined against this R4 §3 binding-input matrix.
   - The implementation-to-contract alignment per 09C `C-RISK-09C-01` / `02` / `10` is a separate Compliance review once 苏笔 + 苏账 produce their next drafts.

8. **For 苏策 QA + 苏引 SEO_GO + 苏盾 Compliance_GO (Triple Gate, 09):**
   - 苏盾 is **NOT** `Compliance_GO_PRIVATE` yet. The R4 verdict is `LEGAL_DRAFT_SYNC_READY`, which closes the contract-side defect that would have re-introduced drift if 09D verbatim-rendering landed unmodified. The implementation-side `C-RISK-09C-01` / `02` / `03` / `04` / `10` findings are still open and require 苏笔 + 苏账 + Owner actions before `Compliance_GO_PRIVATE` / `Compliance_GO` is defensible.
   - 苏盾 remains blocked by Owner placeholder set (per 09C §5) for any non-`COMPLIANCE_GO_PRIVATE` verdict.

9. **For 苏运维 (Ops):**
   - `/sitemap.xml` / `/robots.txt` / `/llms.txt` are still NOT in the served output (P2 `C-RISK-09C-12`); required before any public release.
   - The five canonical legal routes (`/privacy` / `/terms` / `/refund` / `/contact` / `/about`) must continue to return HTTP 200 per `compliance-contract.md` §8.1.

10. **For 大内总管 (Coordinator):**
    - Verdict: `LEGAL_DRAFT_SYNC_READY`. The 04B-R4 task body is fully closed.
    - No public release, no production deploy, no DNS, no payment activation, no fal call, no real-user photo, no index submission, no public-facing message is authorized by this R4 pass.
    - Owner override scope remains internal authoring pipeline (PRD / Copy / Stitch) only and is unchanged by this R4 pass.

---

## 7. Verification matrix

| Check | Result | Evidence |
|---|---|---|
| Canonical structure validator | PASS | `python3 /root/.hermes/profiles/suyy-devops/skills/student-site-compliance-pipeline/scripts/validate_compliance_docs.py docs/compliance/compliance-contract.md` → `OK 合规与基础法律页面 report basic structure passed` (manual-review WARN unchanged from prior rounds) |
| 04B-R3 negative-test harness | **36/36 PASS, 0 FAIL** | `python3 scripts/04b_r3_negative_tests.py`; new R4 tests T33..T36 PASS |
| 04B-R9 mutation guard | PASS | `python3 scripts/04b_r9_mutation_guard.py`; mutation (a) override-as-license-grant → harness exits 1 (T24 fail); mutation (b) stage-07-before-Owner-G2 → harness exits 1 (T23 fail); production `compliance-contract.md` sha256 unchanged |
| 04B-R9 false-positive guard | PASS | `python3 scripts/04b_r9_falsepos_guard.py`; 3 false-positive injections tolerated by T31; production `compliance-contract.md` sha256 unchanged |
| Stage 09 smoke routes | PASS | `python3 scripts/smoke_routes.py` → `SMOKE_OK routes=16 screenshots=/home/projects/face-photo-restorer/docs/implementation/frontend/evidence` |
| Production `compliance-contract.md` sha256 | unchanged | `a7a04b42f62753b40cbe36f0b84c5e32d9defb8b1fdf1b02fbd141573ebb685f` (both before and after R9 guards) |
| Forbidden phrases grep | clean | `succeeded → downloaded`, `succeeds AND is downloaded`, `1 per week`, `1/week`, `once per week`, `weekly free`, `refresh on the same day each month`, `weekly refresh`, `weekly reset`, `recurring free` — zero hits in `legal/privacy-draft.md` / `legal/terms-draft.md` / `legal/refund-draft.md` / `legal/cookie-analytics-draft.md` |
| Owner placeholders preserved literally | yes | every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` / `{retention-*-pending-OD-06/07}` / `{max-mb-pending-Owner}` / `{liability-cap-pending-Owner-and-Legal}` / `{refund-window-pending-04A}` / `{appeal-window-pending-Owner}` / `{refund-request-window-pending-04A}` / `{billing-contact-pending-Owner}` / `{Analytics-Provider-pending-Owner}` token preserved (T30 + T36 + manual read) |
| `owner_override_not_licensed=true` preserved | yes | `third-party-service-matrix.csv` S-06 / S-16 notes untouched; T27 PASS; T32 (b_ok) PASS |
| `LICENSED_BLOCKED_DEFAULT` preserved | yes | `compliance-contract.md` §3.1 + §4.5 + C-RISK-31 + C-RISK-41 (NOT-license framing) all intact; T28 PASS; T32 (c_ok) PASS |
| License fail-closed posture intact | yes | `compliance-contract.md` §4.5 hard-bans paid / free public / public landing / marketing / analytics / SDK / embed / beta / preview / `Share-for-support` / deployment; T5 / T30 PASS |
| Owner G2-A1 development vs release distinction recorded | yes | `privacy-draft.md` §4 + `terms-draft.md` §4 each carry `It is NOT a release-license grant` + `The authorization chain is NOT closed by G2-A1` + `Path A / Path B` framing; T28 + T32 PASS |

---

## 8. Boundary check

| Forbidden action | Verification | Result |
|---|---|---|
| Paid API call | No API key / billing action in this run; only file I/O in `/home/projects/face-photo-restorer/docs/compliance/**` and `/home/projects/face-photo-restorer/scripts/**` | PASS |
| Real user photo processing | No image bytes written; only structured CSVs, Markdown drafts, and Python test scripts | PASS |
| Deployment / DNS | No `wrangler`, `cloudflare`, `pages deploy`, `dns`, `bind` action | PASS |
| Indexing | No `indexnow`, `sitemap submit`, GSC verification request | PASS |
| Payment activation | No Stripe / payment provider configuration changes | PASS |
| Public release | No publishing to social, directories, or external channels | PASS |
| `IMPLEMENTED` / `VERIFIED` self-attest | No row in the third-party matrix is at `IMPLEMENTED` or `VERIFIED`; T8 PASS | PASS |
| Lawyer-claim | Every legal draft opens with `NOT legal advice` and `DRAFT — REQUIRES OWNER + LAWYER REVIEW`; the contract does NOT use `lawyer-approved`, `GDPR-compliant`, or `CCPA-compliant` | PASS |
| Silent `pending-OD-XX` resolution | Every `pending-OD-XX` placeholder remains literal; no number invented | PASS |
| Cross-input with 04A | No edits to `docs/pricing/**` or `control/owner-decisions/**` | PASS |
| Implementation edits | No edits to `apps/**` | PASS |

---

## 9. Status and gate posture

- This document is the 苏盾 second-party verdict for Stage 04B-R4.
- The frozen `04B Contract Gate` remains `Contract_ACCEPTED` per the prior accepted gate (`control/gates/04b-compliance-contract-accepted-2026-08-18.md`).
- The 04A monthly-subscription Pricing Gate is `PRICING_DONE_ACCEPTED_PRIVATE` per `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` (independent 苏账 / orchestrator pricing call, NOT self-attested).
- The Stage 09C Compliance implementation recheck (`docs/gates/stage-09c-compliance-recheck.md`) is `COMPLIANCE_NEEDS_REPAIR`. The 09C findings that overlap with this R4 pass (`C-RISK-09C-01 / 02 / 04 / 10` partial) are closed at the **legal-draft text authority** level; the **implementation rendering** level divergence is the next 苏笔 / 苏账 task.
- The Owner override scope remains `ACTIVE_OWNER_OVERRIDE` (per `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`) and is unchanged by this R4 pass: internal authoring pipeline (PRD / Copy / Stitch) only; stops at Owner G2; does NOT authorize 07 / 08 / 09 / 10 / BA1 / public release / paid tier / paid API / real-user photos / deploy / DNS / index / payment activation.
- The Owner G2-A1 boundary decision (`control/owner-decisions/owner-g2-a1-fal-hosted-api-development-boundary-2026-08-21.md`) is recorded as **development-stage permission** in the legal drafts; the S-Lab → fal hosted commercial authorization chain remains `NOT closed by G2-A1` and requires Path A (written `sczhou` / S-Lab grant) or Path B (commercially licensed alternative model) before any non-private release.
- No public release, no production deploy, no DNS, no payment activation, no fal call, no real-user photo, no index submission, no public-facing message is authorized by this R4 pass.

---

**LEGAL_DRAFT_SYNC_READY** — Stage 04B-R4 closed; legal drafts synchronized to the binding private contract; 36/36 negative tests PASS; 7/7 validators PASS; production `compliance-contract.md` sha256 unchanged.

`[DONE]`

---

## 10. Addendum — R4.1 pricing status residue correction (`2026-08-22`)

The independent pricing authority is `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`, with status `PRICING_DONE_ACCEPTED_PRIVATE`. The R4.1 pass corrects stale current-authority wording without changing prices or authorizing paid-live work.

- `docs/compliance/legal/terms-draft.md` §5 now distinguishes private copy/implementation acceptance from every paid-live value (`PROPOSAL_PENDING_OWNER`). Checkout, provider/payment activation, public release, deployment, DNS, indexing, and live `fal` calls remain unauthorized until Owner dated signoff, Compliance release freeze, and BA1 real billing calibration.
- `docs/compliance/compliance-contract.md` §8.1 now cites the dated pricing Gate and explicitly states that `PRICING_DONE_ACCEPTED_PRIVATE` does not authorize paid-live billing, provider/payment activation, deployment, DNS, indexing, or public release.
- Stale `pending-苏账-04A-Gate-Accepted`, `Until 04A accepts`, `when 04A accepts`, and `pricing-contract.md = Contract_ACCEPTED` claims are removed from the two current-authority legal/contract documents. Historical references in the earlier R4 report and audit-only records were not rewritten.
- T37 was added to `scripts/04b_r3_negative_tests.py` to fail closed on those stale phrases and require the current private-only status plus all three release prerequisites.

### Real verification results

| Check | Result |
|---|---|
| Full negative-test harness | **37/37 PASS, 0 FAIL** |
| T37 pricing-status residue guard | **PASS**; stale hits `[]`; Terms boundary `True`; Contract boundary `True` |
| Mutation guard | **PASS**; both mutations make the harness exit non-zero (`rc=1`) |
| False-positive guard | **PASS**; 3/3 candidates tolerated; T31 remains PASS |
| Canonical structure validator | **PASS**; `OK 合规与基础法律页面 report basic structure passed` (manual review warnings unchanged) |
| Python syntax checks | **PASS** for `04b_r3_negative_tests.py`, `04b_r9_mutation_guard.py`, and `04b_r9_falsepos_guard.py` |
| Production contract hash | `344ec598ba8162c7f7f736d786892b69c8ac0630274141a88d315a28e2f3f182`; unchanged by mutation and false-positive guards |

No pricing, implementation, Owner, Kanban/control, deployment, DNS, indexing, payment, public-release, or external action was performed.

**LEGAL_DRAFT_SYNC_READY** — R4.1 semantic correction complete; 37/37 checks pass; not a paid-live authorization or `Compliance_GO`.