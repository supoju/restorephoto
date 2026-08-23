# 05-R1 苏笔：一次性试用文案重新冻结

```yaml
stage: 05-R1-one-time-trial-copy-refreeze
owner: suyy-ui / 苏笔
parent: 04A-R6 accepted
authorization: control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md
required_outputs:
  - docs/copy/site-copy-freeze.md
  - docs/copy/route-copy-matrix.csv
  - docs/copy/design-handoff.md
  - copy validation evidence
terminal_state: DONE_CANDIDATE | BLOCKED
```

## Binding correction

After reading the accepted 04A-R6 pricing outputs, replace all active weekly/free-refresh wording with a one-time trial contract.

Required user-facing meaning:

- one free trial / one free preview total;
- no weekly, monthly, or recurring refresh claim;
- no sign-up wording only if it remains supported by the accepted pricing/product contract;
- failed, timed-out, or moderation-rejected jobs do not consume the trial;
- successful durable generation consumes the trial once;
- CTA/helper/FAQ/pricing teaser/schema-facing text must agree.

Do not weaken existing compliance safe-hats. Do not invent an upload MB limit, pixel limit, brand/domain, account implementation, or enforcement certainty. Keep exact visible placeholders where still pending. Run deterministic positive and negative scans proving `weekly`, `per week`, `1/week`, and recurring refresh language are absent from active user-facing copy.

## Prohibited

No Stitch writes, fal/model calls, implementation, deployment, DNS, indexing, payment, public publication, or real-user data.
