# Face Photo Restorer — Production and Paid-Path Delta Contract

- project_slug: `face-photo-restorer`
- domain: `restorephoto.org` (Namecheap; DNS unchanged — domain knowledge only, no deploy/DNS/indexing authorization)
- brand: `RestorePhoto` — frozen by 苏策 in this contract; not a release-time substitution
- final-domain: `restorephoto.org` — frozen by 苏策 in this contract; not a release-time substitution
- canonical, sitemap and public-indexing switches: **three independent
  booleans** (`canonical_domain_enabled`, `sitemap_indexable`,
  `public_indexing`) — all default to `false` until a later Owner G3
  signed decision
- upstream authority (unchanged, NOT edited by this contract):
  - PRD v7 (`docs/prd/prd-v7.md`, frozen `DONE_ACCEPTED`)
  - Monthly-subscription pricing proposal
    (`docs/pricing/monthly-subscription-pricing-proposal.md`,
    `DONE_ACCEPTED_PRIVATE` / `PROPOSAL_PENDING_OWNER`)
  - Compliance contract v7 (`docs/compliance/compliance-contract.md`)
  - Copy freeze (`docs/copy/site-copy-freeze.md`)
  - API/Data Contract (`docs/api/openapi.yaml`,
    `docs/api/data-contract.schema.json`, `docs/api/error-codes.json`,
    `docs/api/frontend-state-map.json`,
    `docs/api/quota-and-job-state-machine.md`)
  - Stage 10 final QA (`docs/qa/stage-10-private-final-acceptance.md`,
    `QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`)
  - Release readiness correction
    (`docs/control/release-readiness-correction-2026-08-22.md`)
  - GitHub baseline Gate `t_259bbcee`
    (`docs/gates/stage-11a-github-baseline-accepted.md`)
  - Owner decision `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`
- current scope (the Owner decision unlocks):
  - implementation in test-safe / non-live form
  - technical SEO repairs and tests
  - private GitHub push
  - private production-path and payment code
  - **NOT** deploy, DNS, public indexing, search submission,
    payment activation, provider spend, analytics activation,
    real-user data, or external publication

> **Hard-gate posture**: every public boundary in this contract defaults to
> `false` and is gated by a future Owner G3 decision. Stripe is selected for
> implementation in Test Mode only; live keys are forbidden until an Owner
> dated signoff + Compliance release freeze + BA1 paid-benchmark calibration
> are accepted. fal.ai and OpenAI moderation keys are server-only secrets;
> this contract ships no real key, no API call, no spend.

---

## 0. Scope and non-scope (explicit booleans)

Every public boundary is recorded as a boolean; default is `false`.

```yaml
deploy: false
dns: false
payment_activation: false
provider_spend: false
analytics_activation: false
real_user_data: false
public_indexing: false
search_submission: false        # GSC / Bing / IndexNow
external_publication: false
```

Sub-switches for `public_indexing`:

```yaml
canonical_domain_enabled: false   # restorephoto.org canonical only after Owner G3
sitemap_indexable: false          # sitemap.xml has zero public URL entries while public_indexing=false; serves HTTP 200 with empty urlset
robots_meta_public: false         # every HTML route emits noindex,follow while public_indexing=false
contact_endpoint_live: false      # Worker /api/contact accepts traffic only after activation
stripe_live_mode: false           # Test Mode keys only
stripe_webhook_live: false
account_auth_live: false          # anonymous session issuer only; account path PLANNED
analytics_write_live: false
provider_live: false              # fal-ai/codeformer live calls only after Owner dated signoff
```

The contract fails closed if any of the above flips to `true` without an
explicit Owner G3 release record.

---

## 1. Honest current-state gap inventory (from source)

Source-of-truth file paths and current as-is state.

### 1.1 Frontend (`apps/web/`)

| # | Gap | Source | Today | Target (this contract) |
|---|---|---|---|---|
| F-01 | Upload CTA is non-functional (renders `<button>` without `onClick` / `fetch`) | `apps/web/src/components/UploadTool.tsx` lines 273–287 (no submit handler; no `fetch('/api/uploads')`) | idle selected-file state shows "Restore this photo" button that does nothing | wired `onSubmit → fetch(/api/uploads)` with multipart body, idempotency key, AbortController, error mapping to existing state-machine views |
| F-02 | No real session cookie issuance in browser | `apps/web/src/entry-server.tsx` does not issue `__Host-fpr_session` cookie; tests assert `AUTH_REQUIRED` from Worker | new visitors always trip `AUTH_REQUIRED` 401 | first request to `/` sets `__Host-fpr_session=...; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=1800` issued by Worker `/api/session/start` |
| F-03 | Pricing CTAs are disabled `<button type="button" disabled>` | `apps/web/src/pages/Pricing.tsx` lines 60–88, 110–145 | visible notice explains private-preview state | Starter/Standard/Family monthly + annual buttons route to `POST /api/billing/checkout` → returns Stripe Checkout URL |
| F-04 | Contact form is disabled `<fieldset disabled>` with 400 ms `setTimeout` stub | `apps/web/src/pages/Contact.tsx` lines 30–50 | shows "not connected" notice | `POST /api/contact` accepts JSON, writes to D1 `SupportMessage`, returns 202 with request id |
| F-05 | No `/account` or `/history` surface (PRD §2.1) | `apps/web/src/entry-server.tsx` ROUTES map; route-contract.csv | pages intentionally absent; `/api/*` is private | add `/account` (authed scope) and `/history` (authed scope) routes ONLY after `account_auth_live=true` |
| F-06 | `/faq` is `noindex,follow` | `entry-server.tsx` line 73–76 | stable per copy-freeze §4.8 | unchanged |
| F-07 | Forbidden routes return 200 with `noindex,noarchive` 404 shell | `entry-server.tsx` lines 113–136 | correct SEO signal, soft-404 status | add `res.statusCode = 404` for unknown paths in production preview server (`scripts/preview.mjs`) per PM-RISK-09A-01 |
| F-08 | robots.txt / sitemap.xml / llms.txt ship in `public/` | `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` | allow = 6 P0 + `/`; disallow = private + API + `/faq` + `/build/` + `/assets/private-design/` | unchanged until `public_indexing=true` |

### 1.2 Worker (`apps/worker/`)

