# Privacy Policy — Draft (Face Photo Restorer)

> Status: 苏盾 (Compliance) draft for Owner / legal review. NOT legal advice. Frozen in template form only — every field that requires a number, period, region, or product decision is marked `UNKNOWN_PENDING_OWNER` or `pending-OD-XX` until the owner confirms. Copy will not go live until a qualified lawyer signs off and the upstream BA1 / 04A gates are accepted.

## 0. Document control

- Effective date: `pending-Owner-Release-Gate`
- Last updated: `2026-08-18`
- Owner of record: `pending-Owner-Operator-Entity`
- Authoritative upstream: `docs/prd/prd-owner-review.md` §7, §8, §9, §13
- Companion documents: `data-flow-inventory.csv`, `third-party-service-matrix.csv`

## 1. Who we are

{Brand} (`restorephoto.org`) is operated by `{Operator-Legal-Name}` (`pending-Owner-Operator-Entity`), a `{Jurisdiction}` entity that provides the Face Photo Restorer service (the "Service"). The Service is offered at `restorephoto.org` (the production domain); intended support / privacy / legal / billing mailboxes use this domain (e.g. `support@restorephoto.org`, `privacy@restorephoto.org`, `legal@restorephoto.org`, `billing@restorephoto.org`). These mailboxes are placeholders until Owner wires each address and verifies inbound delivery with a smoke test; until that smoke test passes, no mailbox is described as operational. The Service is a face-first AI image restoration tool designed to repair blurry, faded, or damaged faces in old family photos while prioritizing identity preservation. The Service is not for forensic, immigration, ID, or legal use.

## 2. What we collect

We collect only what the Service needs to function. We do not collect anything that we cannot explain below. The `data-flow-inventory.csv` is the source of truth for engineering; this policy is the source of truth for user-facing disclosure.

### 2.1 Data you give us

|| Category | Examples | Why | Where stored |
||---|---|---|---|
|| Original uploaded image | JPG / JPEG / PNG / WEBP up to `{max-mb-pending-Owner}` MB and `{max-pixel-pending-Owner}` pixels | Run the AI face restoration | Cloudflare R2 (private bucket, randomized UUIDv4 name; never original file name) |
|| Generated restoration result | PNG (benchmark-grade) / JPG (download) | You download and compare | Cloudflare R2 (private bucket) |
|| Optional account info (if you sign up) | Email, password hash, OIDC token | Sign in, save history, refund | Cloudflare D1 + auth provider |
|| Support / deletion message (via `/contact`) | Name, email, message — **no image attachments** (see §5 / §14 + `compliance-contract.md` §5) | Respond, delete, investigate | Cloudflare D1 (text-only) |
|| Deletion request | `deletion_request_id`, target jobs, one-time token hash | Trigger cascade delete | Cloudflare D1 |

### 2.2 Data we collect automatically

|| Category | Examples | Why | Where stored |
||---|---|---|---|
|| Pseudonymous analytics events | `page_path`, `referrer_host` (host only), UTM `source` / `medium` / `campaign` (no `utm_term` / `content`), `session_id` (randomized, not bound to account), `device_class`, `file_size_bucket`, `file_format`, `pixel_bucket`, `face_count_bucket`, `model_version`, `model_id` (e.g. `fal-ai/codeformer`), `fidelity`, `upscale_factor`, `intensity_tier`, `latency_bucket_ms`, `billable_mp_bucket`, `cost_usd_cents_bucket`, `credits_required_bucket`, `signed_url_ttl_seconds_bucket` | Funnel, cost, capacity, reliability | Analytics provider (see §6) — only non-linkable fields; `asset_id` / `order_id` / `deletion_request_id` / `client_upload_id` / `signed_url_id` / `payment_provider` are NOT included by design (see §3 of `cookie-analytics-draft.md`); moderation fields are NOT included by design (§11.1) |
|| Network / edge layer metadata (Cloudflare) | Precise IP is received by the network layer for HTTPS termination and edge DoS protection. We do not **persist** the precise IP, and we do not send IP (in any form) to analytics. Security logs use IPv4 `/24` truncation + IPv6 `salt + hash(/64)`. See §11.3 of `compliance-contract.md` for the policy. | HTTPS termination / DoS protection | Cloudflare Logpush + DF-09 (truncated) + DF-10 (audit hash) |

