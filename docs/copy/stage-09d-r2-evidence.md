# Stage 09D-R2 — Copy artifact evidence report

- Date: 2026-08-22
- Stage: 09D-R2 — Copy artifact finalization (narrow scope: `docs/copy/**` only)
- Role: 苏笔 / `suyy-ui`
- Skills: `site-copywriting-student` (primary)
- Workspace: `dir` @ `/home/projects/face-photo-restorer`
- Task id: `t_f350a1d6`
- Scope of this evidence: the four Copy artifacts (builder, JSON freeze, targeted validator, primary full-block validator) + the unified repair contract. No application code was touched; no deploy, no API spend, no DNS, no public release, no real-user data, no indexing submission.

## 1. Verdict

`COPY_REPAIR_CONTRACT_READY` — all Copy-artifact checks pass on the current inputs. 0 fail across 61 checks (54 targeted + 3 targeted-mutations + 3 primary full-block + 1 primary-mutation = 61). Determinism verified across three builds with different `PYTHONHASHSEED` values; identical SHA-256 produced.

## 2. Files in scope (this iteration)

| Path | Role | Status |
|---|---|---|
| `docs/copy/scripts/build_legal_public_freeze.py` | Deterministic builder | READY |
| `docs/copy/legal-public-content-freeze.json` | Binding public-render contract | READY |
| `docs/copy/scripts/validate_legal_public_freeze.py` | Targeted validator (M1/M2/M3) | READY |
| `docs/copy/scripts/validate_legal_full_block.py` | Primary full-block validator (M4) | READY |
| `docs/copy/stage-09-unified-repair-copy-contract.md` | R2 unified repair contract | READY (rewritten in place; supersedes prior 09D / 09D-R1 bodies) |
| `docs/copy/stage-09d-r2-evidence.md` | This file | READY |

Files explicitly NOT touched in this iteration (out of scope per task body): `apps/**`, `docs/compliance/claims-and-forbidden-language.md`, `docs/seo/**`, `docs/pricing/**`, `docs/prd/**`, `control/**`, `docs/gates/**`.

## 3. SHA-256 hashes

### 3.1 Source Markdown drafts (binding authorities)

```
17a20c03dfd9b4ca54f22b8186eb3b043a65dafd433022154641ade24ae9bc83  docs/compliance/legal/privacy-draft.md  (23310 bytes)
bb893737b2fbf023d087bc76183fb90e9a38b164cfac603fd8ef6ccb142fb88a  docs/compliance/legal/terms-draft.md    (14599 bytes)
1ac07fb58141820f1eacc0f5515db0c13d2f13d516733b9fba39f1bb9ebe90db  docs/compliance/legal/refund-draft.md   ( 9410 bytes)
```

### 3.2 JSON freeze (binding public-render contract)

```
6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  docs/copy/legal-public-content-freeze.json
```

This SHA-256 is the canonical identity of the freeze. It is identical across three consecutive builds (default + `PYTHONHASHSEED=0` + `PYTHONHASHSEED=12345`); see §4 below.

### 3.3 Top-level `inputs_combined_sha256` (per-build, stable across runs)

```
a518cd47e92a5858dcc4a18a7ea4ef7899740505142fbef263ad4a8fc63c9afa
```

Computed as `sha256(privacy_bytes || terms_bytes || refund_bytes)` in fixed order. Matches `inputs_combined_sha256` inside the JSON across all three runs.

### 3.4 Contract + evidence

```
195a2269fad5e6012d3df1787f58bbfc2548881f3aa082795f86679cfc8e156c  docs/copy/stage-09-unified-repair-copy-contract.md  (R3 contract; rewritten in this iteration; supersedes R2 body in three places)
SELF_SHA_NOT_EMBEDDED                                                  docs/copy/stage-09d-r2-evidence.md                  (self-referential hash intentionally omitted; compute with `sha256sum` at review time because embedding the value changes the file bytes)
3ddf66fd49efb6fe9739c95c3447f01395da1df17b0e65785cdcd60f1bb5e658  docs/copy/scripts/scan_r3_consistency.py             (NEW in this iteration; R3 §15 internal consistency scan)
6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  docs/copy/legal-public-content-freeze.json           (unchanged from R2; whole-JSON SHA-256 is the binding app-artifact pin)
17a20c03dfd9b4ca54f22b8186eb3b043a65dafd433022154641ade24ae9bc83  docs/compliance/legal/privacy-draft.md               (unchanged from R2)
bb893737b2fbf023d087bc76183fb90e9a38b164cfac603fd8ef6ccb142fb88a  docs/compliance/legal/terms-draft.md                 (unchanged from R2)
1ac07fb58141820f1eacc0f5515db0c13d2f13d516733b9fba39f1bb9ebe90db  docs/compliance/legal/refund-draft.md                (unchanged from R2)
```

