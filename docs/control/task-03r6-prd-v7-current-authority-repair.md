# FPR-03R6 — PRD v7 current-authority reference repair

## Preservation and outputs

Preserve v1–v6 byte-for-byte. Create only:
- `docs/prd/prd-v7.md`
- `docs/prd/model-benchmark-contract-v6.md`
- `docs/prd/acceptance-matrix-v7.csv`
- `docs/prd/traceability-matrix-v7.csv`
- `docs/prd/owner-decisions-v7.md`
- `docs/prd/handoff-to-owner-g1-v7.md`
- `docs/prd/prd-v7-validation-report.md`
- `docs/prd/scripts/prd-v7-checks.py`

Stop at `WAITING_ORCHESTRATOR_PRODUCT_GATE`; no downstream dispatch.

## Exact blocker

v6 semantic fixes pass, but current-authority rows still point to superseded v5-era files/output names. Repair all live/current references while retaining historical references only inside clearly marked supersession/repair-history prose.

### Current authority names

- PRD: `prd-v7.md`
- benchmark contract: `model-benchmark-contract-v6.md`
- acceptance: `acceptance-matrix-v7.csv`
- traceability: `traceability-matrix-v7.csv`
- Owner register: `owner-decisions-v7.md`
- handoff: `handoff-to-owner-g1-v7.md`
- validation: `prd-v7-validation-report.md`
- durable checks: `scripts/prd-v7-checks.py`
- future benchmark set/report produced under this contract: `benchmark-test-set-v6.csv` and `benchmark-report-v6.md`

### Required repairs

1. In the new benchmark contract’s live/current sections:
   - §3.2 output names must use `benchmark-test-set-v6.csv`, not `benchmark-test-set-v4.csv`.
   - §9 report path must use `docs/research/benchmark-report-v6.md`, not `benchmark-report-v4.md`.
   - §11 current DAG row must submit `prd-v7.md`, not `prd-v5.md`.
   - §11 actual-run output must use `benchmark-report-v6.md`.
2. In `owner-decisions-v7.md` current DD-05/DD-06 rows, reference `prd-v7.md` and `acceptance-matrix-v7.csv`, never v5.
3. In `acceptance-matrix-v7.csv` live rows:
   - G1 scope must reference `owner-decisions-v7.md`.
   - test-set artifact name must be `benchmark-test-set-v6.csv`, not `...v3.csv` or `...v4.csv`.
4. In `traceability-matrix-v7.csv` live rows T-044/T-047/T-049/T-050 and any equivalent row, replace current `owner-decisions-v5.md` references with `owner-decisions-v7.md`.
5. In `prd-v7.md` historical repair notes must name the actual superseded source accurately:
   - v5 G2 defect was in `model-benchmark-contract-v4.md` + `owner-decisions-v5.md`, not current/v6 filenames.
   - v5 BA1 contradictory wording was in `owner-decisions-v5.md`.
6. Preserve all previously accepted semantic boundaries: evidence status, G1 minimal scope, 04A/04B ownership, BA1, `06 → G2 → 07 → 08`, route/priority/index states, unique sample floor 23, license fail-closed, no real-user benchmark input, and all prohibitions.

## Durable probes and independent verifiability

- Parse current/live sections and CSV fields, not repair-history prose.
- Fail on any superseded current references (`prd-v5.md`, `owner-decisions-v5.md`, `acceptance-matrix-v5.csv`, `benchmark-test-set-v3.csv`, `benchmark-test-set-v4.csv`, `benchmark-report-v4.md`) in live rows/sections.
- Require the exact v7/v6 authority names above.
- Preserve all v6 probes including BA1 Markdown table width.
- Include an isolated mutation demonstration in the validation report: mutate one live current reference in a temporary copy and prove `prd-v7-checks.py` exits non-zero, without touching accepted source.
- Verify all CSV widths, duplicate IDs, acceptance refs, URLs and keywords.

No paid API execution, real family photos, domain/DNS, deployment, payment activation, indexing, analytics activation, or public posting.

Final line: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