| # | Gap | Source | Today | Target (this contract) |
|---|---|---|---|---|
| W-01 | `providerEnabled=false` default export; no D1/R2/Queue bindings | `apps/worker/src/index.js` lines 85, 114; `wrangler.toml` (no bindings) | jobs routed to `blocked_at_output` with `PROVIDER_DISABLED_LICENSE_GATE` 503 | bind D1 `fpr_db`, R2 `fpr_input` / `fpr_output`, Queue `fpr_jobs`; provider enabled ONLY when `provider_live=true` and a non-empty `FAL_KEY` is bound |
| W-02 | `MemoryStore` is the only persistence layer | `apps/worker/src/index.js` lines 32–47 | jobs, objects, idempotency, settlements, audit live in process Map | replace with `D1Repository` + `R2PrivateStore` + `QueueClient` implementations; `MemoryStore` is test-only and must not be wired in production wiring |
| W-03 | No session issuer; `ownerOrError` returns 401 without cookie | `apps/worker/src/index.js` lines 54–55 | any unauthenticated request 401s | add `POST /api/session/start` that issues `__Host-fpr_session` HttpOnly cookie with HMAC-derived pseudonymous visitor id; verifies Turnstile token when present |
| W-04 | Idempotency stored in-memory Map keyed by `owner:key` | `apps/worker/src/index.js` line 94 | lost on restart | persisted in D1 `idempotency_keys` table (TTL 24h) |
| W-05 | No Turnstile verification | absent | nothing | `POST /api/uploads` and `POST /api/session/start` call `https://challenges.cloudflare.com/turnstile/v0/siteverify` when `TURNSTILE_SECRET_KEY` is bound; failure → 401 |
| W-06 | No rate-limit enforcement | absent | none | per-IP 20 jobs/hour + 100 jobs/day (PRD §9.6) using D1 counters with 1h/1d rolling windows; cooldown 1h on breach |
| W-07 | Output moderation absent | absent | none | `apps/worker/src/openai-moderation.js` adapter (`OMNI_MODERATION_LATEST` image endpoint); upload fails closed on `MODERATION_REJECTED` (HTTP 422, zero debit); output re-check on durable `generation_succeeded`; `S-08` optional second pass (`fal-ai/imageutils/nsfw`) is `PLANNED` and OFF by default |
| W-08 | Queue submit/status/result path absent | absent | default export's `createApp` has no Queue producer | `enqueueJob(job_id, tier)` writes to `fpr_jobs` queue; consumer (`apps/worker/src/queue-consumer.js`) calls `FalCodeFormerAdapter.submit` → polls `status` → on `succeeded` calls `result`, downloads image bytes, uploads to R2 `fpr_output/{job_id}.{ext}`, sets `j.state='succeeded'` and writes `CreditTransaction` |
| W-09 | No webhook handler | absent | none | `POST /api/billing/webhook` (Stripe) verifies `Stripe-Signature` with `STRIPE_WEBHOOK_SECRET` using `Stripe.webhooks.constructEvent`; events handled idempotently: `checkout.session.completed`, `customer.subscription.created/updated/deleted`, `invoice.paid/failed`, `charge.refunded`, `customer.subscription.trial_will_end` |
| W-10 | No D1 schema | absent | none | bind to `fpr_db`; tables in §3 |
| W-11 | No R2 lifecycle | absent | none | bind to `fpr_input` and `fpr_output`; lifecycle in §4 |
| W-12 | Health/readiness endpoints absent | absent | none | `GET /healthz` returns 200 always; `GET /readyz` returns 200 only when D1, R2, Queue bindings resolve AND `provider_live=false` is acknowledged (live readiness is `provider_live=true` only) |

### 1.3 API and Data Contract (`docs/api/`)

| # | Gap | Source | Today | Target |
|---|---|---|---|---|
| A-01 | Contract freezes routes, error codes, states | `openapi.yaml`, `error-codes.json`, `frontend-state-map.json`, `data-contract.schema.json` | invariants validated by `docs/api/scripts/validate_contract.py` (5 mutation rejections) | unchanged; this contract consumes it as source of truth |
| A-02 | `/api/session/start` not in OpenAPI | absent | none | add path + `SessionStartResponse` schema |
| A-03 | `/api/billing/checkout` not in OpenAPI | absent | none | add path + `CheckoutCreate` schema; depends on Stripe |
| A-04 | `/api/billing/webhook` not in OpenAPI | absent | none | add path; `webhook_signature_required=true` invariant |
| A-05 | `/api/billing/portal` not in OpenAPI | absent | none | add path; Stripe Customer Portal session creator |
| A-06 | `/api/contact` not in OpenAPI | absent | none | add path + `ContactSubmission` schema |
| A-07 | `/api/credits` (read-only balance) not in OpenAPI | absent | none | add path; returns `available_credits`, `next_refresh_at`, `subscription_status`, `trial_status` |
| A-08 | `/healthz`, `/readyz` not in OpenAPI | absent | none | add path |

### 1.4 Pricing and Copy

| # | Gap | Source | Today | Target |
|---|---|---|---|---|
| P-01 | Pricing UI disabled; numbers frozen | `apps/web/src/pages/Pricing.tsx` | $4.99 / $9.99 / $19.99 monthly + $49.99 / $99.99 / $199.99 annual + 100/250/800 credits + 5/10/20 debit + 17% annual | unchanged; Stripe products/prices keyed by env `STRIPE_PRICE_STARTER_MONTHLY` etc. (placeholders) |
| P-02 | One-time free trial = 1/IP/lifetime (never refresh) | `monthly-subscription-pricing-proposal.md` §3 + 4 | text + freeze | worker enforces via `free_trial_succeeded_total` counter on `visitors` table; trial never resets |
| P-03 | Debit trigger = durable `generation_succeeded` only | `data-contract.schema.json` §debit + `monthly-subscription-pricing-proposal.md` §3 + `error-codes.json` invariants | frozen; validator proves | unchanged; `settle(job_id)` writes `CreditTransaction` exactly once |

### 1.5 Compliance and Owner placeholders

**Frozen in this contract (NOT placeholders, NOT Owner-pending):**
brand `RestorePhoto` and final-domain `restorephoto.org`. See §0 and
§10. The implementation uses these values as-is across `lib/legal-text.tsx`,
`lib/page-meta.ts`, `apps/web/src/entry-server.tsx`, and `apps/web/public/llms.txt`.
No `{Brand}` / `{final-domain}` placeholder rendering is allowed for the
brand or final-domain.

The implementation already preserves every other Owner placeholder as a
literal `<code>` element via `lib/legal-text.tsx`. This contract does NOT
substitute invented values; it only enumerates the placeholders as release
blockers so downstream implementers know which fields must remain placeholders
until Owner inputs land:

| Placeholder | Where used (representative) | Source of truth (frozen) |
|---|---|---|
| `{Operator-Legal-Name}` | Privacy §1, About "How operated", Terms | `legal/privacy-draft.md`, `legal/terms-draft.md` |
| `{Jurisdiction}` | Privacy §1, About, Terms | `legal/privacy-draft.md`, `legal/terms-draft.md` |
| `{privacy-contact-pending-Owner}` | Privacy §1 / §14, Contact reach-us, cookie-analytics §10 | `legal/privacy-draft.md`, `docs/copy/site-copy-freeze.md` |
| `{min-age-pending-Owner-and-Legal}` | Privacy §5 / §12, Terms §2 | `legal/privacy-draft.md`, `legal/terms-draft.md` |
| `{legal-effective-date}` | every legal page "Effective date" line | `legal/privacy-draft.md`, `legal/terms-draft.md`, `legal/refund-draft.md` |
| `{max-mb-pending-Owner}` | UploadTool CTA "Choose a JPG / PNG / WEBP under {max-mb-pending-Owner} MB" + privacy §2.1 | `apps/web/src/components/UploadTool.tsx`, `legal/privacy-draft.md` |
| `{retention-*}` (6 windows) | Privacy §6 | `legal/privacy-draft.md` |
| `{liability-cap-pending-Owner-and-Legal}` | Terms §12 | `legal/terms-draft.md` |
| `{refund-window-pending-04A}` / `{appeal-window-pending-Owner}` / `{refund-request-window-pending-04A}` / `{billing-contact-pending-Owner}` | Refund §3 / §4 / §5 / §10 / §12 | `legal/refund-draft.md` |
| `{Analytics-Provider-pending-Owner}` | cookie-analytics §3 | `legal/cookie-analytics-draft.md` |
| S-09 Auth / S-11 Email / S-13 Stripe DPAs / S-17 LE-process owner / S-18 deletion-verification default | `third-party-service-matrix.csv` | frozen at `UNKNOWN_PENDING_OWNER` |

These are release blockers for **public release**, NOT for safe
implementation. Implementation must keep rendering them as literal `<code>`.
No value is invented in this contract.

---

## 2. Frontend ↔ Backend API contract

The Stage 07 frozen contract stays authoritative; this contract adds the
session, billing, contact, credits and health surfaces and pins the
idempotency / signature / debit invariants.

### 2.1 New paths (additive)