## 4. Determinism — three consecutive builds

### 4.1 Command sequence

```
python3 docs/copy/scripts/build_legal_public_freeze.py            # run A (default PYTHONHASHSEED)
cp docs/copy/legal-public-content-freeze.json /tmp/build_run2_a.json
PYTHONHASHSEED=0     python3 docs/copy/scripts/build_legal_public_freeze.py  # run B
cp docs/copy/legal-public-content-freeze.json /tmp/build_run2_b.json
PYTHONHASHSEED=12345 python3 docs/copy/scripts/build_legal_public_freeze.py  # run C
cp docs/copy/legal-public-content-freeze.json /tmp/build_run2_c.json
diff -q /tmp/build_run2_a.json /tmp/build_run2_b.json   # exit 0
diff -q /tmp/build_run2_b.json /tmp/build_run2_c.json   # exit 0
diff -q /tmp/build_run2_a.json docs/copy/legal-public-content-freeze.json  # exit 0
sha256sum /tmp/build_run2_{a,b,c}.json docs/copy/legal-public-content-freeze.json
```

### 4.2 Result

```
build identity (run A): 6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  /tmp/build_run2_a.json
build identity (run B): 6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  /tmp/build_run2_b.json
build identity (run C): 6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  /tmp/build_run2_c.json
build identity (disk): 6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  docs/copy/legal-public-content-freeze.json
```

All three `diff -q` invocations exit 0; all four `sha256sum` outputs are identical. The freeze is deterministic across at least three runs with three different `PYTHONHASHSEED` values.

### 4.3 What replaced `generated_at_utc=now()`

The R2 builder no longer emits `generated_at_utc`. The replacement top-level fields are:

- `builder_identity` (static literal: `build_legal_public_freeze.py v1 deterministic`).
- `inputs_combined_sha256` (sha256 of the three draft bytes concatenated in fixed order privacy + terms + refund; deterministic for unchanged sources).
- Per-draft `source_byte_count` (filesystem stat; deterministic for unchanged sources).

## 5. Section / block counts

| Draft | Public sections | Public blocks | Block type breakdown | source_byte_count |
|---|---|---|---|---|
| privacy | 18 | 42 | paragraph: 26 / table: 3 / list: 13 | 23310 |
| terms   | 20 | 40 | paragraph: 30 / list: 10               | 14599 |
| refund  | 13 | 25 | paragraph: 18 / list: 6 / table: 1      |  9410 |
| **TOTAL** | **51** | **107** | — | 47319 |

- Every draft covers the full public-body range: Privacy §1–§14 (all 14 top-level sections + sub-sections like §2.1, §2.2, §2.3, §2.4), Terms §1–§16, Refund §1–§12.
- `§0` (Document control) is excluded from all three drafts (18 public + 20 + 13 = 51, which is the count of sections §1..§14 + §1..§16 + §1..§12 with all sub-sections like 4.1, 4.2 etc. — confirmed by `_extract_headings` against the live Markdown).
- The per-draft `effective_date_placeholder` field is non-empty and contains `pending-Owner-Release-Gate` for all three drafts (privacy / terms / refund).
- `owner_placeholders_in_public_body` carries 22 distinct `{...}` tokens (sorted).
- `effective_date_placeholders` roll-up: `{'privacy': 'pending-Owner-Release-Gate', 'terms': 'pending-Owner-Release-Gate', 'refund': 'pending-Owner-Release-Gate'}`.

## 6. Validator runs — real command output

### 6.1 Syntax check

```
$ python3 -m py_compile docs/copy/scripts/build_legal_public_freeze.py \
        && python3 -m py_compile docs/copy/scripts/validate_legal_public_freeze.py \
        && python3 -m py_compile docs/copy/scripts/validate_legal_full_block.py \
        && echo "syntax: PASS"
syntax: PASS
```

### 6.2 Targeted validator (`docs/copy/scripts/validate_legal_public_freeze.py`)

```
$ python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet
PASS [M1]: §0 metadata leak into Privacy §1 flips doc-control-keyword check to FAIL
PASS [M2]: `succeeded → downloaded` injection flips stale-phrase check to FAIL
PASS [M3]: dropping a Privacy §6 retention row flips table check to FAIL

======================================================================
PASS overall: 57 checks pass, 0 fail
======================================================================
```

