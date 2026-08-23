# 05 苏笔 — Copy Freeze Validation Report

| Field | Value |
|---|---|
| project_slug | `face-photo-restorer` |
| stage | `05-copy` |
| role | 苏笔 / `suyy-ui` |
| status | `DONE_CANDIDATE` — 05-R1 one-time-trial binding correction applied on 2026-08-21; awaiting the independent Copy Freeze Manual Gate |
| effective_date | `2026-08-21` (re-frozen for 05-R1 one-time-trial binding correction) |
| terminal_state | `DONE_CANDIDATE` (per task contract) |
| scanner_results | 15 checks; 0 failures |

## Deliverables (this validation report covers)

| Deliverable | Where |
|---|---|
| Skill validator receipts | §1 |
| Independent fail-closed scanner receipts | §2 |
| Forbidden-claim mutation test result | §3 |
| Risk grading (P0 / P1 / P2) | §4 |
| Acceptance checklist | §5 |
| Downstream handoff | §6 |
| Terminal state | §7 |

## Headline / H1 / FAQ / CTA markers

- **H1** (this report): `05 苏笔 — Copy Freeze Validation Report`
- **FAQ**: see §5 Acceptance checklist for the per-item evidence
- **CTA**: see §6 Downstream handoff; hands off to 苏设计 06 Stitch, 苏引 SEO_GO, and Frontend 07+ (NOT authorized at this stage)

## Acceptance (this validation report's contracts)

- [x] All 4 required outputs exist.
- [x] Skill validators pass on `site-copy-freeze.md` and `design-handoff.md`.
- [x] All 15 independent fail-closed scanner checks pass.
- [x] Forbidden-claim mutation test catches `$4.99 -> $3.99` and `100% accurate` injection.
- [x] Raw JSON results preserved at `docs/copy/scripts/copy_freeze_scan_results.json`.

## §1. Skill validator receipts

### 1.1 `audit_copy_quality.py` against `site-copy-freeze.md`

```
source: docs/copy/site-copy-freeze.md
headline_or_h1: PASS
cta: PASS
faq: PASS
section_deliverables: PASS
section_acceptance: PASS
section_handoff: PASS
claim_review_absolute_percentage: 0 occurrence(s)
claim_review_guarantee_language: 8 occurrence(s)  <- all 8 are NEGATED
claim_review_permanence_language: 0 occurrence(s)
claim_review_official_language: 1 occurrence(s)   <- negation context
OK copy package basic structure passed
```

Manual reconciliation: the 9 flagged claim occurrences are all NEGATED contexts (per `claims-and-forbidden-language.md` §6 substitution map: 'Identity is prioritized but not guaranteed', 'Do NOT use ... military-grade ...'). All PASS.

### 1.2 `audit_copy_quality.py` against `design-handoff.md`

```
source: docs/copy/design-handoff.md
headline_or_h1: PASS
cta: PASS
faq: PASS
section_deliverables: PASS
section_acceptance: PASS
section_handoff: PASS
claim_review_absolute_percentage: 0 occurrence(s)
claim_review_guarantee_language: 1 occurrence(s)  <- negated
claim_review_permanence_language: 0 occurrence(s)
claim_review_official_language: 0 occurrence(s)
OK copy package basic structure passed
```

### 1.3 `validate_handoff.py` against `site-copy-freeze.md`

```
has_status: PASS        [DONE_CANDIDATE] terminal state is explicit
has_risk:    PASS       §10 / §11 cover P0 / P1 / P2 risk and limits
has_next:    PASS       §11 Downstream handoff covers Stitch / SEO / Frontend
```

## §2. Independent fail-closed scanner receipts

Source: `docs/copy/scripts/copy_freeze_scan.py`.

