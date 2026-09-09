# Privacy Policy — Draft (Face Photo Restorer)

> Status: 苏盾 (Compliance) draft for Owner / legal review. NOT legal advice. Frozen in template form only — every field that requires a number, period, region, or product decision is marked `UNKNOWN_PENDING_OWNER` or `pending-OD-XX` until the owner confirms. Copy will not go live until a qualified lawyer signs off and the upstream BA1 / 04A gates are accepted.

## 0. Document control

- Effective date: `2026-08-25`
- Last updated: `2026-08-25`
- Owner of record: `pending-Owner-Operator-Entity`
- Authoritative upstream: `docs/prd/prd-owner-review.md` §7, §8, §9, §13
- Companion documents: our data inventory, our processor disclosures

## 1. Who we are

`RestorePhoto` (`restorephoto.org`) is operated by the Service operator. The Service is offered at `restorephoto.org`. The single public contact mailbox is `support@restorephoto.org` — it serves every category (support, privacy, legal, billing, deletion, takedown); no separate `privacy@` / `legal@` / `billing@` alias is published or accepted. Cloudflare Email Routing to `support@restorephoto.org` is operational. The form on `/contact` remains an additional active route. The Service is a face-first AI image restoration tool designed to repair blurry, faded, or damaged faces in old family photos while prioritizing identity preservation. The Service is not for forensic, immigration, ID, or legal use.

## 2. What we collect

We collect only what the Service needs to function. We do not collect anything that we cannot explain below. The our data inventory is the source of truth for engineering; this policy is the source of truth for user-facing disclosure.

### 2.1 Data you give us

|| Category | Examples | Why | Where stored |
||---|---|---|---|
|| Original uploaded image | JPG / JPEG / PNG / WEBP up to `20 MB` and `16,777,216` pixels (max side `8,192 px`) | Run the AI face restoration | Cloudflare R2 (private bucket, randomized UUIDv4 name; never original file name) |
|| Generated restoration result | PNG (benchmark-grade) / JPG (download) | You download and compare | Cloudflare R2 (private bucket) |
|| Optional account info (if you sign in with Google) | Verified email and Google provider subject; no Google access, refresh, or ID token is retained | Sign in, save history, refund | Cloudflare D1 + Google |
|| Support / deletion message (via `/contact`) | Name, email, message — **no image attachments** (see §5 / §14 + our documented safety controls §5) | Respond, delete, investigate | Cloudflare D1 (text-only) |
|| Deletion request | `deletion_request_id`, target jobs, one-time token hash | Trigger cascade delete | Cloudflare D1 |

### 2.2 Data we collect automatically

|| Category | Examples | Why | Where stored |
||---|---|---|---|
|| Pseudonymous analytics events | `page_path`, `referrer_host` (host only), UTM `source` / `medium` / `campaign` (no `utm_term` / `content`), `session_id` (randomized, not bound to account), `device_class`, `file_size_bucket`, `file_format`, `pixel_bucket`, `face_count_bucket`, `model_version`, `model_id` (e.g. `fal-ai/codeformer`), `fidelity`, `upscale_factor`, `intensity_tier`, `latency_bucket_ms`, `billable_mp_bucket`, `cost_usd_cents_bucket`, `credits_required_bucket`, `signed_url_ttl_seconds_bucket` | Funnel, cost, capacity, reliability | Analytics provider (see §6) — only non-linkable fields; `asset_id` / `order_id` / `deletion_request_id` / `client_upload_id` / `signed_url_id` / `payment_provider` are NOT included by design (see §3 of our cookie disclosures); moderation fields are NOT included by design (§11.1) |
|| Network / edge layer metadata (Cloudflare) | Precise IP is received by the network layer for HTTPS termination and edge DoS protection. We do not **persist** the precise IP, and we do not send IP (in any form) to analytics. Security logs use IPv4 `/24` truncation + IPv6 `salt + hash(/64)`. See §11.3 of our documented safety controls for the policy. | HTTPS termination / DoS protection | Cloudflare Logpush + security logs |

### 2.3 What we do NOT collect

- Original file name you uploaded
- Camera EXIF (stripped on upload)
- Raw facial coordinates, embeddings, or keypoints
- Specific moderation scores (only category name + boolean), and only in restricted audit records, never in analytics
- Precise IP address (the precise IP is received at the network layer for HTTPS termination and DoS protection, but we do not persist it; see §2.2)
- Any signed URL itself (only its randomized ID)
- The truncated IP is used only in restricted security logs, never in analytics
- Any content that allows us to reverse-identify a specific individual beyond the asset ID you already see