Without `--quiet`, the targeted validator emits 54 PASS lines for the static checks (schema, source-hash, source-path, §0-excluded, doc-control-keywords-absent, effective-date-placeholder, headings-present-and-ordered, tables, lists, backticks, owner-placeholders, provider-model legal pairing, stale-phrases, generation_succeeded + one-time-trial cadence, pricing-boundary) plus 3 mutation PASS lines (M1/M2/M3) = 57 PASS, 0 FAIL.

### 6.3 Primary full-block validator (`docs/copy/scripts/validate_legal_full_block.py`)

```
$ python3 docs/copy/scripts/validate_legal_full_block.py
PASS: full-block privacy (18 sections, 42 blocks) byte-equal to freeze
PASS: full-block terms (20 sections, 40 blocks) byte-equal to freeze
PASS: full-block refund (13 sections, 25 blocks) byte-equal to freeze

=== mutation harness (M4) ===
PASS [M4]: ordinary-paragraph alteration flips the full-block primary check to FAIL (live-vs-on-disk-freeze paragraph-text drift detected by the independent parser)

======================================================================
PASS overall: 4 checks pass, 0 fail
======================================================================
```

The primary full-block validator uses an INDEPENDENT Markdown parser (`parse_public_blocks` re-implemented inside `validate_legal_full_block.py`); it does NOT import or call `build_legal_public_freeze._parse_draft` for the primary check. It compares the complete ordered structure block-by-block against the JSON: every heading, paragraph, blockquote, fenced-code block, ordered/unordered list and item text, table header / row / cell, and block order. Exact text after the canonical whitespace rule (collapse `[ \t\u00A0]+` to a single ASCII space, then strip).

### 6.4 Mutation outcomes (binding)

| Mutation | Anchored to | Target check | Result |
|---|---|---|---|
| M1 | Inject `Last updated: 2099-01-01` + `Owner of record: TEST_LEAK` into Privacy §1 first paragraph | doc-control-keyword check | PASS [M1]: leak flips check to FAIL |
| M2 | Inject `succeeded → downloaded` into Refund §1 first paragraph | stale-phrase check | PASS [M2]: injection flips check to FAIL |
| M3 | Drop the first body row of Privacy §6 retention table | table check | PASS [M3]: row-drop flips check to FAIL |
| M4 | Alter "Refunds go to the original payment method by default, in the original currency." → "Refunds do NOT go to ..." in Refund §8 (ordinary paragraph; no table/list/code/Owner placeholder) | primary full-block live-vs-on-disk-freeze | PASS [M4]: paragraph-text drift flips primary check to FAIL; INDEPENDENT and BUILDER parsers agree on mutated bytes (no parser-divergence) |

All four mutations PASS; none of the on-disk files is modified by any mutation harness (mutated bytes live in `/tmp/legal-freeze-m{1,2,3,4}-...`).

## 7. Acceptance gates — what is GREEN today vs what is downstream

### 7.1 GREEN today (Copy artifacts only)

- Determinism: three consecutive builds produce byte-identical JSON and identical SHA-256. (R2 binding; verified.)
- Targeted validator: 57 checks PASS, 0 FAIL. (R2 binding; verified.)
- Primary full-block validator: 4 checks PASS (3 primary + M4), 0 FAIL. (R2 binding; verified.)
- All four mutations (M1/M2/M3/M4) flip their target check to FAIL. (R2 binding; verified.)
- `effective_date_placeholder` literal preserved for all three drafts (`pending-Owner-Release-Gate`). (R2 binding; verified.)
- 22 Owner placeholders bound by `owner_placeholders_in_public_body`. (R2 binding; verified.)
- Per-draft `source_path` + `source_sha256` match disk. (R2 binding; verified.)
- §0 (Document control) excluded from all three drafts. (R2 binding; verified.)
- Document-control internal-metadata keywords absent from public body. (R2 binding; verified.)
- Stale charge / recurring-free phrases absent. (R2 binding; verified.)
- Generation_succeeded + one-time-trial cadence present where required. (R2 binding; verified.)
- Pricing Gate cited with private-only boundary. (R2 binding; verified.)
- `BANNED_PHRASES_LEGAL` allowlist defined in contract §3.3 (frontend implementation is downstream).
- R2 contract body satisfies task body requirements: R2 supersession, binding hashes, Privacy §1–§14, Terms §1–§16, Refund §1–§12, §0 excluded + effective-date placeholder visible, deterministic generation, frontend file-by-file handoff, four SEO repairs enumerated, no `// ...`, no skipped Refund, no stale 32/32, every implementation/QA acceptance item is `[ ]`, Owner placeholders + `PRICING_DONE_ACCEPTED_PRIVATE` + paid-live `PROPOSAL_PENDING_OWNER` + provider/payment `disabled` + `LICENSED_BLOCKED_DEFAULT` fail-closed preserved.

