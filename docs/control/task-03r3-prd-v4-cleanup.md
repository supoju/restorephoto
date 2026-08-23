# FPR-03R3 — PRD v4 arithmetic, DAG and evidence cleanup

## Preservation and outputs

- Preserve all existing v1/v2/v3 artifacts byte-for-byte. Do not rename or overwrite them.
- Create only:
  - `docs/prd/prd-v4.md`
  - `docs/prd/model-benchmark-contract-v3.md`
  - `docs/prd/acceptance-matrix-v4.csv`
  - `docs/prd/traceability-matrix-v4.csv`
  - `docs/prd/owner-decisions-v4.md`
  - `docs/prd/handoff-to-owner-g1-v4.md`
  - `docs/prd/prd-v4-validation-report.md`
  - `docs/prd/scripts/prd-v4-checks.py`
- Stop at `WAITING_ORCHESTRATOR_PRODUCT_GATE`. Do not dispatch downstream.

## Exact defects remaining in v3

1. **Category arithmetic is still wrong and prohibited**
   - `model-benchmark-contract-v2.md` line 103 says category-minima sum = 23, but the listed values sum to 25.
   - More importantly, the repair contract forbids category arithmetic from representing the unique-set floor.
   - In v3 contract, remove the category-sum row entirely. Do not publish any category sum. Keep only independent hard floor `len(unique_image_id) >= 23` plus per-category minima.

2. **DAG/timebox remains self-contradictory**
   - `prd-v3.md` §16.1/§16.2 still says `03A` enters immediately after PRD acceptance and lists it before 04A/04B, while §16.3 says actual benchmark must follow accepted 04A+04B.
   - v4 must have one authoritative order only:
     `Product Gate PASS -> Owner G1 -> 04A pricing analysis + 04B compliance/security analysis in parallel -> both accepted -> legal sample manifest + license gate + budget boundary + any paid/API Owner authorization -> actual benchmark -> thresholds -> claims/model selection`.
   - 04A entry requires only `G1-2=yes`; it must not require OD-11..16 to be decided before analysis starts.
   - 04B entry requires only `G1-3=yes`; it must not require OD-06..10 before analysis starts.
   - Those future decisions are outputs/decision proposals of 04A/04B and later Owner gates, not prerequisites to start analysis.
   - Reorder the timebox table to 04A, 04B, then actual benchmark. Remove every `03A entry = PRD accepted` statement.

3. **EVID-001 remains misused**
   - `prd-v3.md` §5.1 still attaches EVID-001 to MIME/server validation, privacy and mobile requirements even while admitting it does not prove them.
   - Remove EVID-001 from MIME validation, privacy, mobile, deletion, analytics, signed URLs and other implementation/security requirements.
   - Mark these as `PRODUCT_REQUIREMENT` with real source contract or accepted competitor-ledger row where available. If no accepted source proves a detail, label it a product/security decision, not an external fact.

4. **Phase state must exactly match accepted route contract**
   - `/guides/how-to-restore-an-old-family-photo` is `owner_phase=phase2`, `priority=P1`, indexable=no in accepted `route-contract.csv`; v3 validation/handoff labels it P2-gated.
   - All six phase2 routes must use exact `phase2 / P1 / noindex` semantics from `route-contract.csv` unless the accepted route contract itself changes through a new SEO Gate (not authorized here).
   - Forbidden routes remain not-created.

5. **Candidate priority wording remains ambiguous**
   - `model-benchmark-contract-v2.md` candidate table still says `必跑` for GFPGAN, CodeFormer and C3 even though they are gated.
   - Replace priority values with explicit states that contain no unconditional must-run wording, e.g. `CONDITIONAL_BASELINE_AFTER_GATE`, `CONDITIONAL_COMPARE_AFTER_GATE`, `OPTIONAL_AFTER_GATE`.
   - FFHQ wording should be `dataset candidate, UNKNOWN_PER_ASSET`; do not call it a public/recommended subset.

6. **Technical validation cannot prove user willingness**
   - v3 says the product wedge/business effect can be validated by benchmark + Copy Freeze + compliance.
   - Split validation:
     - technical identity drift/control claims -> benchmark;
     - lawful/claim boundary -> compliance + Copy Freeze;
     - user demand/willingness-to-pay -> later private product experiment and pricing funnel evidence, not benchmark or copy review.

7. **Durable probes must detect the real failures**
   - `prd-v4-checks.py` must fail on:
     - any category-sum total row;
     - any `03A entry = PRD accepted` or benchmark-before-04A/04B wording;
     - `EVID-001` on MIME/privacy/mobile/delete/analytics/signed-url requirement rows;
     - any phase2 route whose owner_phase/priority/index state differs from `route-contract.csv`;
     - `必跑` in the current candidate priority cells;
     - T-044 or any duplicate trace/acceptance ID;
     - unresolved acceptance references or unknown literal routes.
   - Run canonical validator plus durable probes after all edits and capture actual output in the validation report.

8. Preserve authorization boundaries: no domain/DNS, deployment, payment, paid API, real family photo, analytics activation, indexing or public posting.

Final line: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
