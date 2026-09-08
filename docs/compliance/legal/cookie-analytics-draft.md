# Cookie & Analytics Disclosure — Draft (Face Photo Restorer)

> Status: 苏盾 (Compliance) draft for Owner / legal review. NOT legal advice. Frozen in template form only — every field that requires a number, region, provider, or product decision is marked `UNKNOWN_PENDING_OWNER` until the owner confirms. Copy will not go live until the analytics provider is selected and the upstream Compliance Gate is accepted. Authoritative upstream: `docs/prd/prd-owner-review.md` §8, §9.2; `data-flow-inventory.csv` (DF-14, DF-15); `third-party-service-matrix.csv` (S-10, S-16).

## 0. Document control

- Effective date: `2026-08-25`
- Last updated: `2026-08-25`
- Owner of record: `pending-Owner-Operator-Entity`
- Companion documents: `privacy-draft.md`, `terms-draft.md`

## 1. What this page is

This page is the human-readable disclosure of the cookies, local storage, sessions, and analytics pixels the Service uses. It mirrors the structured inventory in `data-flow-inventory.csv` (DF-14, DF-15) and `third-party-service-matrix.csv` (S-10). If the two ever conflict, the inventories are the source of truth for engineering; this page is the source of truth for user-facing disclosure.

The Service is built to be **cookie-light by default**. We do NOT use advertising cookies. We do NOT use cross-site tracking cookies. We do NOT send image content to any analytics provider. Analytics events DO NOT contain any `moderation_*` field (`moderation_endpoint` / `moderation_latency_ms` / `moderation_categories_flagged` in any form). This is enforced in two places: the client-side analytics helper strips moderation fields before they leave the browser, and the Worker post-stripper discards any moderation field that somehow slips through (and writes the violation into the audit log).

Today the analytics integration is **not live**. The selected provider (Plausible / Umami / Cloudflare Web Analytics / GA4 — `pending-Owner`) is wired in code only when the Service is in Test Mode and is not authorized to send traffic from end users; no analytics script is loaded from user-facing pages until Owner dated signoff and Compliance release freeze are recorded. The descriptions below describe what WILL run once the provider is selected and consent flows are honored; they do NOT describe an active production telemetry stream.

### 1.1 Terminology — `pseudonymous`, not `anonymous`

Analytics events sent to the third-party analytics provider are **pseudonymous**, not anonymous. They contain a randomized `session_id` (and nothing else that can re-link to your account, to a specific asset, or to a specific upload). The `session_id` is rotated and is NOT bound to your account unless you sign in. We do NOT forward `asset_id`, `order_id`, `deletion_request_id`, `signed_url_id`, or any payment-provider identifier to the analytics provider. The `client_upload_id` cookie / localStorage value used for resumable-upload UX is a STRICTLY NECESSARY local identifier; it is NEVER sent to the analytics provider — see the `client_upload_id` row in the table below and §3 for the complete allow / deny list.

## 2. Cookies and local storage we set

We categorize each item strictly necessary (no consent required in most jurisdictions), functional (consent usually required), or analytics (consent always required, except in jurisdictions that explicitly exempt privacy-friendly analytics).

| Name | Type | Set by | Purpose | Lifespan | Consent category |
|---|---|---|---|---|---|
| `cf_clearance` | First-party, HTTP-only | Cloudflare | Bot protection (turnstile / managed challenge) | Session (auto-renewed) | Strictly necessary |
| `__cf_bm` | First-party, HTTP-only | Cloudflare | Bot management (legacy) | 30 min | Strictly necessary |
| Session cookie (auth provider) | First-party, HTTP-only, Secure, SameSite=Lax | Auth provider (TBD, `pending-Owner`) | Keep you signed in | Session (default) / 30d (remember-me) | Strictly necessary (for sign-in) |
| `analytics_consent` | First-party | Self-hosted (1st-party cookie) | Remember your analytics opt-in or opt-out | 365 days | Functional (your choice) |
| Analytics provider cookie (e.g. `_ga`, `_ga_*` for GA4) | First-party (or self-hosted Plausible / Umami) | Analytics provider (TBD) | Pseudonymous usage analytics (see §1.1) | Provider default (e.g. 13mo for `_ga`; 30 days for Plausible self-hosted; n/a for server-side) | Analytics (consent required) |
| `client_upload_id` | localStorage | Self | Resumable upload state, not personal | Session (cleared on tab close) | Strictly necessary (UX) — **NOT forwarded to analytics** |