### 2.4 Network-layer reality (precision for users who ask)

The Service runs on Cloudflare edge. The network layer (Cloudflare) necessarily receives the precise IP for every HTTPS request that reaches our Workers. This is a network-layer fact, not a Service choice. Our commitments are:

1. The precise IP is **not persisted** in user-content systems. It exists only in transient edge connections and is rotated by Cloudflare's normal log rotation.
2. The precise IP is **never sent** to any analytics provider. The truncated form reaches restricted security logs only.
3. The precise IP is **never returned** to the user, partner, or third party through any signed URL, signed cookie, or analytics beacon.
4. For law-enforcement requests that target a precise IP, we honor them where legally valid, with verification, scope limitation, and user notice where lawful.

## 3. How we use it

We use the data above for the following purposes only:

1. Run the AI face restoration you requested and produce a result you can download.
2. Detect and block illegal or abusive content before the image reaches the AI model (see §7).
3. Operate the Service: rate-limiting, abuse prevention, debugging, and capacity planning.
4. Respond to your support, deletion, and refund requests.
5. Comply with lawful requests from law enforcement (see §8).
6. Produce aggregate, non-personal analytics about Service health.

We do NOT:

- Train an AI model ourselves using your uploaded or generated images.
- Sell your data.
- Show you advertising based on your image content.
- Use your image to identify any real-world person other than to attempt to preserve identity within the photo you uploaded.

Photos are sent to third-party services to process your request. Their data-use and retention terms apply; we cannot promise that every provider excludes all training use. Do not upload sensitive photos unless you accept this processing. Contact support if you need clarification before uploading.

## 4. AI disclosure (legal transparency)

The Service runs an AI face restoration model. AI restoration may add plausible details that were not in the original photo. We do not claim forensic, ID-verification, or 100% identity-preserving results. The model:

- Is intended for personal / family / memory-book use.
- May not be appropriate for legal, immigration, or identification purposes.
- Is configured to fail closed when it cannot safely process an image (see §7).

The default execution candidate is `fal-ai/codeformer` running on `fal.ai`. The Service accesses the model only through `fal.ai`'s hosted API endpoint under `fal.ai`'s first-party commercial-use model label (`Commercial use`) and the `fal.ai` Terms of Service §4(b) (API integration into a Customer Solution; access for End Users through that integration). The Service does NOT download, self-host, modify, or redistribute the `fal-ai/codeformer` source code, weights, or container images. The upstream `sczhou/CodeFormer` repository license remains "non-commercial use only; commercial use requires contacting contributors"; the Service's hosted-API integration does NOT substitute for the upstream LICENSE authority and does NOT grant rights to redistribute the upstream model, its weights, or its derivatives.

**What this means for users today (at runtime, when the Service is offered to users)**:

- The Service is accessed by users through `fal.ai`'s hosted API integration. The hosted-API access is commercially usable under the `fal.ai` first-party model label and Terms; the Service is NOT a self-hosted, modified, downloaded, or redistributed instance of the model.
- The Service does not advertise or demo specific model inference outside the user-facing product. Provider identification appears on this legal surface only to explain processing and its limitations.
- The upstream model's license terms continue to apply to the hosted service. The Service does not claim endorsement by any provider.
- The upstream model's license terms remain applicable, and the Service does not claim endorsement by any provider.
- See our documented safety controls §4.5 for the binding §4.5 hard-bans (no download / self-host / modify / redistribute / fine-tune of CodeFormer source code, weights, container images, or derivative binaries); see our documented safety controls §4.7 for the Owner override scoping (internal authoring pipeline only; stops at Owner G2).

## 5. Children and third-party subjects

- We do not knowingly process images that depict identifiable minors for any purpose other than restoring a family photo at the request of an adult who has lawful authority over the image.
- If your photo contains a third party (a person other than yourself), you confirm in the upload flow that you have the right to upload and process that image. We may treat that confirmation as your representation to us.
- Stored photos, including family photos containing children, follow the photo cleanup schedule in §6. This is not a guarantee of immediate deletion at all processing providers.

## 6. Retention

Stored original photos and results are scheduled for cleanup after a **24-hour retention window from upload**. The scheduled cleanup retries failures, so deletion can occur later; this is not a guarantee of deletion within exactly 24 hours. The photo cleanup does not automatically delete account, payment, support, or audit records. Provider-side retention follows each provider's terms and is not covered by our storage cleanup.

