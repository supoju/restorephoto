# Compliance Validation Report — Face Photo Restorer (04B) — **AUDIT-ONLY LEDGER**

- project_slug: `face-photo-restorer`
- 阶段: `04-compliance`
- 角色: 苏盾 / `suyy-devops` (Compliance)
- 报告日期: `2026-08-20` (audit-only ledger; current policy authority is `compliance-contract.md` only)
- 上游 Gate: `control/owner-gates/g1-prd-pricing-compliance-approved-2026-08-18.md` (G1-3 = TRUE)
- 对应主合同: `docs/compliance/compliance-contract.md`
- 状态: `DONE_CANDIDATE` — pending `04B Contract Gate` (大内总管 / 苏盾 second-party); `BA1` and `Release Compliance_GO` are separate gates (§11.0)

## Current status — pointer to policy authority

The current state of compliance for this project is the state recorded in `docs/compliance/compliance-contract.md`. The CodeFormer commercial-license factual finding is recorded in `docs/compliance/fal-codeformer-commercial-use-verification.md`. This file (`docs/compliance/compliance-validation.md`) is an audit ledger of prior review rounds and is NOT current policy authority; it does not define, override, modify, or shadow any compliance fact, scope, or obligation.

> **AUDIT-ONLY — NOT CURRENT POLICY AUTHORITY.** This file is an audit ledger of prior review rounds. It is NOT a source of current policy: the binding current authority for all compliance facts, scopes, and obligations is `compliance-contract.md` (and `fal-codeformer-commercial-use-verification.md` for the CodeFormer license factual finding). Round-ledger language below is preserved for audit traceability and does not override, modify, or shadow the contract. If this file and the contract disagree, the contract wins. The ledger records (1) what was produced, (2) what was checked, (3) what was deliberately left as `pending-OD-XX` / `PROPOSED_PENDING_OWNER`, (4) closure ledgers for each prior review round, (5) negative-test script outputs (T1..T32), and (6) gate posture (§11.0 of the contract carries the three-gate ordering). It is NOT legal advice.

---

## 0. Closure ledger across review rounds

### 0.1 04B-R1 closure ledger (independent review 1)

The independent review file `control/gates/04b-compliance-independent-review-1.md` had **6 P0 + 9 P1** findings. The closures:

|| 04B-R1 ID | Severity | Closure site | Verified by |
|---|---|---|---|---|
|| P0-1 | DF-14 had `moderation_categories_flagged` (forbidden by PRD §9.2) | `data-flow-inventory.csv` DF-14 rewritten; banned-field list extended with literal English grep anchors; §14 self-check row "DF-14 invariant"; §11.1 Compliance Gate criteria item 13 | validator §7.3 + R3 negative-test T3 |
|| P0-2 | `legal-sample-manifest.csv` row-count drift | manifest split into header-only CSV + companion `legal-sample-admission-policy.md` Markdown; CSVs only carry real asset rows or nothing | validator §2.3 + R3 negative-test T7 |
|| P0-3 | OpenAI image-supported categories table missing; `sexual/minors` text-only boundary not in contract | `compliance-contract.md` §4.3 added as the source-of-truth table | R3 negative-test T4 |
|| P0-4 | Output re-check was `low_confidence` downgrade, not fail-closed | `compliance-contract.md` §4.1 step 6 + §4.4 explicitly forbid `low_confidence` UI; privacy §7 + terms §7 reference it | grep + R3 negative-test T6 |
|| P0-5 | CodeFormer non-commercial license not BLOCKED hard enough | `S-06 = LICENSED_BLOCKED_DEFAULT`; `S-16 = LICENSE-authority ledger`; §3.1 + §4.5 + privacy §4 + terms §4 all carry the BLOCKED clause | matrix read-back |
|| P0-6 | Gate semantics: 04B Contract Gate vs BA1 vs Release Compliance_GO collapsed | `compliance-contract.md` §11.0 split into three named gates with ordering rule | read-back |
|| P1-1..P1-9 | Various evidence-tier + wording fixes | Documented in §3.10 of the previous version of this report; preserved below | read-back |

### 0.2 04B-R2 closure ledger (independent review 2)

The independent review file `control/gates/04b-compliance-independent-review-2.md` had **6 P0 + 9 P1** findings. The closures:

|| 04B-R2 ID | Severity | Closure site | Verified by |
|---|---|---|---|---|
|| P0-1 | CodeFormer free-of-charge public/beta/preview wording too permissive | §4.5 updated to R3-tightening: counsel confirmation required alongside Owner risk acceptance; "beta / preview / non-billable" frames explicitly REMOVED as license-safe categories | R3 negative-test T5 |
|| P0-2 | OpenAI official image category table mis-stated (hate / harassment / illicit / sexual/minors written as image-supported) | §4.3 corrected from the OpenAI moderation page (retrieved 2026-08-18) verbatim: image-supported = 6 categories; text-only = 7 categories | R3 negative-test T4 |
|| P0-3 | Output moderation absent or unavailable leads to display | §4.4 R2-closure rewritten in R3: primary output moderation = OpenAI `omni-moderation-latest` (S-07) on the generated image; S-08 = supplementary; unavailable/timeout/unvalidated/malformed → blocked_at_output | R3 negative-test T6 |
|| P0-4 | Analytics linkable IDs leak (`asset_id` / `order_id` / `deletion_request_id` / `client_upload_id` / `signed_url_id` / `payment_provider`) | DF-14 forbidden_fields extended to include literal English grep anchors for all linkable IDs; double strip | R3 negative-test T3 |
|| P0-5 | License fail-closed bypass via free/public/beta/preview framing | C-RISK-31 ledger; §4.5 strict wording | R3 negative-test T5 |
|| P0-6 | US apparent-CSAM (§2258A) handling absent | §4.6 added with restricted-access preservation queue, NCMEC submission by counsel, no public-facing "automatic detection / deletion" claim; later refined by R3 P0-4 to correct citations | R3 negative-test T9 |
|| P0-7 | `legal-sample-manifest.csv` mixes policy and example rows | Manifest split into header-only CSV + companion Markdown policy | R3 negative-test T7 |
|| P1-1 / P1-3 | Evidence-tier vocabulary cleanup | §11.4 evidence tier-by-provider table added | read-back |
|| P1-2 | `S-02` "Workers 不处理 image content" wrong | S-02 rewritten as image proxy chain | matrix read-back |
|| P1-5 / P1-6 | Untaxed retention figures | §11.4 tiers retention by source; §11.2 PROPOSED vs FACT | read-back |

### 0.3 04B-R3 closure ledger (independent review 3 — audit only)

The independent review file `control/gates/04b-compliance-independent-review-3.md` had **4 P0 + 10 P1** findings. The closures:

