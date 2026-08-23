# Stage 04B-R4 — Legal draft contract synchronization

Assignee: `suyy-devops`  
Skill: `student-site-compliance-pipeline`  
Scope: update authoritative legal/compliance documents only; no implementation edits.

## Why this repair is required

Stage 09D Copy proposed verbatim rendering, but the current authoritative drafts predate the accepted Owner billing override / PRD v7 / Pricing Gate. At minimum, `docs/compliance/legal/terms-draft.md` still says charge on `succeeded → downloaded`, while the binding contract is debit exactly once on durable `generation_succeeded`; download/re-download/signed-URL regeneration are zero-debit. The Refund draft and other legal clauses must be checked for the same stale semantics. Rendering these drafts verbatim before synchronization would reintroduce a contract defect.

## Binding inputs

- `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`
- `control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md`
- `control/owner-decisions/owner-pricing-codeformer-direction-2026-08-19.md`
- `docs/prd/prd-v7.md`
- `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`
- `docs/pricing/monthly-subscription-pricing-proposal.md`
- `docs/api/api-data-contract.md` and accepted Stage 07 evidence
- `docs/gates/stage-09c-compliance-recheck.md`
- `docs/copy/stage-09-unified-repair-copy-contract.md` (review input only; do not treat its pre-checked acceptance boxes as evidence)

## Required work

1. Review all four files under `docs/compliance/legal/` plus `docs/compliance/compliance-contract.md`, `docs/compliance/claims-and-forbidden-language.md`, data-flow/third-party matrices, for stale product, billing, pricing, trial, provider, moderation, retention and route statements.
2. Synchronize Privacy, Terms and Refund to the accepted private contract:
   - Free = one-time trial, 1/IP/lifetime, never refresh;
   - debit exactly once on durable `generation_succeeded`, idempotency by `job_id`;
   - download, re-download and signed-URL regeneration are zero-debit;
   - failed/timed_out/rejected/moderation-rejected/blocked_at_output/cancelled-before-provider are zero-debit and do not consume trial;
   - payment/provider remain disabled; all paid-live numbers are `PROPOSAL_PENDING_OWNER` despite `DONE_ACCEPTED_PRIVATE` math;
   - no live checkout or public fal use is implied.
3. Preserve every unresolved Owner/legal placeholder literally. Do not invent retention, refund, liability, identity, jurisdiction, contact, age, provider, analytics, tax or residency values.
4. Keep the fal/CodeFormer hosted-commercial authorization chain fail-closed and distinguish Owner G2-A1 development permission from release licensing. Do not claim it is resolved.
5. Define the legal-vs-marketing provider/model name allowlist in the authoritative claims policy, allowing exact processor/model names only where legally necessary and paired with limitations/pending status.
6. Decide and document the public-render contract for all three pages: Privacy §1–§14, Terms §1–§16, Refund §1–§12. If drafts contain tables/lists/subheadings/code tokens, require semantic and row-for-row fidelity rather than pretending plain paragraph arrays are byte-for-byte Markdown rendering. Specify exact fidelity rules.
7. Remove document-control metadata from the public body unless explicitly required; effective-date placeholders must remain.
8. Run existing compliance validators/negative tests, add deterministic checks for stale `succeeded → downloaded` charge semantics and any recurring-free language. Provide actual command results.
9. Write `docs/gates/stage-04b-r4-legal-draft-sync.md` with changed files, P0/P1/P2, remaining Owner inputs, and a machine-checkable downstream contract.

Allowed edits: `docs/compliance/**` and compliance validation scripts/tests only. Do not edit `apps/**`, PRD, Pricing, SEO, Copy contract, Kanban/control or Owner decisions. No fal call, spend, payment, deploy, DNS, indexing, public action or real-user data.

Output exactly `LEGAL_DRAFT_SYNC_READY`, `LEGAL_DRAFT_SYNC_NEEDS_REPAIR`, or `LEGAL_DRAFT_SYNC_BLOCKED_OWNER_INPUTS`; then `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`.