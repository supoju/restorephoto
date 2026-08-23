# Task — Legal public copy freeze sync after compliance acceptance

Assignee: 苏笔 / `suyy-ui`
Authority: `docs/gates/stage-11b-compliance-release-sync-independent-acceptance.md`
Write boundary: `docs/copy/legal-public-content-freeze.json`, `docs/copy/scripts/build_legal_public_freeze.py`, `docs/copy/scripts/validate_legal_public_freeze.py`, and a new `docs/gates/stage-11b-legal-public-freeze-sync.md` report only.

The current legal public freeze is stale after accepted compliance edits. Native validator currently reports 12 failures: three source-hash drifts; privacy/terms/refund list/token differences; and M1 metadata-leak mutation not caught.

1. Rebuild the legal public freeze from the current accepted source drafts without rewriting source legal docs.
2. Keep §0/internal metadata excluded; preserve headings/tables/lists/backtick tokens and pending-Owner placeholders exactly according to validator rules.
3. Repair the M1 mutation guard so an injected §0/doc-control metadata leak deterministically flips RED; preserve M2/M3.
4. Run `scripts/05_copy_validator.py`, `docs/copy/scripts/copy_freeze_scan.py`, `docs/copy/scripts/validate_legal_public_freeze.py`, and `scripts/04b_r3_negative_tests.py`; all must exit 0.
5. No marketing rewrite, no apps/compliance/pricing/PRD/control/Git/external action. Do not mark public legal pages or publication accepted.

Finish `LEGAL_PUBLIC_FREEZE_SYNC_READY` + `[DONE]` with exact test counts and changed files.