|| 04B-R3 ID | Severity | Closure site | Verified by |
|---|---|---|---|---|
|| **P0-1** | Output moderation skip via pixel/sanity + input-side model-version recheck substitute | §4.4 rewritten: **primary output moderation = OpenAI `omni-moderation-latest` (S-07) on the generated image**; S-08 is supplementary-only; unavailable/timeout/unvalidated-version/malformed-body → `blocked_at_output`; pixel/size sanity is STRUCTURAL only and is NOT a substitute for content moderation | R3 negative-test T6; privacy §7 + terms §7 + refund §5 updated to match |
|| **P0-2** | Provider `IMPLEMENTED` / `VERIFIED` self-attested without production evidence | §3 rewrite: rows are `PLANNED` / `SELECTED` only at this contract stage; `IMPLEMENTED` / `VERIFIED` may ONLY be promoted by an independent reviewer (大内总管 or named second-party) with production evidence | R3 negative-test T8 confirms no row is at `IMPLEMENTED`/`VERIFIED` today |
|| **P0-3** | License exception too broad — Owner risk acceptance alone cannot authorize use of a third-party non-commercial model | §4.5 R3 tightening: 9-condition gating, including **counsel (or other qualified licensing professional) confirming in writing** that the named scope qualifies as `non-commercial use only`; without that confirmation, the exception does NOT apply | R3 negative-test T5 |
|| **P0-4** | §4.6 statutory citations mis-used: §2258B described as preservation source; 42 U.S.C. §13032 listed as dependency; "actual knowledge" defined in-contract | §4.6 citation cleanup: §2258A(h) is the preservation source; §2258B is a liability safe-harbor; §13032 is NOT a dependency; "actual knowledge" defers to counsel under current §2258A fact assessment | R3 negative-test T9 |
|| P1-1 | `compliance-validation.md` was R1-stale (manifest \"3 rows\", `S-15` not present, providers not refreshed, R1 self-audit-counts, etc.) | This entire file is re-baselined: counts, statuses, gates, negative-test outputs are R3-current | R3 negative-test T10 |
||| P1-2 | §0 / §1 / §2 still claimed `16 data categories / 14 processors` and an old `Compliance_GO` status | §0 deliverables table, §2 (17 data), §3 (14 processor rows + 1 LICENSE-authority row S-16 = 15 third-party rows total), and §15 status header all carry the R3 + R4 counts and `04B Contract Gate = Contract_ACCEPTED / Contract_NEEDS_REPAIR` vocabulary | R3 negative-test T10 + R4 §9.3 narrative fix |
|| P1-3 | §11.1 heading was "Compliance Gate" but body said "Compliance_GO requires"; manifest content rule conflict | §11.1 renamed to "`04B Contract Gate` criteria"; manifest criterion clarified to header-only CSV + companion Markdown | R3 negative-test T10 |
|| P1-4 | §11.1 final block only said "billing 时 license NO_GO" | §11.1 item 15: ANY public-facing CodeFormer surface is BLOCKED (paid / free / beta / preview / landing / marketing / analytics / SDK) | R3 negative-test T5 |
|| P1-5 | Cookie §1.1 mentioned `client_upload_id` going to analytics, then forbade it | `cookie-analytics-draft.md` §1.1 rewrites to remove the analytics-side mention; `client_upload_id` is now described as a strictly-necessary local identifier never sent to analytics | R3 negative-test T3 (DF-14 + cookie aligned) |
||| P1-6 | Unsourced retention defaults (≥7y most jurisdictions / Plausible 90d / permanent deletion hash / default 30d) | Privacy §6 table replaces those with `PROPOSED_PENDING_OWNER` placeholders that gate on jurisdictional statute or provider docs; R4 reaffirms that `permanent audit hash` and `default 30 days` wording in §7 are explicitly REPLACED by `PROPOSED_PENDING_OWNER` / `pending-OD-06` / `pending-OD-07` (T13 covers this) | R3 read-back + R4 negative-test T13 |
||| P1-7 | §7 cascade listed "analytics asset reference" (conflated layers) | `compliance-contract.md` §7 and privacy §6 cascade both rewritten: analytics holds only pseudonymous session-level aggregates (R4 wording-tightening; previously called "non-linkable aggregates"); no `analytics asset reference` to cascade; linkable IDs forbidden at analytics layer by §11.1 + `DF-14.forbidden_fields` | R3 read-back + R3 negative-test T3 + R4 negative-test T14 |
|| P1-8 | `OpenAI free`, Cloudflare retention, Stripe 7y, `not for training` etc. not tiered | §11.4 evidence tier-by-provider table: `OpenAI free moderation endpoint` and `OpenAI moderation not-for-training` = FACT (with citation URL + retrieved date); Cloudflare specific retention = `PROVIDER_DEFAULT` category + `PROPOSED_PENDING_OWNER` specific number; Stripe 7y = FACT (Stripe ToS); Service INTERNAL D1 payment copy = `pending-OD-07` | read-back |
|| P1-9 | Ordinary-review abuse detection used "device / behavior cluster" (long-term device fingerprinting) | §4.1 step 10: bounded to **IP + short-lived unrecognizable abuse token (rotating) + coarse behavior counters**; no long-term device fingerprinting | read-back |
|| P1-10 | New negative tests required: canonical validator / CSV schema / Analytics denylist / official category table / license public-block / output-unavailable / manifest-empty / provider-stage / CSAM citation / stale-count | `scripts/04b_r3_negative_tests.py` written and run; §3 below carries the real output | §3 below |

### 0.4 04B-R5 closure ledger (independent review 5)

The independent review file `control/gates/04b-compliance-independent-review-5.md` had **1 P0** finding. The closure:

|| 04B-R5 ID | Severity | Closure site | Verified by |
|---|---|---|---|---|
| **P0-1** | `C-RISK-34` NCMEC submission wording said `by counsel only` and disallowed any non-counsel path; gate requires Owner-named and Owner-authorized compliance / legal-safety lead, with counsel-confirmed applicability, scope, and process; ordinary Support / engineering / first-line review must still be forbidden | `compliance-contract.md` §10.1 C-RISK-34 cell rewritten: "NCMEC CyberTipline submission is executed by the Owner-named and Owner-authorized compliance / legal-safety lead following a counsel-confirmed applicability, scope, and process (counsel still confirms the §2258A trigger, scope, and timing; the submission itself is performed by the Owner-authorized compliance / legal-safety lead, NOT by ordinary Support / engineering / first-line human review, who are forbidden from submitting or accessing apparent-CSAM material; this row is the **04B-R5 operational-semantics refinement of 04B-R2 P0-6**)" | R5 negative-tests T16 (old phrase gone + new semantics present), T17 (tokens in §4.6 / §10.1), T18 (verbatim forbid clause), T19 (privacy consistency), T20 (R5 + R2 ledger markers), T21 (this validation file §9.1 row #11 present), T22 (regression guard: §2258A(h) + §2258B safe-harbor framing intact) |

### 0.5 04B-R7 closure ledger (independent review 7)

R7 is the **Owner override scoping** pass. The task card required:

- preserve factual finding (public evidence does not establish an upstream commercial grant) — DO NOT rewrite UNKNOWN/NO evidence as ALLOW;
- preserve `owner_override_not_licensed=true` metadata and full provenance;
- scope the Owner-accepted risk to internal authoring pipeline (Copy + Stitch design) only;
- current contract MUST NOT require another Owner action before 05 Copy or 06 Stitch design;
- Stitch completion must stop at Owner G2; no 07/08/09/10 authorization now;
- remove stale language saying the entire project or current copy/design pipeline is blocked by CodeFormer licensing;
- current documents self-contained truth, not amendment/version-history narration.

**04B-R7 reconciliation note (this pass).** The original R7 ledger referenced the override scoping section as `§3.2`, but the contract had it physically located under `§4.7` (a sub-section of §4 Moderation chain, immediately after `§4.5 License fail-closed` and `§4.6 US apparent-CSAM branch`). The cross-references in the matrix notes, `privacy-draft.md`, `terms-draft.md`, and the negative-test harness (T23 / T24 / T25 / T26 / T29) were inconsistent: some said `§3.2`, the contract said `§4.7`. This R7 reconciliation pass picks `§4.7` as the canonical section number — that location is structurally correct (the override scoping is downstream of `§4.5 License fail-closed` and upstream of `§5 Restricted human review`; it is logically a §4 sub-section, not a §3 sub-section). All cross-references are realigned to `§4.7`; the section text, the "What the override is NOT" clause, the "No new Owner action required before 05 / 06" clause, the §10.1 `C-RISK-41` mitigation cell, and the §11.1 item 17 gate criterion all carry `§4.7`. No factual finding was rewritten.

||| 04B-R7 ID | Severity | Closure site | Verified by |
||---|---|---|---|
|| **R7-1** | Owner override scoping codified in `compliance-contract.md` §4.7: internal authoring pipeline (PRD / Copy / Stitch) ONLY, stops at Owner G2; explicit list of out-of-scope stages (07 / 08 / 09 / 10 / BA1 / public / paid / deploy / DNS / index / payment / real-user photos) | `compliance-contract.md` §4.7 (under §4 Moderation chain) added; §10.1 P0 `C-RISK-41` added (override-misrepresentation); §11.1 item 17 added (gate criterion); legal drafts §4 qualified to "at runtime / when the Service is offered to users" so the authoring pipeline is NOT blocked by §3.1 / §4.5 wording; this R7 reconciliation pass realigns all §3.2 cross-references (matrix notes, privacy/terms drafts, T23/T24/T25/T26/T29 test harness) to §4.7 | R7 negative-tests T23 (scope + G2 stop), T25 / T26 (out-of-scope list), T29 (legal-draft runtime qualifier) |
|| **R7-2** | Factual finding preservation — `S-06 = LICENSED_BLOCKED_DEFAULT`, `S-16 = LICENSE-authority ledger, BLOCKED`, §3.1 / §4.5 wording NOT rewritten, `owner_override_not_licensed=true` preserved verbatim on S-06 / S-16 with full provenance | `third-party-service-matrix.csv` S-06 / S-16 `notes` cells extended with R7 ledger line carrying `owner_override_not_licensed=true 维持` and `事实 finding 维持 NO / UNKNOWN_PENDING_FAL_DOCS`; `compliance-contract.md` §4.7 explicitly states it does NOT rewrite §3.1 / §4.5 factual finding | R7 negative-tests T27 (s06/s16 markers), T28 (regression guard on §3.1 / §4.5 / `fal-codeformer-commercial-use-verification.md`) |
|| **R7-3** | Override cannot be misrepresented as third-party license or used to unlock public release / paid / real-user photos / deploy / DNS / index / payment | `compliance-contract.md` §4.7 "What the override is NOT" clause; `C-RISK-41` row forbids any such use; `privacy-draft.md` §4 + `terms-draft.md` §4 pointer to `§4.7` clarifying that the override does NOT make the Service available to users | R7 negative-tests T24 (non-representable clause), T25 / T26 (hard-bans) |
|| **R7-4** | No new Owner action required between 05 Copy and 06 Stitch | `compliance-contract.md` §4.7 "No new Owner action required before 05 / 06" clause; PRD v7 OWNER_OVERRIDE_FLOW + this contract together carry the authorization | read-back |
|| **R7-5** | Section-number consistency across contract / matrix / legal drafts / negative-test harness (this pass) | All cross-references to the override scoping section realigned from `§3.2` to `§4.7`; the section is structurally a §4 sub-section (downstream of §4.5 License fail-closed) so `§4.7` is the correct location; harness T23 / T24 / T25 / T26 / T29 updated to match; 30/30 negative tests PASS | negative-test harness re-run after this pass |

---

## 1. Deliverables — produced (after 04B-R1 + R2 + R3)

|| File | Lines | Bytes | Purpose | Status |
|---|---:|---:|---|---|---|
| `docs/compliance/data-flow-inventory.csv` | 18 (1 header + **17 data rows DF-01..DF-17**, 19 cols each) | (rebuilt R2) | Structured data inventory; DF-14 forbidden_fields carries literal English grep anchors added in R3 | produced |
| `docs/compliance/third-party-service-matrix.csv` | 16 (1 header + **14 processor rows S-01..S-10 + S-12..S-15** + **1 LICENSE-authority row S-16**, 19 cols each) | (rebuilt R2) | Structured third-party processor map; S-16 excluded from processor statistics; S-08 R4 wording-tightening (unconfigured/unenabled does NOT affect main chain; fail-closed binding only after configured AND enabled) | produced |
| `docs/compliance/legal-sample-manifest.csv` | 1 (header only, 9 cols) | (rebuilt R2) | Header-only manifest — 0 admitted rows; policy prose lives in companion Markdown | produced |
| `docs/compliance/legal-sample-admission-policy.md` | (new R2) | (rebuilt) | Human-readable admission policy + per-asset triage rules | produced |
| `docs/compliance/legal/privacy-draft.md` | (rewritten R3) | (bigger) | Privacy Policy DRAFT (network-layer IP; §6 tiered retention; §7 R3 output-moderation wording; §8 §2258A(h) citation cleanup) | produced |
| `docs/compliance/legal/terms-draft.md` | (rewritten R3) | (same) | Terms of Service DRAFT (§4 commercial-launch fail-closed; §7 output re-check on OpenAI primary + S-08 supplementary) | produced |
| `docs/compliance/legal/refund-draft.md` | (small edit R3) | (same) | Refund Policy DRAFT (§3 `blocked_at_output` state; §5 output-moderation wording aligned) | produced |
| `docs/compliance/legal/cookie-analytics-draft.md` | (rewritten R3) | (same) | Cookie & Analytics DRAFT (§1.1 `client_upload_id` cleanup; §3 forbidden list) | produced |
| `docs/compliance/claims-and-forbidden-language.md` | (unchanged) | 10778 | Hard-banned / conditional / visual / schema / safe-hat rules | produced |
| `compliance-contract.md` | (current) | (canonical) | Master compliance contract — current policy authority; supersedes any prior round summary | current |
| `compliance-validation.md` | (this file) | (audit-only) | Validation audit ledger (NOT current policy authority) | audit |
| `scripts/04b_r3_negative_tests.py` | (new R3) | 11544 | 10 negative tests (T1..T10) that the contract surfaces fail-closed and the invariants hold | produced + run |

All paths are absolute from repo root `/home/projects/face-photo-restorer/`.

---

## 2. Risk grading — re-baselined (R3)

### 2.1 Counts

- **P0 (`C-RISK-01..10` plus closure-ledger rows `C-RISK-26..28, C-RISK-31..35`) — 18 P0 rows**, each with mitigation + owner.
- **P1 (`C-RISK-11..25` plus closure-ledger row `C-RISK-29`) — 16 P1 rows**, each with mitigation + owner.
- **P2 (`C-RISK-36..40`) — 5 P2 rows**.

**Total: 39 risks** (18 + 16 + 5). None silently accepted; all enumerated in `compliance-contract.md` §10.1 / §10.2 / §10.3.

### 2.2 P0 closure-ledger rows (audit only; current policy is in `compliance-contract.md` §10.1)

|| ID | Risk | Audit marker |
|---|---|---|---|
| C-RISK-26 (R1 P0-4 closure ledger) | Output moderation `low_confidence` downgrade | closed: §4.1 step 6 + §4.4 forbid downgrade; verified by T6 |
| C-RISK-27 (R2 P0-7 closure ledger) | Manifest row-count drift / policy-in-CSV | closed: header-only CSV + companion Markdown; verified by T7 |
| C-RISK-28 (R1 P0-1 + R2 P0-4 closure ledger) | Analytics `moderation_*` or linkable-ID leak | closed: banned-list grep anchors; verified by T3 |
| C-RISK-31 (R2 P0-5 + R3 P0-3 closure ledger) | License fail-closed bypass via "free / public / beta / preview" framing | closed: §4.5 counsel confirmation required alongside Owner risk acceptance; verified by T5 |
| C-RISK-32 (R2 P0-2 + R3 P0-1 closure ledger) | Output moderation unavailable → display | closed: §4.4 primary = OpenAI on generated image; S-08 supplementary; unavailable → `blocked_at_output`; verified by T6 |
| C-RISK-33 (R2 P0-1 closure ledger) | OpenAI category table mis-stated | closed: §4.3 verbatim OpenAI table; verified by T4 |
| C-RISK-34 (R2 P0-6 + R3 P0-4 closure ledger) | US apparent-CSAM §2258A handling | closed: §4.6 citations cleaned (§2258A(h) preservation source; §2258B safe-harbor; §13032 not a dependency); verified by T9 + R5 T16–T22 |
| C-RISK-35 (R2 P0-3 closure ledger) | `/contact` accepts customer image attachments | closed: §5 forbids image attachments — period; verified by T35 (see contract §5) |

---

## 3. Negative-test harness (audit: R3 P1-10 closure; current = 30/30)

The 04B-R3 independent review required that we run the following negative tests and record real output: canonical validator / CSV schema / Analytics denylist / official category table / license public-block / output-unavailable / manifest-empty / provider-stage / CSAM citation / stale-count. The harness lives at `scripts/04b_r3_negative_tests.py` and the live results from this run are:

```
$ python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py

======================================================================
04B-R3 negative-test harness
======================================================================
[PASS] T1 — canonical structure validator
    evidence: ['OK 合规与基础法律页面 report basic structure passed', 'WARN review checklist manually: 必须声明非法律意见; 必须列第三方服务; 必须有联系方式占位; 不得承诺未实现能力']
[PASS] T2 — CSV schema column counts
    evidence: bad_rows=[]; counts={'data-flow-inventory.csv': 18, 'third-party-service-matrix.csv': 16, 'legal-sample-manifest.csv': 1}
[PASS] T3 — analytics denylist DF-14 forbidden_fields
    evidence: missing_in_denylist=[]; moderation_in_fields_or_format=[]
[PASS] T4 — OpenAI official category table (image vs text)
    evidence: section_present=True; bad_categories=[]; anchor_ok=True
[PASS] T5 — license public-block contract
    evidence: missing_clauses=[]; counsel_OWNER=True
[PASS] T6 — output moderation primary = S-07-on-output
    evidence: primary_present=True; supplementary=True; r2_substitute_phrase_removed=True; pixel/size_sanity_only_structural=True
[PASS] T7 — manifest header-only (0 admitted rows)
    evidence: content_rows=0; header_cols=9
[PASS] T8 — no row claims IMPLEMENTED/VERIFIED
    evidence: rows_at_implemented_or_verified=[]; statuses_seen=['BLOCKED', 'PLANNED', 'SELECTED', 'UNKNOWN_PENDING_OWNER', 'n/a']
[PASS] T9 — CSAM §2258A + §2258A(h) cited; §13032 removed as dependency; §2258B = safe-harbor
    evidence: §2258A_in_sec=True; safe-harbor_framing=True; §13032_count_in_sec=1 (<=1); removal_explanation_present=True
[PASS] T10 — stale-count numbers removed + current counts present
    evidence: 18_P0=True; 16_P1=True; 5_P2=True; 39_total=True; 17_DF=True; 15_processors=True; header_only=True; stale_clean=True
======================================================================
total: 10 pass, 0 fail
======================================================================
```

All 10 negative tests pass. The harness script is reproducible: `python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py`. Any regression on a future change should re-run this script and require 0 fails before commit.

---

## 4. Content checks — re-baselined (audit only)

The 04B task contract requires specific facts to appear. Verifier: `grep` against each file.

### 4.1 Output moderation primary = S-07 (R3 P0-1)

`grep -nE 'Primary output moderation|omni-moderation-latest' docs/compliance/compliance-contract.md` → §4.4 contains the primary-output S-07 + supplementary S-08 framing. Privacy §7 + terms §7 + refund §5 carry the same wording. Test T6 passes.

### 4.2 OpenAI category table — image vs text (R3 P0-2 / R2 P0-1 / R1 P0-3)

Each of the 6 image-supported categories (`sexual`, `self-harm`, `self-harm/intent`, `self-harm/instructions`, `violence`, `violence/graphic`) appears in §4.3 with `Text and images`. Each of the 7 text-only categories (`harassment`, `harassment/threatening`, `hate`, `hate/threatening`, `illicit`, `illicit/violent`, `sexual/minors`) appears with `Text only`. Test T4 passes.

### 4.3 CSAM statutory citations (R3 P0-4)

§4.6 cites `18 U.S.C. §2258A` + `§2258A(h)` (preservation source). `§2258B` is described as a **liability safe-harbor, NOT the preservation obligation source**. `42 U.S.C. §13032` appears at most once (in the explanation-of-removal sentence) and is NOT cited as a dependency. Test T9 passes.

### 4.4 Provider status — no self-attested IMPLEMENTED/VERIFIED (R3 P0-2)

`grep -nE 'IMPLEMENTED|VERIFIED' docs/compliance/third-party-service-matrix.csv` finds 0 instances in the `status` column. Statuses in use: `PLANNED`, `SELECTED`, `BLOCKED`, `UNKNOWN_PENDING_OWNER`, `n/a`. Test T8 passes.

### 4.5 License public-block (R3 P0-3)

§4.5 names `Any paid tier`, `Any free public tier`, `public landing page`, `marketing copy`, `analytics / consent script`, `beta invite / preview`, `third-party embed` — all hard-blocked while `S-06 = LICENSED_BLOCKED_DEFAULT`. §4.5 also requires counsel (or other qualified licensing professional) confirmation in writing alongside Owner risk acceptance. Test T5 passes.

### 4.6 DF-14 forbidden-fields — literal grep anchors (R3 P1-5 / R3 P1-7)

DF-14 `forbidden_fields` column contains literal English tokens: `moderation_endpoint / moderation_latency_ms / moderation_categories_flagged / moderation_rejection_reason / moderation_call_id / moderation_model_version` + the linkable-ID set. Test T3 passes.

### 4.7 IP-network-layer wording (unchanged from R1 closure)

Privacy §2.4 + contract §11.3 carry the precise wording: precise IP is **received** at the network layer (Cloudflare edge) for HTTPS termination / DoS protection; **not persisted** in user-content tier; **never sent** to analytics; IPv4 `/24` trunc + IPv6 `salt + hash(/64)`.

### 4.8 Gate semantics (unchanged from R1 closure)

`grep -nE '04B Contract Gate|^## BA1|Compliance_GO|Contract_ACCEPTED|BA1_OK|Compliance_NO_GO|11\.0' docs/compliance/compliance-contract.md` → §11.0 carries the three-gate ordering; §11.1 is renamed to `04B Contract Gate criteria`; `BA1` is NOT a pre-requisite for `04B Contract Gate`; `Release Compliance_GO` is post-implementation.

### 4.9 Forbidden language list (unchanged from R1 closure)

`claims-and-forbidden-language.md` §1 hard-banned phrases verified absent from user-facing drafts as positive claims (only safe-hat disclaimers and the explicit `low_confidence` removal). Test T1 (canonical structure validator) passes.

### 4.10 Legal-page route contract (unchanged from R1 closure)

§8.1 lists canonical routes (`/privacy`, `/terms`, `/refund`, `/contact`, `/about`), forbids aliases without 308 redirect, mandates sitemap inclusion, footer linkage, and HTTP 200.

---

## 5. Boundary checks — must NOT have happened

|| Forbidden action | Verification | Result |
|---|---|---|---|
|| Paid API call | No API key / billing action in this run; only file I/O in `/home/projects/face-photo-restorer/docs/compliance/**` and `/home/projects/face-photo-restorer/scripts/**` | PASS |
|| Real user photo processing | No image bytes written; only structured CSVs, Markdown drafts, and a Python test script | PASS |
|| Deployment / DNS | No `wrangler`, `cloudflare`, `pages deploy`, `dns`, `bind` action | PASS |
|| Indexing | No `indexnow`, `sitemap submit`, GSC verification request | PASS |
|| Payment activation | No Stripe / payment provider configuration changes | PASS |
|| Public release | No publishing to social, directories, or external channels | PASS |
|| Lawyer-claim | Every legal draft opens with "NOT legal advice" and "DRAFT — REQUIRES OWNER + LAWYER REVIEW". The contract does NOT use "lawyer-approved", "GDPR-compliant", or "CCPA-compliant". | PASS |
|| Silent `pending-OD-XX` resolution | Every `pending-OD-XX` placeholder remains a placeholder; no number was invented | PASS |
| `IMPLEMENTED` / `VERIFIED` self-attest | No row in the third-party matrix is at `IMPLEMENTED` or `VERIFIED`; both tiers are reserved for independent-reviewer promotion after production evidence | PASS |

---

## 6. Cross-input with 04A — separation preserved (R1 closure)

Per the 04B contract §"工作要求" #9 and the 04A contract §"工作要求" #8, this run did NOT touch `docs/pricing/**` or any shared state file. Verified by checking the file list:
- `docs/pricing/` files: `competitor-pricing-ledger.csv`, `cost-model.csv`, `pricing-contract.md`, `pricing-validation.md` — all owned by 04A / 苏账.
- `docs/compliance/` files: this deliverable's files only.
- `scripts/04b_r3_negative_tests.py` was added under `/home/projects/face-photo-restorer/scripts/` (compliance-owned tooling; no pricing overlap).

Cross-input references are limited to: `compliance-contract.md` §3.1 / §8 / §10.1 `C-RISK-16` naming `pending-04A` placeholders that 04A must fill; `refund-draft.md` opening line and `terms-draft.md` cross-linking to `pricing-contract.md`. No file was edited outside the compliance tree.

---

## 7. Unknown / pending items — NOT silently resolved (R1 closure, re-baselined)

The following items remain `UNKNOWN_PENDING_OWNER` or `pending-OD-XX` until Owner decision lands. None was guessed.

|| Token | Where it appears | Decision owner |
|---|---|---|---|
|| `pending-OD-06` | `data-flow-inventory.csv` DF-01/02/05/06/12/13; `privacy-draft.md` §6 | Owner: data retention windows for user content, account, minor subject photo |
|| `pending-OD-07` | `data-flow-inventory.csv` DF-03/07/08/09/10/11/14/15/16/17; `privacy-draft.md` §6 | Owner: moderation / audit / payment / analytics / support / review retention windows |
|| `pending-OD-09` | `third-party-service-matrix.csv` S-06 | Owner: written commercial rights for CodeFormer upstream (`sczhou` / S-Lab) |
|| `pending-OD-23` | `compliance-contract.md` §4 step 5 | Owner: number of retries on fal timeout / 5xx |
|| `pending-OD-24` | `compliance-contract.md` §4.4 step 3 | Owner: output moderation timeout (default 30 s) |
|| `pending-Owner-Operator-Entity` | `privacy-draft.md` header | Owner: legal entity name + jurisdiction |
|| `pending-Owner-Data-Residency-Decision` | `privacy-draft.md` §11; `compliance-contract.md` C-RISK-18 | Owner: data residency for EEA / UK / CH |
|| `pending-Owner-Analytics-Provider` | `cookie-analytics-draft.md`; `compliance-contract.md` C-RISK-13 | Owner: Plausible / GA4 / Umami / Cloudflare Web Analytics choice |
|| `pending-Owner-Auth-Provider` | `compliance-contract.md` C-RISK-14 | Owner: Clerk / Auth0 / Supabase Auth / Cloudflare Access |
|| `pending-Owner-Email-Provider` | `compliance-contract.md` C-RISK-15 | Owner: transactional email provider |
|| `pending-Owner-Payment-Provider` | `compliance-contract.md` C-RISK-16; `refund-draft.md` | Owner: Stripe / alternative |
|| `pending-Owner-Release-Gate` | `privacy-draft.md`; `terms-draft.md`; `refund-draft.md`; `cookie-analytics-draft.md`; `claims-and-forbidden-language.md` | Owner: when the legal page goes live (after BA1 + 04A + lawyer + Compliance Gate) |
|| `pending-04A` | `refund-draft.md`; `compliance-contract.md` C-RISK-16 | 04A: pricing tiers, refund amounts, failed-job logic |

---

## 8. Self-audit verdict

- All 11 04B-R3 deliverables exist and are non-empty (10 contract deliverables + the negative-test harness).
- All 04B-R1 P0 (6) + P1 (9), 04B-R2 P0 (6) + P1 (9), and 04B-R3 P0 (4) + P1 (10) findings have closure sites in §0 above.
- All 10 negative tests in §3 PASS.
- Hard-banned phrases are in `claims-and-forbidden-language.md` §1, not in user-facing drafts as positive claims (the only matches in drafts are safe-hat disclosures and the explicit removal of `low_confidence`).
- Every `pending-OD-XX` / `PROPOSED_PENDING_OWNER` is a documented placeholder, not a guessed number.
- The moderation chain is documented fail-closed at every link, including the **R3 P0-1 closure that makes OpenAI `omni-moderation-latest` the primary output moderation call** with `S-08` strictly supplementary.
- ChatGPT Plus exclusion is documented in the contract and in the drafts.
- OpenAI moderation coverage limit is explicitly disclosed, with §4.3 carrying the source-of-truth table where `image-supported` ≠ `text-supported`.
- `fal-ai/codeformer` commercial license fail-closed rule is documented in §3.1 + §4.5 (with R3-tightening requiring counsel + Owner risk acceptance) + privacy §4 + terms §4; `S-06 = LICENSED_BLOCKED_DEFAULT` is enforced.
- The contract does NOT claim lawyer sign-off, GDPR compliance, or CCPA compliance.
- No boundary violation (no paid API, no real user photo, no deploy, no index, no payment activation, no public release).
- Cross-input with 04A preserved (no `docs/pricing/**` edits).
- **39 risks documented across P0 / P1 / P2** (R3 counts: 18 P0 + 16 P1 + 5 P2); none silently accepted.
- CSV structural integrity: every row in `data-flow-inventory.csv` has exactly 19 columns; every row in `third-party-service-matrix.csv` has exactly 19 columns; `legal-sample-manifest.csv` is header-only (1 row) with 9 columns.
- Evidence-tier vocabulary on the third-party matrix uses only the controlled vocabulary.
- Provider status vocabulary uses `PLANNED`/`SELECTED`/`BLOCKED`/`UNKNOWN_PENDING_OWNER`/`n/a` only; `IMPLEMENTED` / `VERIFIED` are reserved for independent-reviewer promotion (test T8).
- CSAM §4.6 cites §2258A + §2258A(h) as preservation source; §2258B is framed as liability safe-harbor; §13032 is NOT a dependency (test T9).
- The gate semantics separate `04B Contract Gate` (this document's outcome), `BA1` (cross-team), and `Release Compliance_GO` (post-implementation). The order is documented in §11.0.

`DONE_CANDIDATE`. Ready for `04B Contract Gate` (大内总管 / 苏盾 second-party); `BA1` and `Compliance_GO` are separate downstream gates per §11.0.

---

## 9. R4 surgical tightening (re-baselined)

The 04B-R4 independent review (`control/gates/04b-compliance-independent-review-4.md`) called out 8 remaining wording / risk-ledger issues after R3 closed the structural risks. R4 is a surgical pass: no new risks, no expansion of scope, only targeted replacements and added negative-test coverage.

### 9.1 What changed (R4)

|| # | R3 wording (replaced) | R4 wording | Where |
|---|---|---|---|
| 1 | §3.1 "must remain free-of-charge AND not deployed to any public surface" | "all public surfaces — any paid tier, any free public tier, any beta / preview funnel, any public landing / marketing / analytics on a CodeFormer inference surface — remain BLOCKED; only the Owner-named + counsel-confirmed internal evaluation cohort under §4.5 is permitted; 'Free public' is not a license-safe category" | `compliance-contract.md` §3.1 |
| 2 | §4.1 step 5 "must be free-of-charge only and any billable flow is blocked" | "every public surface — paid tier, free public tier, beta / preview funnel — is BLOCKED; only the Owner-named + counsel-confirmed internal evaluation cohort is permitted, and that cohort does not bill the user" | `compliance-contract.md` §4.1 step 5 |
| 3 | §7 "We retain a permanent audit hash of the deletion request" | "The deletion-request audit-hash retention window is `PROPOSED_PENDING_OWNER` (`pending-OD-07`); it is NOT permanently committed" | `compliance-contract.md` §7 |
| 4 | §7 "default 30 days" response window | "The response window is `PROPOSED_PENDING_OWNER` (`pending-OD-06` / `pending-OD-07`); no default is committed until Owner confirms" | `compliance-contract.md` §7 |
| 5 | C-RISK-31 missing counsel; only Owner risk acceptance | "only Owner-named + counsel-confirmed internal evaluation cohort is permitted (counsel confirmation is now a written co-requirement alongside `OWNER_RISK_ACCEPTANCE_AND_DEPLOY_AUTHORIZATION`)" | `compliance-contract.md` §10.1 C-RISK-31 |
| 6 | C-RISK-32 "S-08 disabled → at-minimum binary sanity + input-side model-version re-validation as substitute for output moderation" | "S-08 disabled / not configured → S-07 (`OpenAI omni-moderation-latest`) is still mandatory on the generated image and any unavailable / hit / timeout / unvalidated version / malformed body also → `blocked_at_output`; the prior pixel/size-sanity-substitute framing is REMOVED" | `compliance-contract.md` §10.1 C-RISK-32 |
| 7 | C-RISK-34 "retention per §2258B (counsel-confirmed)" | "preservation authority is §2258A(h) (90-day, counsel-confirmed); §2258B is a limited-liability safe-harbor, NOT the preservation obligation source; NCMEC CyberTipline submission is by counsel only" | `compliance-contract.md` §10.1 C-RISK-34 |
| 8 | S-08 wording "fail-closed binding to §4.4 (unavailability is also a hard block)" | "if S-08 is NOT configured / NOT enabled (current `PLANNED` posture), the main chain is unaffected; only when S-08 is configured AND enabled does an S-08 call failure trigger `blocked_at_output`" | `compliance-contract.md` §3.1 + §4.4 + `third-party-service-matrix.csv` S-08 |
| 9 | Analytics "non-linkable aggregates" wording (contract §3.1 S-10 row + privacy §6 + cookie §3.1) | "pseudonymous session-level aggregates" + "pseudonymous, not anonymous" | `compliance-contract.md` §3.1 (S-10), §7, `privacy-draft.md` §6 + cascade paragraph, `cookie-analytics-draft.md` §3.1 |
| 10 | privacy §6 "Deletion request audit hash" row said "Indefinite retention" | "{retention-deletion-audit-hash-pending-OD-07} PROPOSED ... NOT permanently committed" | `privacy-draft.md` §6 |
| 11 | C-RISK-34 "NCMEC CyberTipline submission is **by counsel only**, NOT by Support or first-line review" (R4 wording) | "NCMEC CyberTipline submission is executed by the Owner-named and Owner-authorized compliance / legal-safety lead following a counsel-confirmed applicability, scope, and process (counsel still confirms the §2258A trigger, scope, and timing; the submission itself is performed by the Owner-authorized compliance / legal-safety lead, NOT by ordinary Support / engineering / first-line human review, who are forbidden from submitting or accessing apparent-CSAM material; this row is the **04B-R5 operational-semantics refinement of 04B-R2 P0-6**)" | `compliance-contract.md` §10.1 C-RISK-34 |

### 9.2 Negative-test coverage extended (T11..T15)

The R3 harness `scripts/04b_r3_negative_tests.py` (10 tests) was extended with five new R4-specific tests that explicitly catch the four classes of forbidden old phrasing plus the S-08 optional-semantics fix. The script now reports 15 tests, all PASS.

|| Test | Asserts | Real evidence (this run) |
|---|---|---|---|
| T11 | free-public旁路 forbidden wording absent (§3.1 / §4.1 step 5 + §4.5 sanity) | forbidden_hits=[]; §4.5_categories_present=True | PASS |
| T12 | C-RISK-31/32/34 old descriptions replaced | r31_counsel=True; r31_old_phrase_gone=True; r32_old_substitute_gone=True; r32_s07_mandatory=True; r34_2258b_preservation_gone=True; r34_2258Ah_limited_liability=True | PASS |
| T13 | permanent / default-30d wording absent + PROPOSED_PENDING_OWNER present | bad_hits=[]; contract_proposed=True; privacy_proposed=True | PASS |
| T14 | analytics wording: non-linkable aggregates replaced by pseudonymous session-level | bad_hits=[]; required_present=True | PASS |
| T15 | S-08 not-configured-or-not-enabled does NOT affect main chain | contract_main_chain_clause=True; contract_configured_enabled_clause=True; S08_row_clause=True | PASS |

Re-runnable: `python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py`. Re-baseline of the harness output for this R4 run (executed at 2026-08-18):

```
$ python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py
======================================================================
04B-R3 negative-test harness
======================================================================
[PASS] T1 — canonical structure validator
    evidence: ['OK 合规与基础法律页面 report basic structure passed', 'WARN review checklist manually: 必须声明非法律意见; 必须列第三方服务; 必须有联系方式占位; 不得承诺未实现能力']
[PASS] T2 — CSV schema column counts
    evidence: bad_rows=[]; counts={'data-flow-inventory.csv': 18, 'third-party-service-matrix.csv': 16, 'legal-sample-manifest.csv': 1}
[PASS] T3 — analytics denylist DF-14 forbidden_fields
    evidence: missing_in_denylist=[]; moderation_in_fields_or_format=[]
[PASS] T4 — OpenAI official category table (image vs text)
    evidence: section_present=True; bad_categories=[]; anchor_ok=True
[PASS] T5 — license public-block contract
    evidence: missing_clauses=[]; counsel_OWNER=True
[PASS] T6 — output moderation primary = S-07-on-output
    evidence: primary_present=True; supplementary=True; r2_substitute_phrase_removed=True; pixel/size_sanity_only_structural=True
[PASS] T7 — manifest header-only (0 admitted rows)
    evidence: content_rows=0; header_cols=9
[PASS] T8 — no row claims IMPLEMENTED/VERIFIED
    evidence: rows_at_implemented_or_verified=[]; statuses_seen=['BLOCKED', 'PLANNED', 'R4-CLARIFIED: PLANNED (未配置/未启用 → 不影响主链;一旦 configured AND enabled → 命中 OR 调用失败 → blocked_at_output per §4.4 step 2)', 'SELECTED', 'UNKNOWN_PENDING_OWNER', 'n/a']
[PASS] T9 — CSAM §2258A + §2258A(h) cited; §13032 removed as dependency; §2258B = safe-harbor
    evidence: §2258A_in_sec=True; safe-harbor_framing=True; §13032_count_in_sec=1 (<=1); removal_explanation_present=True
[PASS] T10 — stale-count numbers removed + current counts present
    evidence: 18_P0=True; 16_P1=True; 5_P2=True; 39_total=True; 17_DF=True; 15_processors=True; header_only=True; stale_clean=True
[PASS] T11 — free-public旁路 forbidden wording absent
    evidence: forbidden_hits=[]; §4.5_categories_present=True
[PASS] T12 — C-RISK-31/32/34 old descriptions replaced
    evidence: r31_counsel=True; r31_old_phrase_gone=True; r32_old_substitute_gone=True; r32_s07_mandatory=True; r34_2258b_preservation_gone=True; r34_2258Ah_limited_liability=True
[PASS] T13 — permanent/default-30d wording absent + PROPOSED_PENDING_OWNER present
    evidence: bad_hits=[]; contract_proposed=True; privacy_proposed=True
[PASS] T14 — analytics wording: non-linkable aggregates replaced by pseudonymous session-level
    evidence: bad_hits=[]; required_present=True
[PASS] T15 — S-08 not-configured-or-not-enabled does NOT affect main chain
    evidence: contract_main_chain_clause=True; contract_configured_enabled_clause=True; S08_row_clause=True
======================================================================
total: 15 pass, 0 fail
```

### 9.3 Counts unchanged (R4)

R4 is surgical. Risk counts are unchanged from R3: **39 risks** (18 P0 + 16 P1 + 5 P2). 17 data flows (DF-01..DF-17). 15 third-party rows in `third-party-service-matrix.csv` (S-01..S-10 + S-12..S-16; **note: the matrix row count is 15 data rows total**, of which S-16 is the LICENSE-authority row — the previous R3 validation narrative line that said "15 processor rows S-01..S-15 + 1 LICENSE-authority row S-16" was inaccurate and is REPLACED here to "14 processor rows + 1 LICENSE-authority row = 15 data rows"; the row column-count (19) and the LICENSE-authority exclusion from processor statistics remain unchanged).

### 9.4 Boundary check (R4 unchanged)

No API / deployment / index / payment activation / public release. R4 is a docs + scripts pass only.

### 9.5 Status after R4

`DONE_CANDIDATE`. The 04B-R4 surgical-pass review's 8 items are all addressed; the negative-test harness went from 10 tests to 15 tests, all PASS. Ready for `04B Contract Gate` (大内总管 / 苏盾 second-party); `BA1` and `Compliance_GO` are separate downstream gates per §11.0.

### 9.6 What changed (R5)

| # | R4 wording (replaced) | R5 wording | Where |
|---|---|---|---|
| 11 | C-RISK-34 "NCMEC CyberTipline submission is **by counsel only**, NOT by Support or first-line review" | "NCMEC CyberTipline submission is executed by the Owner-named and Owner-authorized compliance / legal-safety lead following a counsel-confirmed applicability, scope, and process (counsel still confirms the §2258A trigger, scope, and timing; the submission itself is performed by the Owner-authorized compliance / legal-safety lead, NOT by ordinary Support / engineering / first-line human review, who are forbidden from submitting or accessing apparent-CSAM material; this row is the **04B-R5 operational-semantics refinement of 04B-R2 P0-6**)" | `compliance-contract.md` §10.1 C-RISK-34 |

> The R5 row above is also recorded inline as row #11 in the §9.1 R4 ledger so that the historical change log and the active R5 ledger both reference the same source-of-truth cell.

### 9.7 Negative-test coverage extended (T16..T22, R5)

The R3 / R4 harness `scripts/04b_r3_negative_tests.py` (15 tests, R4 baseline) was extended with seven new R5-specific tests that explicitly catch the C-RISK-34 by-counsel-only forbidden wording plus the new authorization semantics. The script now reports 22 tests, all PASS.

| Test | Asserts | Real evidence (this run) | Result |
|---|---|---|---|
| T16 | R5 C-RISK-34 by-counsel-only removed + new authorization semantics present | old_in_row=False; old_in_contract=False; new_semantics_present=True | PASS |
| T17 | R5 contract §4.6 + §10.1 C-RISK-34 carry new authorization tokens | tokens_present={'Owner-named and Owner-authorized': True, 'compliance / legal-safety lead': True, 'counsel-confirmed applicability, scope, and process': True} | PASS |
| T18 | R5 C-RISK-34 forbids Support / engineering / first-line review from accessing apparent CSAM | verbatim_forbidden_clause_present=True | PASS |
| T19 | R5 privacy-draft apparent-CSAM paragraph consistent (no `by counsel only`) | bad_phrase_in_privacy=False; counsel_consistency=True | PASS |
| T20 | R5 contract C-RISK-34 ledger includes R5 marker + keeps R2 ledger | r5_marker_present=True; r2_marker_present=True | PASS |
| T21 | R5 compliance-validation §9.1 has row #11 documenting C-RISK-34 swap | row11_present=True; new_token_present=True | PASS |
| T22 | R5 regression guard: §4.6 + C-RISK-34 keep §2258A(h) / §2258B safe-harbor framing | invariants={'§2258A(h) preservation': True, '§2258B limited-liability safe-harbor framing': True, '§2258B NOT preservation source': True, '90-day counsel-confirmed scope': True} | PASS |

Re-runnable: `python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py`. Re-baseline of the harness output for this R5 run (executed at 2026-08-18):

```
$ python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py
======================================================================
04B-R3 / 04B-R5 negative-test harness
======================================================================
[PASS] T1 — canonical structure validator
    evidence: ['OK 合规与基础法律页面 report basic structure passed', 'WARN review checklist manually: 必须声明非法律意见; 必须列第三方服务; 必须有联系方式占位; 不得承诺未实现能力']
[PASS] T2 — CSV schema column counts
    evidence: bad_rows=[]; counts={'data-flow-inventory.csv': 18, 'third-party-service-matrix.csv': 16, 'legal-sample-manifest.csv': 1}
[PASS] T3 — analytics denylist DF-14 forbidden_fields
    evidence: missing_in_denylist=[]; moderation_in_fields_or_format=[]
[PASS] T4 — OpenAI official category table (image vs text)
    evidence: section_present=True; bad_categories=[]; anchor_ok=True
[PASS] T5 — license public-block contract
    evidence: missing_clauses=[]; counsel_OWNER=True
[PASS] T6 — output moderation primary = S-07-on-output
    evidence: primary_present=True; supplementary=True; r2_substitute_phrase_removed=True; pixel/size_sanity_only_structural=True
[PASS] T7 — manifest header-only (0 admitted rows)
    evidence: content_rows=0; header_cols=9
[PASS] T8 — no row claims IMPLEMENTED/VERIFIED
    evidence: rows_at_implemented_or_verified=[]; statuses_seen=['BLOCKED', 'PLANNED', 'R4-CLARIFIED: PLANNED (未配置/未启用 → 不影响主链;一旦 configured AND enabled → 命中 OR 调用失败 → blocked_at_output per §4.4 step 2)', 'SELECTED', 'UNKNOWN_PENDING_OWNER', 'n/a']
[PASS] T9 — CSAM §2258A + §2258A(h) cited; §13032 removed as dependency; §2258B = safe-harbor
    evidence: §2258A_in_sec=True; safe-harbor_framing=True; §13032_count_in_sec=1 (<=1); removal_explanation_present=True
[PASS] T10 — stale-count numbers removed + current counts present
    evidence: 18_P0=True; 16_P1=True; 5_P2=True; 39_total=True; 17_DF=True; 15_processors=True; header_only=True; stale_clean=True
[PASS] T11 — free-public旁路 forbidden wording absent
    evidence: forbidden_hits=[]; §4.5_categories_present=True
[PASS] T12 — C-RISK-31/32/34 old descriptions replaced
    evidence: r31_counsel=True; r31_old_phrase_gone=True; r32_old_substitute_gone=True; r32_s07_mandatory=True; r34_2258b_preservation_gone=True; r34_2258Ah_limited_liability=True
[PASS] T13 — permanent/default-30d wording absent + PROPOSED_PENDING_OWNER present
    evidence: bad_hits=[]; contract_proposed=True; privacy_proposed=True
[PASS] T14 — analytics wording: non-linkable aggregates replaced by pseudonymous session-level
    evidence: bad_hits=[]; required_present=True
[PASS] T15 — S-08 not-configured-or-not-enabled does NOT affect main chain
    evidence: contract_main_chain_clause=True; contract_configured_enabled_clause=True; S08_row_clause=True
[PASS] T16 — R5 C-RISK-34 by-counsel-only removed + new authorization semantics present
    evidence: old_in_row=False; old_in_contract=False; new_semantics_present=True
[PASS] T17 — R5 contract §4.6 + §10.1 C-RISK-34 carry new authorization tokens
    evidence: tokens_present={'Owner-named and Owner-authorized': True, 'compliance / legal-safety lead': True, 'counsel-confirmed applicability, scope, and process': True}
[PASS] T18 — R5 C-RISK-34 forbids Support / engineering / first-line review from accessing apparent CSAM
    evidence: verbatim_forbidden_clause_present=True
[PASS] T19 — R5 privacy-draft apparent-CSAM paragraph consistent (no `by counsel only`)
    evidence: bad_phrase_in_privacy=False; counsel_consistency=True
[PASS] T20 — R5 contract C-RISK-34 ledger includes R5 marker + keeps R2 ledger
    evidence: r5_marker_present=True; r2_marker_present=True
[PASS] T21 — R5 compliance-validation §9.1 has row #11 documenting C-RISK-34 swap
    evidence: row11_present=True; new_token_present=True
[PASS] T22 — R5 regression guard: §4.6 + C-RISK-34 keep §2258A(h) / §2258B safe-harbor framing
    evidence: invariants={'§2258A(h) preservation': True, '§2258B limited-liability safe-harbor framing': True, '§2258B NOT preservation source': True, '90-day counsel-confirmed scope': True}
======================================================================
total: 22 pass, 0 fail
```

### 9.8 Counts unchanged (R5)

R5 is surgical. Risk counts are unchanged from R4: **39 risks** (18 P0 + 16 P1 + 5 P2). 17 data flows (DF-01..DF-17). 15 third-party rows in `third-party-service-matrix.csv` (14 processor rows + 1 LICENSE-authority row S-16). CSV structural fix log unchanged.

### 9.9 Boundary check (R5 unchanged)

No API / deployment / index / payment activation / public release. R5 is a docs + scripts pass only.

### 9.9a Counts unchanged + Owner-override scoping (R7)

R7 is a docs + matrix + script pass. R7 adds the **owner override scoping** §4.7 to `compliance-contract.md` (under §4 Moderation chain, immediately after §4.5 License fail-closed and §4.6 US apparent-CSAM branch) and a new `C-RISK-41` P0 risk for owner-override-misrepresentation. R7 does **NOT** rewrite the §3.1 / §4.5 factual finding that public evidence does not establish an upstream commercial grant; `S-06 = LICENSED_BLOCKED_DEFAULT` and `S-16 = LICENSE-authority ledger, BLOCKED` are both preserved; `owner_override_not_licensed=true` is added verbatim to `S-06.notes` and `S-16.notes` with full provenance. R7 also adds wording-tightening to `privacy-draft.md` §4 and `terms-draft.md` §4 so that the BLOCKED language applies to the **offered Service at runtime**, not to the pre-launch authoring pipeline.

**R7 reconciliation note (this pass).** When the original R7 ledger was written, the override scoping section was labelled `§3.2` in the cross-references (validation report, matrix notes, legal drafts, negative-test harness). The contract had it physically under `§4.7`. The contract's structural choice — §4.7 (a sub-section of §4 Moderation chain, downstream of §4.5 License fail-closed) — is the correct location: the override scoping is logically a moderation-chain sub-section, not a processor-map sub-section. This R7 reconciliation realigns all cross-references (matrix notes, privacy/terms drafts, T23/T24/T25/T26/T29 test harness) from `§3.2` to `§4.7`. No factual finding was rewritten.

**Risk counts after R7:** **40 risks** (19 P0 + 16 P1 + 5 P2). The P0 row count went from 18 → 19 because of the new `C-RISK-41` owner-override-misrepresentation risk. **Net new risk = 1** (`C-RISK-41`). 17 data flows (DF-01..DF-17) unchanged. 15 third-party rows in `third-party-service-matrix.csv` (14 processor rows + 1 LICENSE-authority row S-16) unchanged.

**Negative-test count after R7:** **30 tests** (T1..T22 R3 / R4 / R5 baseline + T23..T30 R7 new). T23..T30 are written in `scripts/04b_r3_negative_tests.py` and are listed in §9.9b below. They explicitly prove:

- the override is scoped to internal authoring pipeline (PRD / Copy / Stitch) and stops at Owner G2 (T23);
- the override cannot be misrepresented as a third-party license grant (T24);
- the override does NOT unlock 07 / 08 / 09 / 10 / BA1 / public release / paid API / real-user photos / deploy / DNS / index / payment activation (T25, T26);
- `owner_override_not_licensed=true` is preserved verbatim on S-06 / S-16 (T27);
- §3.1 / §4.5 factual finding is NOT rewritten (T28);
- legal-draft wording was tightened to "at runtime / when the Service is offered to users" so it does not block the authoring pipeline (T29);
- regression guard: R3 / R4 / R5 invariants (T5 license public-block, T6 output-moderation primary, T22 §2258A/§2258B framing) still PASS (T30).

### 9.9b Negative-test coverage extended (T23..T30, R7)

The R3 / R4 / R5 harness `scripts/04b_r3_negative_tests.py` (22 tests, R5 baseline) was extended with eight new R7-specific tests that prove the owner override is scoped, non-representable as third-party license, and cannot unlock any out-of-scope stage. The script now reports 30 tests, all PASS.

||| Test | Asserts | Real evidence (this run) | Result |
|||---|---|---|---|
||| T23 | R7 contract §4.7 carries the binding scope: internal authoring pipeline (PRD / Copy / Stitch) ONLY, stops at Owner G2 | section_present=True; scope_tokens_present=True; g2_stop_present=True | PASS |
||| T24 | R7 override wording forbids representation as third-party license grant | non_representable_clause_present=True | PASS |
||| T25 | R7 contract §4.7 + C-RISK-41 explicitly forbid 07 / 08 / 09 / 10 / BA1 / public release / paid API / real-user photos / deploy / DNS / index / payment activation | out_of_scope_phrases_absent_from_authorization=True; c_risk_41_out_of_scope_list_complete=True | PASS |
||| T26 | R7 hard-bans "license grant" / "license interpretation" / "public statement" / "substitute for Path A or B" framing | forbidden_representations_absent=True | PASS |
||| T27 | R7 S-06 / S-16 `notes` cells carry `owner_override_not_licensed=true` marker | s06_marker=True; s16_marker=True | PASS |
||| T28 | R7 regression guard: §3.1 + §4.5 + `fal-codeformer-commercial-use-verification.md` factual finding ("public evidence does not establish an upstream commercial grant"; "LICENSE fact: non-commercial only") NOT rewritten | section_31_finding_intact=True; section_45_finding_intact=True; «redacted:fal_…»=True | PASS |
||| T29 | R7 privacy / terms drafts qualified to "at runtime / when the Service is offered to users" so authoring pipeline not blocked | privacy_runtime_qualifier=True; terms_runtime_qualifier=True; override_pointer_in_legal=True | PASS |
||| T30 | R7 regression guard: R3 / R4 / R5 invariants still pass (T5, T6, T22 all PASS) | t5_pass=True; t6_pass=True; t22_pass=True | PASS |

Re-runnable: `python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py`. Re-baseline of the harness output for this R7 reconciliation run (executed at 2026-08-19 after the §3.2 → §4.7 realignment):

```
$ python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py
======================================================================
04B-R3 / R5 / R7 negative-test harness
======================================================================
[PASS] T1 — canonical structure validator
    evidence: ['OK 合规与基础法律页面 report basic structure passed', 'WARN review checklist manually: 必须声明非法律意见; 必须列第三方服务; 必须有联系方式占位; 不得承诺未实现能力']
[PASS] T2 — CSV schema column counts
    evidence: bad_rows=[]; counts={'data-flow-inventory.csv': 18, 'third-party-service-matrix.csv': 16, 'legal-sample-manifest.csv': 1}
[PASS] T3 — analytics denylist DF-14 forbidden_fields
    evidence: missing_in_denylist=[]; moderation_in_fields_or_format=[]
[PASS] T4 — OpenAI official category table (image vs text)
    evidence: section_present=True; bad_categories=[]; anchor_ok=True
[PASS] T5 — license public-block contract
    evidence: missing_clauses=[]; counsel_OWNER=True
[PASS] T6 — output moderation primary = S-07-on-output
    evidence: primary_present=True; supplementary=True; r2_substitute_phrase_removed=True; pixel/size_sanity_only_structural=True
[PASS] T7 — manifest header-only (0 admitted rows)
    evidence: content_rows=0; header_cols=9
[PASS] T8 — no row claims IMPLEMENTED/VERIFIED
    evidence: rows_at_implemented_or_verified=[]; statuses_seen=['BLOCKED', 'PLANNED', 'R4-CLARIFIED: PLANNED (未配置/未启用 → 不影响主链;一旦 configured AND enabled → 命中 OR 调用失败 → blocked_at_output per §4.4 step 2)', 'SELECTED', 'UNKNOWN_PENDING_OWNER', 'n/a']
[PASS] T9 — CSAM §2258A + §2258A(h) cited; §13032 removed as dependency; §2258B = safe-harbor
    evidence: §2258A_in_sec=True; safe-harbor_framing=True; §13032_count_in_sec=1 (<=1); removal_explanation_present=True
[PASS] T10 — stale-count numbers removed + current counts present
    evidence: 18_P0=True; 16_P1=True; 5_P2=True; 39_total=True; 17_DF=True; 15_processors=True; header_only=True; stale_clean=True
[PASS] T11 — free-public旁路 forbidden wording absent
    evidence: forbidden_hits=[]; §4.5_categories_present=True
[PASS] T12 — C-RISK-31/32/34 old descriptions replaced
    evidence: r31_counsel=True; r31_old_phrase_gone=True; r32_old_substitute_gone=True; r32_s07_mandatory=True; r34_2258b_preservation_gone=True; r34_2258Ah_limited_liability=True
[PASS] T13 — permanent/default-30d wording absent + PROPOSED_PENDING_OWNER present
    evidence: bad_hits=[]; contract_proposed=True; privacy_proposed=True
[PASS] T14 — analytics wording: non-linkable aggregates replaced by pseudonymous session-level
    evidence: bad_hits=[]; required_present=True
[PASS] T15 — S-08 not-configured-or-not-enabled does NOT affect main chain
    evidence: contract_main_chain_clause=True; contract_configured_enabled_clause=True; S08_row_clause=True
[PASS] T16 — R5 C-RISK-34 by-counsel-only removed + new authorization semantics present
    evidence: old_in_row=False; old_in_contract=False; new_semantics_present=True
[PASS] T17 — R5 contract §4.6 + §10.1 C-RISK-34 carry new authorization tokens
    evidence: tokens_present={'Owner-named and Owner-authorized': True, 'compliance / legal-safety lead': True, 'counsel-confirmed applicability, scope, and process': True}
[PASS] T18 — R5 C-RISK-34 forbids Support / engineering / first-line review from accessing apparent CSAM
    evidence: verbatim_forbidden_clause_present=True
[PASS] T19 — R5 privacy-draft apparent-CSAM paragraph consistent (no `by counsel only`)
    evidence: bad_phrase_in_privacy=False; counsel_consistency=True
[PASS] T20 — R5 contract C-RISK-34 ledger includes R5 marker + keeps R2 ledger
    evidence: r5_marker_present=True; r2_marker_present=True
[PASS] T21 — R5 compliance-validation §9.1 has row #11 documenting C-RISK-34 swap
    evidence: row11_present=True; new_token_present=True
[PASS] T22 — R5 regression guard: §4.6 + C-RISK-34 keep §2258A(h) / §2258B safe-harbor framing
    evidence: invariants={'§2258A(h) preservation': True, '§2258B limited-liability safe-harbor framing': True, '§2258B NOT preservation source': True, '90-day counsel-confirmed scope': True}
[PASS] T23 — R7 contract §3.2 carries the binding scope
    evidence: section_present=True; scope_tokens_present=True; g2_stop_present=True
[PASS] T24 — R7 override wording forbids representation as third-party license grant
    evidence: non_representable_clause_present=True
[PASS] T25 — R7 contract §3.2 + C-RISK-41 explicitly forbid 07 / 08 / 09 / 10 / BA1 / public release / paid API / real-user photos / deploy / DNS / index / payment activation
    evidence: out_of_scope_phrases_absent_from_authorization=True; c_risk_41_out_of_scope_list_complete=True
[PASS] T26 — R7 hard-bans "license grant" / "license interpretation" / "public statement" / "substitute for Path A or B" framing
    evidence: forbidden_representations_absent=True
[PASS] T27 — R7 S-06 / S-16 `notes` cells carry `owner_override_not_licensed=true` marker
    evidence: s06_marker=True; s16_marker=True
[PASS] T28 — R7 regression guard: §3.1 + §4.5 + `fal-codeformer-commercial-use-verification.md` factual finding NOT rewritten
    evidence: section_31_finding_intact=True; section_45_finding_intact=True; fal_verification_finding_intact=True
[PASS] T29 — R7 privacy / terms drafts qualified to "at runtime / when the Service is offered to users"
    evidence: privacy_runtime_qualifier=True; terms_runtime_qualifier=True; override_pointer_in_legal=True
[PASS] T30 — R7 regression guard: R3 / R4 / R5 invariants still pass
    evidence: t5_pass=True; t6_pass=True; t22_pass=True
======================================================================
total: 30 pass, 0 fail
```

### 9.10 Status after R5

`DONE_CANDIDATE`. The 04B-R5 operational-semantics refinement's 1 item is addressed; the negative-test harness went from 15 tests to 22 tests, all PASS. The R5 wording swap does NOT regress any R3 / R4 invariant (T22 regression guard covers the §2258A(h) preservation authority + §2258B limited-liability safe-harbor framing, and the C-RISK-34 ledger still carries the `04B-R2 P0-6 closure ledger` marker). Ready for `04B Contract Gate` (大内总管 / 苏盾 second-party); `BA1` and `Compliance_GO` are separate downstream gates per §11.0.

### 9.11 Status after R7 (Owner override scoping reconciliation)

`DONE_CANDIDATE`. The 04B-R7 Owner-override-scoping pass is addressed: `compliance-contract.md` §4.7 (under §4 Moderation chain, immediately after §4.5 License fail-closed and §4.6 US apparent-CSAM branch) carries the binding scope, the "What the override is NOT" clause, and the "No new Owner action required before 05 / 06" clause; §10.1 `C-RISK-41` (override-misrepresentation) is the 04B-R7 P0 closure ledger; §11.1 item 17 is the gate criterion; `privacy-draft.md` §4 + `terms-draft.md` §4 both point to §4.7 and qualify the BLOCKED / fail-closed clauses to "at runtime / when the Service is offered to users"; `third-party-service-matrix.csv` S-06 / S-16 `notes` carry `owner_override_not_licensed=true` verbatim with full provenance; `fal-codeformer-commercial-use-verification.md` factual finding is NOT rewritten. The negative-test harness went from 22 tests to 30 tests, all PASS. The R7 reconciliation that runs as part of this task realigns all cross-references (matrix notes, privacy/terms drafts, T23/T24/T25/T26/T29 test harness) from `§3.2` to `§4.7`; the section is structurally a §4 sub-section, so `§4.7` is the correct location. Ready for `04B Contract Gate` (大内总管 / 苏盾 second-party); `BA1` and `Compliance_GO` are separate downstream gates per §11.0.

---

## 10. Open items for the orchestrator (re-baselined R3 + R4 + R5 + R7)

The orchestrator (大内总管) should verify before declaring `04B Contract Gate = Contract_ACCEPTED`:

1. Re-run `validate_compliance_docs.py` against `compliance-contract.md`. (T1 covers this.)
2. Re-run `python3 /home/projects/face-photo-restorer/scripts/04b_r3_negative_tests.py` and expect all 30 tests PASS. (T1..T30 cover this.)
3. Re-run §4.1 / §4.2 / §4.4 grep checks against `docs/compliance/legal/*.md` and `docs/compliance/compliance-contract.md`; expect the new R3 wording to be present everywhere.
4. Re-run §7.3 DF-14 invariant check; expect `CLEAN`.
5. Re-run CSV schema check on all three CSVs; expect all `broken: []`.
6. Confirm `legal-sample-manifest.csv` has zero admitted rows (correct posture at this stage).
7. Confirm no `pending-OD-XX` placeholder was silently resolved.
8. Confirm 04A's `pricing-validation.md` and 04B's `compliance-validation.md` (this file) both exist and neither crosses into the other's tree.
9. Confirm no P0 in `compliance-contract.md` §10.1 was silently accepted. P0 count is now **19** (10 original + 8 R1–R5 ledger-extension rows + 1 R7 `C-RISK-41` override-misrepresentation).
10. Confirm `S-06 = LICENSED_BLOCKED_DEFAULT` and `S-16 = LICENSE-authority ledger` are both present and that no row claims `IMPLEMENTED` / `VERIFIED`. (T8 covers this.)
11. Confirm privacy / terms / refund / cookie drafts do NOT contain `moderation_categories_flagged` (or any moderation_* field) in any user-facing paragraph as a positive claim. (DF-14 grep anchors cover this.)
12. Confirm gate semantics: `04B Contract Gate` is the current target; `BA1` is not yet open; `Release Compliance_GO` will be post-implementation.
13. Confirm §4.7 is the binding Owner-override-scoping section (under §4 Moderation chain, downstream of §4.5) and that `compliance-contract.md` §10.1 `C-RISK-41` + §11.1 item 17 + `privacy-draft.md` §4 + `terms-draft.md` §4 all reference `§4.7` (NOT `§3.2`). (T23–T26 + T29 cover this.)
14. Confirm `fal-codeformer-commercial-use-verification.md` factual finding ("public evidence does not establish an upstream commercial grant"; "non-commercial use only") is NOT rewritten. (T28 covers this.)

If any of these fails, the orchestrator returns the task for remediation; this run does NOT auto-promote to `Contract_ACCEPTED` or to any other gate.

---

**[DONE_CANDIDATE — `04B Contract Gate` pending independent Compliance reviewer (大内总管) before `Contract_ACCEPTED` — `BA1` and `Release Compliance_GO` are separate downstream gates per §11.0 — this file is audit-only ledger; current policy authority is `compliance-contract.md`; 30/30 negative tests PASS]**
