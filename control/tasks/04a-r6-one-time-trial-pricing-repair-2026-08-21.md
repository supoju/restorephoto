# 04A-R6 苏账：一次性试用额度定价合同返修

```yaml
stage: 04A-R6-one-time-trial-pricing-repair
owner: suyy-qa / 苏账
authorization: control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md
supersedes_semantics: weekly recurring free preview
workspace: /home/projects/face-photo-restorer
required_outputs:
  - docs/pricing/monthly-subscription-pricing-proposal.md
  - docs/pricing/cost-model.csv
  - docs/pricing/pricing-validation.md
  - any pricing validator/negative tests needed to keep the contract deterministic
terminal_state: DONE_CANDIDATE | BLOCKED
```

## Binding correction

Owner has rejected the weekly recurring free allowance. The only active Free structure is a **one-time trial allowance** with no weekly/monthly/recurring refresh.

- Only durable `generation_succeeded` consumes the one-time trial.
- Failed, timed-out, moderation-rejected, or cancelled-before-provider outcomes consume zero trial allowance.
- Re-download never consumes another trial.
- Keep the accepted monthly subscription tiers unless arithmetic/contract consistency requires a narrowly explained adjustment; this task is not authorization to redesign paid tiers.
- Replace every active `1/week`, weekly cadence, weekly cost, weekly refresh, and weekly abuse/funnel explanation with one-time-trial semantics and a privacy-safe enforceability/risk model.
- Distinguish the user-visible one-time trial from abuse/rate limits. Do not claim perfect person-level enforcement if the identity/account mechanism is not frozen.
- Recompute free-acquisition cost exposure and every cross-document number affected by the cadence change.
- Current-only, self-contained output; do not narrate version history.

## Prohibited

No model calls, payment activation, implementation, deployment, DNS, indexing, public publication, real-user data, or downstream dispatch.
