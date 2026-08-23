# FPR-03R2 — PRD v3 final semantic consistency repair

## Authority and preservation

- Rejected v1 and v2 remain audit candidates; do not overwrite or rename them again.
- Preserve every existing `docs/prd/*v1*`, `*v2*`, and `*-superseded*` file byte-for-byte.
- Create new candidate files:
  - `docs/prd/prd-v3.md`
  - `docs/prd/model-benchmark-contract-v2.md`
  - `docs/prd/acceptance-matrix-v3.csv`
  - `docs/prd/traceability-matrix-v3.csv`
  - `docs/prd/owner-decisions-v3.md`
  - `docs/prd/handoff-to-owner-g1-v3.md`
  - `docs/prd/prd-v3-validation-report.md`
- Stop at `WAITING_ORCHESTRATOR_PRODUCT_GATE`; do not present v3 as accepted and do not dispatch downstream.

## Mandatory repairs

1. **Evidence-status internal contradiction**
   - `prd-v2.md` line 32 says identity preservation + user control is “已经过证据验证”, but EVID-005/EVID-015 label the wedge `HYPOTHESIS`.
   - v3 must call it a selected product hypothesis/wedge pending benchmark and user validation, not an established effect.
   - Remove malformed text such as `EVID-\`HYPOTHESIS\``.

2. **Benchmark unique-sample mathematics**
   - v2/v1 incorrectly says “minimum set = max(category minima)” and then claims that max is 23. The actual max of listed category minima is 3.
   - v3 must state: unique test-set cardinality is an **independent hard floor** `|unique_image_id| >= 23`; category tags may overlap; each category must independently meet its listed minimum; category minima neither sum to nor imply 23.
   - Remove every claim that `max(category minima) = 23` or that category arithmetic proves the floor.

3. **Restore mandatory pipeline order**
   - G1 Owner PRD approval may unlock **only 04A pricing + 04B compliance/security in parallel**.
   - Do not place actual model benchmark execution as `03A` before 04A/04B.
   - This PRD stage freezes only the benchmark contract.
   - Actual benchmark execution requires accepted 04B asset/license/privacy boundaries, an explicit legal-sample manifest, any 04A budget/cost boundary, and a separate Owner authorization for paid API use or other external spend. It must not delay the start of 04A/04B after G1.
   - Copy/design/API/implementation remain downstream of their existing Gates.

4. **Fail-closed candidate eligibility**
   - In the benchmark candidate list, CodeFormer/GFPGAN/C3/C4 must not say unconditional `必跑`.
   - CodeFormer: `GATED—NO_BY_DEFAULT; written commercial permission required`.
   - GFPGAN: `GATED—component/weight/dependency triage required`.
   - C3/C4: `GATED—Owner budget + ToS + paid API authorization required`.
   - FFHQ must not be called a “公开子集” recommendation. Every asset remains per-asset gated; prefer CC0/self-owned/synthetic-with-provenance candidates.

5. **Benchmark measurement protocol**
   - Preserve the quality-run/reliability-run split but define APIs/models that cannot expose a seed as `seed_control=UNAVAILABLE`; freeze all controllable request parameters and record raw request/response hashes.
   - Clarify P50/P95 are computed over the aggregate reliability observations across the accepted unique test set (at least 23×3 per candidate), not from only three points for one image.

6. **Requirement evidence traceability**
   - Do not use `EVID-001` (SERP 10/10 tools) as evidence that deletion, privacy, MIME validation, mobile UX, etc. are proven facts.
   - For each P0 requirement, distinguish `PRODUCT_REQUIREMENT` from external `FACT` and cite the actual source contract/competitor-ledger row if any. A product decision is not automatically an observed fact.

7. **Competitor minimum table semantics**
   - Fix the reversed row currently phrased “强制登录前必须先看结果” with `intentionally-not-match` in the must-match column.
   - Express the capability being rejected as “pre-result mandatory login wall”; place only `intentionally-not-match` in the correct column.
   - Do the same column hygiene for all table rows: exactly one of must-match/outperform/intentionally-not-match unless explicitly justified.

8. **Owner G1 must be simple and minimally privileged**
   - Owner does **not** need to resolve all 38+ product/domain/tech/payment decisions before 04A/04B can start.
   - G1 asks only:
     1. approve/reject/request changes to PRD v3 direction and scope;
     2. authorize 04A pricing analysis;
     3. authorize 04B compliance/security analysis.
   - Brand/domain, pricing numbers, retention, payment, model choice, benchmark spend, technical stack, DNS/deploy/index/public actions remain later decision points.
   - `owner-decisions-v3.md` may retain a future decision register but clearly separates `G1_REQUIRED_NOW` from `FUTURE_NOT_BLOCKING_G1`.

9. **Phase/state consistency**
   - Phase-2 gated routes must retain the exact phase/index state from accepted `route-contract.csv`; do not relabel them P1/P2 based on feature enthusiasm.
   - Forbidden routes are “not created”, not merely noindex.

10. **Audit naming honesty**
   - v3 must say v1/v2 were preserved under their existing audit filenames, not that their original filenames remained unchanged.
   - Do not rename any existing audit file during this task.

11. **Independent validation requirements**
   - Run the canonical `validate_prd.py` on `prd-v3.md`.
   - Parse both v3 CSVs: equal column widths, unique IDs, all trace acceptance references exist.
   - Cross-check literal routes against accepted `route-contract.csv` and keyword rows against `keyword-page-map.csv`.
   - Negative probes must fail if any of these remain:
     - `max(category minima) = 23` or equivalent;
     - actual benchmark before 04A/04B;
     - unconditional `必跑` for gated candidates;
     - CodeFormer/GFPGAN/FFHQ commercial clearance;
     - G1 requiring all future decisions;
     - identity-preserving outcome called already proven.
   - Validation report must list exact commands and actual output; temporary scripts alone are not durable authority.

12. Preserve all authorization boundaries: no domain/DNS, deployment, real payment, paid API execution, real family photos, indexing, analytics activation, or public posting.

Final line: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