| Method | Path | Auth | Idempotency | Debit trigger | Description |
|---|---|---|---|---|---|
| POST | `/api/session/start` | none | n/a | no | First-touch session issuer. Verifies Turnstile token when `TURNSTILE_SECRET_KEY` is bound. Sets `__Host-fpr_session` cookie (HttpOnly Secure SameSite=Lax Max-Age=1800). Returns `{ visitor_id, session_expires_at, turnstile_required }`. |
| GET | `/api/session/status` | session | no | no | Returns `{ visitor_id, account_linked, turnstile_required, cooldown_until }`. |
| POST | `/api/uploads` | session | yes (header) | no | multipart `file` + `consent` + optional `output_tier`, `fidelity`. Magic-byte + MIME + dimension check; moderation pre-check; enqueue. Returns 202 `JobAccepted`. |
| GET | `/api/jobs/{job_id}` | session | no | no | Returns `JobStatus`. |
| DELETE | `/api/jobs/{job_id}` | session | no | no | Cascade deletes input + result R2 objects; writes `AuditEvent`; returns 202. |
| POST | `/api/jobs/{job_id}/retry` | session | yes (header) | no | Returns 202 `RetryAccepted` with new `job_id`. Max 1 retry. |
| POST | `/api/jobs/{job_id}/download` | session | no | no (zero-debit) | Returns `DownloadGrant` with signed URL, TTL ≤ 900s. |
| GET | `/api/quota` | session | no | no | Returns `QuotaState`. |
| POST | `/api/contact` | session | yes (header) | no | JSON `{ topic, name, email, message, confirm }`; topic ∈ {Support, Refund, Deletion, Abuse, Copyright_Privacy}. No image attachments. Returns 202 `{ request_id }`. |
| GET | `/api/credits` | session | no | no | Returns `{ available_credits, next_refresh_at, subscription_status, trial_status }`. |
| POST | `/api/billing/checkout` | session | yes (header) | no | JSON `{ price_id, mode: "subscription" }`. Returns `{ checkout_url, session_id }`. `mode=test` only until `stripe_live_mode=true`. |
| POST | `/api/billing/portal` | session | yes (header) | no | Returns `{ portal_url }`. |
| POST | `/api/billing/webhook` | Stripe signature only | yes (event id) | no | Verifies `Stripe-Signature`. Idempotent on event id. See §5.2. |
| GET | `/healthz` | none | no | no | Liveness — returns 200 always. |
| GET | `/readyz` | none | no | no | Readiness — returns 200 when D1 + R2 + Queue bindings resolve; 503 otherwise. |

### 2.2 Headers and cookies (canonical)

- `Cookie: __Host-fpr_session=<opaque>` (HttpOnly Secure SameSite=Lax Path=/ Max-Age=1800)
- `Set-Cookie: __Host-fpr_session=<opaque>; ...` only from `/api/session/start`
- `Idempotency-Key: <opaque>` required on `POST /api/uploads`,
  `POST /api/jobs/{job_id}/retry`, `POST /api/billing/checkout`,
  `POST /api/billing/portal`, `POST /api/contact`; min 16, max 128 chars
- `Stripe-Signature: t=…,v1=…` required on `POST /api/billing/webhook`
- `X-Request-Id: <uuid>` optional; echoed in error envelope
- `User-Agent` is never logged in plaintext (allowlisted as `device_class` only)

### 2.3 Error envelope (frozen)

Every error returns:

```json
{
  "error_code": "STABLE_STRING",
  "http_status": 400,
  "retryable": false,
  "user_message_key": "error.<key>",
  "debit_outcome": "zero",
  "request_id": "uuid",
  "details": {}
}
```

`debit_outcome` ∈ `{not_applicable, zero, trial_consumed, credits_debited}`.

### 2.4 Debit invariants (frozen from `data-contract.schema.json`)

- `success_event = generation_succeeded` — the **only** debit trigger
- `idempotency_binding = job_id`
- `zero_debit_states` ∈ `{failed, timed_out, moderation_rejected, blocked_at_output, deleted, expired}`
- `download_debit = 0`
- `trial_refresh = never`
- `retry_limit = 1`

### 2.5 Auth flow

1. First GET on `/` from a new UA with no `__Host-fpr_session` cookie →
   browser follows `POST /api/session/start` (initiated by SSR Layer;
   see §6.1).
2. Worker checks `TURNSTILE_SECRET_KEY` binding:
   - bound → require `cf-turnstile-token` field on session-start body,
     call Cloudflare siteverify, reject on failure;
   - unbound → only allow if `accounts_allow_anonymous_no_turnstile=true`
     env is set; otherwise reject 503.
3. Worker computes pseudonymous `visitor_id = base64url(HMAC_SHA256(
   IP_HASH_HMAC_SECRET, ip || user_agent_class || key_version))[:22]`;
   writes (or updates) `visitors` row with `first_seen_at`, `key_version`.
4. Sets `__Host-fpr_session=<visitor_id>.<hmac_sig>` cookie. Server
   verifies HMAC on every authed request using constant-time compare.
5. Session TTL 30 minutes; renewed on every successful authed request
   (sliding window).

### 2.6 Queue lifecycle

```
client POST /api/uploads
  → worker uploadFile() validate (MIME + magic + dimension + size)
  → openai-moderation adapter pre-check (image endpoint)
  → on fail: error 422 MODERATION_REJECTED, no debit
  → enqueueJob() writes message { job_id, visitor_id, fidelity, upscale, face_upscale, seed }
  → return 202 { job_id, poll_after_ms: 1000 }

queue consumer (worker → worker, separate binding)
  → fal adapter submit() with frozen 5-field allowlist (image_url, fidelity,
    upscale_factor=2, face_upscale, seed)
  → fal adapter status() poll (exponential backoff 250→60000ms)
  → on succeeded:
       fal adapter result() → image bytes
       openai-moderation output re-check
       R2 fpr_output write
       jobs.state = 'succeeded'
       settlement: write CreditTransaction exactly once
  → on failed/timed_out:
       jobs.state = 'failed'/'timed_out'
       write AuditEvent with provider raw_status (redacted of secret headers)
  → on moderation_rejected (output):
       jobs.state = 'moderation_rejected'
       R2 input object retained (for §4.6 CSAM/legal-process only with restricted access)
```

Queue retry: max 1 retry per `job_id` (PRD §6.2); consumer increments
`jobs.retry_count` and rejects `>1` with `IDEMPOTENCY_CONFLICT`.

### 2.7 Download flow

- `POST /api/jobs/{job_id}/download` returns `DownloadGrant`:
  - `asset_id = result_<job_id>`
  - `url = https://fpr_output.<accountid>.r2.cloudflarestorage.com/<key>?X-Amz-Algorithm=...&X-Amz-Signature=...&X-Amz-Expires=900`
  - `expires_at = now + 900s`
  - `debit_outcome = "zero"` (download never debits)
- Re-download and signed URL regeneration are zero-debit.
- `ASSET_EXPIRED` (HTTP 410) returned when the underlying R2 object has
  been deleted via cascade deletion or retention expiry.

### 2.8 Deletion cascade

`DELETE /api/jobs/{job_id}` performs (in this order, all-or-nothing per
object):

1. mark `jobs.state = 'deleted'`
2. delete R2 `fpr_input/<job_id>.<ext>`
3. delete R2 `fpr_output/result_<job_id>.<ext>`
4. delete any `fpr_cache/<job_id>/...`
5. write `AuditEvent { reason: 'deletion', job_id, owner, ts }`
6. return 202

Worker test `cascade deletion removes input + result + cache objects` MUST
be extended to assert all four objects disappear in the new store.

### 2.9 Health/readiness