### 2.3 What we do NOT collect

- Original file name you uploaded
- Camera EXIF (stripped on upload)
- Raw facial coordinates, embeddings, or keypoints
- Specific moderation scores (only category name + boolean), and only in audit (`DF-10`), never in analytics
- Precise IP address (the precise IP is received at the network layer for HTTPS termination and DoS protection, but we do not persist it; see §2.2)
- Any signed URL itself (only its randomized ID)
- The truncated IP — that goes to `DF-09` security log only, never to analytics
- Any content that allows us to reverse-identify a specific individual beyond the asset ID you already see

### 2.4 Network-layer reality (precision for users who ask)

The Service runs on Cloudflare edge. The network layer (Cloudflare) necessarily receives the precise IP for every HTTPS request that reaches our Workers. This is a network-layer fact, not a Service choice. Our commitments are:

1. The precise IP is **not persisted** in any user-content tier (`DF-01..DF-08`, `DF-14..DF-16`). It exists only in transient edge connections and is rotated by Cloudflare's normal log rotation.
2. The precise IP is **never sent** to any analytics provider. The truncated form (`/24` for IPv4; `salt + hash(/64)` for IPv6) reaches `DF-09` security log only.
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

- Use your uploaded or generated images to train our or any third party's AI model.
- Sell your data.
- Show you advertising based on your image content.
- Use your image to identify any real-world person other than to attempt to preserve identity within the photo you uploaded.

## 4. AI disclosure (legal transparency)

The Service runs an AI face restoration model. AI restoration may add plausible details that were not in the original photo. We do not claim forensic, ID-verification, or 100% identity-preserving results. The model:

- Is intended for personal / family / memory-book use.
- May not be appropriate for legal, immigration, or identification purposes.
- Is configured to fail closed when it cannot safely process an image (see §7).

The default execution candidate is `fal-ai/codeformer` running on `fal.ai`. The Service accesses the model only through `fal.ai`'s hosted API endpoint under `fal.ai`'s first-party commercial-use model label (`Commercial use`) and the `fal.ai` Terms of Service §4(b) (API integration into a Customer Solution; access for End Users through that integration). The Service does NOT download, self-host, modify, or redistribute the `fal-ai/codeformer` source code, weights, or container images. The upstream `sczhou/CodeFormer` repository license remains "non-commercial use only; commercial use requires contacting contributors"; the Service's hosted-API integration does NOT substitute for the upstream LICENSE authority and does NOT grant rights to redistribute the upstream model, its weights, or its derivatives.

**What this means for users today (at runtime, when the Service is offered to users)**:

- The Service is accessed by users through `fal.ai`'s hosted API integration. The hosted-API access is commercially usable under the `fal.ai` first-party model label and Terms; the Service is NOT a self-hosted, modified, downloaded, or redistributed instance of the model.
- The Service does NOT advertise, index, or demo CodeFormer inference on any public landing page outside the bound marketing surface. CodeFormer / `sczhou` / S-Lab are not named in user-facing marketing copy; provider identification appears only in the legal surface (this page, `/terms` §4 + §8.4, `/refund` §5) and is paired with the binding limitations in `claims-and-forbidden-language.md` §2.1.
- The Service MUST NOT download, self-host, modify, or redistribute CodeFormer source code or weights. Any future feature that would require self-hosting (e.g. on-prem deployment, source distribution, weights redistribution, model fine-tuning or retraining) requires a separate written grant from `sczhou` / S-Lab (the upstream LICENSE authority) before implementation. The `S-06` / `S-16` provenance in `third-party-service-matrix.csv` records `owner_override_not_licensed=true` for the upstream LICENSE authority; this marker is preserved verbatim and is NOT a representation that the override is a license grant.
- The upstream LICENSE fact and `S-16` `LICENSE_AUTHORITY_LEDGER` status remain on the public record; the matrix row preserves the upstream `sczhou/CodeFormer` LICENSE as the binding upstream text.
- See `compliance-contract.md` §4.5 for the binding §4.5 hard-bans (no download / self-host / modify / redistribute / fine-tune of CodeFormer source code, weights, container images, or derivative binaries); see `compliance-contract.md` §4.7 for the Owner override scoping (internal authoring pipeline only; stops at Owner G2).

