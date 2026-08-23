# Task Contract — 03 Chinese PRD + Model Benchmark Contract

- stage: `03-prd`
- owner: 苏策 / `suyy-pm`
- forced_skill: `product-definition-prd`
- authoritative_inputs:
  - source implementation brief
  - accepted research evidence and ledgers
  - accepted SEO/IA Gate: `/home/projects/face-photo-restorer/docs/gates/seo-ia-gate-accepted.md`
  - accepted SEO/IA strategy, route contract, keyword-page map and handoff at the hashes recorded in that Gate
- output_dir: `/home/projects/face-photo-restorer/docs/prd/`

## Required work

Produce a Chinese, self-contained, development-ready PRD. Freeze ICP/JTBD, MVP/NOT-DO, flows and states, first-preview policy decision framework, route and feature contracts, failure/timeout/retry behavior, upload/delete/privacy requirements, analytics exclusions, accessibility/mobile/NFRs, milestones, risk register and traceability.

Create a model benchmark/red-team contract, not fabricated model results. Define legally usable 20+ image coverage, model/API candidates, comparable settings, identity-similarity/quality/hallucination/multi-face/background/time/cost/failure scoring, abstain/fail-closed rules, and how measured data will determine thresholds. Any threshold lacking real data must remain pending.

## Required artifacts

- `prd-v1.md`
- `model-benchmark-contract.md`
- `acceptance-matrix.csv`
- `traceability-matrix.csv`
- `owner-decisions.md`
- `handoff-to-owner-g1.md`

## Gate and stop point

The PRD must pass structural and orchestrator semantic review. Then stop at `WAITING_OWNER_PRD_CONFIRMATION`. Owner approval unlocks pricing and compliance only, not copy/design/implementation/deploy. No domain purchase, DNS, code implementation, model/API spending, real-user images, deployment, payment, indexing, or public posting. End `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