- `/healthz` returns 200 with `{ ok: true }` always (no bindings checked).
- `/readyz` returns 200 only when:
  - `D1` binding `fpr_db` resolves
  - `R2` bindings `fpr_input`, `fpr_output` resolve
  - `Queue` binding `fpr_jobs` resolves
  - `OPENAI_API_KEY` is bound (required for moderation; missing = 503)
  - `FAL_KEY` binding presence is acknowledged but does NOT require live
    provider calls

---

## 3. D1 schema and invariants

Database id: `fpr_db` (D1 binding name).

### 3.1 `visitors` (anonymous pseudonymous)

| Column | Type | Constraints |
|---|---|---|
| `visitor_id` | TEXT PK | base64url 22 chars |
| `ip_hash_key_version` | TEXT NOT NULL | `v1` |
| `first_seen_at` | INTEGER NOT NULL | unix seconds |
| `last_seen_at` | INTEGER NOT NULL | unix seconds |
| `free_trial_succeeded_total` | INTEGER NOT NULL DEFAULT 0 | CHECK ≤ 1 |
| `credits_balance` | INTEGER NOT NULL DEFAULT 0 | CHECK ≥ 0 |
| `subscription_id` | TEXT NULL | FK → subscriptions.id |
| `cooldown_until` | INTEGER NULL | unix seconds |
| `abuse_tokens_used_total` | INTEGER NOT NULL DEFAULT 0 | rolling |
| `created_at` | INTEGER NOT NULL | unix seconds |
| `updated_at` | INTEGER NOT NULL | unix seconds |

Invariants:
- `free_trial_succeeded_total` is incremented ONLY inside the durable
  `generation_succeeded` settlement; never reset; never decremented.
- `credits_balance` decremented ONLY inside durable `generation_succeeded`
  settlement; never incremented except via Stripe webhook handlers.
- Row deletion is forbidden while related jobs exist.

### 3.2 `jobs` (restoration jobs)

| Column | Type | Constraints |
|---|---|---|
| `job_id` | TEXT PK | `job_[A-Za-z0-9_-]{16,128}` |
| `visitor_id` | TEXT NOT NULL | FK → visitors.visitor_id |
| `state` | TEXT NOT NULL | ∈ `created, upload_validated, queued, processing, succeeded, failed, timed_out, moderation_rejected, blocked_at_output, downloaded, deleted, expired` |
| `input_object_key` | TEXT NOT NULL | R2 key |
| `output_object_key` | TEXT NULL | R2 key |
| `output_tier` | TEXT NOT NULL | `sd`, `hd`, `hd_premium` |
| `fidelity` | REAL NOT NULL | `[0.0, 1.0]` |
| `upscale_factor` | INTEGER NOT NULL | `2` (frozen) |
| `face_upscale` | INTEGER NOT NULL | `0`/`1` |
| `seed` | INTEGER NOT NULL | ≥ 0 |
| `input_mime` | TEXT NOT NULL | `image/jpeg`, `image/png`, `image/webp` |
| `input_width` | INTEGER NOT NULL | > 0 |
| `input_height` | INTEGER NOT NULL | > 0 |
| `provider_request_id` | TEXT NULL | fal request id |
| `provider_status_raw` | TEXT NULL | raw status, secret-redacted |
| `error_code` | TEXT NULL | error code |
| `debit_outcome` | TEXT NOT NULL | `zero`, `trial_consumed`, `credits_debited` |
| `retry_count` | INTEGER NOT NULL DEFAULT 0 | ≤ 1 |
| `created_at` | INTEGER NOT NULL | unix seconds |
| `updated_at` | INTEGER NOT NULL | unix seconds |

Invariants:
- `state` transitions follow the state machine in
  `docs/api/quota-and-job-state-machine.md`.
- `output_object_key` is set ONLY when `state='succeeded'`.
- `debit_outcome='zero'` for all states other than `succeeded`.

### 3.3 `credit_transactions` (debit ledger)

| Column | Type | Constraints |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `job_id` | TEXT NOT NULL UNIQUE | FK → jobs.job_id; UNIQUE = exact-once |
| `visitor_id` | TEXT NOT NULL | FK → visitors.visitor_id |
| `event` | TEXT NOT NULL | `generation_succeeded` (only value allowed in v1) |
| `delta_credits` | INTEGER NOT NULL | +1 (trial) or -5/-10/-20 (subscription) |
| `tier` | TEXT NOT NULL | `sd`, `hd`, `hd_premium` |
| `source` | TEXT NOT NULL | `trial`, `subscription` |
| `created_at` | INTEGER NOT NULL | unix seconds |

Invariants:
- `UNIQUE(job_id)` ⇒ exact-once debit per job.
- `event = 'generation_succeeded'` is the ONLY trigger; webhook handlers
  must NEVER insert here.

### 3.4 `subscriptions`

| Column | Type | Constraints |
|---|---|---|
| `id` | TEXT PK | Stripe subscription id (`sub_*`) |
| `visitor_id` | TEXT NOT NULL UNIQUE | FK → visitors.visitor_id (1 sub per visitor for v1) |
| `price_id` | TEXT NOT NULL | env placeholder |
| `status` | TEXT NOT NULL | `active`, `past_due`, `canceled`, `trialing`, `incomplete`, `incomplete_expired` |
| `current_period_start` | INTEGER NULL | unix seconds |
| `current_period_end` | INTEGER NULL | unix seconds |
| `cancel_at_period_end` | INTEGER NOT NULL | `0`/`1` |
| `created_at` | INTEGER NOT NULL | unix seconds |
| `updated_at` | INTEGER NOT NULL | unix seconds |

### 3.5 `idempotency_keys`

| Column | Type | Constraints |
|---|---|---|
| `key` | TEXT NOT NULL | `visitor_id:idempotency_key` |
| `method` | TEXT NOT NULL | HTTP method |
| `path` | TEXT NOT NULL | URL path |
| `response_body` | TEXT NOT NULL | serialized response |
| `response_status` | INTEGER NOT NULL | |
| `expires_at` | INTEGER NOT NULL | unix seconds |

Index on `(key, expires_at)`. TTL 24h.

### 3.6 `audit_events`

| Column | Type | Constraints |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `visitor_id` | TEXT NULL | FK when known |
| `job_id` | TEXT NULL | FK when known |
| `event` | TEXT NOT NULL | `deletion`, `webhook`, `moderation_hit`, `provider_failure`, `rate_limit`, `cooldown` |
| `details` | TEXT NOT NULL | JSON; secret-redacted |
| `actor` | TEXT NOT NULL | `system`, `stripe`, `user` |
| `created_at` | INTEGER NOT NULL | unix seconds |

### 3.7 `support_messages`

| Column | Type | Constraints |
|---|---|---|
| `id` | TEXT PK | `msg_<uuid>` |
| `visitor_id` | TEXT NOT NULL | FK |
| `topic` | TEXT NOT NULL | `support`, `refund`, `deletion`, `abuse`, `copyright_privacy` |
| `name` | TEXT NULL | ≤ 120 chars |
| `email` | TEXT NOT NULL | RFC 5322 |
| `message` | TEXT NOT NULL | ≤ 2000 chars |
| `created_at` | INTEGER NOT NULL | unix seconds |
| `status` | TEXT NOT NULL DEFAULT `received` | `received`, `read`, `closed` |

### 3.8 `stripe_events`

| Column | Type | Constraints |
|---|---|---|
| `event_id` | TEXT PK | `evt_*` |
| `type` | TEXT NOT NULL | event type |
| `received_at` | INTEGER NOT NULL | unix seconds |
| `processed_at` | INTEGER NULL | unix seconds |
| `result` | TEXT NULL | `applied`, `skipped`, `failed` |

Invariants:
- PRIMARY KEY `event_id` ⇒ idempotent webhook processing.

---

## 4. R2 object lifecycle