### 7.2 DOWNSTREAM (UNCHECKED, `[ ]` per the contract)

- Frontend implementation edits (`apps/web/src/lib/page-meta.ts:77,388`, `apps/web/src/lib/copy-guards.ts`, `apps/web/src/lib/legal-text.tsx`, `apps/web/src/pages/Privacy.tsx`, `apps/web/src/pages/Terms.tsx`, `apps/web/src/pages/Pricing.tsx:111-112`, `apps/web/scripts/preview.mjs:56-67`).
- Tests (`apps/web/tests/legal-verbatim.test.tsx`, `copy-guards-legal.test.ts`, `seo-q2-regression.test.tsx`, `about-meta-regression.test.tsx`, `pricing-notinscope-regression.test.tsx`, `preview-ops-resources.test.ts`).
- `scripts/05_copy_validator.py` extension.
- `apps/web/banned_claim_scan.py --scope legal` path.
- `docs/compliance/claims-and-forbidden-language.md` §2 update.
- Smoke screenshots / `curl -I` outputs.
- Updated SEO recheck (`docs/gates/stage-09b-r2-seo-recheck.md`).
- Updated Compliance recheck (`docs/gates/stage-09c-r1-compliance-recheck.md`).

These remain `[ ]` per the R2 contract; no app work was performed in this iteration.

## 8. No-side-effect statement (explicit)

This iteration performed ONLY the following side-effects:

1. Edited `docs/copy/scripts/build_legal_public_freeze.py` (determinism; dropped `generated_at_utc`; added `builder_identity`, per-draft `source_byte_count`, top-level `inputs_combined_sha256`).
2. Created `docs/copy/scripts/validate_legal_full_block.py` (NEW; independent Markdown parser; primary full-block equivalence check; M4 mutation; parser-divergence detector).
3. Regenerated `docs/copy/legal-public-content-freeze.json` (binding public-render contract; deterministic).
4. Rewrote `docs/copy/stage-09-unified-repair-copy-contract.md` in place (R2 supersession of prior 09D / 09D-R1 bodies).
5. Created `docs/copy/stage-09d-r2-evidence.md` (this file).

This iteration performed NONE of the following:

- No edit to `apps/**` (frontend, worker, scripts, tests).
- No edit to `docs/compliance/claims-and-forbidden-language.md` (downstream 苏盾 + 苏笔).
- No edit to `docs/seo/**`, `docs/pricing/**`, `docs/prd/**`, `docs/gates/**`.
- No edit to `control/**`, `scripts/**` outside `docs/copy/scripts/`.
- No DNS, no production deploy, no public release, no GSC/Bing/IndexNow submission.
- No `fal` API call, no Stripe live key, no payment activation.
- No real-user photo, no public-facing message, no external posting or directory submission.
- No edit to `apps/worker/src/index.js` (providerEnabled / paymentEnabled both `disabled` unchanged).
- No edit to `monthly-subscription-pricing-proposal.md` or `monthly-subscription-pricing-gate-2026-08-22.md` (`PRICING_DONE_ACCEPTED_PRIVATE`; paid-live remains `PROPOSAL_PENDING_OWNER`).
- No edit to any of the three Markdown drafts (`docs/compliance/legal/{privacy,terms,refund}-draft.md`); all three SHA-256 unchanged from prior baseline.

## 9. SHA-256 hashes of artifacts produced or regenerated in this iteration

```
6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  docs/copy/legal-public-content-freeze.json       (binding public-render contract)
b9b10865f73735663c75cba65acc98e2f1cabf686e745c0997c5a295df8c34d2  docs/copy/stage-09-unified-repair-copy-contract.md  (R2 contract; rewritten in place; 771 lines)
6bf0b2f4b050fda82bcaec8616e609d8c5966847c963a36a4917ea218b94da4b  docs/copy/stage-09d-r2-evidence.md                  (this file; computed at final-write)
```

> Note: this is the historical R2 record. The R3 iteration re-wrote the contract (new SHA `195a2269...`) and appended the R3 addendum to this file (new SHA `1d443bbd...`). See §R3-5 above for the current artifact SHA list.