We do not set third-party advertising cookies (e.g. Facebook Pixel, Google Ads, TikTok Pixel, AppLovin). If a future feature requires them, we update this page and obtain consent.

## 3. Analytics — what we collect and what we do NOT collect

The default analytics provider candidate is `{Analytics-Provider-pending-Owner}`. Possible candidates are Plausible (self-hostable, cookieless), Umami (self-hostable, cookieless), Google Analytics 4, or Cloudflare Web Analytics (cookieless, first-party). Owner must choose before we go live. The choice must satisfy:

- The provider does NOT receive image content, image URLs, signed URLs, original file names, EXIF, moderation scores, or facial embeddings.
- The provider's script is loaded only after consent is obtained (where consent is required).
- The provider's data processing region matches the disclosure in `third-party-service-matrix.csv` row S-10.
- The page CSP allows the necessary `script-src` and `connect-src` and no others.
- Production verification proves only the documented scripts fire and only the documented endpoints receive data. Loader / collect / measurement ID are recorded; full collect URLs and client IDs are NOT recorded as evidence.

### 3.1 What we collect (the allowed list)

The allowed list is **pseudonymous session-level aggregates**: events are NOT anonymous; the randomized rotating `session_id` allows the analytics provider to correlate within a session. Specifically, `asset_id`, `order_id`, `deletion_request_id`, `client_upload_id`, and any other identifier that can re-link the analytics event back to a specific user record, payment record, or asset record are **FORBIDDEN** in analytics events. They are stored in their authoritative systems (D1 / audit / payment provider) and are NOT forwarded to the analytics provider. The only per-event identifiers the analytics provider sees are the randomized rotating `session_id` (not bound to account) and the aggregate page / bucket fields below.

`referrer_host` is **retained** as a coarse privacy-safe signal: the host (e.g. `google.com`, `t.co`, `(direct)`) is captured, NOT the full referrer URL, query, or path. The referrer host is a normal analytics field, not a sensitive identifier, and is part of the allowed list below. The Service does not disable or empty the referrer host.

- `page_path` (the page route; not the query string)
- `referrer_host` (the host only; not the path, query, or credentials)
- UTM `source` / `medium` / `campaign` only (NOT `utm_term` / `utm_content`)
- `session_id` (randomized; not bound to your account unless you sign in)
- `device_class` (mobile / desktop / tablet)
- `file_size_bucket` (e.g. `0-1MB`, `1-5MB`)
- `file_format` (e.g. `jpg`, `png`)
- `pixel_bucket` (e.g. `0-512px`, `512-1024px`)
- `face_count_bucket` (e.g. `0`, `1`, `2-3`, `4+`) — bucket only, never raw `face_count`
- `model_version`, `model_id` (e.g. `fal-ai/codeformer`)
- `fidelity`, `upscale_factor`, `intensity_tier`
- `latency_bucket_ms` (e.g. `0-2s`, `2-10s`, `10-30s`, `30s+`) — bucket only, never raw `latency_ms`
- `billable_mp_bucket`, `cost_usd_cents_bucket`
- `credits_required_bucket`
- `signed_url_ttl_seconds_bucket` (bucket only)

### 3.1a Why these fields are forbidden

Each field below is forbidden in analytics events. The rationale for each ban is recorded inline so engineering can read it without having to consult an external document.

||| Field | Why forbidden |
|| `asset_id` | Re-links the event to a specific user asset; the analytics provider should not be able to enumerate assets. |
|| `order_id` | Re-links to a payment record; the analytics provider should not see payment metadata. |
|| `deletion_request_id` | Re-links to a specific deletion request and audit entry; should not leave the audit system. |
|| `client_upload_id` (in analytics) | Per-upload identifier can be tied to other identifiers and back to the same browser session. The randomized value still exists in `client_upload_id` localStorage for resumable-upload UX, but the analytics provider MUST NOT receive it. |
|| `signed_url_id` | Even an opaque signed-URL id is re-linkable to a specific R2 object the user requested. Bucket-level TTL is sufficient for analytics. |
|| `payment_provider` | Re-links to the payment record; the analytics provider does not need to know which processor handled the charge. |
|| `face_count` (raw) | Re-linkable in combination with other low-cardinality fields; only the bucket reaches analytics. |
|| `latency_ms` (raw) | Tight distributions can fingerprint devices; only the bucket reaches analytics. |