Bucket: `fpr_input` (private, original uploads), `fpr_output` (private, generated results).

| Key pattern | Source | Lifecycle |
|---|---|---|
| `fpr_input/<job_id>.<ext>` | `POST /api/uploads` | created on upload; deleted on `DELETE /api/jobs/{job_id}` or owner-configured retention (pending-Owner) |
| `fpr_output/result_<job_id>.<ext>` | queue consumer on `generation_succeeded` | created on success; deleted on `DELETE /api/jobs/{job_id}` or retention |
| `fpr_output/thumb_<job_id>.webp` | queue consumer (optional) | created on success; deleted with parent |

R2 defaults:
- `fpr_input` and `fpr_output` are PRIVATE buckets; only `__Host-fpr_session`
  authed requests may read via signed URL.
- Signed URL TTL ≤ 900s (`SIGNED_URL_TTL_SECONDS=900`).
- Lifecycle policy: pending-Owner (default = no automatic expiry; explicit
  Owner value required to enable object expiration).

---

## 5. Stripe implementation contract

### 5.1 Test Mode only, freeze prices as env placeholders

Stripe is selected for implementation. Live activation is `false`. The
Worker talks to Stripe API via `fetch`; no Stripe SDK in the bundle (keeps
dependencies minimal; a thin `apps/worker/src/stripe-client.js` wrapper
encapsulates request signing and response parsing).

```bash
# Server-only secret names (placeholders only). Real values are
# injected via `wrangler secret put …` after Owner G3 dated signoff.
STRIPE_API_KEY=sk_test_<placeholder>
STRIPE_WEBHOOK_SECRET=whsec_<placeholder>
STRIPE_PRICE_STARTER_MONTHLY=price_<placeholder>
STRIPE_PRICE_STANDARD_MONTHLY=price_<placeholder>
STRIPE_PRICE_FAMILY_MONTHLY=price_<placeholder>
STRIPE_PRICE_STARTER_ANNUAL=price_<placeholder>
STRIPE_PRICE_STANDARD_ANNUAL=price_<placeholder>
STRIPE_PRICE_FAMILY_ANNUAL=price_<placeholder>
```

This contract ships **no real key, no real value, no API call, no spend**.

### 5.2 Webhook signature verification (mandatory)

`POST /api/billing/webhook` MUST:

1. Read raw body (do NOT parse JSON before verification).
2. Read header `Stripe-Signature`.
3. Verify via `Stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET)` (or HMAC equivalent when using a thin client).
4. Reject with HTTP 400 + `error_code: WEBHOOK_SIGNATURE_INVALID` on any verification failure.
5. Insert event id into `stripe_events` (idempotency on PRIMARY KEY).
6. Apply handlers:

| Event | Effect |
|---|---|
| `checkout.session.completed` | link `visitor_id` (from metadata) → `subscriptions` row with `status='active'`, `current_period_start`, `current_period_end` |
| `customer.subscription.updated` | update `status`, `cancel_at_period_end`, `current_period_*` |
| `customer.subscription.deleted` | set `status='canceled'`; balance remains valid until `current_period_end` |
| `invoice.paid` | refresh `credits_balance` to plan tier (Starter 100, Standard 250, Family 800 — annual tiers refresh once per year on subscription start) |
| `invoice.payment_failed` | set `status='past_due'`; keep credits usable until `current_period_end` |
| `charge.refunded` | write `AuditEvent`; refund policy enforced by 苏盾 (Compliance) |
| `customer.subscription.trial_will_end` | n/a (no Stripe-managed trial in v1; one-time trial is in-worker) |

7. Mark `stripe_events.processed_at` and `result`.

Webhooks MUST NOT write to `credit_transactions`; that table is owned by
the durable `generation_succeeded` settlement path.

### 5.3 Debit ↔ webhook state alignment

| `credit_transactions.event` | Only via |
|---|---|
| `generation_succeeded` (trial_consumed) | worker `settle(job_id)` on durable success |
| `generation_succeeded` (credits_debited) | worker `settle(job_id)` on durable success |

Webhook handlers MUST NOT insert into `credit_transactions`. Subscription
balance refresh lives on `visitors.credits_balance` and is a separate
operation that does NOT echo into `credit_transactions`.

### 5.4 Refund / chargeback / failure handling

- `charge.refunded` → `AuditEvent` + freeze account (set
  `visitors.cooldown_until = now + 24h`) → 苏盾 (Compliance) decides
  account reactivation.
- `charge.dispute.created` → freeze account indefinitely → 苏盾 decides.
- `invoice.payment_failed` × 3 (3 invoices past due) → `status='canceled'`
  + balance cleared at `current_period_end` (no mid-period destructive
  reset, to match legal pending-Owner refund policy).

---

## 6. Frontend wiring delta

### 6.1 Session issuer (SSR-initiated)

`apps/web/src/entry-server.tsx` first-touch behavior:

- On render, if request lacks `__Host-fpr_session` cookie, the SSR Layer
  sets a short-lived marker (NOT the `__Host-` cookie itself) and injects
  a one-shot `<meta http-equiv="refresh" content="0;url=/api/session/start">`
  NO — instead, the Worker intercepts the first authed API call and
  returns 401 with a `WWW-Authenticate: Cookie` hint. The client-side
  Fetch wrapper then `POST /api/session/start` and retries.

This is **NOT** done via meta refresh (security: avoid full-page
navigations on first paint).

Implementation:

- Add `apps/web/src/lib/api-client.ts` with `withSession()` wrapper that
  intercepts 401, calls `/api/session/start`, retries once.
- `UploadTool` `onSubmit` calls `withSession(fetch('/api/uploads', { method: 'POST', body: form }))`.

### 6.2 UploadTool wired submission

Replace the current three conditional `<button>` branches with a single
`<form onSubmit>` that:

1. calls `validateFile()` (already implemented)
2. calls `withSession(fetch('/api/uploads', { method: 'POST', headers: { 'Idempotency-Key': uuid() }, body: form }))`
3. on 202 → start polling `/api/jobs/{job_id}` every `poll_after_ms`
4. on error code → map to state-machine view via existing `UploadTool`
   branches (`failure`, `timeout`, `moderation_failure`, `provider_disabled`,
   `paywall`)
5. on `succeeded` → switch to `comparison` view (current behavior
   preserved)

AbortController on unmount; max 60 polls; backoff cap 60s.

### 6.3 Pricing wired checkout

Replace the three disabled monthly buttons + three disabled annual
buttons with `<button onClick={onChoose(tier)}>` that calls
`POST /api/billing/checkout { price_id }` and `window.location.assign(checkout_url)`.
The visible "Paid checkout is not enabled in this private preview." notice
MUST be replaced with neutral copy that remains accurate in production
(copy-freeze §4.2 will be updated by 苏笔).

Pricing CTAs MUST NOT include `<a href="#subscribe-*">` placeholders
(already removed in Stage 10-R1).

### 6.4 Contact form wired submission

Replace the 400 ms `setTimeout` stub with `fetch('/api/contact', { method: 'POST', headers: { 'Idempotency-Key': uuid() }, body: JSON.stringify({...}) })`.
On 202 → render "Thanks — we received your message." (only after the
endpoint returns success). The disabled `<fieldset>` and "Disconnected"
notice MUST be removed.

### 6.5 `/account` and `/history` (new routes, deferred)

These are NOT in this contract's implementation delta. They require
`account_auth_live=true` (currently `false`) and a separate Owner G3
decision; not built until then.

### 6.6 Robots / sitemap / canonical switches (fail-closed while `public_indexing=false`)

**Target state for the private/preview phase (enforced by this contract;
flipped atomically only by a later Owner G3 decision):**

