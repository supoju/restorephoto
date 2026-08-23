# Refund Policy — Draft (Face Photo Restorer)

> Status: 苏盾 (Compliance) draft for Owner / 苏账 (Pricing) review. NOT legal advice. Frozen in template form only — every field that requires a number, period, region, or product decision is marked `UNKNOWN_PENDING_OWNER` or `pending-OD-XX` until the owner confirms. Copy will not go live until a qualified lawyer signs off AND 04A pricing has been accepted. Authoritative upstream: `docs/prd/prd-owner-review.md` §6.2, §10.5, §13.2; `control/tasks/04a-pricing-analysis-2026-08-18.md`.

## 0. Document control

- Effective date: `pending-Owner-Release-Gate` (after 04A accepted + BA1 + Data Contract + Compliance Gate accepted)
- Last updated: `2026-08-18`
- Owner of record: `pending-Owner-Operator-Entity`
- Companion documents: `privacy-draft.md`, `terms-draft.md`

## 1. Summary in one paragraph

A billable unit is debited exactly once on durable `generation_succeeded` (idempotency by `job_id`). The downloadable output is produced at the same `generation_succeeded` event; download is **not** the charge trigger and is **zero-debit**. Re-downloads and signed-URL regeneration are zero-debit. Failed, timed-out, rejected (input moderation), moderation-rejected, `blocked_at_output`, and cancelled-before-provider jobs are not charged and do not consume the one-time trial. A job that succeeds but produces a result you cannot download (due to a Service-side fault) is also not charged or is refunded automatically. Refunds are issued to the original payment method by default; you can elect to receive credits instead. This page is the human-readable mirror of the Data Contract job-failure logic; the Data Contract is the source of truth for engineering; this page is the source of truth for user-facing disclosure.

Today the paid path is **not live**: Stripe is the selected payment provider and the integration is in Test Mode. The Service is offered to users without checkout, billing, recurring charges, account creation, or paid downloads until Owner dated signoff, Compliance release freeze, and BA1 real billing calibration are all recorded. Free previews and one-time trials still follow the binding charge semantics above (zero-debit events and no consumption of the trial on failure).

## 2. When we charge you

We debit a billable unit exactly once on durable `generation_succeeded` (see `quota-and-job-state-machine.md` and `prd-v7.md` §6.2). Specifically, all of the following must be true:

1. Your job reached `generation_succeeded` (the durable output exists and is bound to a single `job_id`).
2. The job was not subsequently reversed for safety, legal, or abuse reasons.
3. Idempotency: a `job_id` debits at most once. Replay of the same `job_id` does not debit again.

If any of these is not true, the job is not a chargeable event. Download, re-download, and signed-URL regeneration are **zero-debit** events and are **not** chargeable triggers.

### 2.1 One-time trial cadence

Free access is a **one-time trial only**. It is **1 per IP per lifetime** and **never refreshes** on any weekly, monthly, or recurring cadence. Only a durable `generation_succeeded` consumes the trial once. Failed, timed-out, cancelled-before-provider, rejected (input moderation), moderation-rejected, and `blocked_at_output` jobs do **not** consume the trial. The trial counter is pseudonymous (per IP / abuse-boundary key, not per real-world identity); it is not a warranty of person identity.

## 3. When we do NOT charge you (and refund if already charged)

The following job states are non-chargeable. If a charge happened in error due to a race, webhook loss, or Service-side fault, we refund it automatically to the original payment method within `{refund-window-pending-04A}` business days, or you can elect credits.

| Job state | Charge? | Refund if mistakenly charged? | Retry allowed? | Notes |
|---|---|---|---|---|
| `created` (only) | No | n/a | n/a | Job never entered queue |
| `upload_validated` | No | n/a | n/a | Validation done, queue not entered |
| `queued` | No | n/a | n/a | Waiting for worker |
| `processing` | No | n/a | n/a | Inference in flight |
| `rejected` (input moderation hit, magic bytes, MIME / size / pixel fail, rights checkbox missed, third-party-subject hit) | No | Yes, automatic | No (rejected jobs do not retry by default) | See §4 for safety rejection scope |
| `blocked_at_output` (post-inference moderation hit, e.g. `S-08` flag) | No | Yes, automatic | No (the result is not surfaced; user may re-upload a different image) | See §5 + terms-draft §7 |
| `failed` (model or system error) | No | Yes, automatic | Yes — 1 retry (`OD-23 PROPOSED`); if retry also fails, no charge | See §5 |
| `timed_out` (server timeout / 5xx) | No | Yes, automatic | Yes — 1 retry; if retry also fails, no charge | See §5 |
| `succeeded` but user could not download due to Service fault | No (charge reversed at `generation_succeeded` if no durable result was actually delivered; zero-debit on download side) | Yes, automatic | n/a | We may issue credits at our discretion in addition |
| `deleted` (user-initiated) | See §6 | Refund only if credits were already charged but unused | n/a | See §6 |
| `expired` (after retention) | No (no charge happens by then) | n/a | n/a | Retention default: `pending-OD-06` (PROPOSED) |