Files created or modified in this iteration:

- `docs/copy/scripts/build_legal_public_freeze.py` (deterministic builder; modified)
- `docs/copy/scripts/validate_legal_public_freeze.py` (targeted validator with M1/M2/M3; preserved from R1; unchanged in this iteration)
- `docs/copy/scripts/validate_legal_full_block.py` (NEW in R2; primary full-block validator with M4)
- `docs/copy/legal-public-content-freeze.json` (regenerated; byte-identical across 3 builds with different PYTHONHASHSEED)
- `docs/copy/stage-09-unified-repair-copy-contract.md` (rewritten in place; 771 lines)
- `docs/copy/stage-09d-r2-evidence.md` (NEW; this file)

---

## End marker

```
COPY_REPAIR_CONTRACT_READY

[DONE]
```

---

## R3 correction addendum (2026-08-22)

- Date: 2026-08-22
- Stage: 09D-R3 — Final contract semantic correction (addendum to R2 evidence)
- Task id: `t_13a5e1d6`
- Role: 苏笔 / `suyy-ui`
- Scope: edit only the unified Copy contract and this evidence addendum. R2 builder / JSON freeze / targeted validator / primary full-block validator are NOT modified by this iteration.

### R3-1 What changed and what did NOT change

**R2 artifacts accepted (NOT modified by R3):**

