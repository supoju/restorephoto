# Owner Build and Billing Override — 2026-08-19

- project: `face-photo-restorer`
- recorded_at_utc: 2026-08-19
- source: Owner message in Telegram, project thread
- status: `ACTIVE_OWNER_OVERRIDE`

## Binding product decisions

1. **Billing event:** deduct credits when a generation has successfully completed and a durable output is available (`generation_succeeded` / equivalent idempotent terminal success). Download is not required. The model/API cost has already been incurred once generation succeeds.
2. **Zero-debit outcomes:** failed, timed-out, moderation-rejected, cancelled before provider execution, or otherwise unsuccessful jobs deduct zero credits.
3. **Idempotency:** one successful generation may debit at most once. Re-downloads never debit again. A user retry that creates a new successful generation is a new billable event.
4. **CodeFormer:** Owner accepts use of `fal-ai/codeformer` for this project and directs the team to remove the project-level implementation blocker.
5. **License-risk accounting:** this Owner decision does not rewrite third-party license evidence or claim that fal.ai/sczhou issued a new grant. Preserve `owner_override_not_licensed=true` and the underlying compliance finding in internal records. Do not present the override publicly as third-party authorization.
6. **Benchmark:** BA1 paid benchmark is not authorized. Do not call paid model APIs or spend funds for benchmarking now. Build the site first; Owner may later authorize paid testing at a suitable stage.
7. **Continuation:** “直接做站” means continue through the established stage pipeline and respect every mandatory Owner review gate. It is not blanket authorization for later stages. Proceed only as follows: PRD/contract amendment → pricing and compliance alignment → copy → Stitch/design-source generation → **stop at G2 Owner Design Review**. API/data contract, frontend/backend implementation, and private QA require the subsequent explicit G2 authorization defined by the pipeline.

## Authorization boundaries

Authorized now:

- edit the PRD, pricing, compliance, copy, and design-source documents required by the current pipeline stages;
- create and dispatch internal Kanban work only when its upstream dependencies and current-stage authorization are satisfied;
- call Stitch for the authorized design-source stage and produce reviewable page designs;
- stop after the Stitch/design-source deliverables are independently verified and present them to Owner at G2.

Explicitly **not yet authorized**:

- G2 acceptance of the Stitch/design source;
- API/data contract work that is downstream of G2;
- frontend/backend implementation or private implementation QA;
- treating completion of any professional-agent task as automatic approval of the next Owner Gate.

Not authorized by this decision:

- paid benchmark or any paid model/API call;
- production deployment, custom-domain/DNS changes, public indexing, or public launch;
- payment activation or live Stripe credentials;
- processing real user photos or other production personal data;
- public promotion, directory submission, outreach, or external posting.

## Required downstream contract changes

- Replace every active rule that says credits debit at `downloaded` with the idempotent successful-generation event.
- Keep `downloaded` as an analytics/product event only; it must not trigger a second debit.
- Remove BA1 as a prerequisite for a future private site implementation, but do not treat that removal as present implementation authorization; G2 remains mandatory. Keep actual quality/cost claims explicitly unverified until paid testing occurs.
- Replace the project-level CodeFormer implementation block with a scoped Owner override while retaining the unresolved-license risk label in internal compliance metadata.
