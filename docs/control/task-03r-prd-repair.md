# FPR-03R — PRD semantic and benchmark license repair contract

## Authority and preservation

- Project: `/home/projects/face-photo-restorer`
- Rejected candidate task: `t_9760c9c3`
- Preserve these audit artifacts unchanged:
  - `docs/prd/prd-v1.md`
  - `docs/prd/model-benchmark-contract.md`
  - current v1 handoff and matrices may remain as baseline snapshots.
- Create new authoritative candidates:
  - `docs/prd/prd-v2.md`
  - `docs/prd/model-benchmark-contract-v1.md`
  - `docs/prd/acceptance-matrix-v2.csv`
  - `docs/prd/traceability-matrix-v2.csv`
  - `docs/prd/owner-decisions-v2.md`
  - `docs/prd/handoff-to-owner-g1-v2.md`
  - `docs/prd/prd-v2-validation-report.md`

Do not mark Owner Gate passed. End at `WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE` pending independent orchestrator semantic Gate.

## Mandatory defects to repair

1. Make `validate_prd.py` pass without editing the validator. Include explicit sections/tokens for `首页 IA`, `SEO 页面矩阵`, `交付物`, `验收清单`, and `下游交接`.
2. Add an evidence-status ledger that explicitly distinguishes `FACT`, `HYPOTHESIS`, `UNKNOWN`, and `REJECTED` with source/path per important product assertion.
3. Fix unsupported ICP/business assumptions. The existing `1–10 USD`, social sharing, bulk-pack willingness and high-LTV assertions are not accepted facts. Remove them or label them `HYPOTHESIS` and defer numeric economics to 苏账.
4. Add a competitor minimum table with `must-match`, `outperform`, and `intentionally-not-match`; each row needs evidence source, user-visible requirement, current proof status and acceptance ID.
5. Add a self-contained page/screen/state matrix. Each candidate route/screen/state needs user task, phase/index state, data/material dependency, error/empty/loading/success states, owner, blocker and acceptance ID. Do not make Owner depend on opening CSVs to understand product decisions.
6. Add a concrete `visual_style_brief`: visual principles, tone, hierarchy, trust treatment, before/after presentation, mobile behavior, error/low-confidence appearance, accessibility and forbidden visual patterns. Keep this a brief, not a final design.
7. Add milestone timeboxes, dependency entry/exit criteria and explicit scope-cut rules. Add the model benchmark/threshold freeze to the sequence before claims or model selection.
8. Correct the homepage route blocker: `/` is not `无`; it depends on model benchmark/thresholds, pricing/compliance boundaries, Copy Freeze, design, and API/Data Contract before implementation/release.
9. Correct model/license claims using fail-closed semantics:
   - CodeFormer official LICENSE permits non-commercial use; commercial use requires contacting contributors. It must not be marked commercially usable `是`.
   - GFPGAN repo is Apache-2.0 but contains third-party component/weight/dependency caveats; production commercial eligibility remains `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` until a component-level ledger is accepted.
   - FFHQ/Flickr assets are not a blanket `public subset` license. Treat each image/license as `UNKNOWN` until per-asset scope is recorded; do not recommend it as pre-approved.
   - Cite official source URLs and retrieval date `2026-08-16`; do not infer legal advice.
10. Reconcile benchmark contradiction: §4 says each candidate/sample runs once while reliability §5.8 says three times. Define one reproducible protocol, e.g. fixed-seed quality run plus three reliability repetitions, with exactly which run feeds each metric.
11. Define the benchmark as at least 23 **unique** legal samples, with category tags allowed to overlap. The current sum of overlapping category minima must not be presented as mathematical proof of 23 unique images.
12. Add actual validation report output: run `python /root/.hermes/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v2.md`; parse both v2 CSV files; check duplicate IDs, equal column counts, references to acceptance IDs, forbidden/indexable routes, unresolved numeric commercial claims and license states.
13. Preserve all authorization boundaries: no domain/DNS, deployment, real payment, paid API use, real family photos, indexing or public posting.
14. Do not auto-start pricing or compliance. The final candidate still requires orchestrator Product Gate and then explicit Owner G1 approval.

## Acceptance

- v1 artifacts remain auditable and are explicitly superseded-candidate, not silently overwritten.
- v2 is Chinese, self-contained, build-ready at PRD level, and passes both structural validator and semantic checklist.
- Every unchanged UNKNOWN remains UNKNOWN; no fabricated numbers, performance claims, license clearance or deployment assertions.
- Final line: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
