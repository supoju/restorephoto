# Task Contract — 01 Research Evidence Completion

- stage: `01-research`
- owner: 苏探 / `suyy-coding`
- forced_skill: `keyword-research-agent`
- authoritative_input: `/home/projects/face-photo-restorer/docs/control/source-implementation-brief.md`
- output_dir: `/home/projects/face-photo-restorer/docs/research/`
- required_primary_output: `research-evidence-report.md`
- terminal_state: `[DONE]` / `[BLOCKED]` / `[NEEDS_REVIEW]`

## Decision boundary

The Owner has already decided to build. Do not revisit build/no-build. The task is to complete evidence needed to prioritize product, page, and benchmark scope.

## Required work

1. Verify exact-query US/English intent and observed SERP composition for `face photo restorer`.
2. Record Top-10 competitors/results separately; do not blend different queries into one Top 10.
3. Capture competitor product shape, observed capabilities, pricing/entry friction, and evidence URLs with access date.
4. Separate first-party claims from observed product behavior.
5. Investigate adjacent query language and propose evidence-based page/product priority; identify cannibalization risks for the homepage.
6. Evaluate whether identity preservation is a real user pain and whether competitors substantively address it.
7. Record Volume/KD/CPC only if obtained from an auditable source; otherwise mark `UNKNOWN`, never estimate.
8. Identify evidence gaps that Su引 and 苏策 must not assume.

## Required artifacts

- `research-evidence-report.md`: Chinese, self-contained findings and recommendation.
- `serp-ledger.csv`: query, rank, URL, title, result_type, observed_date, evidence_notes.
- `competitor-capability-ledger.csv`: source URL, claim/observation classification, capability, pricing, friction, evidence.
- `source-ledger.md`: source tier, URL, retrieval date, limits/blockers.
- `handoff-to-suyy-arch.md`: only accepted facts, hypotheses, unknowns, and IA questions.

## Acceptance gate

- Exact-query integrity and search-engine separation.
- No invented keyword metrics or competitor behavior.
- Evidence URLs and dates are present.
- Build decision is not reopened.
- Clear downstream inputs for SEO/IA.

## Prohibited actions

No domain purchase, DNS, code implementation, model/API spending, uploads of real family photos, deployment, indexing, payment, or external posting.
