# Stage 10 — Independent private QA acceptance after PM/SEO/Compliance Gates

Assignee: `suyy-pm`  
Skills: `student-site-qa-acceptance`, `site-technical-seo-launch-checklist`  
Workspace: `/home/projects/face-photo-restorer`

## Accepted upstream Gates

- Stage 08 frontend: `DONE_ACCEPTED`
- Stage 08 backend: `DONE_ACCEPTED`
- Stage 09 PM: `PM_GO_PRIVATE`
- Pricing: `PRICING_DONE_ACCEPTED_PRIVATE`; paid-live `PROPOSAL_PENDING_OWNER`
- Copy R3: accepted
- Stage 09E frontend: `FRONTEND_STAGE09E_DONE_ACCEPTED_PRIVATE`
- SEO R2: `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`
- Compliance R1: `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED`

Authoritative reports:

- `docs/implementation/frontend/stage-09e-evidence.md`
- `docs/gates/stage-09b-r2-seo-final-reqa.md`
- `docs/gates/stage-09c-r1-compliance-final-reqa.md`
- Stage 07/08 backend contracts and evidence
- final source under `apps/web/**` and `apps/worker/**`

## QA method

This is independent read-only QA. Do not repair source or authority documents.

1. Rebuild frontend and backend from final source. Re-run final frontend suites, backend suites, legal/Copy/Compliance validators and scanners.
2. Start bounded local preview/runtime only; stop all processes after QA. No external service calls.
3. Execute real user tasks at Desktop 1280×900 and Mobile 390×844 where applicable:
   - understand the homepage value, limits, safe-hat and one-time trial;
   - navigate to Pricing, About, Contact, FAQ and legal pages;
   - exercise upload validation and every available private/simulated job state without a real photo or fal call;
   - verify `fidelity` 0.0–1.0, frozen upscale 2, exact five-field provider allowlist, fail-closed unknown states from tests/contracts;
   - verify one-time trial 1/IP/lifetime, `generation_succeeded` + `job_id` idempotent debit, and zero-debit download/retry/failure semantics;
   - assess payment-disabled Pricing CTAs: they must not create a false impression of live checkout; record severity if dead/ambiguous;
   - assess Contact simulated submission honestly; record severity if it looks like real delivery;
   - verify Privacy/Terms/Refund reachability, H1, Effective Date placeholder, no §0 leak, no raw Markdown, mobile geometry;
   - verify `/robots.txt`, `/sitemap.xml`, `/llms.txt` and query variants with correct MIME;
   - verify FAQ visible/schema parity, About meta, Pricing frozen bullets;
   - verify console/network errors and no unexpected external requests;
   - verify forbidden routes' current soft-404 behavior and classify it; do not silently waive it.
4. Inspect the final six Stage 09E legal screenshots and capture any additional evidence required for user-task defects.
5. Deduplicate all findings from prior PM/SEO/Compliance reports. Classify P0/P1/P2 with reproduction steps, expected/actual, route/viewport and evidence.
6. Explicitly separate:
   - blockers to local/private acceptance;
   - blockers to production/public/commercial release;
   - optional P2 debt.
7. Produce a minimal Owner decision/evidence list. Do not ask Owner to repeat decisions already accepted. The monthly-subscription structure is already `PRICING_DONE_ACCEPTED_PRIVATE`; only paid-live prerequisites remain.
8. Write only `docs/qa/stage-10-private-final-acceptance.md`.
9. Final verdict must be exactly one of:
   - `QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER` when private user tasks pass and remaining blockers are only public-release/Owner/license matters;
   - `QA_NO_GO_PRIVATE` when a reproducible P0/P1 prevents honest private acceptance.

## Hard public-release blockers to preserve, not waive

- S-Lab / upstream CodeFormer → fal hosted commercial authorization chain;
- unresolved Owner legal/brand/domain/contact/age/retention/effective-date inputs;
- paid-live Owner dated signoff + Compliance release freeze + BA1 calibration;
- explicit G3 Release booleans.

## Prohibited

No source/contract edits, no production deploy, DNS, indexing submission, payment, real fal call/spend, real-user photo, secret access/disclosure, external posting or public release.