## 5. Children and third-party subjects

- The Service is not directed to children under `{min-age-pending-Owner-and-Legal}`.
- We do not knowingly process images that depict identifiable minors for any purpose other than restoring a family photo at the request of an adult who has lawful authority over the image.
- If your photo contains a third party (a person other than yourself), you confirm in the upload flow that you have the right to upload and process that image. We may treat that confirmation as your representation to us.
- We may apply a shorter retention window to images that depict identifiable minors; details are in §6.

## 6. Retention

Retention defaults are **PROPOSED** recommendations from 苏盾. None of these numbers is committed until Owner + (where required) tax counsel / lawyer sign off. Each row has a status of `FACT / PROPOSED / UNKNOWN_PENDING_OWNER` in `data-flow-inventory.csv`. The published legal commitment cannot exceed what `pending-OD-06` / `pending-OD-07` decisions and the third-party matrix evidence tier permit.

|| Data | Default retention | Status | Source of truth |
||---|---|---|---|
|| Original uploaded image | `{retention-upload-pending-OD-06}` PROPOSED after job success, or after explicit deletion request | PROPOSED | §6.1, §6.2 |
|| Generated result | Same cascade as original image | PROPOSED | §6.1 |
|| Moderation verdict (category + boolean) | `{retention-moderation-pending-OD-07}` PROPOSED | PROPOSED | §6.3 |
|| Audit events (security, abuse, law-enforcement) | `{retention-audit-pending-OD-07}` PROPOSED | PROPOSED | §6.3 |
|| Account data | Until you delete your account + `{retention-account-pending-OD-06}` PROPOSED | PROPOSED | §6.4 |
|| Credit / payment records | `{retention-payment-pending-OD-07}` PROPOSED; tax-relevant retention is set only after苏账 supplies a jurisdictional statute citation, otherwise remains `UNKNOWN_PENDING_OWNER`. Any specific number (e.g. 7y in a named jurisdiction) is NEVER published as a default without that citation | PROPOSED → only `FACT` after tax memo | §6.4 |
|| Pseudonymous analytics events | `{retention-analytics-pending-Owner}` PROPOSED; specific default numbers (e.g. 90d or 14mo) are NOT published until the analytics provider is selected and its data-retention policy is on file | PROPOSED | §6.5 |
|| Deletion request body | `{retention-deletion-body-pending-OD-07}` PROPOSED | PROPOSED | §6.6 |
| Deletion request audit hash | `{retention-deletion-audit-hash-pending-OD-07}` PROPOSED; the irreversible hash only is retained (NOT the original image, NOT the request body); the retention window is `PROPOSED_PENDING_OWNER` and is NOT permanently committed | PROPOSED | §6.6 |
|| IP-truncated security log entry | IPv4 `/24` truncated; IPv6 `salt + hash(/64)`; see §11.3 of `compliance-contract.md` | FACT (policy) / PROPOSED (window) | §2.4 |

**Paid-path status.** Today the paid path is **not live**. Stripe is the selected payment provider and the integration is wired in Test Mode (`test mode`); the live Stripe API key is NOT activated and `paymentEnabled` is `false`. Until Owner dated signoff, Compliance release freeze, and BA1 real billing calibration are all recorded, the Service is offered to users without checkout, billing, recurring charges, account creation, or paid downloads. We do NOT claim that checkout, recurring billing, or paid downloads are available today. The legal drafts in `terms-draft.md` and `refund-draft.md` describe the binding charge semantics that will apply once the paid path is live; the live activation is gated by a separate Owner Gate and is not authorized by this privacy policy or by the §11 compliance contract.

When you ask us to delete an asset, we run a cascade: original image + generated result + thumbnail + cache + database reference. The analytics layer holds only pseudonymous session-level aggregates (per §7 of `compliance-contract.md` and `cookie-analytics-draft.md` §3.1); events are NOT anonymous — a randomized rotating `session_id` allows within-session correlation, but linkable IDs remain FORBIDDEN at the analytics layer. The deletion cascade does NOT need to chase an `analytics asset reference` because linkable IDs are forbidden at the analytics layer. We may keep an irreversible hash of the deletion request for audit; the retention window of that hash is `PROPOSED_PENDING_OWNER` (`pending-OD-07`) and is NOT permanently committed. We do not retain the deleted content for any purpose, including training.

