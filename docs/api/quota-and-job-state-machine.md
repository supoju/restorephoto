# Quota and job state machine (07 contract freeze)

Contract-only artifact derived from PRD v7, accepted Copy/Pricing/Compliance/Design inputs and Owner G2. Pricing remains `PROPOSAL_PENDING_OWNER`; restoration provider remains license fail-closed (`restoration_release_enabled=false`). No implementation, payment activation, model call, deployment, or public release is authorized.

## Upload gate
Only JPEG/PNG/WEBP. Multipart body <=20 MiB; magic bytes, declared MIME, pixel count <=16,777,216, max dimension <=8,192; then face-detection feasibility. Strip EXIF and original filename. Any failure is rejected with zero debit.

## States and settlement
`created -> upload_validated -> queued -> processing -> succeeded|failed|timed_out|moderation_rejected|blocked_at_output -> downloaded|deleted|expired`.

| terminal state | retryable | debit | durable result | signed URL |
|---|---:|---:|---:|---:|
| succeeded | no | exactly one `generation_succeeded`, idempotency=`job_id` | yes | yes, <=900s |
| failed | yes, max 1 new job | 0 | no | no |
| timed_out | yes, max 1 new job | 0 | no | no |
| moderation_rejected | no | 0 | no | no |
| blocked_at_output | no | 0 | no | no |
| deleted | no | 0 | no | no |
| expired | no | 0 | no | no |

Retry creates a new job ID. Replaying an idempotency key returns the original outcome; duplicate settlement for one job is rejected. Download, re-download, URL regeneration, and comparison interaction are zero-debit.

## Trial and pricing
One lifetime opportunity per pseudonymous visitor/IP abuse boundary. `free_trial_succeeded_total` increments only on durable `generation_succeeded`; never weekly/monthly/recurring reset and never resets on subscription cancellation. This is not perfect person identity: VPNs, shared IPs and network changes can merge/split people.

Proposal: Starter $4.99/100 credits, Standard $9.99/250, Family $19.99/800 monthly; annual $49.99/1200, $99.99/3000, $199.99/9600. Successful output debit SD 5 / HD 10 / HD-premium 20. All plan statuses remain `PROPOSAL_PENDING_OWNER`; Stripe/live payment is disabled.

## Privacy/storage/provider boundaries
Input/result/thumbnail/cache are private R2 classes; owner-scoped signed URL only, TTL <=15 minutes. Deletion cascades all objects, cache, DB references and writes an audit event. Retention numbers remain `pending-OD-06/07`. IP abuse control uses HMAC-derived key-versioned pseudonymous hashes; raw IP is not an identity claim and is never sent to analytics. Analytics may preserve coarse `referrer_host`, never image URL, original filename, embeddings, moderation fields or signed URLs.

OpenAI moderation is selected but not implemented/verified. `fal-ai/codeformer` is blocked by unresolved upstream commercial rights; unresolved provider is disabled and fail-closed. No paid call, model call, deployment or real-user data is part of Stage 07.