- `<meta name="robots">`: **every HTML route** emits `noindex,follow`
  (including the current 7 canonical routes `/`, `/pricing`, `/privacy`,
  `/terms`, `/refund`, `/contact`, `/about`, plus `/faq` and any future
  indexable route). Implementation MUST change
  `apps/web/src/entry-server.tsx` `robots: 'index,follow'` defaults for
  the 6 currently-indexable routes to `robots: 'noindex,follow'`, while
  preserving `/faq`'s already-`noindex,follow` value.
- `sitemap.xml`: served as HTTP 200 but **contains zero public URL
  entries** (empty `<urlset>...</urlset>`). Implementation MUST rewrite
  `apps/web/public/sitemap.xml` to drop all 7 currently-listed public
  URLs while keeping the file crawlable (HTTP 200, valid XML, empty
  urlset). The `<lastmod>` is dropped; the file carries a comment that
  the urlset is empty pending Owner indexing authorization.
- `robots.txt`: remains HTTP 200 / crawlable. Allow list is narrowed to
  `/` (the root) only; `/pricing`, `/privacy`, `/terms`, `/refund`,
  `/contact`, `/about` move from `Allow:` to `Disallow:` while
  `public_indexing=false`. Disallow entries for `/account`, `/history`,
  `/api/`, `/faq`, `/build/`, `/assets/private-design/` remain. The
  `Sitemap:` line is retained for HTTP 200 but points at the (intentionally
  empty) sitemap; no `<lastmod>` is published.
- `llms.txt`: remains HTTP 200 / crawlable; carries the frozen brand
  `RestorePhoto` and frozen final-domain `restorephoto.org` references in
  narrative form only; no `{Brand}` / `{final-domain}` placeholders are
  used in `llms.txt` either (this contract freezes the brand/domain).
- **No submission calls or scheduled tasks** of any kind: no GSC
  submission, no Bing submission, no IndexNow submission, no sitemap
  ping, no `/api/*` submission endpoint, no cron job, no worker
  scheduled handler. Adding any of these requires an Owner G3 signoff +
  苏引 SEO submission authorization.

### 6.7 Forbidden routes

Production preview server (`scripts/preview.mjs`) MUST set
`res.statusCode = 404` for unknown paths so the soft-404 shell becomes a
hard-404, addressing PM-RISK-09A-01. Page-level `noindex,noarchive` and
canonical-to-root remain in place.

---

## 7. Backend wiring delta

### 7.1 File ownership

| Path | Role |
|---|---|
| `apps/worker/wrangler.toml` | binding declarations + env names |
| `apps/worker/src/index.js` | router; session middleware; error envelope |
| `apps/worker/src/store/d1.js` | D1 repository (replaces `MemoryStore` in production wiring) |
| `apps/worker/src/store/r2.js` | R2 private store (signed URL + delete) |
| `apps/worker/src/queue/producer.js` | enqueue helper |
| `apps/worker/src/queue/consumer.js` | queue consumer (separate worker or worker entry) |
| `apps/worker/src/fal-codeformer.js` | existing — unchanged |
| `apps/worker/src/openai-moderation.js` | new — input/output moderation adapter |
| `apps/worker/src/stripe-client.js` | new — thin Stripe API wrapper |
| `apps/worker/src/turnstile.js` | new — siteverify caller |
| `apps/worker/src/session.js` | new — session issuer + HMAC verify |
| `apps/worker/test/*.test.js` | extended coverage |

### 7.2 Implementation order

This is the **safe implementation order** that respects Owner G3 booleans
and does not cross any release boundary:

0. **SEO hold (fail-closed pre-step).** Rewrite
   `apps/web/src/entry-server.tsx` so every HTML route's `robots` defaults
   to `noindex,follow` (previously 6 of 7 routes were `index,follow`).
   Rewrite `apps/web/public/sitemap.xml` to an empty `<urlset>` with a
   comment explaining the empty urlset. Rewrite `apps/web/public/robots.txt`
   so the Allow list is only `/` (move `/pricing`, `/privacy`, `/terms`,
   `/refund`, `/contact`, `/about` from `Allow:` to `Disallow:` for the
   private phase). Confirm `apps/web/public/llms.txt` is HTTP 200 /
   crawlable and references frozen `RestorePhoto` + `restorephoto.org`.
   No GSC/Bing/IndexNow/sitemap-ping call, scheduled handler, or worker
   cron is introduced.
1. Bind D1, R2, Queues in `wrangler.toml` (`workers_dev=false`, no `route`).
2. Add `store/d1.js` (read/write visitors, jobs, idempotency, credit_transactions, support_messages, audit_events, stripe_events) and route tests to it.
3. Add `store/r2.js` and tests (signed URL, cascade delete).
4. Add `session.js` + `turnstile.js` + `POST /api/session/start` and tests.
5. Add `queue/producer.js` + `queue/consumer.js` + wiring to existing `createApp`. Tests pin the `settle(job_id)` exact-once path.
6. Add `openai-moderation.js` (image endpoint). Tests cover `MODERATION_REJECTED` pre-check and output re-check paths.
7. Add `POST /api/billing/checkout` + `POST /api/billing/portal` (Test Mode). Tests pin that no real API call is made in default export.
8. Add `POST /api/billing/webhook` with `Stripe.webhooks.constructEvent` verification. Tests pin that bad signature → 400 `WEBHOOK_SIGNATURE_INVALID` and `event_id` idempotency on PRIMARY KEY.
9. Add `POST /api/contact`. Tests pin that no image attachment is accepted and that D1 row is written.
10. Add `GET /healthz`, `GET /readyz`. Tests pin readyz 503 when D1/R2/Queue bindings fail to resolve.
11. Wire frontend `UploadTool`, `Pricing`, `Contact` to new endpoints (with `withSession` wrapper).
12. Add `res.statusCode = 404` for unknown paths in `scripts/preview.mjs`.

Every step is gated by an existing validator chain; no step crosses a
public boundary.

### 7.3 Negative probes (must FAIL when mutated)

Each probe is a deterministic mutation against a copy of the relevant
input. The contract validator runs at least these:

- `np.session.missing_issuer` — remove `POST /api/session/start` →
  first 401 → validator FAIL
- `np.session.missing_turnstile_siteverify_call` — when `TURNSTILE_SECRET_KEY`
  is bound, `apps/worker/src/session.js` does NOT call
  `https://challenges.cloudflare.com/turnstile/v0/siteverify` and accept
  the token before issuing the session cookie → validator FAIL
- `np.store.memory_accepted_as_production` — `wrangler.toml` declares D1
  binding AND code path still uses `MemoryStore` → validator FAIL
- `np.provider.default_off_accepted_as_live` — `providerEnabled=true`
  without `provider_live=true` AND bound `FAL_KEY` → validator FAIL
- `np.upload.cta_without_submit` — `UploadTool.tsx` has no `onSubmit` →
  validator FAIL
- `np.webhook.signature_absent` — `POST /api/billing/webhook` does not
  verify `Stripe-Signature` → validator FAIL
- `np.debit.duplicate_on_same_job` — two `credit_transactions` rows with
  same `job_id` → validator FAIL
- `np.debit.on_failed_state` — `credit_transactions` row with
  `jobs.state ∈ {failed, timed_out, moderation_rejected, blocked_at_output,
  deleted, expired}` → validator FAIL
- `np.debit.on_download_or_re_download` — `credit_transactions` row whose
  `event ≠ generation_succeeded` → validator FAIL
- `np.public_indexing.true` — any of `canonical_domain_enabled`,
  `sitemap_indexable`, `robots_meta_public` set to `true` →
  validator FAIL
- `np.search.submission` — any GSC/Bing/IndexNow call present → validator FAIL
- `np.analytics.coarse_referrer_missing` — analytics event contract does
  not preserve `referrer_host` → validator FAIL