## 7. Content moderation (fail-closed)

Before any image is sent to the AI restoration model, the Service routes it through `OpenAI omni-moderation-latest`. This is the image moderation endpoint documented by OpenAI; it is free of charge, separate from ChatGPT Plus, and accepts images up to 20 MB.

For images (no accompanying text), the image-supported categories are: `sexual`, `self-harm`, `self-harm/intent`, `self-harm/instructions`, `violence`, `violence/graphic`. Other OpenAI categories (`harassment`, `harassment/threatening`, `hate`, `hate/threatening`, `illicit`, `illicit/violent`, `sexual/minors`) are **text-only** and are NOT classified by the endpoint on the image input. The image-vs-text category table is in `compliance-contract.md` §4.3 (with the official OpenAI source link).

If the moderation endpoint:

- Flags any image-supported category, **or**
- Is unavailable or times out, or
- Returns a version we cannot validate

then we DO NOT send the image to the restoration model. We DO NOT generate a result. We DO NOT charge you. We may keep the moderation call id, the category name, and the boolean result for audit (§6.3), but we do not retain the image itself in this case.

**Output re-check (post-inference) — fail-closed on missing signal**: After the inference returns, the Service runs a **second moderation pass via `OpenAI omni-moderation-latest` against the generated result** before any result URL is issued. This is the same `S-07` endpoint called a second time on the output side; it is FREE of charge (OpenAI-published FACT, re-verify per release). A hit on any image-supported category (`sexual`, `self-harm`, `self-harm/intent`, `self-harm/instructions`, `violence`, `violence/graphic`) → `blocked_at_output`: the result is NOT displayed, NOT downloaded, NOT shared, NO signed URL is issued, NO thumbnail bytes returned to the user, and any charge already captured auto-reverses per `refund-draft.md` §3. **If the OpenAI output moderation call is unavailable, times out, returns an unvalidated model version, or returns a malformed body, the job is also `blocked_at_output`** — an absent output signal is a hard block, not a logged note. The `S-08` `fal-ai/imageutils/nsfw` endpoint, when enabled, runs as a SECOND supplementary signal; a hit on `S-08` triggers the same `blocked_at_output` action. `S-08` is optional and is NOT a substitute for the OpenAI output call. There is **no `low_confidence` downgrade path**; the result either passes the OpenAI output moderation + the safe-hat sentence or it is not shown.

**Coverage limits — what the OpenAI moderation endpoint does NOT do**:

- It does NOT provide complete identification of CSAM, illegal, or exploitative content. The image-supported endpoint excludes `sexual/minors` from image coverage (this category is supported in the text input path only); the same is true for `harassment*`, `hate*`, and `illicit*`.
- It does NOT claim to be a complete CSAM-detection, illegal-content-detection, or minor-protection system. We do NOT publish any "automatic CSAM detection" or "automatic CSAM deletion" claim. We supplement it with:
  - An abuse report / takedown channel at `/contact` (no image attachments).
  - Repeat-abuse rate limits by IP + short-lived unrecognizable abuse token (rotating, scoped to the deployment) + coarse behavior counters (per-endpoint counts per minute / per hour). Thresholds are in the Data Contract.
  - Limited internal human review for edge cases, performed in a restricted back-office; customer support never sees the image (DF-17).
  - A documented process for law-enforcement requests (see §8).
  - A restricted-access apparent-CSAM branch for situations that may trigger US `18 U.S.C. §2258A` reporting or equivalent non-US frameworks; this branch is **separate** from the general moderation chain (see §8 + `compliance-contract.md` §4.6). The §4.6 branch is `BLOCKED` from live operation until counsel-confirmed readiness per §4.6.11.

The `image-supported` vs `text-supported` category table is in `compliance-contract.md` §4.3 (with the OpenAI source URL).

## 8. Law-enforcement and government requests

