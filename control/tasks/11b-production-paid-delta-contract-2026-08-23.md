# Task — Production and paid-path delta contract

Project: Face Photo Restorer / `restorephoto.org`
Assignee: 苏策 / `suyy-pm`
Authority parent: GitHub baseline Gate `t_259bbcee`
Owner decision: `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`
Write boundary: `docs/release/**` only

## Goal

Inspect the actual current frontend, Worker, API contract, pricing, PRD, QA and release-readiness correction. Produce a self-contained, implementation-ready delta contract that turns the current high-fidelity UI + mock/local backend into a production candidate, without deploying or activating payment/provider spend.

## Required outputs

1. `docs/release/production-paid-delta-contract.md`
2. `docs/release/production-paid-acceptance-matrix.csv`
3. `docs/release/production-paid-handoff.md`
4. `docs/release/scripts/validate_production_paid_contract.py`

## Mandatory contract dimensions

- Brand/domain: `RestorePhoto` / `restorephoto.org`; canonical, sitemap and public-indexing switch remain separate.
- Honest current-state gap inventory from source: submit/poll/result/download, anonymous session issuer, trial enforcement, D1/R2/Queue bindings, real provider toggle, deletion, analytics, payments, error states.
- Exact route and UI-state changes; no invented route or feature.
- Frontend/backend API and data contract for upload, input moderation, queue submit/status/result, output moderation, durable result, download, deletion, session, account and health/readiness.
- D1 tables and invariants, R2 object lifecycle, Queue retry/idempotency, anonymous session issuance, Turnstile and rate limits.
- Stripe selected for implementation: Test Mode Checkout/Customer Portal/Webhooks/subscriptions/credits; live activation false. Freeze price IDs as environment placeholders, webhook signature verification, exact-once ledger and failure/chargeback/refund states.
- Preserve accepted pricing: one-time free trial; Starter/Standard/Family monthly and annual proposals; debit once on durable `generation_succeeded`; no debit on failures/download/re-download.
- fal and OpenAI moderation server-only secret names; no real key values, calls or spend.
- Analytics event contract with coarse privacy-safe referrer domain preserved; no image, filename, precise IP, free text, URL path/query or secret values.
- Technical SEO repairs may be implemented and tested, but `public_indexing=false`, GSC/Bing/IndexNow submission false, no SEO submission task.
- Legal/config placeholders must be listed as release blockers without blocking safe implementation.
- Exact frontend and backend file ownership, implementation order, test commands, negative probes and final QA tasks.
- Explicit booleans: deploy/dns/payment_activation/provider_spend/analytics_activation/real_user_data/public_indexing/search_submission/external_publication all false.

## Validation

The validator must fail on at least: missing session issuer, MemoryStore accepted as production, provider default-off accepted as live, upload CTA without submit, absent webhook signature check, duplicate debit, debit on failed/download, public_indexing true, any search submission, missing coarse referrer, or secret values. Demonstrate one isolated mutation flips RED.

Output exactly `PRODUCTION_PAID_DELTA_READY`, `PRODUCTION_PAID_DELTA_NEEDS_REPAIR`, or `PRODUCTION_PAID_DELTA_BLOCKED_OWNER_INPUTS`; then `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`. Do not edit apps, control, PRD, pricing, compliance, Kanban or Git state. No deploy, DNS, API call/spend, payment activation, indexing/submission or public action.