||| Data | Default retention | Source of truth |
|||---|---|---|
||| Original uploaded image | Scheduled cleanup after 24 hours from upload; earlier deletion available from the result | Photo cleanup |
||| Generated result | Shares the original upload's cleanup deadline; earlier deletion available from the result | Photo cleanup |
||| Moderation verdict (category + boolean) | Separate from photo cleanup; no fixed automatic deletion period is promised here | Restricted audit records |
||| Audit events (security, abuse, law-enforcement) | Separate from photo cleanup; contact support about applicable retention | Security and legal needs |
||| Account data | Retained to operate your account; contact support to request deletion and verify scope | Account requests |
||| Credit / payment records | Credit grants, debits, refunds, and payment records needed to operate the paid Service | §6.4 |
||| Pseudonymous analytics events | Separate from photo cleanup; see Cookies for the data collected | Analytics |
||| Deletion request body | Retained to handle the request; no automatic 24-hour deletion guarantee | Support requests |
||| Deletion request audit hash | Irreversible hash only (NOT the original image, NOT the request body) | §6.6 |
||| IP-truncated security log entry | IPv4 `/24` truncated; IPv6 `salt + hash(/64)`; see §11.3 of our documented safety controls | §2.4 |

**Payment status.** The live catalog is Small Pack ($4.99 one-time, 15 credits), Family Pack ($14.99 one-time, 75 credits), Starter Monthly ($7.99/month, 60 credits), and Standard Monthly ($14.99/month, 250 credits). Authenticated users can start live Stripe Checkout through the Service. Stripe confirms payment; checkout may still fail or be unavailable. This policy does not promise uninterrupted availability or a particular processing time.

Use Delete on the result to request removal of the stored original and output. Wait for the success message; a failed request may need retrying. Support requests require review and are not instant deletion commands. Deletion does not recall files already downloaded or guarantee removal from third-party systems or browser caches. Job status and records needed for security, billing, or legal obligations may remain. Analytics events are pseudonymous, not anonymous; photo identifiers must not be included in analytics.

## 7. Content moderation (fail-closed)

Before any image is sent to the AI restoration model, the Service routes it through `OpenAI omni-moderation-latest`. This is the image moderation endpoint documented by OpenAI; it is free of charge, separate from ChatGPT Plus, and accepts images up to 20 MB.

For images (no accompanying text), the image-supported categories are: `sexual`, `self-harm`, `self-harm/intent`, `self-harm/instructions`, `violence`, `violence/graphic`. Other OpenAI categories (`harassment`, `harassment/threatening`, `hate`, `hate/threatening`, `illicit`, `illicit/violent`, `sexual/minors`) are **text-only** and are NOT classified by the endpoint on the image input. The image-vs-text category table is in our documented safety controls §4.3 (with the official OpenAI source link).

If the moderation endpoint:

- Flags any image-supported category, **or**
- Is unavailable or times out, or
- Returns a version we cannot validate

then we DO NOT send the image to the restoration model. We DO NOT generate a result. We DO NOT charge you. We may keep the moderation call id, the category name, and the boolean result for audit (§6.3), but we do not retain the image itself in this case.

**Output re-check (post-inference) — fail-closed on missing signal**: After the inference returns, the Service runs a **second moderation pass via `OpenAI omni-moderation-latest` against the generated result** before any result URL is issued. OpenAI output moderation is the primary signal. A hit on any image-supported category blocks display and download.

**Coverage limits — what the OpenAI moderation endpoint does NOT do**:

- It does NOT provide complete identification of CSAM, illegal, or exploitative content. The image-supported endpoint excludes `sexual/minors` from image coverage (this category is supported in the text input path only); the same is true for `harassment*`, `hate*`, and `illicit*`.
- It does NOT claim to be a complete CSAM-detection, illegal-content-detection, or minor-protection system. We do NOT publish any "automatic CSAM detection" or "automatic CSAM deletion" claim. We supplement it with:
  - An abuse report / takedown channel at `/contact` (no image attachments).
  - Repeat-abuse rate limits by IP + short-lived unrecognizable abuse token (rotating, scoped to the deployment) + coarse behavior counters (per-endpoint counts per minute / per hour). Thresholds are in the Data Contract.
  - Limited internal human review for edge cases, performed in a restricted back-office; customer support never sees the image.
  - A documented process for law-enforcement requests (see §8).
  - A restricted-access apparent-CSAM branch for situations that may trigger US `18 U.S.C. §2258A` reporting or equivalent non-US frameworks; this branch is **separate** from the general moderation chain (see §8 + our documented safety controls §4.6). The §4.6 branch is `BLOCKED` from live operation until counsel-confirmed readiness per §4.6.11.

The `image-supported` vs `text-supported` category table is in our documented safety controls §4.3 (with the OpenAI source URL).

