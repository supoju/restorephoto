# 05 Copy Freeze Task Contract

```yaml
stage: 05-copy
owner: suyy-ui / 苏笔
skills:
  - site-copywriting-student
authoritative_inputs:
  - docs/prd/prd-v7.md
  - docs/prd/acceptance-matrix-v7.csv
  - docs/seo/seo-ia-strategy.md
  - docs/pricing/monthly-subscription-pricing-proposal.md
  - docs/compliance/compliance-contract.md
  - docs/compliance/fal-codeformer-commercial-use-verification.md
  - docs/compliance/claims-and-forbidden-language.md
  - docs/compliance/legal/privacy-draft.md
  - docs/compliance/legal/terms-draft.md
  - docs/compliance/legal/refund-draft.md
required_outputs:
  - docs/copy/site-copy-freeze.md
  - docs/copy/route-copy-matrix.csv
  - docs/copy/copy-validation.md
  - docs/copy/design-handoff.md
acceptance_gate:
  - Every route/state in the accepted PRD is represented or explicitly marked phase-2/non-indexable.
  - Freeze exact English Title, Meta, H1, visible H2/H3, Hero, benefit/proof blocks, CTA labels/states, pricing copy, FAQ visible text, FAQ schema text, safe-hat, legal/footer copy and design placement notes.
  - FAQ visible text and FAQ schema text must match exactly.
  - Title/Meta/H1/CTA must be route-specific and consistent with the accepted route contract.
  - Pricing must preserve Free 1/week/IP at max 1024px; Starter $4.99/100 credits; Standard $9.99/250; Family $19.99/800; successful-generation debit 5/10/20; download/re-download/signed-URL regeneration and failed/timed_out/rejected/moderation-rejected states debit zero.
  - Explain that AI restoration may add plausible details not present in the original; no restoration guarantee or fabricated proof.
  - No CodeFormer name in user-facing copy; no statement that paid fal.ai access is a commercial license; no official/endorsed, guaranteed, unlimited, fake review, fake metric or unimplemented capability claim.
  - CTA and state language must not claim that API, payment, account, upload processing, production deployment or public service is already active. Copy is a design-source contract, not an implementation claim.
  - Run the skill validators plus an independent fail-closed scan and at least one isolated forbidden-claim mutation.
  - Current-authority documents must be self-contained present truth, not a repair diary or version history.
may_unlock:
  - 06 Stitch design-source generation after independent Copy Freeze Manual Gate
explicitly_prohibited:
  - No fal.ai/API calls or spend; do not read or validate FAL_KEY.
  - No implementation, frontend/backend/API/Data Contract, BA1, deployment, DNS, indexing, payment activation, real-user image processing or public release.
  - Do not edit accepted PRD, pricing, compliance, SEO or owner-decision files.
terminal_state: DONE_CANDIDATE | NEEDS_REVIEW | BLOCKED
```

The final worker summary must list exact files, route count, frozen blocks per route, validator outputs, mutation result, unresolved copy-only questions, and the terminal state.