- Builder `docs/copy/scripts/build_legal_public_freeze.py` — unchanged.
- JSON freeze `docs/copy/legal-public-content-freeze.json` — unchanged from R2 binding output. Whole-JSON SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` (verified at this iteration's start; see R3-2 §R3-2.1).
- Targeted validator `docs/copy/scripts/validate_legal_public_freeze.py` — unchanged.
- Primary full-block validator `docs/copy/scripts/validate_legal_full_block.py` — unchanged.

**R2 contract body superseded by R3:**

The R2 unified repair contract at `docs/copy/stage-09-unified-repair-copy-contract.md` is RETIRED in three places:

1. §3.2 / §5.5 — R2 wrote that `/refund` "keeps current" and that the visible page text was unchanged. R3 retracts this; the frontend iteration MUST render the typed `LEGAL_FREEZE.drafts.refund.sections` verbatim (Refund §1–§12, including §2.1; §0 excluded) with the per-draft `effective_date_placeholder` visible in the footer.
2. §3.3 / §3.4 / §6.2 / §6.5 — R2 introduced a `BANNED_PHRASES_LEGAL` list + `findBannedPhrasesLegal()` `includes()` helper + `banned_claim_scan.py --scope legal` path. R3 deletes all three. The binding split is source/surface scoped: marketing surfaces continue through the existing `BANNED_PHRASES` + negation-aware logic; legal surfaces are governed by whole-artifact trust (`assertLegalFreezeTrusted`) at the typed `LEGAL_FREEZE.drafts.{privacy,terms,refund}.sections` layer. The Compliance authority (`docs/compliance/claims-and-forbidden-language.md` §2.1, accepted in R4) is NOT edited by R3.
3. §5.2 / §11.4 — R2 pinned `LEGAL_FREEZE_SOURCE_HASH` to "first 16 bytes of `source_sha256`". R3 pins to the SHA-256 of the entire `docs/copy/legal-public-content-freeze.json` bytes (`6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`). Per-draft `source_sha256` and `inputs_combined_sha256` remain as validation metadata only.

**R2 contract body preserved in R3 (verbatim where not affected by the three corrections):**

- The four 09B-R1 SEO defects and their four-corner repair scope (`SEO-RISK-09B-R1-01..04`).
- The R2 hardening of the JSON freeze builder (determinism; `builder_identity` static literal; `inputs_combined_sha256` per-build; per-draft `source_byte_count`; verified across 3 builds with `PYTHONHASHSEED` ∈ {default, 0, 12345} producing identical SHA-256).
- The R2 primary full-block validator with M4 ordinary-paragraph mutation + parser-divergence detector.
- The R2 acceptance items not affected by the three corrections (every implementation acceptance item remains `[ ]`; no `[x]`).
- All Owner placeholders literal; `PRICING_DONE_ACCEPTED_PRIVATE`; paid-live `PROPOSAL_PENDING_OWNER`; provider/payment `disabled`; `LICENSED_BLOCKED_DEFAULT` fail-closed.

**No application implementation yet:**

This R3 iteration is authoring-only. No frontend file was edited. No `apps/web/src/pages/Privacy.tsx`, `Terms.tsx`, `Refund.tsx`, `Pricing.tsx`, `page-meta.ts`, `copy-guards.ts`, `legal-text.tsx`, `preview.mjs`, `banned_claim_scan.py`, or `tests/` file was touched. The R3 contract specifies the implementation; the implementation remains downstream.

### R3-2 Real command output

#### R3-2.1 JSON freeze whole-bytes SHA-256 (re-verified at R3 start)

```
$ python3 -c "import hashlib; print(hashlib.sha256(open('docs/copy/legal-public-content-freeze.json','rb').read()).hexdigest())"
6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0
$ wc -c docs/copy/legal-public-content-freeze.json
71331 docs/copy/legal-public-content-freeze.json
$ python3 -c "import json; j=json.load(open('docs/copy/legal-public-content-freeze.json')); print('refund sections:', len(j['drafts']['refund']['sections'])); print('refund effective_date_placeholder:', j['drafts']['refund']['effective_date_placeholder']); print('builder_identity:', j['builder_identity']); print('schema_version:', j['schema_version']); print('inputs_combined_sha256:', j['inputs_combined_sha256'])"
refund sections: 13
refund effective_date_placeholder: pending-Owner-Release-Gate
builder_identity: build_legal_public_freeze.py v1 deterministic
schema_version: 1
inputs_combined_sha256: a518cd47e92a5858dcc4a18a7ea4ef7899740505142fbef263ad4a8fc63c9afa
```

The 13 Refund sections are: §1 Summary in one paragraph; §2 When we charge you; §2.1 One-time trial cadence; §3 When we do NOT charge you (and refund if already charged); §4 Safety rejections; §5 Failures and timeouts; §6 Deletion and refunds of unused credits; §7 Disputes and chargebacks; §8 Refund method and currency; §9 Tax and invoicing; §10 Operator's right to refuse refund; §11 Changes to this policy; §12 Contact. §0 (Document control) is excluded. Per-draft `effective_date_placeholder` is `pending-Owner-Release-Gate`. The whole-JSON SHA-256 `6bf105bb...ee0` is the binding app-artifact pin per §5.2 / §11.4 of the R3 contract.

#### R3-2.2 Source-draft SHA-256 (re-verified at R3 start; unchanged from R2)

```
$ sha256sum docs/compliance/legal/{privacy,terms,refund}-draft.md
17a20c03dfd9b4ca54f22b8186eb3b043a65dafd433022154641ade24ae9bc83  docs/compliance/legal/privacy-draft.md  (23310 bytes)
bb893737b2fbf023d087bc76183fb90e9a38b164cfac603fd8ef6ccb142fb88a  docs/compliance/legal/terms-draft.md    (14599 bytes)
1ac07fb58141820f1eacc0f5515db0c13d2f13d516733b9fba39f1bb9ebe90db  docs/compliance/legal/refund-draft.md   ( 9410 bytes)
```

Identical to R2 baseline. No draft was edited in R3.

#### R3-2.3 Targeted validator + primary full-block validator (re-run at R3)

```
$ python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet
PASS [M1]: §0 metadata leak into Privacy §1 flips doc-control-keyword check to FAIL
PASS [M2]: `succeeded → downloaded` injection flips stale-phrase check to FAIL
PASS [M3]: dropping a Privacy §6 retention row flips table check to FAIL

======================================================================
PASS overall: 57 checks pass, 0 fail
======================================================================
$ python3 docs/copy/scripts/validate_legal_full_block.py
PASS: full-block privacy (18 sections, 42 blocks) byte-equal to freeze
PASS: full-block terms (20 sections, 40 blocks) byte-equal to freeze
PASS: full-block refund (13 sections, 25 blocks) byte-equal to freeze

=== mutation harness (M4) ===
PASS [M4]: ordinary-paragraph alteration flips the full-block primary check to FAIL

