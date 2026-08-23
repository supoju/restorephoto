# Task — Production/paid R3 evidence-tail close

Assignee: 苏策 / `suyy-pm`
Parent evidence: `t_5b220210` run #178 validator implementation is complete but runtime ended before handoff update.
Write boundary: `docs/release/production-paid-handoff.md` only.

1. Replace the stale §11.2 table that currently records inherited F-01 failures with exact live output from:
   `python3 docs/release/scripts/validate_production_paid_contract.py --report-all-mutations`.
2. Record `baseline strict chain: GREEN`; list all 14 target-specific first-rejection cites; only `np.upload.cta_without_submit` may cite F-01.
3. Correct stale external Gate IDs and do not claim independent acceptance.
4. Rerun baseline validator, `--report-all-mutations`, Stage 07 validator, strict CSV and 8 path probes. Record exit codes.
5. Do not edit validator, contract, matrix or any file outside the one handoff file; no Git/external action.

Finish `PRODUCTION_PAID_DELTA_READY` + `[DONE]` only when evidence tail matches command readback exactly.