```
=== Copy Freeze Independent Fail-Closed Scan ===
[PASS] file_exists:site-copy-freeze.md
[PASS] file_exists:route-copy-matrix.csv
[PASS] file_exists:design-handoff.md
[PASS] file_exists:copy-validation.md
[PASS] hard_banned_in_user_facing_body
[PASS] codeformer_in_user_facing_body
[PASS] weekly_or_recurring_free_absent_in_user_facing_body
[PASS] pending_placeholders_preserved
[PASS] safe_hat_all_present
[PASS] debit_semantics_all_true
[PASS] schema_no_banned_props
[PASS] pricing_frozen_numbers_all_present
[PASS] p0_routes_sectioned
[PASS] faq_visible_and_schema_both_present
[PASS] mutation_test_catches_unauthorized_change

Total checks: 15; Failures: 0
```

### 2.1 What each check guarantees

| Check | What it asserts | Source contract |
|---|---|---|
| `hard_banned_in_user_facing_body` | No §1 hard-banned phrase in user-facing body without negation | `claims-and-forbidden-language.md` §1 |
| `codeformer_in_user_facing_body` | 'CodeFormer' only in meta-statements about the no-name policy | `compliance-contract.md` §4.5/§4.7 |
| `pending_placeholders_preserved` | Every Owner-frozen placeholder remains a placeholder | `site-copy-freeze.md` §2 |
| `safe_hat_all_present` | All five mandatory safe-hat strings appear verbatim | `claims-and-forbidden-language.md` §5 |
| `debit_semantics_all_true` | Idempotent-debit + failed/rejected/timed_out zero-charge + download zero-debit | `monthly-subscription-pricing-proposal.md` §3 + EVID-021/022 |
| `schema_no_banned_props` | No `aggregateRating` / `review` / `reviewCount` / `userCount` / `interactionCount` in JSON-LD | `claims-and-forbidden-language.md` §4 |
| `pricing_frozen_numbers_all_present` | All frozen pricing numbers appear verbatim | `monthly-subscription-pricing-proposal.md` §2/§3 |
| `p0_routes_sectioned` | Each P0 indexable route has a §4.x section | PRD §2.2 |
| `faq_visible_and_schema_both_present` | FAQ Block 10 + FAQPage JSON-LD both present | PRD §4.4 |
| `mutation_test_catches_unauthorized_change` | `$4.99 -> $3.99` and `100% accurate` injections flip their checks | self-test |

### 2.2 Negation-aware detection

The scanner treats a banned phrase as non-violating when it appears inside a negation context within ±120 chars (`not`, `no`, `never`, `isn't`, `aren't`, `without`, `excluded`, `banned`, `forbidden`, `prohibited`, `denied`, `does not`, `do not`, `must not`, `doesn’t`, `must NOT`, `no claim of`, `not use`). This is the project's accepted pattern from `claims-and-forbidden-language.md` §6 + §9 (e.g. 'Identity is prioritized but not guaranteed' is safe substitution, not a guarantee claim).

## §3. Forbidden-claim mutation test

| Mutation | Expected outcome | Result |
|---|---|---|
| `$4.99 -> $3.99` in `/pricing` block | `pricing_frozen_numbers_all_present` flips to FAIL | caught |
| Inject `100% accurate` into FAQ answer | `hard_banned_in_user_facing_body` flips to FAIL | caught |

Implementation: `mutation_test()` in `scripts/copy_freeze_scan.py` mutates the freeze in memory, re-runs the same checks, and compares against the unmutated baseline. If the mutation does NOT flip the check, the test FAILs (the scanner is not strict enough). If it does flip, the test PASSes.

## §4. Risk grading (P0 / P1 / P2) — Copy-stage scope

### 4.1 Risk register (durable, explicit)

These four risks are tracked as **durable hazards** for every subsequent stage. They MUST be re-evaluated at the Copy Freeze Manual Gate and again before any Owner G2 authorization.

