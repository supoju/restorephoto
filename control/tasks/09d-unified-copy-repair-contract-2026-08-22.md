# Stage 09 Copy/Compliance/SEO unified repair contract

Assignee: `suyy-ui`  
Skill: `site-copywriting-student`  
Scope: author exact repair contract only; write `docs/copy/stage-09-unified-repair-copy-contract.md`. Do not edit implementation.

## Binding inputs

- `docs/gates/stage-09c-compliance-recheck.md`
- `docs/gates/stage-09b-r1-seo-recheck.md`
- `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`
- `docs/pricing/monthly-subscription-pricing-proposal.md` (`DONE_ACCEPTED_PRIVATE`; all paid-live values remain `PROPOSAL_PENDING_OWNER`)
- `docs/compliance/privacy-draft.md`
- `docs/compliance/terms-draft.md`
- `docs/compliance/refund-draft.md`
- `docs/compliance/claims-and-forbidden-language.md`
- `docs/copy/site-copy-freeze.md`

## Required output

Produce one self-contained, exact, frontend-executable contract that:

1. Reconciles Privacy, Terms and Refund visible copy with the authoritative compliance drafts without inventing missing legal facts. Preserve every unresolved Owner token literally, including legal identity/contact/jurisdiction/effective-date/min-age/retention/training/provider/payment placeholders.
2. States which sections must be rendered verbatim and whether any simplification is allowed. If simplification would need Owner/Legal approval, choose the fail-closed verbatim path for the private implementation and say so.
3. Defines a context-aware claims/vendor-name policy: marketing/product surfaces may keep provider/model names banned, while legally required Privacy/Terms/Refund disclosures may name a processor/provider/model only when the source draft requires it and must include the associated limitation/pending status. Do not silently delete legally necessary disclosures to satisfy a broad regex.
4. Freezes the three SEO copy repairs exactly:
   - FAQ Q2: `not a forensic image.`
   - About meta: `Best-effort restoration, not forensic, ID, or legal.`
   - Pricing visible bullets: `not a forensic, ID, legal, or immigration tool` and `No "unlimited" plan;`
5. Uses only Pricing Gate-accepted private facts: Free one-time trial 1/IP/lifetime; monthly Starter $4.99/100, Standard $9.99/250, Family $19.99/800; annual 17% off; 5/10/20 credits; debit only on durable `generation_succeeded`; download/re-download and failed/timed-out/rejected/moderation-rejected/cancelled-before-provider are zero-debit. Mark payment/provider disabled and no live checkout.
6. Gives an exact file-by-file frontend handoff for `Privacy.tsx`, `Terms.tsx`, `Refund.tsx`, `page-meta.ts`, `Pricing.tsx`, claims scanning/allowlist behavior, tests and screenshots.
7. Lists Owner-only unresolved values separately; do not block the private repair merely because placeholders remain.
8. Contains Deliverables, Acceptance, P0/P1/P2 and Downstream Handoff. End exactly `COPY_REPAIR_CONTRACT_READY`, `COPY_REPAIR_NEEDS_REVIEW`, or `COPY_REPAIR_BLOCKED`, followed by `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`.

No implementation edits, deploy, fal call, payment, DNS, indexing, public action or real-user data.