## 8. Law-enforcement and government requests

We will comply with legally valid requests from competent authorities, with appropriate verification, scope limitation, and notice to the user where lawful. We do not voluntarily disclose user content to government or third parties except as required by law or to prevent imminent harm.

**Apparent-CSAM handling (US default; non-US equivalents handled by counsel):** The image moderation endpoint cannot reliably identify apparent CSAM at the image layer (see §7 + our documented safety controls §4.3 + §4.6). Where the operator obtains actual knowledge of apparent CSAM, US `18 U.S.C. §2258A` applies; §2258A itself authorizes NCMEC CyberTipline reporting and includes preservation provisions (including `§2258A(h)` 90-day authority where applicable). **`18 U.S.C. §2258B` is a liability safe-harbor, not the preservation obligation source**; this page does NOT rely on §2258B as a preservation authority. The contract does NOT separately invoke `42 U.S.C. §13032` as a dependency. The operator does NOT promise any specific automation outcome for CSAM; apparent CSAM is handled in a restricted-access preservation queue separate from the general moderation chain, audit-logged, time-boxed per counsel-confirmed §2258A scope (which may use `§2258A(h)` 90-day authority), with reporting handled by the Owner-named and Owner-authorized compliance / legal-safety lead following a counsel-confirmed applicability, scope, and process (counsel still confirms the §2258A trigger, scope, and timing; the submission itself is performed by the Owner-authorized compliance / legal-safety lead, NOT by ordinary Support / engineering / first-line human review, who are forbidden from submitting or accessing apparent-CSAM material). The user-facing experience for an apparent-CSAM job is a generic "the Service cannot process this request" — the user is not told that they are under a CSAM evaluation. Full branch contract is in our documented safety controls §4.6; this paragraph is a summary, not a substitute for §4.6.

We publish an annual transparency report when the volume of requests makes it useful.

## 9. Your rights

Depending on your jurisdiction you may have rights to access, correct, delete, port, or restrict the processing of your data. We honor these where they apply. The Service supports the following regardless of jurisdiction:

- **Access**: contact support to request access to your information.
- **Delete**: use Delete on a result for its stored photo and output, or `/contact` for account and other deletion requests. Support requests are reviewed rather than executed immediately.
- **Portability**: contact support to discuss an export request; there is no self-service export control.
- **Withdraw consent**: if any processing is based on consent, you can withdraw it; withdrawal does not affect prior lawful processing.
- **Complain**: you can complain to your local data protection authority.

We may need to verify your identity before acting on a request to prevent unauthorized access to your data.

## 10. Security

- Image storage buckets are private; access is via short-lived signed URLs (default TTL ≤ 15 minutes).
- API keys live in server-side secrets only; no API key is ever sent to a browser.
- Server-side upload validation checks file magic bytes, MIME, file size, and pixel dimensions.
- Rate limits apply to upload, generation, download, and delete endpoints.
- Logs do not contain signed URLs, image content, or precise user identifiers.

No system is 100% secure. If we discover a breach affecting your data, we will notify you and the relevant authorities where required by law.

## 11. International transfers

Cloudflare, R2, D1, `fal.ai`, and OpenAI process in their own regions. If you are in the EEA / UK / Switzerland, the standard contractual clauses or equivalent safeguards that apply to each provider are listed in our processor disclosures.

## 12. Children in photos (separate from child user)

If you upload a photo containing a child, we apply additional safeguards:

- The image goes through the standard moderation pipeline.
- Stored photos follow the cleanup schedule and exceptions described in §6.
- We do not use any such image for training, marketing, or any other purpose beyond the restoration you requested.

## 13. Changes to this policy

We will post a change log on this page and, for material changes, notify signed-in users by email. The effective date above reflects the current version.

## 14. Contact

- General support, privacy, legal, billing, deletion, takedown: `support@restorephoto.org` — the single public contact mailbox for every category. Cloudflare Email Routing to this mailbox is **operational and smoke-verified** (inbound-delivery smoke performed by Owner on 2026-09-02; Cloudflare MX/DKIM records resolve). The form on `/contact` remains an additional active route. No operator Gmail is published.

## Appendix A — Data inventory (one-line per row)

See our data inventory for the full structured inventory. This policy is the human-readable mirror of that inventory. If the two ever conflict, the inventory is the source of truth for engineering; this policy is the source of truth for user-facing disclosure.

## Appendix B — Third-party processor map

See our processor disclosures. This policy summarizes the matrix; the matrix is the source of truth for engineering; this policy is the source of truth for user-facing disclosure.

---