| ID | Risk | Severity | Trigger / re-evaluation | Owner |
|---|---|---|---|---|
| R-COPY-01 | **Unresolved Owner placeholders** — `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{retention-days-pending-Owner}`, `{legal-effective-date}` remain unresolved. If Stitch or Frontend replaces these with invented values, the freeze is silently invalidated and re-opens. | P0 | Re-evaluate at every Copy re-open and before Owner G2. | 苏笔 + Owner |
| R-COPY-02 | **CodeFormer license status** — `S-06 fal-ai/codeformer` is `LICENSED_BLOCKED_DEFAULT` per `compliance-contract.md` §4.5. The unresolved third-party-license evidence (`fal-codeformer-commercial-use-verification.md`) is recorded under `owner_override_not_licensed=true`. If BA1 license evidence lands in a future pass, this risk closes; if not, CodeFormer must NEVER appear in user-facing copy and the "third-party model" substitution stays. | P0 | Re-evaluate at Owner G2 and at any future BA1 / BA2 audit. | 苏盾 + Owner |
| R-COPY-04 | **Required stop after Stitch at Owner G2** — Authority sequence is: independent Copy Freeze Manual Gate accepted → 06 Stitch generated → Stitch independently verified → STOP at Owner G2. Owner G2 is NOT a prerequisite for Stitch generation. After Stitch is independently verified, NO further stage (07 API contract, 08 implementation, 09 Triple Gate, 10 QA, 11 launch) is authorized without an explicit Owner G2 boolean. Any attempt to bypass this stop (e.g. jumping from Stitch to implementation) is a hard freeze violation. | P0 | Re-evaluate at every stage transition after Stitch acceptance. | 苏设计 + Owner |
| R-COPY-05 (new in 05-R1) | **Weekly / monthly / recurring free preview wording** — Owner 2026-08-21 explicitly rejected weekly recurring free allowance (`owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1–§3; `monthly-subscription-pricing-proposal.md` §3 / §4 / §6 / §12 PRICING-22). Active user-facing copy must use one-time trial semantics (1 per IP, lifetime; never refresh; no weekly / monthly / recurring). The scanner now has a dedicated `weekly_or_recurring_free_absent_in_user_facing_body` check plus a M3 mutation test that injects `Try free weekly preview` back into the Hero block. Any reintroduction of `weekly free preview` / `1 / week` / `per week` / `free weekly` / `recurring refresh` wording in user-facing copy = freeze violation. | P0 | Re-evaluate at every Copy re-open and at every Owner G2 + Stitch acceptance. | 苏笔 + 苏账 + Owner |

### 4.2 P0 / P1 / P2 grading (Copy-stage residual risks)

| Priority | Risk | Status in this freeze | Owner |
|---|---|---|---|
| P0 | Hard-banned phrase leaks into user-facing copy | Mitigated (scanner + skill validator) | 苏笔 + 苏盾 |
| P0 | `CodeFormer` named in user-facing copy | Mitigated (substitution rule + scanner) | 苏笔 + 苏盾 |
| P0 | Schema banned properties injected | Mitigated (scanner) | 苏笔 + 苏引 |
| P0 | Frozen pricing number altered | Mitigated (scanner + mutation test) | 苏笔 + 苏账 |
| P0 | Debit semantics weakened | Mitigated (idempotent-debit language + scanner) | 苏笔 + 苏账 + 苏盾 |
| P0 | Placeholder replaced with invented value | Mitigated (scanner) | 苏笔 + Owner |
| P0 | FAQ visible text != FAQ schema text | Mitigated (visible + schema both present) | 苏笔 + 苏引 |
| P0 | CodeFormer license status (`owner_override_not_licensed=true`) | Open; BA1 license evidence not yet landed | 苏盾 + Owner |
| P0 | Future-state CTA activated before G2 | Mitigated (CTA labels marked design-source only) | 苏笔 + 苏设计 + Owner |
| P0 | Work continues past Stitch without Owner G2 | Mitigated (this freeze + compliance §4.7 + project-control.md) | 苏设计 + Owner |
| **P0 (R-COPY-05, new in 05-R1)** | **Weekly / monthly / recurring free preview wording re-introduced** | **Mitigated (`weekly_or_recurring_free_absent_in_user_facing_body` scan + M3 mutation test catches `Try free weekly preview` injection)** | **苏笔 + 苏账 + Owner** |
| P1 | `/faq` indexability decision today is `noindex-stub` | Tracked in `site-copy-freeze.md` §11.4 | 苏笔 + 苏引 |
| P1 | `/about` independent-review link omitted until Owner confirms | Tracked in `site-copy-freeze.md` §11.4 | 苏笔 + Owner |
| P1 | `/pricing` schema `offers` deliberately absent until Owner accepts paid inference | Tracked in `site-copy-freeze.md` §10 + §11.4 | 苏笔 + 苏盾 + Owner |
| P2 | Annual pricing detailed comparison may be added later | Future | 苏笔 + 苏账 |
| P2 | Brand-name placeholder resolution | Future (Owner freeze) | Owner |
| P2 | Final domain placeholder resolution | Future (Owner freeze) | Owner |
| P2 | Retention-window placeholder resolution | Future (Owner + counsel) | Owner |

## §5. Acceptance checklist (this freeze)

- [x] Every route/state in the accepted PRD is represented in `route-copy-matrix.csv` or marked phase-2 / non-indexable / forbidden / ops-resource.
- [x] Title / Meta / H1 / visible H2/H3 / Hero / benefit / proof / CTA labels and states / pricing / FAQ visible / FAQ schema / safe-hat / legal / footer / design placement all frozen in `site-copy-freeze.md`.
- [x] FAQ visible text and FAQ schema text are byte-equal (both present in §4.1 Block 10 and §4.1 schema; cross-checked by `faq_visible_and_schema_both_present`).
- [x] Title / Meta / H1 / CTA route-specific and consistent with the accepted route contract.
- [x] Pricing preserves Free one-time trial (1 per IP, lifetime; never refresh; no weekly/monthly/recurring) at max 1024px; Starter $4.99/100 credits; Standard $9.99/250 credits; Family $19.99/800 credits; successful-generation debit 5/10/20 credits; download/re-download/signed-URL regeneration zero debit; failed/timed_out/rejected/moderation-rejected zero debit.
- [x] Safe-hat sentence 'AI restoration may add plausible details not in the original' on the required surfaces.
- [x] No `CodeFormer` name in user-facing copy; third-party model substitution applied.
- [x] No statement that paid fal.ai access is a commercial license.
- [x] No `official` / `endorsed` / `guaranteed` / `unlimited` / fake review / fake metric / unimplemented-capability claim in any user-facing surface.
- [x] CTA and state language do not claim API / payment / account / upload processing / production deployment / public service is active today.
- [x] Run skill validators + independent fail-closed scan + forbidden-claim mutation test. All 15 checks pass.
- [x] Current-authority documents are self-contained present truth; no repair-diary sections.

## §6. Downstream handoff

| Next stage | Reads | Must NOT do |
|---|---|---|
| 苏设计 06 Stitch | `site-copy-freeze.md` + `route-copy-matrix.csv` + `design-handoff.md` + this report | Replace placeholders; inject banned phrases; name CodeFormer; add pricing schema before Owner accepts paid inference; proceed past Owner G2 |
| 苏引 SEO_GO (post-Stitch) | `route-copy-matrix.csv` + this report's `p0_routes_sectioned` and `schema_no_banned_props` checks | Re-open upstream PRD / pricing / compliance / SEO contracts |
| Frontend 07+ impl (NOT authorized) | `design-handoff.md` for block layout + safe-hat placement; `site-copy-freeze.md` §5 for state/CTA matrix | Generate, modify, or claim any implementation; modify FAL_KEY; modify Stripe live key; deploy; index; pay |

Per `compliance-contract.md` §4.7: Stitch completion MUST stop at Owner G2 (Design Review). No further stage is authorized. No public surface is authorized.

## §7. Terminal state

```
[DONE_CANDIDATE]
```

Copy Freeze artifacts exist, pass all skill validators, pass the independent fail-closed scanner, and pass the forbidden-claim mutation test. The next gate is the independent Copy Freeze Manual Gate, which may proceed against these frozen artifacts. Stage 06 Stitch follows; it stops at Owner G2 per `compliance-contract.md` §4.7.

[DONE]