We will comply with legally valid requests from competent authorities, with appropriate verification, scope limitation, and notice to the user where lawful. We do not voluntarily disclose user content to government or third parties except as required by law or to prevent imminent harm.

**Apparent-CSAM handling (US default; non-US equivalents handled by counsel):** The image moderation endpoint cannot reliably identify apparent CSAM at the image layer (see §7 + `compliance-contract.md` §4.3 + §4.6). Where the operator obtains actual knowledge of apparent CSAM, US `18 U.S.C. §2258A` applies; §2258A itself authorizes NCMEC CyberTipline reporting and includes preservation provisions (including `§2258A(h)` 90-day authority where applicable). **`18 U.S.C. §2258B` is a liability safe-harbor, not the preservation obligation source**; this page does NOT rely on §2258B as a preservation authority. The contract does NOT separately invoke `42 U.S.C. §13032` as a dependency. The operator does NOT promise any specific automation outcome for CSAM; apparent CSAM is handled in a restricted-access preservation queue separate from the general moderation chain, audit-logged, time-boxed per counsel-confirmed §2258A scope (which may use `§2258A(h)` 90-day authority), with reporting handled by the Owner-named and Owner-authorized compliance / legal-safety lead following a counsel-confirmed applicability, scope, and process (counsel still confirms the §2258A trigger, scope, and timing; the submission itself is performed by the Owner-authorized compliance / legal-safety lead, NOT by ordinary Support / engineering / first-line human review, who are forbidden from submitting or accessing apparent-CSAM material). The user-facing experience for an apparent-CSAM job is a generic "the Service cannot process this request" — the user is not told that they are under a CSAM evaluation. Full branch contract is in `compliance-contract.md` §4.6; this paragraph is a summary, not a substitute for §4.6.

We publish an annual transparency report if and when the volume of requests makes it useful; this is `pending-Owner`.

## 9. Your rights

Depending on your jurisdiction you may have rights to access, correct, delete, port, or restrict the processing of your data. We honor these where they apply. The Service supports the following regardless of jurisdiction:

- **Access**: the in-app history page (if you signed up) shows your jobs and asset ids.
- **Delete**: `/contact` opens a deletion request; signed-in users can request deletion from their account.
- **Portability**: if you signed up, you can request a JSON export of your job metadata.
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

`pending-Owner-Data-Residency-Decision`. The default Cloudflare, R2, and D1 regions are global. `fal.ai` and OpenAI process in their own regions. If you are in the EEA / UK / Switzerland, the standard contractual clauses or equivalent safeguards that apply to each provider are listed in `third-party-service-matrix.csv`.

## 12. Children in photos (separate from child user)

If you upload a photo containing a child (someone under `{min-age-pending-Owner-and-Legal}`), we apply additional safeguards:

- The image goes through the standard moderation pipeline.
- If moderation flags or human review flags, we may apply a shorter retention window (default 24 hours, `pending-OD-06`).
- We do not use any such image for training, marketing, or any other purpose beyond the restoration you requested.

## 13. Changes to this policy

We will post a change log on this page and, for material changes, notify signed-in users by email. The effective date above reflects the current version.

## 14. Contact

- Privacy: `privacy@restorephoto.org` — placeholder until Owner wires the address and verifies inbound delivery with a smoke test; until that smoke test passes, no mailbox is described as operational. The Service's primary contact route today is the form on `/contact`.
- Deletion: `/contact` (choose "Delete my data") with one-time token after identity verification
- Abuse / takedown: `/contact` (choose "Report abuse") — no login required to report
- General support: `support@restorephoto.org` (placeholder until wired + smoke-tested); or the form on `/contact`

## Appendix A — Data inventory (one-line per row)

See `data-flow-inventory.csv` for the full structured inventory. This policy is the human-readable mirror of that inventory. If the two ever conflict, the inventory is the source of truth for engineering; this policy is the source of truth for user-facing disclosure.

## Appendix B — Third-party processor map

See `third-party-service-matrix.csv`. This policy summarizes the matrix; the matrix is the source of truth for engineering; this policy is the source of truth for user-facing disclosure.

---

**[DRAFT — REQUIRES OWNER + LAWYER REVIEW BEFORE GO-LIVE]**