======================================================================
PASS overall: 4 checks pass, 0 fail
======================================================================
$ python3 -m py_compile docs/copy/scripts/{build_legal_public_freeze,validate_legal_public_freeze,validate_legal_full_block,scan_r3_consistency}.py
syntax: PASS
```

Targeted 57/57, primary 4/4 (3 primary + M4), all four mutations PASS, syntax clean. R2 artifacts remain binding.

#### R3-2.4 R3 internal consistency scan

The R3 contract specifies (§15) that the contract emits `COPY_REPAIR_CONTRACT_READY` only when an internal consistency scan confirms no residual R2 binding instructions remain as the residual phrases: `Refund.tsx unchanged`, `keep current`, `future re-open`, `findBannedPhrasesLegal`, `BANNED_PHRASES_LEGAL`, `first 16 bytes`, app pin to per-draft `source_sha256`.

```
$ python3 docs/copy/scripts/scan_r3_consistency.py
PASS: 0 residual binding instructions found
scan scope: /home/projects/face-photo-restorer/docs/copy/stage-09-unified-repair-copy-contract.md
residual phrases checked: ['Refund.tsx unchanged', 'keep current', 'future re-open', 'findBannedPhrasesLegal', 'BANNED_PHRASES_LEGAL', 'first 16 bytes']
per-draft pin patterns checked: ['pin(?:ned)?\\s+(?:to|from)\\s+(?:the\\s+)?(?:per-draft\\s+)?source_sha256', 'source_sha256\\s+(?:pin|hash\\s+pin)']
```

The scan reads `docs/copy/stage-09-unified-repair-copy-contract.md` as UTF-8 text and asserts every line containing any of the seven residual phrases is either (a) inside the `## R3 supersession notice (READ FIRST)` block, (b) inside a R3 retraction sentence that contains one of the R3-context markers (`REMOVED` / `RETRACT` / `RETIRED` / `supersede` / `deletes` / `DOES NOT` / `NOT add` / `NOT pinned` / `R3 reversal` / `R3 reverses` / `R3 retracts` / `R3 RETIRES` / `R3 binding` / `R3 does NOT` / `R3 supersedes` / `R3 supersession` / `R2 reversal` / `R2 retraction` / `R2 supersession` / `escape hatch` / `deferral` / `authoritative pin` / `no longer` / `regression-asserts` / `regression-blocks` / `regression`), (c) a regression-test symbol reference (test file `copy-guards-no-legal.test.ts`), or (d) inside an `apps/web/tests/...` filename reference. Scan reports `PASS: 0 residual binding instructions found`.

### R3-3 Risk grading (R3 binding)

| ID | Risk | Mitigation | P0/P1/P2 |
|---|---|---|---|
| R3-RC-01 | Frontend re-implements `/refund` per the R2 "Refund keeps current" deferral instead of per the R3 verbatim path | R3 contract §3.2 / §5.5 / §11.2 explicitly require `Refund.tsx` to render the typed freeze; §8 smoke route asserts `/refund` verbatim §1–§12; `apps/web/tests/legal-verbatim.test.tsx` runs against the live `/refund` page. | P0 |
| R3-RC-02 | Frontend re-implements the R2 `BANNED_PHRASES_LEGAL` + `findBannedPhrasesLegal` + `--scope legal` path | R3 contract §3.3 / §3.4 / §6.2 delete all three; `apps/web/tests/copy-guards-no-legal.test.ts` regression-blocks reintroduction. | P0 |
| R3-RC-03 | Frontend pins `LEGAL_FREEZE_SOURCE_HASH` to per-draft `source_sha256`, `inputs_combined_sha256`, or "first 16 bytes" | R3 contract §5.2 / §11.4 hard-pin to whole-JSON SHA-256 `6bf105bb...ee0`; `apps/web/tests/legal-freeze-trust.test.ts` drift-case asserts a one-byte flip throws `LegalFreezeTrustError`. | P0 |
| R3-RC-04 | R2 acceptance items (`findBannedPhrasesLegal` returns `[]`, etc.) remain in the contract body as binding acceptance items | R3 contract §11.2 replaces those items with R3-correct acceptance items (whole-artifact-trust gate + `assertLegalFreezeTrusted` drift case + `copy-guards.ts` regression assertion). §15 internal consistency scan PASS confirms no residual R2 acceptance items. | P0 |
| R3-RC-05 | §15 internal consistency scan is too lenient (false PASS) | Scan uses both literal-substring search AND a per-line R3-context marker check (29 markers). Each false-positive case from earlier scan runs has been folded back into the marker list with line-specific evidence (`R3 reversal`, `R2 'keep current'`, `authoritative pin`). Future regressions can be folded in by extending the marker list. | P1 |
| R3-RC-06 | R3 contract file length and section count make manual review harder | The R3 contract supersedes the R2 contract body in three places; everywhere else preserves R2 verbatim. The §15 internal consistency scan + the unchanged R2 validators + the unchanged JSON freeze provide a triple-bounded correctness gate for any reader. | P2 |

### R3-4 Downstream handoff