## 4. Safety rejections

A job is `rejected` if any of the following is true before the image reaches the AI restoration model:

- The OpenAI `omni-moderation-latest` image moderation endpoint flags sexual, violence / graphic, or self-harm categories.
- The moderation endpoint is unavailable, times out, or returns a version we cannot validate.
- The image fails one or more of: magic bytes, MIME, file size, or pixel dimension checks.
- The user did not confirm the upload-rights checkbox.
- The image depicts a third party and our human review determines the user does not have the right to process it (per `terms-draft.md` §3).

For rejected jobs, we do not generate a result, we do not charge, and we do not retain the image itself. We may keep a minimal audit record (moderation call id, category name, boolean verdict, timestamp) for the audit retention window (see `privacy-draft.md` §6). The audit record never includes the image or the moderation score.

We will not retry a rejected job automatically. If you believe a rejection was in error, you may appeal via `/contact`; a human reviewer will respond within `{appeal-window-pending-Owner}` business days.

## 5. Failures and timeouts

A job may fail because the AI model returns a permanent error, the server returns 5xx, the job exceeds the timeout, or the post-inference moderation pass (`OpenAI omni-moderation-latest` on the generated image, plus optional `S-08` `fal-ai/imageutils/nsfw` supplementary signal) flags the generated result. In all of these cases:

- The job is not charged.
- The job transitions to `failed` / `timed_out` / `blocked_at_output` respectively.
- For `failed` / `timed_out`, the job is retried at most once (`OD-23 PROPOSED`). If the retry also fails, the job is final and not charged.
- `blocked_at_output` jobs do not retry by default; the result is not surfaced. The user may re-upload a different image.
- If a charge happened in error, we refund automatically to the original payment method within `{refund-window-pending-04A}` business days.
- We may, at our discretion, also issue credits to acknowledge the inconvenience. This is a goodwill credit, not a refund.

## 6. Deletion and refunds of unused credits

If you delete an asset or your account, we run the cascade in `privacy-draft.md` §6 and `data-flow-inventory.csv` DF-11. Unused purchased credits are refunded to the original payment method by default. If you elect to receive credits, we issue them to a replacement account you nominate. We do not refund promotional or bonus credits.

## 7. Disputes and chargebacks

If you have a question about a charge, contact us first at `/contact` — most disputes are resolved without a chargeback. If you initiate a chargeback with your card issuer, we will:

- Provide the bank with the relevant transaction records, including the job id, asset id, signed download id, and download timestamp.
- Suspend or terminate the account if the chargeback is for fraudulent activity.
- Comply with our payment provider's dispute process.

We do not refund a charge that has been successfully disputed and reversed by the bank.

## 8. Refund method and currency

Refunds go to the original payment method by default, in the original currency. We do not refund in cash, gift card, or a different currency. We do not refund bank transfer fees or currency-conversion costs imposed by your bank.

## 9. Tax and invoicing

`pending-Owner-and-Legal`. Default: applicable sales tax / VAT / GST is shown at checkout and included in the charge. We issue an invoice by email to the address you provided at purchase. We do not provide tax advice.

## 10. Operator's right to refuse refund

We may refuse a refund if:

- We have evidence the Service was used in violation of `terms-draft.md` §3 or §10.
- The user has initiated a chargeback on the same purchase.
- The refund request is outside the refund window `{refund-request-window-pending-04A}`.
- The request is for a free preview (free previews are free; no refund applies).

## 11. Changes to this policy

We will post the change log on this page. For material changes that affect your existing purchases, we notify signed-in users by email.

## 12. Contact

- Refund and dispute: `/contact` (choose "Refund or billing question"), or `billing@restorephoto.org` (placeholder until Owner wires the address and verifies inbound delivery with a smoke test)
- Billing support: `billing@restorephoto.org` — placeholder until wired + smoke-tested; today, the Service's only contact route is the form on `/contact`. We do NOT claim a billing mailbox is operational until that smoke test passes.

---

**[DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]**