### 3.2 What we never collect (the forbidden list)

- **Any `moderation_*` field**: `moderation_endpoint`, `moderation_latency_ms`, `moderation_categories_flagged` (in any form — name, boolean, hash, count, "did it flag" flag). These live in `DF-10` audit metadata only.
- The image, the image URL, the image base64, the image thumbnail
- The image dimensions at single-pixel precision
- The original file name you uploaded
- The camera EXIF
- The face coordinates, embeddings, or keypoints
- The moderation score (only category + boolean, and only in audit)
- The signed URL itself (only its randomized ID)
- The precise IP address (the precise IP is received at the network layer for HTTPS termination and DoS protection; we do not persist the precise IP and we do not send IP — in any form — to analytics. Security logs use IPv4 `/24` truncation + IPv6 `salt + hash(/64)`.)
- The auth token or session secret
- Any fingerprint that can reverse-identify a specific individual

## 4. Where we process analytics

Plausible, Umami, and Cloudflare Web Analytics can be self-hosted. Google Analytics 4 processes in Google's regions per their ToS. The Service will not load GA4 in a region that requires affirmative consent unless consent has been obtained.

## 5. Consent and your choices

### 5.1 If you are in the EEA, UK, or Switzerland

Analytics is OFF by default. A consent banner appears on your first visit. You can:

- Accept all (analytics ON).
- Reject all (analytics OFF, strictly necessary cookies only).
- Customize (toggle analytics separately from strictly necessary).

You can change your choice at any time via "Cookie preferences" in the footer. The Service records your choice in `analytics_consent` for 365 days. If we do not have a recorded consent, analytics is OFF.

We use **Consent Mode v2 + per-region measurement ID opt-out**. For EEA / UK / CH, our analytics implementation respects the consent banner and the Global Privacy Control signal; if no consent is recorded for the region, we do not load the analytics script at all (CSP and DNS verification enforce this).

### 5.2 If you are in California (CCPA / CPRA)

The Service does NOT sell or share personal information for cross-context behavioral advertising. The analytics we collect is **pseudonymous** (see §1.1) and aggregate; we do not forward `asset_id`, `order_id`, `deletion_request_id`, `client_upload_id`, `signed_url_id`, or any payment-provider identifier to the analytics provider. We respond to Do-Not-Sell / Do-Not-Share requests within 45 days via `/contact`.

### 5.3 If you are elsewhere

The strictest applicable rule applies.

## 6. Content Security Policy (CSP)

The page CSP will be set so that the analytics script can load only from the documented provider origin and the `connect-src` allows only the documented collect / measurement endpoint. The exact CSP is in the engineering deployment once the analytics provider is selected; today (Test Mode / no live analytics) the page CSP does NOT include any analytics provider origin and no analytics script is loaded. This page is the human-readable disclosure of the contract, not the live runtime state.

## 7. Third-party cookies set by us

| Provider | Cookies | Purpose | Lifespan | Consent |
|---|---|---|---|---|
| Cloudflare | `cf_clearance`, `__cf_bm` | Bot protection | Session / 30 min | Strictly necessary |
| Auth provider (TBD) | `__session` or equivalent | Sign-in | Session / 30d | Strictly necessary (for sign-in) |
| Analytics provider (TBD) | Provider-specific | Pseudonymous usage analytics (see §1.1) | Provider default | Analytics (consent required) |

## 8. Do Not Track / Global Privacy Control

If your browser sends `Sec-GPC: 1` (Global Privacy Control), the Service treats it as a rejection of analytics, regardless of jurisdiction.

## 9. Changes

We will post the change log on this page. For material changes that affect the analytics provider, the consent flow, or the categories of data collected, we notify signed-in users by email and re-prompt for consent where required.

## 10. Contact

- Cookie, analytics, privacy, legal, billing, and every other question: `support@restorephoto.org` — the single public contact mailbox. Cloudflare Email Routing to this mailbox is **operational and smoke-verified** (inbound-delivery smoke performed by Owner on 2026-09-02; Cloudflare MX/DKIM records resolve). The form on `/contact` remains an additional active route. No operator Gmail is published.
- Data subject requests: see `privacy-draft.md` §9

---

**[DRAFT — REQUIRES ANALYTICS PROVIDER + OWNER + LAWYER REVIEW BEFORE GO-LIVE]**
