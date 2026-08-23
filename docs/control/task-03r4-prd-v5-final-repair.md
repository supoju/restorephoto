# FPR-03R4 — PRD v5 final authority and contract consistency repair

## Preservation and outputs

- Preserve all existing v1/v2/v3/v4 artifacts byte-for-byte. Do not overwrite or rename them.
- Create only the v5 candidate set:
  - `docs/prd/prd-v5.md`
  - `docs/prd/model-benchmark-contract-v4.md`
  - `docs/prd/acceptance-matrix-v5.csv`
  - `docs/prd/traceability-matrix-v5.csv`
  - `docs/prd/owner-decisions-v5.md`
  - `docs/prd/handoff-to-owner-g1-v5.md`
  - `docs/prd/prd-v5-validation-report.md`
  - `docs/prd/scripts/prd-v5-checks.py`
- Stop at `WAITING_ORCHESTRATOR_PRODUCT_GATE`; do not dispatch any downstream task.

## Remaining defects in v4

1. **Narrative still contradicts the verification split**
   - `prd-v4.md` line 39 still says commercial/user effects must be jointly validated by benchmark + Copy Freeze + compliance, contradicting §4.5 and EVID-018=REJECTED.
   - Split explicitly at the top-level narrative:
     - technical identity-drift/control effect -> benchmark;
     - lawful claim wording -> compliance + Copy Freeze;
     - user demand/willingness-to-pay -> later private product experiment + pricing-funnel evidence.
   - `EVID-005` must not say benchmark + FAQ + guide validates a real user pain. User pain/demand requires user/community/behavioral evidence; benchmark only validates technical behavior.

2. **Do not misuse the standard G2 name for benchmark authorization**
   - Standard G2 is Owner Design/Implementation Gate after design. Do not call benchmark authorization “G2”.
   - Introduce a distinct, minimally scoped `BA1 Owner Benchmark Execution Authorization` after accepted 04A + 04B.
   - BA1 records: approved candidate IDs; approved legal sample-manifest hash; paid API allowed true/false; spend cap/time window if true; approved runtime/data boundary. Silence = no execution.
   - BA1 does not authorize implementation, deployment, payment activation, public claims, indexing, or real-user processing.

3. **Benchmark must never require or imply real-user-photo authorization**
   - Remove OD-37 / “真实用户照片处理” from benchmark-entry prerequisites in `model-benchmark-contract-v3.md` §11 and all v5 artifacts.
   - The benchmark uses only accepted legal non-user samples from the approved manifest.
   - OD-37 remains a future production/live-data release decision and must not say it blocks red-team benchmark execution.

4. **04A and 04B ownership/output is crossed**
   - `prd-v4.md` §16.1 contains placeholders `苏账 ? + 苏盾 ? thresholds` and puts budget boundary under 04B.
   - No `?`, `TBD`, or invented ODE identifiers in authoritative v5.
   - 04A output: accepted cost model, unit economics, free/paid boundary proposal, worst-case cost guardrail, benchmark budget/spend boundary, Owner-ready pricing decisions.
   - 04B output: accepted data-flow/privacy/security/claims/asset/license boundaries and legal non-user benchmark sample manifest. 04B does not own budget.
   - Update `owner-decisions-v5.md`, handoff and benchmark contract consistently.

5. **Replace malformed and placeholder references**
   - Replace `source-implementation-brief.md §3.x` with exact `§3.1` for privacy/upload/retention product requirements.
   - Fix malformed DD-02 quotes currently rendered as `阻塞\"` / `NO\"`.
   - Remove every authoritative placeholder token such as bare `?`, `TBD`, `§x`, `ODE-*` when the actual IDs are `OD-*`.

6. **Phase-2 route capability priority must align with accepted route contract**
   - `/old-photo-restorer` is phase2/P1 and its accepted route gate explicitly requires whole-photo scratch/crease/fade/print capability.
   - v4 incorrectly keeps scratch/crease repair in P2 and links ST-028 to `AC-P2-SCRATCH-CREASE`.
   - Move the minimum whole-photo scratch/crease/fade capability needed by `/old-photo-restorer` to P1 and use a P1 acceptance ID (e.g. `AC-P1-SCRATCH-CREASE`). Optional bulk/high-res extensions may remain P2.
   - ST-033 `/guides/how-to-restore-an-old-family-photo` must use a direct P1 phase-2 index/unique-content acceptance gate, not indirect `AC-P0-CONTRAST-UI`. A dedicated `AC-P1-HOWTO-UNIQUE-CONTENT-GATE` is preferred.

7. **Freeze the sample hard floor as an actual contract value**
   - `unique_sample_count_min` must be `23`, not `UNKNOWN_PENDING_DRAFT (hard floor 23)`.
   - Other performance/quality thresholds may remain `UNKNOWN_PENDING_RED_TEAM_DATA`.

8. **Scope-cut rules cannot silently rewrite accepted SEO priority**
   - A timebox overrun may defer implementation while keeping phase2 routes noindex.
   - It must not downgrade accepted `route-contract.csv` P1/P2 priority or rewrite routes without a new SEO/IA repair + Gate.

9. **Durable probes must catch these regressions**
   - Fail if top-level narrative or EVID-005 says benchmark/copy/compliance proves user demand/willingness.
   - Fail if benchmark entry contains `G2`, `OD-37`, `真实用户照片`, or other live-user-data authorization.
   - Fail if 04A output contains 苏盾-owned compliance deliverables or 04B output contains benchmark budget ownership.
   - Fail on placeholders `?`, `TBD`, `§x`, malformed escaped quotes, or `ODE-*` in current authority files.
   - Fail if `/old-photo-restorer` links to a P2 acceptance ID or scratch/crease gate remains P2.
   - Fail if ST-033 lacks a direct P1 unique-content/index gate.
   - Fail unless `unique_sample_count_min = 23` exactly.
   - Fail if scope-cut text authorizes priority downgrade without a new SEO/IA Gate.
   - Retain all prior structure/CSV/route/evidence/license/DAG probes.

10. Preserve all authorization boundaries: no domain/DNS, deployment, payment, paid API execution, real family photos, analytics activation, indexing, or public posting.

Final line: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
