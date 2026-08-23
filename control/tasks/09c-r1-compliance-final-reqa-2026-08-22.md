# Stage 09C-R1 — Final Compliance Re-QA after accepted frontend implementation

Assignee: `suyy-devops`  
Skills: `student-site-compliance-pipeline`, `site-technical-seo-launch-checklist`  
Workspace: `/home/projects/face-photo-restorer`

## Authoritative inputs

- `docs/gates/stage-09c-compliance-recheck.md`
- `docs/gates/stage-04b-r4-legal-draft-sync.md`
- `docs/compliance/privacy-draft.md`
- `docs/compliance/terms-draft.md`
- `docs/compliance/refund-draft.md`
- `docs/compliance/compliance-contract.md`
- `docs/copy/legal-public-content-freeze.json`
- `docs/copy/stage-09-unified-repair-copy-contract.md`
- `docs/implementation/frontend/stage-09e-evidence.md`
- final source/build under `apps/web/**`

## Required independent Re-QA

This is read-only compliance QA. Do not repair source or authority docs.

1. Independently run final build and all compliance/copy validators, including 37/37 negative tests, mutation guard, false-positive guard, legal 57/57, full-block 4/4, R3 consistency, Copy validator and marketing scanner.
2. Use a bounded final preview to verify real rendered Privacy, Terms and Refund:
   - required public sections and block order/content;
   - §0 document-control metadata not visible;
   - Effective Date Owner placeholder visible;
   - no raw Markdown delimiters;
   - Owner placeholders remain literal and no invented entity/domain/jurisdiction/contact/age/retention/effective date appears;
   - refund/cancellation/charge semantics match `generation_succeeded` + `job_id` idempotent charge and zero-charge states;
   - one-time free trial is 1/IP/lifetime and does not recur;
   - legal provider disclosures are present where required and remain isolated from marketing surfaces.
3. Verify the accepted private pricing state remains `PRICING_DONE_ACCEPTED_PRIVATE`; paid-live stays `PROPOSAL_PENDING_OWNER`.
4. Reassess every prior Compliance finding as CLOSED / STILL OPEN / OWNER EVIDENCE REQUIRED.
5. Treat fal hosted-commercial authorization and upstream CodeFormer commercial-license chain as fail-closed public-release gates unless first-party evidence is actually present. Do not infer authorization.
6. Produce a deduplicated minimum Owner decision/evidence list: brand/domain/legal entity/jurisdiction/privacy contact/minimum age/retention/effective date, pricing paid-live signoff, and any missing license chain evidence. Do not invent values.
7. Write only `docs/gates/stage-09c-r1-compliance-final-reqa.md`.
8. Verdict must clearly separate:
   - private implementation compliance;
   - public commercial release compliance.
   Use `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED` if implementation is sound but Owner/license evidence remains; otherwise `COMPLIANCE_NEEDS_REPAIR` with exact defects.

## Prohibited

No source or authority edits, deploy, DNS, indexing, payment, fal call/spend, real-user image, secret access/disclosure, external posting or public release.