- `np.secrets.real_value_in_repo` — `sk_live_`, `sk-…`, `eyJ…`, `ghp_…`
  pattern anywhere under `apps/`, `docs/`, `control/` → validator FAIL
- `np.pricing.trial_refresh_anything_but_never` — any code or doc that
  allows trial cadence other than `never` → validator FAIL

### 7.4 Test commands

```bash
# Backend (must pass after every step)
cd apps/worker
npm run lint
npm test
npm run build

# Frontend
cd apps/web
npm run typecheck
npm test -- --runInBand
npm run build

# Contract
python3 docs/api/scripts/validate_contract.py
python3 docs/release/scripts/validate_production_paid_contract.py

# Compliance regression
python3 scripts/04b_r3_negative_tests.py

# Copy regression
python3 scripts/05_copy_validator.py
python3 docs/copy/scripts/copy_freeze_scan.py
python3 docs/copy/scripts/validate_legal_public_freeze.py
```

### 7.5 Banned file mutations during implementation

This contract is a write contract for `docs/release/**` only. The
implementation workers (前端 / 后端) MUST NOT modify any of:

- `apps/web/src/pages/{Home,About,Faq,Privacy,Terms,Refund}.tsx` (Copy Freeze territory)
- `apps/web/src/lib/legal-text.tsx`, `legal-freeze.generated.ts`,
  `legal-freeze-trust.ts` (placeholder rendering)
- `apps/web/src/lib/copy-guards.ts`, `cta-labels.ts` (Copy Freeze)
- `docs/copy/**`, `docs/compliance/**`, `docs/pricing/**`, `docs/prd/**`
- `control/**` (Owner decisions)
- `.git/**`, GitHub Actions, repository secrets

The frontend workers MAY add `apps/web/src/lib/api-client.ts`,
`apps/web/src/components/UploadTool.tsx` (extend, not replace placeholder
discipline), and pages wiring.

The backend workers MAY add `apps/worker/src/store/*`,
`apps/worker/src/queue/*`, `apps/worker/src/openai-moderation.js`,
`apps/worker/src/stripe-client.js`, `apps/worker/src/turnstile.js`,
`apps/worker/src/session.js` and extend `apps/worker/src/index.js` router
(additive only).

---

## 8. Analytics event contract

Analytics provider = `UNKNOWN_PENDING_OWNER` until Owner G3 decision.
Analytics activation = `false`. This contract freezes the event shape so
implementation does not invent fields.

### 8.1 Allowed fields (privacy-safe allowlist)

```
session_id           (rotating per visitor; NOT visitor_id)
page_group           (coarse bucket: home|pricing|legal|support|account|other)
route_class          (coarse class: marketing|legal|support|app|api|other)
referrer_host        (coarse privacy-safe referrer domain, e.g. google.com)
utm_source           (when present in URL)
utm_medium
utm_campaign
device_class         (mobile|tablet|desktop)
output_tier_bucket   (sd|hd|hd_premium)
fidelity_bucket      (low|medium|high)
upscale_factor       (always 2)
latency_bucket_ms    (e.g. 0-1000, 1000-5000)
billable_mp_bucket   (e.g. 0-2, 2-8, 8-32)
cost_usd_cents_bucket
credits_required_bucket
signed_url_ttl_seconds_bucket
subscription_status_bucket  (none|active|past_due|canceled)
trial_status_bucket         (available|consumed)
event_name                  (e.g. page_view, upload_started, generation_succeeded, download_clicked)
event_ts                    (unix seconds)
```

**Forbidden fields** include (but are not limited to): any URL path or
query string, full URL, `page_path`, search-string portion of referrer,
fragment, asset id, signed URL id, image bytes / image URL, original
filename, IP / IP hash, full user agent, and any precise per-page
identifier. Coarse `page_group` and `route_class` are the only
page-routing dimensions that may be recorded; per-route identifiers
collapse into one of the six coarse buckets listed.

### 8.2 Forbidden fields

```
asset_id, order_id, deletion_request_id, client_upload_id, signed_url_id
payment_provider, payment_provider_customer_id
moderation_category, moderation_score, moderation_raw
ip, ip_hash, full user_agent
original_filename
signed_url
image_url, image_bytes
```

If the provider allows custom properties, those listed in §8.2 MUST be on
the `do_not_collect` deny-list at the provider side AND stripped from the
client payload before transmission. The implementation MUST validate
against the allowlist at write time (not just at read).

### 8.3 Referrer handling

`<meta name="referrer" content="strict-origin-when-cross-origin">` is
already present on every route (`entry-server.tsx`). The analytics
adapter MUST extract only the host portion of the parsed `document.referrer`
(e.g. `google.com`, `duckduckgo.com`, `t.co`) and never include the
full URL or path. Direct traffic (no referrer) is recorded as
`referrer_host=direct` and is not considered PII.

---

## 9. SEO delta (technical only; public submission remains OFF)

This contract MAY implement the following technical SEO repairs and test
them locally; `public_indexing=false` and `search_submission=false` remain
binding.

| ID | Repair | Source | Owner of repair |
|---|---|---|---|
| SEO-D-01 | `/faq` soft-404 → hard 404 status in production preview | PM-RISK-09A-01 | 前端 (preview.mjs) |
| SEO-D-02 | Remove duplicate JSON-LD emission on homepage | SEO-RISK-09B-R1-05 | 前端 (entry-server.tsx + page-meta.ts) |
| SEO-D-03 | Add `/og/og-default.png` and `/og/twitter-default.png` (project-owned) | "OG assets" carried P2 | 苏设计 (visual source) + 前端 (serving) |
| SEO-D-04 | Confirm `llms.txt` last-updated date is the freeze date | `apps/web/public/llms.txt` | 苏笔 (copy) |
| SEO-D-05 | Ensure 7 indexable routes emit exactly one H1 (already verified) | Stage 09A | n/a |

No GSC submission, no Bing submission, no IndexNow, no sitemap ping, no
external submission, no SEO submission task is part of this contract.

---

## 10. Legal / config placeholders (release blockers, not implementation blockers)

The brand `RestorePhoto` and final-domain `restorephoto.org` are
**frozen by 苏策 in this contract** (see §0). They are NOT placeholders
and NOT Owner-pending inputs. Every other item below is recorded as a
**release blocker** for the public release boolean flip. They DO NOT
block the safe implementation described above.

| Placeholder | Required for | Owner | Source |
|---|---|---|---|
| `{Operator-Legal-Name}` | Privacy §1, Terms, About | Owner G3 + counsel | `legal/privacy-draft.md` |
| `{Jurisdiction}` | Privacy §1, Terms | Owner G3 + counsel | `legal/privacy-draft.md` |
| `{privacy-contact-pending-Owner}` | Privacy §1 / §14, Contact | Owner G3 | `legal/privacy-draft.md` |
| `{min-age-pending-Owner-and-Legal}` | Privacy §5 / §12, Terms §2 | Owner G3 + counsel | `legal/privacy-draft.md` |
| `{legal-effective-date}` | every legal page | Owner G3 | `legal/privacy-draft.md` |
| `{max-mb-pending-Owner}` | UploadTool CTA, Privacy §2.1 | Owner G3 | `legal/privacy-draft.md` |
| `{retention-*}` (6 windows) | Privacy §6 | Owner G3 + counsel | `legal/privacy-draft.md` |
| `{liability-cap-pending-Owner-and-Legal}` | Terms §12 | Owner G3 + counsel | `legal/terms-draft.md` |
| `{refund-window-pending-04A}` | Refund §3 | Owner G3 + 苏账 + counsel | `legal/refund-draft.md` |
| `{appeal-window-pending-Owner}` | Refund §4 | Owner G3 + counsel | `legal/refund-draft.md` |
| `{refund-request-window-pending-04A}` | Refund §5 | Owner G3 + 苏账 + counsel | `legal/refund-draft.md` |
| `{billing-contact-pending-Owner}` | Refund §10 / §12 | Owner G3 | `legal/refund-draft.md` |
| `{Analytics-Provider-pending-Owner}` | cookie-analytics §3 | Owner G3 | `legal/cookie-analytics-draft.md` |
| S-09 Auth provider | account auth | Owner G3 | `third-party-service-matrix.csv` |
| S-11 Email provider | transactional | Owner G3 | `third-party-service-matrix.csv` |
| S-13 Stripe DPA | payment | Owner G3 | `third-party-service-matrix.csv` |
| S-17 LE-process owner | legal response | Owner G3 | `third-party-service-matrix.csv` |
| S-18 deletion-verification default | user trust | Owner G3 | `third-party-service-matrix.csv` |
| Retention default for R2 / D1 / Queue logs | Privacy §6 | Owner G3 | `legal/privacy-draft.md` |