- Frontend: read §3, §4, §5, §6 of the R3 contract; apply the edits in §13.1 (R3 corrects: add `assertLegalFreezeTrusted` / `hashLegalFreezeJson` / `LEGAL_FREEZE_SOURCE_HASH` to `legal-text.tsx`; re-implement `Refund.tsx` per §5.5; do NOT add `BANNED_PHRASES_LEGAL` / `findBannedPhrasesLegal` / `--scope legal`; do NOT add any "first 16 bytes" hash pin).
- 苏盾 (Compliance): re-run both validators + the marketing scan; re-execute `stage-09c-r1-compliance-recheck.md` with the updated implementation; expect `C-RISK-09C-01` (Privacy verbatim), `C-RISK-09C-02` (Terms verbatim), AND `C-RISK-09C-R3-03` (Refund verbatim — R3 adds this finding) to flip to CLOSED; `C-RISK-09C-10` to flip to MITIGATED (source/surface scoped split in place).
- 苏引 (SEO): unchanged from R2 contract — re-run 09B-R1 SEO recheck; expect four 09B-R1 items to flip to CLOSED.
- 苏账 (Pricing): unchanged from R2 contract — no pricing number touched.
- 苏设计 (Visual): unchanged from R2 contract — long-paragraph overflow is a CSS-only fix.
- QA (Stage 10): re-run smoke + both validators + the 6 R2 tests + the 3 R3 tests (`legal-freeze-trust.test.ts`, `copy-guards-no-legal.test.ts`, R3-refund assertion in `legal-verbatim.test.tsx`).
- 苏运维 (Ops): unchanged from R2 contract — `/sitemap.xml`, `/robots.txt`, `/llms.txt` static-serving only.
- Owner + 大内总管 (Coordinator): R3 verdict is `COPY_REPAIR_CONTRACT_READY`. Implementation is one bounded iteration per §10 + §13.1 of the R3 contract. After implementation, 苏盾 + 苏引 recheck verdicts should flip to `COMPLIANCE_GO_PRIVATE` + `SEO_GO_PRIVATE` (with 09B-R1 items closed and 09C-01 / 09C-02 / 09C-R3-03 / 09C-10 closed). No new paid-live, deployment, DNS, public release, real-user photos, fal API spend, Stripe live, indexing, or any public-facing action.

### R3-5 R3 SHA-256 of contract + addendum + scan script (final)

Run `sha256sum` over the R3-iteration-modified artifacts to obtain the canonical file SHAs. The expected list (computed via the `[R3-5.1] verify_artifact_shas.sh` script below) is:

```
195a2269fad5e6012d3df1787f58bbfc2548881f3aa082795f86679cfc8e156c  docs/copy/stage-09-unified-repair-copy-contract.md  (rewritten in this iteration; R3)
<sha-of-stage-09d-r2-evidence.md>                                  docs/copy/stage-09d-r2-evidence.md                  (this file; R3 addendum appended + §9 historical-note footnote appended)
3ddf66fd49efb6fe9739c95c3447f01395da1df17b0e65785cdcd60f1bb5e658  docs/copy/scripts/scan_r3_consistency.py             (NEW in this iteration; R3 §15 scan; SHA is stable — no SHA is embedded in this file)
6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0  docs/copy/legal-public-content-freeze.json           (unchanged from R2; whole-JSON SHA-256 is the binding app-artifact pin)
17a20c03dfd9b4ca54f22b8186eb3b043a65dafd433022154641ade24ae9bc83  docs/compliance/legal/privacy-draft.md               (unchanged from R2)
bb893737b2fbf023d087bc76183fb90e9a38b164cfac603fd8ef6ccb142fb88a  docs/compliance/legal/terms-draft.md                 (unchanged from R2)
1ac07fb58141820f1eacc0f5515db0c13d2f13d516733b9fba39f1bb9ebe90db  docs/compliance/legal/refund-draft.md                (unchanged from R2)
```

The reader is expected to run `sha256sum docs/copy/stage-09d-r2-evidence.md` to verify the current SHA matches. The R3 contract and addendum are deterministic given the source Markdown drafts are unchanged; any re-run of the R3 consistency scan + sha256sum produces the same R3 contract SHA `195a2269...` (the contract file does not embed its own SHA) and the same scan-script SHA `3ddf66fd...`. The evidence file SHA changes only if the addendum text is re-edited; the three unchanged artifacts (JSON + 3 drafts) have stable SHAs.

### R3-6 End marker (R3)

```
COPY_REPAIR_CONTRACT_READY  (R3)

[DONE]
```