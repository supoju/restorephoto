# Stage 09C — Compliance implementation recheck

Assignee: `suyy-devops`  
Skill: `student-site-compliance-pipeline`  
Scope: read-only review; write only `docs/gates/stage-09c-compliance-recheck.md`.

Review the accepted Stage 08 frontend/backend against the frozen compliance package, data-flow inventory, legal drafts, prohibited-claims contract and fal hosted development boundary. Verify privacy/terms/refund/contact rendering, upload consent, retention/deletion claims, analytics/cookie claims, provider disclosures, server-only secrets, real-photo prohibition, fal no-spend boundary and claims scan. Separately assess the unresolved S-Lab→fal hosted commercial authorization chain and all Owner placeholders: brand/domain, operator legal name, jurisdiction, privacy contact, minimum age, retention, legal effective date, analytics/payment/production choices. Do not invent legal facts. Classify P0/P1/P2 and produce a minimal Owner decision checklist. Output exactly one verdict: `COMPLIANCE_GO_PRIVATE`, `COMPLIANCE_NEEDS_REPAIR`, or `COMPLIANCE_BLOCKED_OWNER_INPUTS`.

Do not edit implementation, create child tasks, call fal, deploy, expose secrets, activate payment, use real photos or perform public actions. This is not legal advice. End `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`.