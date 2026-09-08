# Stage 12F-C — Consumer-language legal copy repair

Assignee: `suyy-ui` (苏笔)
Workspace: `/home/projects/face-photo-restorer`
Skill: `site-copywriting-student`
Parent Gate: Stage 12F-G1 manual audit + asset acceptance.

## Authority

Inputs:
- `docs/gates/stage-12f-third-party-live-qa.md`
- `docs/compliance/compliance-contract.md` for policy facts only
- `docs/compliance/legal/privacy-draft.md`
- `docs/compliance/legal/terms-draft.md`
- `docs/compliance/legal/refund-draft.md`
- `docs/copy/scripts/build_legal_public_freeze.py`

Do not invent legal entity, jurisdiction, live payment, live provider, retention duration, refund promise, regulatory compliance or lawyer approval. Preserve the actual consumer rights, limitations, deletion/contact path, hosted-provider disclosure and identity-preservation caveats. This is a copy hygiene repair, not legal advice or a policy expansion.

## Allowed files

Modify only:
- `docs/compliance/legal/privacy-draft.md`
- `docs/compliance/legal/terms-draft.md`
- `docs/compliance/legal/refund-draft.md`
- generated `docs/copy/legal-public-content-freeze.json`
- new handoff `docs/copy/stage-12f-consumer-legal-copy-repair.md`

Do not edit React/TypeScript/CSS/tests/generators, build output, deployment config or internal compliance ledgers.

## Required repair

Rewrite every paragraph that currently leaks internal project process into plain US-English consumer language. The public body of Privacy, Terms and Refund must contain zero:
- repository filenames or paths (`*.md`, `*.csv`, `docs/...`);
- internal section cross-references (`§N`, `section 6.6` when it points to project docs);
- Stage/Gate/Owner/BA labels, agent names or handoff vocabulary;
- status tokens (`DONE_ACCEPTED_*`, `PROPOSED_*`, `owner_override_not_licensed`, `public_indexing`, `paymentEnabled`, `sitemap_indexable`);
- implementation/state identifiers (`generation_succeeded`, `job_id`, `DF-11`, `S-06`, `S-16`, `blocked_at_output`);
- `[DRAFT — ...]`, `Refund draft, ...`, lawyer-review reminders or other authoring diary language;
- upstream repository/author names such as `sczhou`, `S-Lab`, or `LICENSE authority`;
- Test Mode/deployment-readiness narration that is not a stable consumer policy.

Required consumer semantics:
- Refund: say a credit/charge is consumed only after a restored result is successfully created; failed or blocked attempts are not charged; explain refund contact and original payment method without code identifiers.
- Privacy: state what photo/contact/technical data is processed, why, retention/deletion path, service-provider use, security limitations and user rights in readable language. Hosted AI providers may be named only where useful to users; do not narrate source-code licensing provenance.
- Terms: state acceptable use, rights to uploaded images, best-effort AI limitations, prohibited ID/legal/forensic use, payment/refund linkage in stable consumer terms, service/provider limitations and termination/contact path.
- Replace draft labels with `Effective August 25, 2026` where an effective-date label is needed.

## Build and checks

1. Edit one consumer behavior at a time.
2. Run `python3 docs/copy/scripts/build_legal_public_freeze.py` to regenerate the JSON.
3. Run the existing legal freeze validators. If an old validator requires a leaked implementation token, do not weaken policy copy or edit the validator; record the exact obsolete assertion for frontend TDD repair.
4. Scan only the extracted public bodies and generated JSON for the banned classes above; internal section 0 / compliance contract may retain internal provenance.

## Deliverable

Handoff must list exact changed paragraphs, preserved policy facts, scan results, validator results and any obsolete tests the frontend must update. End `[DONE] COPY_FREEZE_CANDIDATE`; use `[BLOCKED]` rather than inventing policy facts.