Implementation MUST NOT replace any of these placeholders. 苏盾 (Compliance)
may record additional pending-Owner items during Compliance release freeze.

---

## 11. Compliance delta (cross-cut)

This delta is consistent with `docs/compliance/compliance-contract.md` and
the `third-party-service-matrix.csv` row statuses. It does not authorize
any new processor beyond what's already declared.

- S-06 `fal-ai/codeformer` is commercially usable **via the hosted
  fal API only** (HTTP calls to the hosted endpoint). The boundary this
  contract enforces is: **no download, no self-host, no modification,
  no redistribution** of model weights, source, or the live endpoint
  binary. Provider-spend is gated by a separate `provider_live=false`
  boolean + Owner dated signoff + 苏盾 Compliance release freeze + BA1
  paid-benchmark calibration. The stale "BLOCKED / hosted authorization
  chain closure" wording from the release-readiness correction is
  superseded by this contract; hosted API calls do not require an
  additional chain.
- S-07 `OpenAI omni-moderation-latest` status moves from `SELECTED` to
  `IMPLEMENTED` only when `apps/worker/src/openai-moderation.js` is wired
  and independently verified; `VERIFIED` only after production network
  verification. This contract freezes the implementation boundary; the
  status change is gated by 苏盾 (Compliance) recheck.
- S-08 `fal-ai/imageutils/nsfw` remains `PLANNED`, OFF by default. This
  contract does NOT enable it.
- S-13 `Stripe` status moves from `UNKNOWN_PENDING_OWNER` to `SELECTED`
  (Test Mode only). Live activation remains `UNKNOWN_PENDING_OWNER` until
  Owner dated signoff + Compliance release freeze.
- New processors introduced by this contract: **none**.

The compliance-contract §11 cookie-analytics clause still requires
Consent Mode v2 gating before any analytics script is loaded. Since
`analytics_activation=false`, the script is not loaded.

---

## 12. Self-checks against the task instruction

- [x] Brand `RestorePhoto` and final-domain `restorephoto.org` are
      frozen in this contract (see §0). `{Brand}` / `{final-domain}`
      placeholders are removed from §0, §1.5, §6.6, §10, and §12.
      Canonical/sitemap/public-indexing remain three independent
      booleans. Domain knowledge of `restorephoto.org` does NOT authorize
      deploy, DNS, public indexing, search submission, or external
      publication; those remain gated by `false` booleans + Owner G3.
- [x] Honest current-state gap inventory from source — covers submit/poll/
      result/download, anonymous session issuer, trial enforcement, D1/R2/Queue
      bindings, real provider toggle, deletion, analytics, payments, error
      states.
- [x] Exact route and UI-state changes; no invented route or feature.
- [x] Frontend/backend API and data contract covers upload, input
      moderation, queue submit/status/result, output moderation, durable
      result, download, deletion, session, account (PLANNED), health/
      readiness.
- [x] D1 tables and invariants, R2 object lifecycle, Queue retry/idempotency,
      anonymous session issuance, Turnstile, rate limits.
- [x] Stripe selected for implementation in Test Mode only; price IDs are
      env placeholders; webhook signature verification mandatory; exact-once
      ledger enforced via UNIQUE(job_id) and PRIMARY KEY(event_id); failure/
      chargeback/refund states enumerated.
- [x] Accepted pricing preserved verbatim; debit-once-on-succeeded;
      zero-debit on failure/download/re-download.
- [x] fal and OpenAI keys are server-only secret names; no real key values,
      no calls, no spend in this contract.
- [x] Analytics event contract preserves `referrer_host` and coarse UTM
      fields; forbids `page_path`, URL path or query, image, filename,
      precise IP, free text, and secret values. Coarse `page_group` and
      `route_class` are the only page-routing dimensions allowed.
- [x] Technical SEO repairs allowed and listed; `public_indexing=false`,
      `search_submission=false`, no SEO submission task. Fail-closed SEO
      hold: every HTML route emits `noindex,follow`; `sitemap.xml` is
      HTTP 200 with empty urlset; `robots.txt` and `llms.txt` remain
      HTTP 200 / crawlable; no GSC/Bing/IndexNow/sitemap-ping call,
      scheduled handler, or worker cron exists.
- [x] Legal/config placeholders listed as release blockers without
      blocking safe implementation.
- [x] Frontend/backend file ownership, implementation order, test
      commands, negative probes, and final QA tasks enumerated.
      Acceptance matrix carries 144 rows (143 preserved IDs + 1
      explicit mutation row `NP-14` for the new
      `np.session.missing_turnstile_siteverify_call` probe required by
      R1; documented as the only row-count change in this repair).
- [x] Explicit booleans for deploy/dns/payment_activation/provider_spend/
      analytics_activation/real_user_data/public_indexing/search_submission/
      external_publication all `false`.

---

## 13. Authority and supersession

- This contract is `PRODUCTION_PAID_DELTA_READY` until an independent Gate
  flips it to `PRODUCTION_PAID_DELTA_NEEDS_REPAIR` or
  `PRODUCTION_PAID_DELTA_BLOCKED_OWNER_INPUTS`.
- This contract does NOT modify PRD v7, Pricing proposal, Compliance
  contract, Copy freeze, API/Data contract, or any Owner decision.
- This contract does NOT authorize any deploy, DNS, payment activation,
  provider spend, analytics activation, real-user data, public indexing,
  search submission, or external publication.
- Any flip of a `false` boolean in §0 requires an Owner G3 dated
  decision and Compliance release freeze, and is out of scope for this
  contract.

### 13.1 Implementation unlock dependency

This contract **DOES NOT authorize implementation** on its own.
Implementation by 前端开发 (`suyy-front`) and 后端开发 (`suyy-back`)
unlocks **ONLY after BOTH** of the following are `DONE_ACCEPTED`:

1. This contract's independent review Gate
   (`docs/gates/stage-11b-production-paid-delta-independent-review-1.md`,
   accepted by 苏策 as the post-R1 review).
2. The compliance release-sync Gate
   (`docs/gates/stage-11b-compliance-release-sync.md` once accepted by
   苏盾), which currently sits at
   `COMPLIANCE_RELEASE_SYNC_NEEDS_REPAIR` per the parallel partial
   review. Until both Gates are `DONE_ACCEPTED`, no implementation
   worker may begin. The accepted compliance release-sync Gate is the
   binding authority on S-06 / S-07 / S-13 status, cookie/analytics
   consent mode, and any new processor; this contract defers to it
   rather than re-asserting those bindings.

The compliance release-sync Gate supersedes any stale §11 wording
remaining in earlier revisions of this contract; the current §11 wording
is the post-R1 canonical state.

PRODUCTION_PAID_DELTA_READY

[DONE]
