# 04B 合规与安全分析 — Compliance Contract (Face Photo Restorer)

- project_slug: `face-photo-restorer`
- 阶段: `04-compliance` (post-G1, pre-G2)
- 角色: 苏盾 / `suyy-devops` (Compliance)
- 上游 Gate: `control/owner-gates/g1-prd-pricing-compliance-approved-2026-08-18.md` — G1-3 = TRUE
- 权威 PRD: `docs/prd/prd-owner-review.md`
- 状态: `DONE_CANDIDATE` — `Compliance_GO` requires independent Compliance Gate (大内总管 / 苏盾 second-party) only after Owner dated signoff, Compliance release freeze, and BA1 billing calibration
- 目标市场 / 语言: US / English (privacy law baseline = federal + CA + NY; EEA/UK/CH handling is `pending-Owner` see §11)
- 不发起的动作: 任何付费 API 调用 / 真实用户照片处理 / 部署 / DNS / 索引 / 支付激活 (live Stripe) / 公开发布 / 任何形式的"律师结论"声明

> This document is the compliance deliverable. It is the authoritative mapping from the upstream PRD to: (1) the data flow inventory, (2) the third-party processor map, (3) the moderation / fail-closed chain, (4) the legal page drafts, (5) the forbidden language list, and (6) the risk grading and gate definitions. It is NOT legal advice. Every field that requires a number, period, region, provider, or product decision is marked `UNKNOWN_PENDING_OWNER` or `pending-OD-XX` until the owner confirms. The drafts in `legal/` will not go live until a qualified lawyer signs off, the Compliance release freeze is recorded, and the private pricing authority is accepted only for private copy/implementation; paid-live remains gated by Owner dated signoff and BA1 billing calibration.

---

## 0. 交付物 (Deliverables) summary

| File | Type | Purpose |
|---|---|---|
| `data-flow-inventory.csv` | CSV | Structured data inventory (17 data rows = DF-01..DF-17, 19 cols each) |
| `third-party-service-matrix.csv` | CSV | Structured third-party processor map (15 processor rows = S-01..S-15; S-16 is the LICENSE-authority row, NOT a processor); 19 cols each |
| `legal-sample-manifest.csv` | CSV | Legal sample admission manifest: header-only (0 admitted rows); policy prose lives in `legal-sample-admission-policy.md` |
| `legal-sample-admission-policy.md` | Markdown | Human-readable admission policy + per-asset triage rules (companion to `legal-sample-manifest.csv`) |
| `legal/privacy-draft.md` | Markdown draft | Human-readable Privacy Policy (DRAFT — requires lawyer + Owner sign-off) |
| `legal/terms-draft.md` | Markdown draft | Human-readable Terms of Service (DRAFT) |
| `legal/refund-draft.md` | Markdown draft | Human-readable Refund Policy (DRAFT — depends on 04A accepted) |
| `legal/cookie-analytics-draft.md` | Markdown draft | Cookie & Analytics disclosure (DRAFT) |
| `claims-and-forbidden-language.md` | Markdown | Hard-banned / conditional / visual / schema / safe-hat rules + reviewer checklists |
| `compliance-contract.md` | Markdown (this file) | Master contract: scope, data flow, third-party map, moderation chain, risk grading, `04B Contract Gate` definition |
| `compliance-validation.md` | Markdown | Validation report: line/byte counts, validator output, real negative-test runs, self-audit conclusion |

---

## 1. Scope and boundaries

### 1.1 In scope

- Data flow inventory: every data category the Service collects, generates, logs, or stores.
- Third-party processor map: every third party that handles user data, with purpose, region, retention, training-use, and exit path.
- Moderation chain: upload pre-check → OpenAI `omni-moderation-latest` → fal inference → optional second-pass → output / result re-check policy. Explicitly fail-closed on any link failure.
- Restricted human review, abuse handling, rate limiting, deletion and lawful-preservation rules.
- License triage for `fal-ai/codeformer` and the upstream `sczhou/CodeFormer` model; explicit fail-closed posture on commercial rights.
- Legal page drafts: Privacy, Terms, Refund, Cookie/Analytics.
- Forbidden language list: hard-banned phrases, conditional phrases, visual banned patterns, schema-banned properties, mandatory safe-hat disclosures, and canonical phrase-level replacements.
- Risk grading: P0 cannot ship; P1 must be fixed or disclosed; P2 may ship and be followed up.
- Compliance Gate definition (not the gate execution itself).

### 1.2 Out of scope

- Pricing numbers and refund amounts (frozen by 04A 苏账).
- Brand name and final domain (frozen by Owner).
- Final model / API selection beyond the explicit PRD-chosen `fal-ai/codeformer`.
- Final tech stack beyond the PRD-listed Cloudflare defaults.
- Final analytics provider, auth provider, payment provider, email provider.
- Final retention periods and audit retention windows.
- All in-scope items above that are explicitly marked `UNKNOWN_PENDING_OWNER`.
- Lawyer opinion on jurisdiction-specific clauses. This contract states the issues, the rules, and the disclosure structure; it does not replace a qualified lawyer.

---

## 2. Data flow inventory (deliverable)

Authoritative structured inventory: `data-flow-inventory.csv`. The privacy draft (`legal/privacy-draft.md`) is the human-readable mirror. The two are written from the same source.

The inventory has 17 data categories:

- `DF-01` Original uploaded image (user-provided, high sensitivity, R2 private)
- `DF-02` Generated restoration result (auto, high sensitivity, R2 private)
- `DF-03` Moderation verdict (OpenAI category name + boolean, audit-only; NOT analytics)
- `DF-04` Face detection meta (face_count, face_count_bucket, missing_face_flag; no coordinates/embedding)
- `DF-05` User account (auth provider; optional; medium sensitivity)
- `DF-06` Restoration job (state machine + timestamps; low sensitivity)
- `DF-07` Credit transaction (Stripe-adjacent; medium; retention `PROPOSED_PENDING_OWNER`; specific tax-floor number is NOT committed until 苏账 supplies a jurisdictional statute citation)
- `DF-08` Payment record (Stripe-adjacent; high; retention `PROPOSED_PENDING_OWNER`; the Stripe-hosted 7y retention is a Stripe-default; the Service INTERNAL D1 copy of the same data has its own `pending-OD-07` window)
- `DF-09` Access log (truncated IP per §11.4 IPv4/IPv6 rule; medium; `pending-OD-07`)
- `DF-10` Security audit (audit-only, restricted; high; 180d PROPOSED_PENDING_OWNER)
- `DF-11` Deletion request (deletion cascade trigger; medium; `PROPOSED_PENDING_OWNER` window; an irreversible audit hash of the request is retained indefinitely for audit purposes, NOT a content retention)
- `DF-12` Third-party subject photo (covered by user upload-rights representation; high)
- `DF-13` Minor subject photo (extra safeguards; 24h retention recommended PROPOSED_PENDING_OWNER)
- `DF-14` Analytics event (PRD §8.1 20-event dict; low; moderation_* fields PROHIBITED per §11.1)
- `DF-15` Auth cookie / session token (HttpOnly Secure SameSite=Lax; medium)
- `DF-16` Support message (`/contact` form; medium; 180d PROPOSED_PENDING_OWNER)
- `DF-17` Human-review thumbnail (restricted internal back-office ephemeral; 24h PROPOSED_PENDING_OWNER; reviewer-only; not on R2)

Each row has `retention_default` (the **PROPOSED** target, not yet Owner-committed) and `retention_owner_decision` (where the owner must still confirm a number). Everything is `pending-OD-06` / `pending-OD-07` until Owner + 苏账 + 苏盾 converge; **no number is committed**.

## 3. Third-party processor map (deliverable)

Authoritative structured inventory: `third-party-service-matrix.csv`. The privacy draft §11–§14 is the human-readable mirror.

The matrix has **15 processor rows** + **1 LICENSE-authority row**, for 16 total rows (`S-01..S-16`). Every row uses the four-stage status vocabulary (`PLANNED` / `SELECTED` / `IMPLEMENTED` / `VERIFIED`) alongside the evidence tier. The LICENSE-authority row (`S-16` for `sczhou/CodeFormer`) is NOT a processor and is excluded from processor statistics and Page Disclosure counts. Row identity: `S-15` is the internal review queue; `S-16` is the upstream CodeFormer license authority.

- `S-01..S-05` Cloudflare (Pages, Workers, R2, D1, Queues) — all `PLANNED` (engineering roadmap; not yet created; `IMPLEMENTED`/`VERIFIED` cannot be claimed until the resource actually exists and is independently audited)
- `S-02` Cloudflare Workers — **`image proxy chain`** when and if IMPLEMENTED: Workers receives uploaded bytes, proxies to OpenAI moderation, proxies to `fal-ai/codeformer`, writes generated artifacts to R2.
- `S-06` fal.ai `fal-ai/codeformer` — `HOSTED_API_COMMERCIAL_USABLE`; the Service accesses the model only through `fal.ai`'s hosted API under the `fal.ai` first-party `Commercial use` model label and `fal.ai` Terms of Service §4(b). The Service does NOT download, self-host, modify, or redistribute the upstream source code or weights. The upstream LICENSE fact remains on the public record. See `third-party-service-matrix.csv` S-06 `notes` cell for `owner_override_not_licensed=true` provenance and the prohibition on downloading / self-hosting / modifying / redistributing. See §4.5 for the hard-bans that remain binding.
- `S-07` OpenAI `omni-moderation-latest` — `SELECTED`; the operator has chosen the provider and reviewed the contract terms; `IMPLEMENTED` is only reached once Worker-side call is independently verified (NOT claimed here); `VERIFIED` is only reached after production network verification (NOT claimed here); `image-supported` ≠ `text-supported` per §4.3
- `S-08` fal `fal-ai/imageutils/nsfw` — `PLANNED`, optional second-pass. **Semantics:** if `S-08` is NOT configured / NOT enabled (current `PLANNED` posture), the main chain (`S-07` `OpenAI omni-moderation-latest` input + output) is unaffected; `S-08` contributes nothing and there is no `blocked_at_output` failure attributable to `S-08`. Only when `S-08` is **configured AND enabled** does an `S-08` call failure (timeout / 5xx / unavailable / unvalidated version) trigger `blocked_at_output` per §4.4. The current `status = PLANNED` carries the `not-configured-or-not-enabled-does-not-affect-main-chain` token directly in the CSV `status` cell.
- `S-09` Auth provider — `UNKNOWN_PENDING_OWNER`
- `S-10` Analytics provider — `UNKNOWN_PENDING_OWNER`; must respect Consent Mode v2 + per-region gating for EEA/UK/CH before any analytics script is loaded; only **pseudonymous session-level aggregates** reach the provider. Events are NOT anonymous: a randomized rotating `session_id` is included so the provider can correlate within a session, but `account_id` / `asset_id` / `order_id` / `deletion_request_id` / `client_upload_id` / `signed_url_id` / `payment_provider` and any other linkable ID remain FORBIDDEN at the analytics layer.
- `S-11` Email provider (transactional) — `UNKNOWN_PENDING_OWNER`
- `S-12` Stripe — `SELECTED` (Test Mode); the operator has chosen Stripe for the paid path and the integration is wired in Test Mode under Test API keys; the live Stripe API key is NOT activated and `paymentEnabled` is `false` until Owner dated signoff, Compliance release freeze, and BA1 real billing calibration are all recorded. Live activation requires a separate Owner Gate. The Service does NOT claim that checkout, recurring billing, or paid downloads are available to users today.
- `S-13` Email (`/contact` form) — `PLANNED`
- `S-14` Worker-side contact form — `PLANNED`; no image attachments
- `S-15` Owner / Operator internal review queue — `PLANNED`; `CONFIRMED_INTERNAL` evidence tier
- `S-16` CodeFormer upstream license authority — `n/a` (not a processor); LICENSE source-of-truth row for §3.1 + §10.1 `C-RISK-01` + `C-RISK-31`

Every row now carries explicit evidence-tier fields: `processing_region_evidence` / `dpa_signed_evidence` / `training_use_evidence` AND a `status` field with one of four lifecycle stages:

**Status vocabulary (orthogonal to evidence tier):**

- `PLANNED` = service / provider is on the engineering roadmap but not yet selected. No contract, no DPA, no implementation.
- `SELECTED` = service / provider has been chosen by the operator; contract terms reviewed but no live implementation. No real user data yet.
- `IMPLEMENTED` = service / provider is wired up in code and operational in a non-production environment. Engineering has verified behavior matches documentation.
- `VERIFIED` = service / provider is in production with real user traffic AND the production CSP / network behavior / DPA / training opt-out have been independently verified against the disclosure. Independent verification means a 苏盾 second-party or external counsel, not a 苏盾 self-attestation.

Evidence-tier vocabulary (also orthogonal to status):

- `FACT` = the claim is verifiable against the provider's published ToS / API doc / open-source license text **as of 2026-08-18**, without speculation.
- `PROPOSED` = 苏盾 recommends this value, but it is not yet Owner-confirmed or lawyer-confirmed; cannot be promoted to a public legal-page commitment without `pending-OD-XX → pending-decided` transition.
- `UNKNOWN_PENDING_OWNER` = owner must decide before any user-facing commitment can be published.
- `BLOCKED` = the value is the inverse of "ready": provider / license is not usable for the intended purpose until the gap is closed in writing.

The status vocabulary is strictly separated from the evidence-tier vocabulary. `OpenAI omni-moderation-latest` is `SELECTED` (the operator has chosen the provider and reviewed contract terms); it is NOT yet `IMPLEMENTED` (no production Worker call has been independently verified) and NOT yet `VERIFIED` (no production network audit has been performed). The matrix does NOT mark any Cloudflare row `IMPLEMENTED` / `VERIFIED` because none of those resources have been created or audited in production. `fal-ai/codeformer` is hosted-API commercially usable for the integration path (`S-06 = HOSTED_API_COMMERCIAL_USABLE` per §3.1) under `fal.ai`'s first-party `Commercial use` model label + Terms §4(b), with `S-16` carrying the LICENSE-authority evidence row. Each row in the CSV carries both columns. **The vocabulary `IMPLEMENTED` and `VERIFIED` is reserved for production evidence and may NOT be self-attested by 苏盾; only an independent reviewer (大内总管 or named second-party) can elevate a row to those tiers.**

Where a provider may use data for training by default (e.g. default GA4 / Cloudflare log fields), `training_use_evidence = CONTRACT_DEFAULT` and the row says we will configure opt-out via dashboard/API before any script fires. The privacy / terms / cookie drafts are derived from this matrix; if the matrix is `UNKNOWN_PENDING_OWNER`, the matching user-facing clause is a placeholder, not a commitment.

### 3.1 License triage (CodeFormer hosted-API integration — current first-party posture 2026-08-22)

|| Candidate | License | Verdict | Required before live |
||---|---|---|---|
|| `fal-ai/codeformer` (hosted on `fal.ai`) | `fal.ai` model page visibly labels the model `Commercial use` (retrieved 2026-08-22); `fal.ai` Terms of Service §4(b) permits API integration into a Customer Solution and allowing End Users to use the Services through that integration, subject to fees, documentation and lawful use | **Commercially usable for hosted-only API integration** under the `fal.ai` first-party label + Terms. The Service accesses the model only through `fal.ai`'s hosted API; it does NOT download, self-host, modify, or redistribute `fal-ai/codeformer` source code, weights, or container images | (none) for hosted-API integration; a separate written grant from `sczhou` / S-Lab is required before any future self-hosting, source distribution, weights redistribution, fine-tuning or retraining |
|| `sczhou/CodeFormer` (upstream) | "non-commercial use only; commercial use requires contacting contributors" | **The upstream LICENSE text remains on the public record.** The Service's hosted-API integration does NOT substitute for the upstream LICENSE authority for any non-hosted-API activity. | A separate written grant from `sczhou` / S-Lab is required before any self-hosting, source distribution, weights redistribution, fine-tuning or retraining |
|| `OpenAI omni-moderation-latest` | OpenAI API terms | Permitted for moderation use (the `omni-moderation-latest` endpoint is documented as free of charge for moderation use; this `free` claim is an OpenAI-published FACT and re-verify per release); not for training | n/a (provider is `SELECTED` per `S-07`; `IMPLEMENTED`/`VERIFIED` reserved for production evidence) |
|| Cloudflare Pages / Workers / R2 / D1 / Queues | Cloudflare ToS | Permitted | DPA optional (`UNKNOWN_PENDING_OWNER`); standard ToS suffices unless the operator's jurisdiction explicitly requires SCC / DPA on file |
|| All other third parties | TBD | TBD until Owner selects + evidence tier becomes `FACT` | Selected + DPA + training opt-out configured before go-live |

**CodeFormer hosted-API integration rule (`S-16` ↔ `S-06`) — current authority 2026-08-22**:

- The Service accesses `fal-ai/codeformer` ONLY through `fal.ai`'s hosted API endpoint. This hosted-API access is commercially usable under the `fal.ai` first-party `Commercial use` model label and `fal.ai` Terms of Service §4(b).
- `S-06` is re-tagged to `HOSTED_API_COMMERCIAL_USABLE` for hosted-API integration. The pre-2026-08-22 default-block posture that previously marked the hosted-API access as blocked has been REMOVED and replaced by the hosted-API commercially-usable posture recorded in §3.1, §4.5, and `docs/compliance/fal-codeformer-commercial-use-verification.md`. The `S-06` `notes` cell preserves the upstream LICENSE fact, the `owner_override_not_licensed=true` marker for the upstream LICENSE authority, and the prohibition on downloading, self-hosting, modifying, or redistributing CodeFormer source code, weights, or container images.
- `S-16` remains `n/a` (LICENSE-authority ledger, not a processor); the upstream LICENSE text remains on the public record; `S-16.notes` records that a separate written grant from `sczhou` / S-Lab is required before any non-hosted-API activity (self-hosting, source distribution, weights redistribution, fine-tuning, retraining).
- The `S-06` / `S-16` provenance and the upstream LICENSE fact are preserved verbatim; the 2026-08-19 first-party evidence (`docs/compliance/fal-codeformer-commercial-use-verification.md`) is updated on 2026-08-23 to record the `Commercial use` label on the `fal.ai` model page, the `fal.ai` Terms of Service §4(b) permission for API integration, and the unchanged upstream LICENSE text.
- The Owner override (`control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` + `control/owner-decisions/owner-g2-a1-fal-hosted-api-development-boundary-2026-08-21.md`) remains a scoped internal-authoring-pipeline authorization per §4.7; the 2026-08-22 correction (`docs/control/release-readiness-correction-2026-08-22.md`) and the 2026-08-23 Owner decision (`control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`) confirm hosted-API commercial usability under `fal.ai`'s first-party label + Terms. The override is NOT a license grant for any non-hosted-API activity and is NOT a representation that the `fal.ai` hosted-API integration is the upstream LICENSE authority.

## 4. Moderation chain (fail-closed, layered)

The Service does not rely on a single model to make safety decisions. The chain is **input + output** re-checked, with **fail-closed** at every link. Any link failure → default action is "do not pass to fal / do not charge / do not retain the image / do not show the result / do not serve download".

1. **Pre-upload rights confirmation (UI)**: checkbox linking to `/terms` §3. Without this, the upload is `rejected`.
2. **Server-side basic validation**: magic bytes + MIME + file size + pixel dimension + simple malware signature. Any failure → `rejected` (no charge, no image retention beyond audit metadata).
3. **OpenAI `omni-moderation-latest` image moderation** (input side): free endpoint, images up to 20 MB, runs **before** the image reaches `fal`. Flag in any supported image category, **or** endpoint unavailable / timeout / unvalidated version / new unvalidated `model_version` from API → DO NOT send to fal, DO NOT charge, DO NOT retain the image. We may retain minimal audit metadata: `moderation_call_id`, category name, boolean verdict, timestamp. The moderation verdict goes to **DF-10** (audit) only, never to **DF-14** (analytics).
4. **OpenAI API project separation**: ChatGPT Plus (`$20/month` consumer subscription) does NOT include the API. The Service uses an independent OpenAI API project + API key, billed separately. Privacy / Terms explicitly state this.
5. **`fal-ai/codeformer` inference** (with `S-06` / `S-16` provenance, see §3.1 + §4.5): only reached after step 3 passes. Failure / timeout / 5xx → `failed` / `timed_out` state, no charge, retry once (max 1 per `OD-23 PROPOSED`). The Service accesses `fal-ai/codeformer` ONLY through `fal.ai`'s hosted API; the hosted-API integration is commercially usable under the `fal.ai` first-party `Commercial use` model label and `fal.ai` Terms of Service §4(b), but the Service MUST NOT download, self-host, modify, or redistribute the upstream model source code, weights, or container images (§4.5).
6. **Output re-check (POST-inference, fail-closed)**. **The primary output moderation is `OpenAI omni-moderation-latest` (the same `S-07` endpoint, called on the generated result). Any image-supported category hit OR any endpoint unavailability / timeout / unvalidated version / malformed body → result is NOT displayed, NOT downloaded, NOT shareable.** The job transitions to `blocked_at_output`, no charge, no signed URL issued, no thumbnail/result bytes returned to the user. If a charge already happened, it auto-reverses per `refund-draft.md` §3. The optional supplementary `S-08` signal (`fal-ai/imageutils/nsfw`, when enabled) runs in addition and a hit also triggers `blocked_at_output`. There is **no `low_confidence` downgrade path** — any downgrade UI implies the result is being shown, which contradicts the fail-closed semantics. Pixel/size sanity is a STRUCTURAL integrity check only and is NOT a substitute for content moderation. The full contract is in §4.4.
7. **Optional `fal-ai/imageutils/nsfw` second-pass** (NOT P0): runs after inference completes. NEVER a substitute for step 3 or step 6. A hit escalates the job to `blocked_at_output` per step 6.
8. **Result / output policy**: a result that reaches the user is required to carry the safe-hat sentence `AI restoration may add plausible details not in the original. Compare with the original before sharing.` No result is shown without it.
9. **Restricted human review** (DF-17): internal back-office only, restricted permissions; customer support never sees the image. The reviewer sees `asset_id`, `moderation_call_id`, category name, boolean verdict, `face_count`, the low-resolution `human_review_thumbnail` (DF-17, ephemeral ≤ 24h PROPOSED), and audit metadata. The original image is NOT in the reviewer's hands; only an ephemeral thumbnail rendered server-side at review time. The thumbnail purges at end of `window_end`.
10. **Abuse handling / rate limiting / takedown**:
    - `/contact` exposes an abuse / takedown channel (no login required to report).
    - Rate limits apply to upload, generation, download, and delete endpoints.
    - Repeat-abuse detection is bounded to **IP + short-lived unrecognizable abuse token (rotating, scoped to the deployment) + coarse behavior counters** (per-endpoint counts per minute / per hour). The Service does NOT construct or persist long-term device fingerprints, browser fingerprints, hardware identifiers, advertising IDs, or any other signal designed to re-identify the same physical device across sessions. The abuse token is rotated frequently, is not derivable back to a precise IP, and is never sent to analytics or to a third-party processor.
    - Law-enforcement requests are honored where legally valid, with appropriate verification, scope limitation, and user notice where lawful.
11. **ChatGPT Plus is not the API**: the Service does NOT use "Plus account credits" to call moderation. The Service uses a separate OpenAI API project with its own API key, billed separately.
12. **Coverage limits**: `omni-moderation-latest` does NOT provide a complete identification of CSAM, illegal, or exploitative content. The privacy / terms drafts explicitly say so. We do not claim "100% detection" of any category. See §4.3 for the official category-support table.

### 4.3 OpenAI moderation category support (image vs text) — official boundary

This table is the source of truth used by this contract. It distinguishes the **`image-supported` ≠ `text-supported`** categories per the OpenAI official category-support table as of 2026-08-18. **Source**: `https://platform.openai.com/docs/guides/moderation` — "Categories" section. Retrieved `2026-08-18`. Re-verify every time the upstream model version changes (`evidence_status` then becomes `FACT_RE_VERIFY_PENDING_RELEASE`).

**Official `omni-moderation-latest` Inputs column (verbatim from the OpenAI moderation page, retrieved 2026-08-18):**

|| OpenAI category | Inputs (official) | Required behavior on hit (Service) |
||---|---|---|
|| `sexual` | Text and images | step 3 + step 6 fail-closed on both sides |
|| `self-harm` | Text and images | step 3 + step 6 fail-closed; flag triggers DF-10 audit only, never DF-14 |
|| `self-harm/intent` | Text and images | step 3 + step 6 fail-closed |
|| `self-harm/instructions` | Text and images | step 3 + step 6 fail-closed |
|| `violence` | Text and images | step 3 + step 6 fail-closed |
|| `violence/graphic` | Text and images | step 3 + step 6 fail-closed |
|| `harassment` | **Text only** | image-side coverage gap; supplementary abuse / takedown / rate-limit / restricted human-review (DF-17) must carry the gap |
|| `harassment/threatening` | **Text only** | same as `harassment` |
|| `hate` | **Text only** | same as `harassment` |
|| `hate/threatening` | **Text only** | same as `harassment` |
|| `illicit` | **Text only** | same as `harassment` |
|| `illicit/violent` | **Text only** | same as `harassment` |
|| `sexual/minors` (CSAM) | **Text only** | **MUST be treated as text-only input signal**; image-side CSAM detection is NOT performed by `omni-moderation-latest`. A text-side hit must route to §4.6 (US apparent-CSAM branch); the image itself is **never displayed, never downloaded, never shared**, regardless of text vs image source. Apparent CSAM is NOT a product-side image classification outcome and MUST NOT be auto-acted on beyond §4.6 |

**Categories explicitly NOT in the OpenAI list and therefore MUST NOT be claimed as detected:** `extremism` (binary), `illicit/non-violent` (does not exist in `omni-moderation-latest`), `political`, `public-safety`, etc. The Service does NOT claim detection of any category that the OpenAI list does not contain.

**Hard product boundaries derived from this table:**

- The Service MUST NOT claim "100% CSAM detection" or "100% detection of any category". The image-side gaps are not negotiable: image-side coverage is limited to `sexual`, `self-harm`, `self-harm/intent`, `self-harm/instructions`, `violence`, `violence/graphic`. Everything else (`harassment*`, `hate*`, `illicit*`, `sexual/minors`) is text-only.
- The image-side `sexual/minors` gap means **unknown minors imagery** (the input is an image that we cannot reliably classify) falls back to the supplementary layers: abuse / takedown, rate limits, restricted human review (DF-17), law-enforcement requests, AND the §4.6 US apparent-CSAM branch where applicable.
- Any change to the official `omni-moderation-latest` category-support table requires re-validation of this §4.3 and the matching disclosure in Privacy / Terms. The contract does NOT auto-track upstream OpenAI docs; `evidence_status` then becomes `FACT_RE_VERIFY_PENDING_RELEASE`.

The `evidence_status` of each row above is `FACT` based on the official `omni-moderation-latest` reference page as of 2026-08-18. The Compliance Gate review must re-verify this table when the upstream model version changes.

### 4.4 Output re-check contract — primary output moderation is OpenAI on the generated image, supplementary NSFW optional, unavailability is fail-closed

The Service does NOT rely on any single signal at the output layer. The output moderation chain is mandatory and the primary check is **`OpenAI omni-moderation-latest` (the same `S-07` endpoint, called again against the generated result)** before any result URL is issued. Supplementary NSFW from `S-08` is OPTIONAL and is never a substitute for the OpenAI output call. **Clarification:** if `S-08` is NOT configured / NOT enabled, the main chain is unaffected — there is no `S-08` failure to map to `blocked_at_output`. The fail-closed binding in this section only applies once `S-08` is configured AND enabled.

1. **Primary output moderation = OpenAI `omni-moderation-latest` on the generated image.** After `fal-ai/codeformer` (or its replacement) returns the generated bytes, the Worker encodes the generated image and calls `omni-moderation-latest` against it. This is the SAME `S-07` endpoint; it is FREE of charge (OpenAI-published FACT, re-verify per release). A hit on any image-supported category (`sexual`, `self-harm`, `self-harm/intent`, `self-harm/instructions`, `violence`, `violence/graphic`) → `blocked_at_output`: result is NOT displayed, NOT downloaded, NOT shared, NO signed URL issued, NO thumbnail bytes returned.
2. **`S-08` (`fal-ai/imageutils/nsfw`) is supplementary and OPTIONAL.** When `S-08` is **configured AND enabled**, it runs in addition to the primary OpenAI output call. A hit on `S-08` triggers the same `blocked_at_output` action as step 1, and so does an `S-08` call failure (timeout / 5xx / unavailable / unvalidated version / malformed body). **`S-08` MUST NOT be marketed, depended on, or relied on as a coverage fallback.** If `S-08` is NOT configured / NOT enabled (current default), the primary `S-07` output call is sufficient and `S-08` does not gate the chain.
3. **`S-07`-on-output unavailability = `blocked_at_output`.** If the OpenAI output moderation call:
   - is unavailable / endpoint down,
   - times out (default budget 30 s, `pending-OD-24 PROPOSED_PENDING_OWNER`),
   - returns a model version we cannot validate,
   - returns a malformed body,
   - returns a non-`2xx` HTTP status without an interpretable body,
   then the job transitions to `blocked_at_output`. The user is told "we could not safely verify the result" — not "your image was approved". The call id and unavailability reason are written to `DF-10` audit. The job is NOT displayed. The user is NOT charged.
   Pixel/size sanity checks are STRUCTURAL integrity checks; they are NOT a substitute for content moderation and they MUST NOT be used to bypass `S-07`-on-output.
4. **No `low_confidence` UI state.** The result either passes the OpenAI output moderation + the safe-hat sentence, or it is not shown. There is no "low confidence" downgrade path that shows the result anyway.
5. **Audit trail.** Every `S-07`-on-output call writes `moderation_call_id`, category name, boolean verdict, model version, timestamp to `DF-10`. The image-side pre-upload call writes the same fields + pre-upload case. The audit log records each outcome (`pass` / `hit` / `unavailable` / `timeout` / `unvalidated_version`) — never the moderation score.

### 4.5 CodeFormer hosted-API integration — current rule (no-self-host, no-redistribute, no-fine-tune)

The Service accesses `fal-ai/codeformer` only through `fal.ai`'s hosted API endpoint. Per `docs/control/release-readiness-correction-2026-08-22.md` and `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`, hosted-API access is commercially usable under the `fal.ai` first-party `Commercial use` model label and `fal.ai` Terms of Service §4(b) (`S-06 = HOSTED_API_COMMERCIAL_USABLE` per §3.1). The Service does NOT download, self-host, modify, or redistribute `fal-ai/codeformer` source code, weights, or container images. The upstream `sczhou/CodeFormer` LICENSE remains on the public record and remains "non-commercial use only; commercial use requires contacting contributors".

**Hard-bans — these are the remaining binding prohibitions, NOT a stale license chain, applied uniformly to every surface (Any paid tier, Any free public tier, Any beta invite / preview, and any other public, internal, or partner-facing surface)**:

- Downloading, self-hosting, modifying, or redistributing the `fal-ai/codeformer` or `sczhou/CodeFormer` source code, weights, container images, or any derivative binary. Any of these activities require a separate written grant from `sczhou` / S-Lab (the upstream LICENSE authority) before implementation.
- Fine-tuning, retraining, or otherwise adapting the upstream model weights. Any of these activities require a separate written grant from `sczhou` / S-Lab before implementation.
- Distributing `fal-ai/codeformer` outputs as if they were the upstream model's outputs under a license grant from `sczhou` / S-Lab. The Service's hosted-API integration does NOT extend upstream LICENSE rights to outputs.
- On-prem / private-deployment / SDK / embed / `Share-for-support` flows that bypass the `fal.ai` hosted API.
- Any public-facing marketing copy that names `CodeFormer`, `sczhou`, or `S-Lab` as a partner, sponsor, or endorser of the Service. Provider identification appears only in the legal surface per `claims-and-forbidden-language.md` §2.1.

**Not a license grant.** The hosted-API access recorded above (`S-06 = HOSTED_API_COMMERCIAL_USABLE`) is a commercial relationship with `fal.ai` under `fal.ai`'s first-party `Commercial use` label and `fal.ai` Terms of Service §4(b). It is **NOT a license grant** from `sczhou` / S-Lab, **NOT a license interpretation**, **NOT a public statement** about the upstream LICENSE authority, and **NOT a substitute for Path A (a written `sczhou` / S-Lab grant) or Path B (migration to a commercially licensed alternative model)**. The `owner_override_not_licensed=true` marker on `S-06` and `S-16` is preserved verbatim and is the binding source-of-truth that the upstream LICENSE authority is independent of the hosted-API access.

**Audit trail**: `S-06.notes` and `S-16.notes` preserve the `owner_override_not_licensed=true` marker for the upstream LICENSE authority verbatim, with the upstream LICENSE text on the public record. The 2026-08-23 first-party evidence update (`docs/compliance/fal-codeformer-commercial-use-verification.md`) records the `Commercial use` label on the `fal.ai` model page, the `fal.ai` Terms of Service §4(b) permission, and the unchanged upstream LICENSE text.

**No public-facing representation**: The Service MUST NOT represent that any Owner decision, internal counsel review, or hosted-API integration is itself an upstream LICENSE grant from `sczhou` / S-Lab. The Service's hosted-API integration is a commercial relationship with `fal.ai`; it is NOT a substitute for the upstream LICENSE authority. The `S-06` / `S-16` provenance and the `owner_override_not_licensed=true` marker remain the binding source-of-truth that the upstream LICENSE authority is independent of the hosted-API access.

**`S-16` role (unchanged)**: `S-16` is the LICENSE-authority row; it is NOT a processor and MUST NOT be counted in the third-party processor statistics. `S-16.notes` records the upstream LICENSE text, the `fal.ai` hosted-API permission, and the prohibition on downloading, self-hosting, modifying, or redistributing CodeFormer source code, weights, or container images.

### 4.6 US apparent-CSAM statutory branch (`18 U.S.C. §2258A`) — separate from general NSFW

**Scope.** OpenAI `omni-moderation-latest` does NOT detect CSAM at the image layer (`sexual/minors` is text-only per §4.3). A text-side hit on `sexual/minors` is a text-only signal that we cannot reliably tie to the actual image content. **Apparent CSAM is NOT a product-side image classification outcome and MUST NOT be auto-acted on beyond the limited handling below.** General NSFW moderation (§4.1) and apparent CSAM handling MUST be separate flows; ordinary customer support / first-pass human review MUST NOT be exposed to apparent CSAM material.

**Statutory framework (US-centric default; non-US equivalents handled by counsel):**

- `18 U.S.C. §2258A` — reporting obligations for providers of electronic communication service / remote computing service. The statute itself authorizes NCMEC CyberTipline reporting and includes preservation provisions (including `§2258A(h)` 90-day preservation authority). This is the primary reporting + preservation source for this branch.
- `18 U.S.C. §2258B` — limited liability provisions for good-faith reporting / preservation actions under §2258A. **§2258B is a liability safe-harbor, NOT the preservation obligation source.** The contract does NOT describe §2258B as the source of preservation obligations.
- This contract does NOT separately invoke `42 U.S.C. §13032` as a dependency. The NCMEC CyberTipline reporting referenced here is the reporting channel used under §2258A, not a separate §13032 obligation.
- This is NOT legal advice; each substantive step below is gated on Owner + counsel confirming applicability to this Service.

**Definitions used in this branch:**

- **Apparent CSAM** = content that a trained reviewer (or a non-machine signal of equivalent quality) reasonably believes to depict a minor in sexually explicit conduct. "Apparent" means the fact-finding process is human + counsel-reviewed, not a one-shot ML classifier.
- **Actual knowledge** = the standard articulated in §2258A(a)(1). This contract does NOT define actual knowledge itself; it defers to counsel to determine whether the Service has obtained actual knowledge of apparent CSAM in a given case under current §2258A fact assessment.
- **Lawful preservation** = preservation consistent with §2258A scope and duration limits (including, where applicable, §2258A(h) 90-day authority), as scoped and timed by counsel.

**Branch handling (must remain operational; legal applicability per counsel):**

1. **Detection trigger (image-side).** No Service code path may treat an `omni-moderation-latest` image-input result as "apparent CSAM detected". The image-only path may transition a job to `blocked_at_output` per the general NSFW rules in §4.1/§4.4, but it MUST NOT route the image to this §4.6 branch on its own.
2. **Detection trigger (text-side / multi-modal).** A text-only `sexual/minors` flag from `omni-moderation-latest` (i.e. an input that includes text along with the image) is a textual signal, not an image classification. The image MUST NOT be displayed, downloaded, or shared in any case. Routing into this §4.6 branch is then evaluated by counsel per the rules below; routing is NOT automatic and NOT performed by Support / first-line human review.
3. **Isolation on `apparent-CSAM` queue.** If counsel or an authorized reviewer (with auditable credentials) determines `apparent CSAM`, the asset is moved to a separate, restricted-access preservation queue with role-based access, audit-logged viewer list, and time-boxed retention consistent with §2258A scope and duration (including `§2258A(h)` 90-day authority where applicable), as confirmed by counsel. Customer support / ordinary human review / engineering / analytics / finance / the regular audit bucket MUST NOT have access. The bucket, its logs, and its viewer list are NOT the same as DF-10, DF-17, or any other bucket in this contract.
4. **Restricted preservation.** The operator MAY preserve the minimum necessary content and metadata for the §2258A reporting / preservation window (counsel-confirmed duration). Preservation is bound to the statutory window (which may include the `§2258A(h)` 90-day authority); the asset MUST be purged at the end of the window unless counsel extends in writing.
5. **NCMEC CyberTipline reporting.** Where counsel confirms a §2258A reporting obligation, the operator submits a CyberTipline report to NCMEC. The report contents are scoped by NCMEC's reporting requirements; the operator does NOT include user data not required by NCMEC.
6. **No public-facing "automatic deletion" or "automatic report" claim.** The Service MUST NOT publish language stating that any automated system "immediately deletes CSAM" or "automatically reports CSAM". The user-facing disclosure says (a) the image moderation endpoint is limited; (b) apparent CSAM is handled by a restricted internal process subject to legal review; (c) counsel determines whether reporting is required.
7. **No "we proactively scan for CSAM" claim.** The Service does NOT claim to proactively scan for CSAM beyond what the moderation endpoint surfaces. Where the endpoint is limited (text-only on `sexual/minors`), the Service's automated CSAM identification is similarly limited. We do not advertise or imply a CSAM-detection product capability.
8. **No direct user interaction on apparent CSAM.** When a job enters this branch, the user-facing outcome is "the Service cannot process this request" without revealing the §4.6 routing or §2258A evaluation. The user is NOT told that they are under a CSAM evaluation. Any user follow-up is handled by counsel, not by Support.
9. **Auditability.** Every transition into the §4.6 branch, every viewer access, every preservation-extend / deletion action, and every NCMEC submission is logged with `actor_id_hash`, `review_id`, timestamp, and a signed audit hash. The audit log is read-restricted and not surfaced to engineering or support; counsel and the named compliance owner are the only standing readers.
10. **Coverage of non-US jurisdictions.** This branch is US-default. EEA / UK / CH / other jurisdictions apply their own frameworks (e.g. UK IWF, EU INHOPE / NCMEC EC partner, German ZMI / jugendschutz.net). For each non-US jurisdiction where the Service is offered, the operator MUST obtain counsel confirmation of the equivalent reporting / preservation framework and document the mapping in this §4.6 before any user from that jurisdiction is onboarded. Until documented, the §4.6 branch defaults to US statutory framing only.
11. **Operational readiness gate.** The §4.6 branch is `BLOCKED` from live operation until each of the following is true: (a) Owner + counsel confirms §2258A applicability; (b) a `legal/safety` role with auditable credentials is named in writing; (c) the restricted-access queue + audit log are implemented in the Data Contract; (d) the NCMEC submission process is documented; (e) the user-facing copy (Privacy §8, Terms §7) reflects §4.6 wording and does NOT make an "automatic deletion" or "automatic detection" claim. Until all five are true, any flag that would have routed to §4.6 is logged in audit (`DF-10`) with a `pending_legal_review` marker and the image / metadata remain under the §4.1 general NSFW rules.

**Cross-references:** Privacy `§5` (children + third-party subjects), Privacy `§7` (moderation coverage limits), Privacy `§8` (law-enforcement requests — cites §4.6 and does NOT claim "we automatically delete CSAM"), Terms `§7` (moderation), Terms `§10` (prohibited uses). Refund policy MUST NOT apply to apparent-CSAM routings (those jobs are `rejected` per §4.1 and never charged, but they do not produce a refundable chargeable event in the first place).

**What this branch is NOT:** it is NOT a CSAM-detection product; it is NOT a commitment that any specific moderation call will produce a specific outcome; it is NOT a substitute for legal counsel.

### 4.7 Owner override — internal authoring pipeline only

The Owner decision recorded in `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` (`ACTIVE_OWNER_OVERRIDE`) is the binding current truth on what is permitted under the §4.5 no-self-host / no-redistribute / no-fine-tune hard-bans. This section is the canonical full-text binding scope and the explicit out-of-scope enumeration.

**Scope (what the override permits).** Under the §4.5 hard-bans, the Owner decision authorizes ONLY the following internal, non-public, non-billable, non-deployed work, all without a second Owner action:

1. **PRD / contract amendments** required by upstream changes. The override does NOT authorize rewriting the factual finding in §3.1 / §4.5 or `fal-codeformer-commercial-use-verification.md` — the hosted-API commercial usability under `fal.ai`'s first-party `Commercial use` model label + Terms §4(b) and the upstream LICENSE fact remain on the public record per the 2026-08-22 / 2026-08-23 first-party evidence.
2. **苏笔 05 Copy authoring** — drafting English copy for `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/about`, `/contact`, `/faq`, `/old-photo-restorer` (phase-2 gated), `/group-photo-face-restoration` (phase-2 gated), `/black-and-white-photo-restoration` (phase-2 gated). Copy must keep the `AI may add plausible details not in the original` safe-hat, must NOT name CodeFormer in user-facing copy (per `claims-and-forbidden-language.md` §2), and must NOT include any language that misrepresents the override as a third-party license grant.
3. **苏设计 06 Stitch design-source generation** — invoking Stitch to produce page designs against the accepted Copy. The output of 06 is a design-source package + an Owner G2 reviewable artifact; 06 itself is design-time authoring, not production. No CodeFormer API call, no `FAL_KEY`, no paid inference, no public URL, no `/sitemap.xml` entry, no public deployment.

**Stage gate at the end of 06.** Stitch completion MUST stop at Owner G2 (Design Review). The override does NOT authorize:

- Owner G2 acceptance;
- 07 API / Data Contract creation or approval;
- 08 frontend / backend implementation (no Worker / Pages / R2 / D1 / Queues writes, no paid inference integration, no Stripe live key, no `FAL_KEY` activation, no production secrets);
- 09 Triple Gate review (苏策 QA + 苏引 SEO_GO + 苏盾 Compliance_GO);
- 10 private implementation QA;
- BA1 paid benchmark execution (paid benchmark remains an independent Owner authorization per `model-benchmark-contract-v6.md` §11 and PRD v7 §16.1);
- any public surface: paid tier, public free tier, public beta / preview / early access, public landing page or marketing that names CodeFormer, public analytics on a CodeFormer inference surface, public SDK / embed, public `llms.txt` entry, public `Share-for-support` flow;
- any deployment / DNS / custom-domain / `robots.txt` / `sitemap.xml` / index / production payment activation / real-user photo processing.

**What the override is NOT.** The override is NOT a license grant, NOT a license interpretation, NOT a public statement, NOT a representation to any third party, NOT a substitute for Path A (written `sczhou` / S-Lab grant) or Path B (migration to a commercially licensed alternative model). It MAY NOT be presented internally or externally as any of those. The `owner_override_not_licensed=true` metadata on the `S-06` and `S-16` rows in `third-party-service-matrix.csv` is preserved verbatim, with full provenance, and is the binding source-of-truth that the override is NOT a third-party license.

**No new Owner action required before 05 / 06.** The override is a **standing** authorization for the scoped pipeline; no per-stage re-issuance is required to advance from current state into 05 or from 05 into 06. Crossing into any out-of-scope stage requires a fresh, separate, written Owner decision recorded in `control/owner-decisions/`; the current `owner-build-and-billing-override-2026-08-19.md` is NOT such a decision and MUST NOT be cited as one.

## 5. Restricted human review and customer support isolation

- The reviewer's permission set is limited to the review queue (DF-17) and the audit table (DF-10). They cannot download the original image. They see only a **server-side rendered ephemeral thumbnail** keyed to `ReviewQueue.review_id + reviewer_id + window_end`. Default window ≤ 24h `PROPOSED_PENDING_OWNER` (`pending-OD-07`).
- Customer support does NOT have access to user images. Support sees `asset_id` and metadata only.
- **`/contact` does NOT accept image attachments — period.** There is no alternate flow in v0/v1. If a user wants to discuss a specific image with support, support refers the user to the documented deletion / abuse / takedown paths that do not require sending the image. Adding a future "consented support asset" flow requires its own consent, bucket, TTL, permission, and audit contract, written in advance and approved by 苏盾 + counsel. It is not in this contract.
- DF-17 thumbnails are streamed (not stored on the R2 private bucket, not in any analytics provider, not in any cache); they automatically purge at `window_end`. Reviewer activity is logged in `DF-10` with `moderation_call_id`, `review_id`, `actor_id_hash`, outcome (`pass` / `reject` / `escalate`), timestamp.

## 6. Rate limiting, abuse, and security

Defaults are committed in this contract; the actual thresholds live in the Data Contract (07).

| Action | Default | Source |
|---|---|---|
| Upload per IP per hour | `{rate-limit-upload-pending-07}` | Data Contract |
| Generation per user / per IP per day | `{rate-limit-generation-pending-07}` | Data Contract |
| Download attempts per signed URL | 1 (signed URL is single-use) | PRD §12 |
| Deletion requests per account per day | `{rate-limit-deletion-pending-07}` | Data Contract |
| Login attempts per IP | `{rate-limit-login-pending-07}` | Data Contract |
| Sensitive endpoint (delete / download / refund) | Same as above | Data Contract |
| Bot management | Cloudflare Turnstile / Managed Challenge | Cloudflare |

## 7. Deletion, lawful preservation, and data subject rights

- Default deletion trigger: user submits a request at `/contact` (with verification) or from `/account` (signed in).
- Cascade: original image + generated result + thumbnail + cache + database reference. The analytics layer holds only pseudonymous session-level aggregates (per `DF-14` and §3.1 of `cookie-analytics-draft.md`); the analytics events are pseudonymous at write time and there is **no `analytics asset reference` to cascade** because linkable IDs are forbidden at the analytics layer by §11.1 and `DF-14.forbidden_fields`. **The deletion-request audit-hash retention window is `PROPOSED_PENDING_OWNER` (`pending-OD-07`); it is NOT permanently committed by this contract.**
- Lawful preservation override: where we receive a valid legal hold / law enforcement request / pending litigation notice, we preserve the minimum necessary data for the duration of the hold. We document the request, the scope, the verifier, and the expiry in the audit table.
- Tax / financial override: payment and credit records are retained for the period required by tax law. We anonymize or remove associated personal data where the tax purpose allows.
- Data subject rights: see `privacy-draft.md` §9. We respond to access / correction / deletion / portability / restriction requests within the period required by the user's jurisdiction. **The response window is `PROPOSED_PENDING_OWNER` (`pending-OD-06` / `pending-OD-07`); no default response window is committed until Owner confirms.**

## 8. Legal page drafts (deliverable)

|| Draft | Status | Authoritative source | Gate |
|---|---|---|---|---|
|| `legal/privacy-draft.md` | 苏盾 draft, owner + lawyer review pending | PRD §7, §8, §9, §13 | Compliance Gate + 04A + lawyer |
|| `legal/terms-draft.md` | 苏盾 draft, owner + lawyer review pending | PRD §2, §5.5, §9, §10, §13 | Compliance Gate + 04A + lawyer |
|| `legal/refund-draft.md` | 苏盾 draft, owner + 苏账 + lawyer review pending | PRD §6.2, §10.5, §13.2; 04A contract | 04A accepted + Compliance Gate + lawyer |
|| `legal/cookie-analytics-draft.md` | 苏盾 draft, owner + lawyer review pending | PRD §8, §9.2; analytics provider | Analytics provider selected + Compliance Gate + lawyer |

### 8.0 Public-render contract (binding for downstream Copy / Stitch / QA / 苏盾)

The legal drafts under `legal/` are the **authoritative text authority** for the public `/privacy`, `/terms`, `/refund`, and `/contact` routes. Stage 09D Copy proposed verbatim rendering. The binding fidelity rules are:

1. **Plain-paragraph sections** (e.g. Terms §1 "Acceptance", §11 "Disclaimers", Privacy §1 "Who we are", Refund §1 "Summary") — semantic fidelity is required; byte-for-byte Markdown source rendering is NOT required. The public page must convey every binding clause, condition, placeholder, and limitation in the same order and with the same meaning, but it MAY use the runtime legal-text renderer's paragraph-array simplification (`apps/web/src/lib/legal-text.tsx`) provided the simplification does NOT omit any clause or contradict any `pending-OD-XX` / `PROPOSED_PENDING_OWNER` placeholder.

2. **Tables and lists** (e.g. Privacy §2.1 / §2.2 / §6, Cookie §2, Refund §3) — row-for-row fidelity is required. Every row in the legal-draft table MUST appear in the public page with the same row count, same column count, and same cell content (modulo `{placeholder}` rendering). Substituting bullet-list for a table requires a per-row Owner-approved simplification table recorded in the legal draft (see §8.0.2 below).

3. **Subheadings** (e.g. "### 8.4 Open-source and model notices") — heading text and hierarchy must match the legal draft. Renaming a section heading (e.g. "### 8.4 Open-source and model notices" → "### 8.4 Providers") requires Owner sign-off; the runtime renderer may not silently rename headings.

4. **Code / backtick tokens** (e.g. `fal-ai/codeformer`, `OpenAI omni-moderation-latest`, `succeeded`, `generation_succeeded`, `{Brand}`) — must render as code / `<code>` elements, not as inline italics / bold / plain text. The placeholder renderer's `data-testid="backtick-warning"` signal is the regression guard for stray literal backticks in the runtime HTML.

5. **Provider / model identifiers** — bound by `claims-and-forbidden-language.md` §2.1 (legal-vs-marketing split). Legal pages may name `fal-ai/codeformer` and `OpenAI omni-moderation-latest` when paired with the binding limitation / pending-Owner / fail-closed / `BLOCKED` posture in the same sentence or adjacent clause. Marketing pages may NOT.

6. **Owner placeholders** — every `{...}` token in the legal draft MUST render as a literal `<code>` element in the runtime page. The renderer (`apps/web/src/lib/legal-text.tsx`) is the contract-enforcement layer; substituting a concrete value for any placeholder is a `Compliance_NO_GO` defect. Effective-date placeholders (`pending-Owner-Release-Gate` etc.) MUST remain.

7. **Document-control metadata** — `Last updated: 2026-08-18`, `Owner of record: pending-Owner-Operator-Entity`, `Mirror sources: ...` etc. are **internal-document metadata** and MUST NOT appear in the user-facing public body unless explicitly required. They MAY appear in the page footer / `<head>` `<meta>` or as a separate compliance-document footnote. The effective-date placeholder MUST remain visible somewhere in the user-facing page (typically as the page's `Effective date: ...` line).

8. **Stale language** — old wording that contradicts the current binding contract (e.g. `succeeded → downloaded`, `weekly free`, `1 per week`, `refresh on the same day each month`, `permanent audit hash`, `default 30 days`, `non-linkable aggregates`) is FORBIDDEN in both the legal drafts and the rendered public pages. The R3 / R4 / R5 / R7 / R8 negative tests (T11..T32) and the R4-specific tests added in `scripts/04b_r3_negative_tests.py` (T33..T36) enforce this.

### 8.0.1 Stale charge-semantics — required invariant

The binding charge semantics, recorded in `legal/terms-draft.md` §5 + `legal/refund-draft.md` §1 / §2 / §2.1, are:

- **Debit exactly once on durable `generation_succeeded`**, idempotency by `job_id`.
- **Download, re-download, signed-URL regeneration, signed-URL re-issue = zero-debit**.
- **Failed / timed_out / rejected (input moderation) / moderation-rejected / `blocked_at_output` / cancelled-before-provider = zero-debit + no trial consumption**.
- **Free = one-time trial, 1 per IP per lifetime, never refreshes on any weekly / monthly / recurring cadence**.

The following phrases are FORBIDDEN in both the legal drafts and the rendered public pages:

- `succeeded → downloaded`
- `We charge only on succeeded → downloaded`
- `succeeds AND is downloaded`
- `1 per week` / `1/week` / `once per week` / `weekly free preview`
- `refresh on the same day each month`
- `monthly reset` / `weekly reset` (in the free-trial context)

The negative-test harness T33 (R4-specific) enforces this invariant by grep against the current legal drafts.

### 8.0.2 Owner-approved simplification table — format

If the Owner / counsel approves a per-clause simplification (e.g. replacing a 10-row retention table with a 3-bullet summary), the simplification must be recorded as a `Simplification table` sub-section inside the legal draft, in this exact format:

```
### {N}.{M} Simplification table (Owner-approved, {YYYY-MM-DD})
| Draft clause | Public surface | Allowable compression | Forbidden compression |
|---|---|---|---|
| Privacy §2.1 row 1 (Original uploaded image) | bullets, 1 per category | category rename | dropping the "magic bytes" / "MIME" / "size" / "pixel" validation chain; dropping the `{max-mb-pending-Owner}` placeholder |
```

A simplification that is NOT recorded in this table is `Compliance_NO_GO`. The simplification table is the binding Owner sign-off surface for any compression that drops table rows.

### 8.1 Route contract for legal pages

- Canonical route: `/privacy`, `/terms`, `/refund`, `/contact`, `/about`. Aliases are forbidden; if added, 308 redirect to canonical. This is the 04B route contract; SEO/IA may add additional routes or modify non-canonical surfaces, but the five canonical routes MUST remain reachable at the canonical URL.
- **During `public_indexing = false` (the current hold posture)** the canonical legal routes (`/privacy`, `/terms`, `/refund`) MUST render HTTP 200, MUST emit `noindex,follow` in BOTH `<meta name="robots">` and the `X-Robots-Tag` header (the `follow` directive is required so outbound links remain crawlable for engineer / reviewer inspection); `sitemap.xml` MUST return HTTP 200 but MUST NOT contain any public-route URL entry while the hold is in force; `robots.txt` and `llms.txt` MUST return HTTP 200 / be crawlable; no GSC / Bing Webmaster Tools / IndexNow / third-party crawl / index / submission API call may fire against any public surface. This is the binding contract while `public_indexing = false`.
- **Post-flip posture (when a separate Owner Gate records `public_indexing = true`)** the canonical legal routes (`/privacy`, `/terms`, `/refund`) will be required to render HTTP 200, with NO `noindex` directive, and WILL be required to appear in `sitemap.xml`. That post-flip requirement is documented here for the §11.0 release-Gate reviewer only; it is NOT the current binding contract and MUST NOT be treated as live today. The 04B gate does NOT unilaterally freeze SEO indexing decisions on `/about` or `/contact`. `/about` and `/contact` are canonical and must be reachable from the footer; their index/noindex status is decided by 苏引 (SEO/IA) per the SEO/IA freeze, NOT by 04B. If 苏引 chooses to keep `/contact` non-indexable (e.g. to avoid low-quality doorway pages), that decision is logged in the SEO/IA freeze and is consistent with this contract.
- All five pages must be reachable from the footer of every indexable page, and must be reachable from the upload-time notice on `/`.
- All five pages must contain a "Last updated" date and a "Contact" link to `/contact`.
- `/refund` must be consistent with the failed-job logic in the Data Contract; if the Data Contract changes after the private pricing acceptance, `/refund` must be updated before the change is live.
- **Pricing authority and paid-live boundary:** `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` records the monthly subscription pricing structure as `PRICING_DONE_ACCEPTED_PRIVATE`, for private copy and implementation only. Stripe is `SELECTED` for the paid path and is in Test Mode; the live Stripe API key is NOT activated and `paymentEnabled` is `false`. The pricing authority does **not** authorize any paid-live value, checkout flow, payment activation, deployment, DNS, indexing, or public release; the §4.7 Owner override also does **not** authorize paid-live activation. Until Owner dated signoff, Compliance release freeze, and BA1 real billing calibration are all recorded, no paid-live value, checkout flow, payment activation, deployment, DNS, indexing, or public release is authorized. The `/refund` page describes the binding charge semantics that will apply once the paid path is live; it does NOT return billing numbers, link to a working checkout, or accept a paid request today. The legal drafts explicitly state that the paid path is not live.
- **SEO indexing hold (search-engine submission NOT live, `public_indexing = false`).** The 04B Contract Gate does NOT authorize public indexing or any search-engine submission. `public_indexing` is `false` (not live) until a separate Owner Gate records `public_indexing = true` after lawyer sign-off, full private → public copy re-review, and `robots.txt` / `sitemap.xml` / `noindex` directives re-confirmed against the same boundary. Until that Gate: Google Search Console (GSC) submission is NOT live; Bing Webmaster Tools submission is NOT live; IndexNow submission is NOT live; no third-party crawl / index / submission API or scheduled job may fire against any public surface. Machine-readable files (`robots.txt`, `sitemap.xml`, `sitemap-*.xml`) MUST remain HTTP 200 / crawlable so engineers and reviewers can inspect them, but `sitemap.xml` MUST NOT contain public-route URLs while the hold is in force; legal-route URLs may appear only when the same Owner Gate flips `public_indexing` to `true`. The canonical legal routes themselves render `noindex,follow` during `public_indexing = false` (the `nofollow` directive is NOT used — the page is held out of the index but links remain crawlable so engineers and reviewers can inspect outbound references); HTML `<meta name="robots">` and the `X-Robots-Tag` header MUST agree. The Service does NOT claim any live indexing or submission outcome. Specifically: NOT live to claim `indexing live`; NOT live to claim `public indexing enabled`; NOT live to claim `crawled and indexed`; NOT live to claim `public submission active`; NOT live to claim `sitemap submitted to Google`; NOT live to claim `sitemap submitted to Bing`; NOT live to claim `IndexNow submission live`; NOT live to claim `GSC submission live`. These claims are forbidden in any user-facing copy, legal draft, schema, JSON-LD, or readme until the public-indexing Gate flips.

## 9. Forbidden language (deliverable)

`claims-and-forbidden-language.md`. This is the binding list. Sections:

- §1 hard-banned phrases (any user-facing text)
- §2 conditional phrases (require evidence on file)
- §3 visual banned patterns (苏设计 must honor)
- §4 schema / JSON-LD banned properties
- §5 mandatory safe-hat sentences per surface
- §6 canonical phrase-level replacements
- §7 Copy Freeze reviewer checklist (苏笔)
- §8 Compliance reviewer checklist (苏盾)
- §9 discrepancy resolution

The list mirrors the upstream PRD's NOT-DO and Visual brief. It is the source of truth for copy review.

## 10. Risk grading (P0 / P1 / P2)

### 10.1 P0 — cannot ship

|| ID | Risk | Mitigation | Owner |
||---|---|---|---|
|| `C-RISK-01` | `fal-ai/codeformer` source code / weights downloaded, self-hosted, modified, redistributed, or fine-tuned by the Service | The Service accesses `fal-ai/codeformer` ONLY through `fal.ai`'s hosted API endpoint under the `fal.ai` first-party `Commercial use` model label and `fal.ai` Terms of Service §4(b). The Service does NOT download, self-host, modify, or redistribute `fal-ai/codeformer` or `sczhou/CodeFormer` source code, weights, container images, or derivative binaries. Any such activity requires a separate written grant from `sczhou` / S-Lab (the upstream LICENSE authority) before implementation. The hosted-API integration is commercially usable but is NOT a license grant from the upstream LICENSE authority | Owner + 苏盾 |
|||| C-RISK-41 | Owner override (`owner-build-and-billing-override-2026-08-19.md`) misrepresented as a third-party license grant, OR cited as authorization for 07 / 08 / 09 / 10 / BA1 / public release / paid API / real-user photo / photos (i.e. real-user photo processing of any kind) / deploy / DNS / index / payment activation | §4.7: the override is scoped to internal authoring pipeline (PRD / Copy / Stitch) ONLY; it is NOT a license grant, NOT a license interpretation, NOT a public statement, NOT a substitute for Path A or Path B; the `owner_override_not_licensed=true` metadata on S-06 / S-16 is preserved verbatim | Owner + counsel + 苏盾 |
|| `C-RISK-02` | Privacy / Terms / Refund text not reviewed by qualified lawyer | Lawyer sign-off before any legal page is public | Owner + lawyer |
|| `C-RISK-03` | OpenAI `omni-moderation-latest` is presented as complete CSAM / illegal / minor detection | Explicit disclosure in privacy / terms / FAQ / upload-time notice that the endpoint is limited (`image-supported` ≠ `text-supported`, `sexual/minors` text-only; `harassment*` / `hate*` / `illicit*` also text-only) and supplemented by abuse handling + rate limits + restricted human review + law-enforcement process + §4.6 apparent-CSAM branch | 苏盾 |
|| `C-RISK-04` | Real user photos used as benchmark input | Benchmark uses `legal_sample_manifest` only; per-asset triage; never use real customer photos | 苏策 + 苏盾 |
|| `C-RISK-05` | Domain / DNS / deployment / payment activation / public release without Owner explicit | All five actions are owner-only and not authorized by 04B | Owner |
|| `C-RISK-06` | A banned phrase from `claims-and-forbidden-language.md` §1 ends up in user-facing copy | Copy Freeze gate + 苏盾 Compliance Gate | 苏笔 + 苏盾 |
|| `C-RISK-07` | Schema includes invented `aggregateRating` / `review` / `price` / `userCount` | Copy Freeze gate + 苏盾 Compliance Gate; schema-banned list | 苏笔 + 苏盾 |
|| `C-RISK-08` | Retention periods published before `OD-06` / `OD-07` decisions are made | Privacy / Refund pages stay in draft form with `pending-OD-XX` placeholders until decisions land; §11.4 explicitly tiers `PROPOSED` vs `FACT` | Owner + 苏盾 |
|| `C-RISK-09` | Analytics loaded without consent in EEA / UK / CH | Cookie consent banner with analytics OFF by default; GPC honored; Consent Mode v2 + per-region gating; analytics provider selected to match the consent flow | Owner + 苏盾 |
|| `C-RISK-10` | An image with an identifiable minor is retained longer than 24h without additional safeguards | Minor subject photo default retention = 24h `PROPOSED_PENDING_OWNER`; moderation flag triggers restricted review; §4.6 apparent-CSAM branch is the operational handling | Owner + 苏盾 |
|| C-RISK-26 | Output moderation downgrades to `low_confidence` instead of fail-closing | §4.1 step 6 + §4.4 explicitly forbid any `low_confidence` UI state that still shows the result | 苏盾 + 苏设计 |
|| C-RISK-27 | `legal-sample-manifest.csv` row-count drift (header ≠ rows) re-occurs; or policy prose is smuggled into a CSV row | Validator runs `len(header) == len(every_row)` + asserts no row contains policy prose; policy is in `legal-sample-admission-policy.md` | 苏盾 + 验证脚本 |
|| C-RISK-28 | Analytics events leak `moderation_*` fields OR linkable IDs (`asset_id`, `order_id`, `deletion_request_id`, `client_upload_id`, `signed_url_id`, `payment_provider`) | DF-14 forbidden-fields list extended to include the linkable-ID set; double strip (client helper + Worker post-strip); only bucketed fields reach the analytics provider | 苏盾 + 苏笔 + 前端 |
| C-RISK-31 | Marketing or schema implies the Service has a license grant from `sczhou` / S-Lab, or markets CodeFormer as `endorsed by sczhou` / `powered by sczhou` / `official CodeFormer` / `cleared for production` outside the legal surface; or represents `fal.ai` hosted-API integration as itself a license grant from the upstream LICENSE authority | §4.5 hard-bans downloading, self-hosting, modifying, redistributing, or fine-tuning the upstream model source code, weights, container images, or derivative binaries; §4.5 preserves the upstream LICENSE fact on the public record; `claims-and-forbidden-language.md` §2.1 confines provider identification (`fal-ai/codeformer`, `OpenAI omni-moderation-latest`, `sczhou/CodeFormer`, Cloudflare stack) to the legal surface and pairs each with the binding limitations; the `owner_override_not_licensed=true` marker on S-06 / S-16 is preserved verbatim with full provenance; the hosted-API integration under `fal.ai`'s first-party `Commercial use` model label is a commercial relationship with `fal.ai`, NOT a license grant from `sczhou` / S-Lab | Owner + counsel + 苏盾 |
| C-RISK-32 | Output moderation absent or unavailable leads to display (instead of fail-closed block) | §4.4: `S-08` enabled-but-unavailable → `blocked_at_output`; `S-08` disabled / not configured → `S-07` (`OpenAI omni-moderation-latest`) is still mandatory on the generated image and any unavailable / hit / timeout / unvalidated version / malformed body also → `blocked_at_output`; `S-08` disabled does NOT relax the `S-07` mandatory output call; pixel/size sanity is STRUCTURAL-only and cannot substitute for content moderation per §4.4 step 3 | 苏盾 + 后端 |
| C-RISK-33 | OpenAI image-supported category table is mis-stated (e.g. `hate` / `harassment` / `illicit` written as image-supported when they are text-only) leading to false product claims or false audit assertions | §4.3 re-states the OpenAI moderation reference page (retrieved 2026-08-18) verbatim; `harassment*` / `hate*` / `illicit*` / `sexual/minors` all **Text only**; `sexual` / `self-harm*` / `violence*` are **Text and images** | 苏盾 + QA |
| C-RISK-34 | US apparent-CSAM (18 U.S.C. §2258A) handling absent or conflated with general NSFW; ordinary Support / first-line human review exposed to apparent CSAM material | §4.6: preservation authority is `§2258A(h)` (90-day, counsel-confirmed scope/duration); `§2258B` is a **limited-liability safe-harbor**, NOT the preservation obligation source; NCMEC CyberTipline submission is executed by the Owner-named and Owner-authorized compliance / legal-safety lead following a counsel-confirmed applicability, scope, and process (counsel still confirms the §2258A trigger, scope, and timing; the submission itself is performed by the Owner-authorized compliance / legal-safety lead, NOT by ordinary Support / engineering / first-line human review, who are forbidden from submitting or accessing apparent-CSAM material); dedicated restricted-access preservation queue, audit-logged viewer list, time-boxed retention, no public-facing "automatic detection / deletion" claim, operational-readiness gate | Owner + counsel + 苏盾 |
| C-RISK-35 | `/contact` accepts customer image attachments (or `Share for support` flow re-introduced) | §5: `/contact` does NOT accept image attachments — period; no alternate consent flow exists in v0/v1 | 苏盾 + 前端 |

Total: 19 P0 risks (18 covering all critical compliance boundaries + 1 `C-RISK-41` owner-override-misrepresentation). Each is either `closed` (with a documented mitigation in this contract), `open` (with the owner / gate that must close it), or `BLOCKED` (cannot close until upstream input lands).

### 10.2 P1 — must be fixed or clearly disclosed before ship

|| ID | Risk | Mitigation | Owner |
||---|---|---|---|
|| C-RISK-11 | Brand name not yet chosen | Legal pages use `{Brand}` and `{Operator-Legal-Name}` placeholders until chosen; the page is in draft until filled | Owner |
|| C-RISK-12 | Final domain not yet chosen | Canonical URLs use `{final-domain}` placeholder; do not publish pre-domain preview URLs to the public index | Owner |
|| C-RISK-13 | Analytics provider not yet chosen (status `UNKNOWN_PENDING_OWNER`) | Cookie / Analytics draft explicitly `pending-Owner`; the Service is not "ready" until provider + consent flow are decided | Owner |
|| C-RISK-14 | Auth provider not yet chosen | Privacy / Terms drafts list auth provider as `pending-Owner`; default path remains "no login required" | Owner |
|| C-RISK-15 | Email provider not yet chosen | Same as auth; not blocking pre-launch if no transactional email is sent before launch | Owner |
|| C-RISK-16 | Stripe live mode or any checkout flow claimed as active | Stripe is `SELECTED` (Test Mode); the live Stripe API key is NOT activated; `paymentEnabled` is `false`; the legal drafts say the paid path is not live and Stripe is in Test Mode; the legal drafts do NOT display any checkout button as functional | Owner + 苏账 + 苏盾 |
|| C-RISK-17 | DPA signed with Cloudflare / OpenAI / fal.ai | Required for commercial launch in some jurisdictions; tracked as `pending-Owner` | Owner + 苏盾 |
|| C-RISK-18 | Data residency decision for EEA / UK / CH users | Self-hostable providers (Plausible, Umami, Cloudflare Web Analytics) available; decision lives in 11 | Owner + 苏盾 |
|| C-RISK-19 | Audit retention window for restricted human review | **PROPOSED** target: 24h for original-image review window + 180d for audit metadata; both `pending-OD-07` and NOT published until Owner confirms; the contract treats both as `PROPOSED_PENDING_OWNER`, NOT default commitments | Owner + 苏盾 |
|| C-RISK-20 | Law-enforcement process owner | Default in privacy draft §8; not yet named; §4.6 apparent-CSAM branch handles CSAM specifically | Owner + 苏盾 |
|| C-RISK-21 | Identification-verification for deletion requests | Default: email + signed-in token OR email + last-job id + one-time token; not yet locked | Owner + 苏盾 |
|| C-RISK-22 | Image rights representation wording | `/terms` §3 wording is the default; not yet lawyer-reviewed | Owner + lawyer |
|| C-RISK-23 | Indemnification / liability cap | `/terms` §12, §13 uses placeholders; not yet lawyer-reviewed | Owner + lawyer |
|| C-RISK-24 | Cross-border transfer mechanism | Privacy draft §11 marks `pending-Owner-Data-Residency-Decision`; SCCs / adequacy decisions tracked | Owner + lawyer |
|| C-RISK-25 | "AI may add plausible details" UI safe-hat not yet implemented | Required by `claims-and-forbidden-language.md` §5; Copy Freeze + Visual Source + Implementation gates all check this | 苏笔 + 苏设计 + 前端 + 苏盾 |
|| C-RISK-29 | Provider evidence-tier vocabulary mixes status (CONFIRMED / SELECTED / IMPLEMENTED / VERIFIED) with evidence (FACT / PROPOSED / UNKNOWN / BLOCKED) | §3 status vocabulary is explicitly four-stage (`PLANNED` / `SELECTED` / `IMPLEMENTED` / `VERIFIED`); evidence vocabulary is orthogonal (`FACT` / `PROPOSED` / `UNKNOWN_PENDING_OWNER` / `BLOCKED`) | 苏盾 |

### 10.3 P2 — may ship and be followed up

|| ID | Risk | Mitigation | Owner |
||---|---|---|---|
|| C-RISK-36 | Annual transparency report of law-enforcement requests | Default in privacy draft §8; not in P0 launch | Owner + 苏盾 |
|| C-RISK-37 | Self-hostable analytics preferred for EEA | Future improvement; Plausible / Umami / Cloudflare Web Analytics as candidates | Owner + 苏盾 |
|| C-RISK-38 | Add a `compare/gfpgan-vs-codeformer` page after BA1 | Already in PRD phase-2 gate; no compliance blocker | 苏策 + 苏笔 + 苏盾 |
|| C-RISK-39 | Per-asset triage for FFHQ if owner approves | Documented in `legal-sample-admission-policy.md` admission policy; FFHQ remains `UNKNOWN_PER_ASSET` | 苏策 + 苏盾 |
|| C-RISK-40 | Public deletion-request volume dashboard | `pending-Owner`; useful for trust; not in P0 | Owner + 苏运维 |

## 11. Compliance Gate (definition, not execution)

There are now **two** distinct gate names, with strict ordering: the contract-time `04B Contract Gate`, the cross-team `BA1`, and the post-implementation `Release Compliance_GO`. The contract does NOT merge them.

### 11.0 Gate definitions and ordering

| Gate name | Owner | When run | Outcome vocabulary | Pre-condition for success |
|---|---|---|---|---|
| `04B Contract Gate` (a.k.a. `04B Contract DONE_ACCEPTED`) | Independent Compliance reviewer (大内总管 or named substitute) | Once after 苏盾 self-audit `DONE_CANDIDATE` | `Contract_ACCEPTED` / `Contract_NEEDS_REPAIR` | All 04B deliverables in this folder exist; all P0 in §10.1 closed or BLOCKED-on-decision with named owner; legal drafts explicitly `DRAFT — REQUIRES OWNER + LAWYER REVIEW`; no boundary violation; no `pending-OD-XX` silently resolved |
| `BA1` (baseline acceptance 1) | Owner + 苏策 + 苏账 + 苏盾 sign-off | Once after `04B Contract Gate = Contract_ACCEPTED` AND `04A Contract Gate = Contract_ACCEPTED` | `BA1_OK` / `BA1_HOLD` | All 04A + 04B contracts accepted; no P0 open; legal drafts reviewed by lawyer; pricing/refund drafts frozen by 04A |
| `Release Compliance_GO` (a.k.a. `Compliance_GO`) | Independent Compliance reviewer + lawyer sign-off on every legal page | Once after `BA1_OK` AND implementation verified in staging AND the Owner Gate flips `public_indexing = false → true` | `Compliance_GO` / `Compliance_NO_GO` | Implementation matches contract: route contract §8.1 verified for the **post-flip** posture (HTTP 200, no `noindex` on legal routes, `sitemap.xml` includes legal routes); analytics CSP verified; moderation chain verified end-to-end; legal-page copy matches POST-implementation realities (provider names, retention numbers, regions); §8.1 pre-indexing hold posture (legal routes `noindex,follow`, empty sitemap, no submissions) is no longer in force |

**BA1 ordering rule**: `04B Contract Gate` and `04A Contract Gate` are independent; both can run in parallel. `BA1` runs AFTER both. The Compliance Gate for `Compliance_GO` runs AFTER `BA1_OK`.

### 11.1 `04B Contract Gate` criteria

These are the criteria the orchestrator (大内总管) checks when deciding `04B Contract Gate = Contract_ACCEPTED` vs `Contract_NEEDS_REPAIR`. They are NOT the `Release Compliance_GO` criteria (§11.0 separates the two gates).

1. `data-flow-inventory.csv` exists, has the documented columns, every row has exactly the documented column count (validator enforced), and matches the PRD §7 / §8 / §9 fields.
2. `third-party-service-matrix.csv` exists, has the documented columns (`service_id, service_name, role, status, data_shared, purpose, processing_region, processing_region_evidence, retention_default, retention_owner_decision, dpa_signed, dpa_signed_evidence, training_use, training_use_evidence, exit_path, page_disclosure, owner, evidence_status, notes` = 19 columns verified), and the rows cover every service the engineering plan will use. Every row's evidence tier is one of `FACT / PROPOSED / UNKNOWN_PENDING_OWNER / BLOCKED`; no row mixes them. **`IMPLEMENTED` and `VERIFIED` statuses are NOT accepted in this contract review; they require independent reviewer promotion.**
3. `legal-sample-manifest.csv` exists as a **header-only CSV** (zero admitted rows). The policy prose lives in `legal-sample-admission-policy.md`. The manifest's `record_type` (when added) distinguishes `policy-row` from `admitted-asset-row`; today, only the header is present. The manifest itself does NOT mix policy prose into asset rows.
4. `legal/privacy-draft.md`, `legal/terms-draft.md`, `legal/refund-draft.md`, `legal/cookie-analytics-draft.md` exist, mirror the inventories, contain `pending-OD-XX` placeholders, and are explicitly marked `DRAFT`. Privacy §2.3 / §6 / §11 / §12 wording reflects "IP is received at the network layer (Cloudflare / edge) but not persisted and not sent to Analytics" — not a "never collect precise IP" claim that contradicts the network reality.
5. `claims-and-forbidden-language.md` exists, mirrors PRD §5.5 / §10.4 / §15.1–§15.3, has the Copy Freeze + Compliance reviewer checklists, and the safe-hat sentences align with §4.3 (image-supported ≠ text-supported; `sexual/minors` text-only).
6. This `compliance-contract.md` exists and contains the risk grading and the `04B Contract Gate` definition (§11 + §11.0).
7. The `04B Contract Gate` itself is executed by an independent reviewer (大内总管) — not by 苏盾 in isolation. 苏盾 is one party, 苏策 is another (PRD-correctness), 04A is the third (pricing correctness). Cross-input is allowed but no single party is the business-acceptance authority for all three Gates.
8. Lawyer sign-off on all four legal drafts is recorded in writing before the page goes live. (Independent of `04B Contract Gate`; lawyer sign-off is a precondition for `BA1_OK` and `Release Compliance_GO`.)
9. Every third-party processor in production has been verified to its `evidence_status` tier in `S-XX` rows. The §4.5 hard-bans on downloading, self-hosting, modifying, or redistributing CodeFormer source code, weights, or container images cannot be bypassed by Engineer request; the `04B Contract Gate` treats any such activity as a hard block until `sczhou` / S-Lab grants written permission in `S-16.notes`.
10. The legal page route contract (§8.1) is verified in staging during the `public_indexing = false` hold: canonical legal routes (`/privacy`, `/terms`, `/refund`) return HTTP 200 with `noindex,follow` in BOTH `<meta name="robots">` and the `X-Robots-Tag` header; footer links resolve; `robots.txt` and `llms.txt` return HTTP 200 / crawlable; `sitemap.xml` returns HTTP 200 with zero public-route URL entries. The post-flip posture (no `noindex`; legal URLs in `sitemap.xml`) is NOT a current-binding contract and MUST NOT be claimed as live.
11. The `claims-and-forbidden-language.md` §1 hard-banned list is `grep`-clean in the current copy of `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/about`, and `/contact` (as applicable per page).
12. The schema (when produced) passes the schema-banned list in §4 of the forbidden-language file.
13. **DF-14 invariant**: `analytics_event` row is verified to NOT contain `moderation_endpoint`, `moderation_latency_ms`, `moderation_categories_flagged` (in any form: name / boolean / hash / count / flag). The validator enforces this against the forbidden-fields cell.
14. **Manifest canonical posture**: `legal-sample-manifest.csv` has exactly the header row and zero content rows. Any content row that resembles policy prose is rejected by the validator.
15. **License hard block** — confirmed at this Gate: the §4.5 hard-bans on downloading, self-hosting, modifying, or redistributing CodeFormer source code, weights, or container images, on fine-tuning or retraining the upstream model weights, and on distributing `fal-ai/codeformer` outputs as if they were granted by the upstream LICENSE authority, remain binding regardless of billing status. The Service's hosted-API integration under `fal.ai`'s first-party `Commercial use` model label + Terms §4(b) is commercially usable but is NOT a license grant from the upstream LICENSE authority. Any public-facing marketing copy that names `CodeFormer`, `sczhou`, or `S-Lab` as a partner, sponsor, or endorser of the Service is hard-banned; provider identification appears only in the legal surface per `claims-and-forbidden-language.md` §2.1.
16. **Output moderation contract**: the moderation chain, as documented in §4.1 + §4.4, requires `OpenAI omni-moderation-latest` (S-07) on BOTH the input image AND the generated output image. `S-08` is supplementary-only and cannot substitute for `S-07`. Unavailability / timeout / unvalidated-version / malformed-body on the output `S-07` call → `blocked_at_output`. Pixel/size sanity checks are STRUCTURAL only and are NOT a substitute for content moderation.
17. **Owner override scoping** — confirmed at this Gate: the Owner decision in `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` (recorded as `ACTIVE_OWNER_OVERRIDE`) is a **scoped** decision defined in §4.7: it authorizes internal authoring pipeline (PRD / contract amendments / 苏笔 05 Copy / 苏设计 06 Stitch design-source generation) ONLY. It does NOT authorize 07 API / Data Contract, 08 frontend / backend implementation, 09 Triple Gate review, 10 private QA, BA1 paid benchmark, public release, paid tier, paid API, real-user photos, deploy / DNS / index / payment activation, public landing / marketing / analytics / SDK / embed / `Share-for-support`, or any public surface. The override is NOT a license grant and MUST NOT be represented internally or externally as one; `owner_override_not_licensed=true` is preserved verbatim on `S-06` and `S-16` rows. Stitch completion MUST stop at Owner G2 (Design Review); no further stage is authorized. The `04B Contract Gate` is `NO_GO` if the override is cited as authorization for any of the explicitly-out-of-scope actions.

If any of these fails, the `04B Contract Gate` is `NO_GO`. If a single P0 risk in §10.1 cannot be closed, the `04B Contract Gate` is `NO_GO`. If the Service is being launched while bypassing the §4.5 hard-bans (download, self-host, modify, redistribute, or fine-tune CodeFormer source code, weights, or container images) or while falsely representing the `fal.ai` hosted-API integration as itself a license grant from `sczhou` / S-Lab, the `04B Contract Gate` is `NO_GO` regardless of other artifacts.

### 11.2 Retention evidence tiering (PROPOSED vs FACT)

Retention windows are not published unless a written source supports them. Every retention window in `data-flow-inventory.csv` is `PROPOSED_PENDING_OWNER` unless:

- it is `FACT` and survives an audit (e.g. `7y tax retention` is `FACT` only after 苏账 obtains a written tax-counsel memo or jurisdictional statute citation; a default 7y commitment is not made here),
- the value is `n/a` (e.g. moderation embedded audit),
- or it is explicitly gated by an `OD-06` / `OD-07` decision.

Sub-tiers used in `retention_default` / `retention_owner_decision`:

| Tier | Meaning | How it appears in legal drafts |
|---|---|---|
| `FACT` | Verifiable from statute / contract / provider ToS without speculation | Treat as the public-facing number, with statute citation where applicable |
| `PROPOSED` | 苏盾 recommends; not yet committed | Publish as the "default" but include a sentence "this is the proposed default; final value depends on Owner + tax / legal review" |
| `UNKNOWN_PENDING_OWNER` | Owner has not decided | Must be a placeholder, never a published number |

### 11.3 IP truncation policy (`/24` — IPv4/IPv6 distinction)

The Service does NOT truncate at a "末段 /24" indiscriminately:

- **IPv4**: `x.y.z.w` → `x.y.z.0/24` is the documented network-layer truncation for security-log purposes **only**. The truncated `/24` is recorded in `DF-09` access log rows and is NOT forwarded to DF-14 (analytics) or any provider that is not the security log. The truncated value never reaches user-facing outputs.
- **IPv6**: `aabb:ccdd:eeff:...` is **not** truncated at `/24`. IPv6 prefixes are unrelated to IPv4 /24 semantics. The Service applies an **operator-defined /56 prefix bucketing** for IPv6 (i.e. retain the global routing prefix up to /56 and zero the rest), or hashes the full address with a per-tenant rotating salt before persisting. The default is `salt + hash` to `/64` (RFC 4291 host-id boundary).
- **Hash strategy**: security logs may store `sha256(salt || ip)`; the salt is per-deployment, rotated quarterly, and never leaves the security log bucket.
- **Scope**: IP-truncation applies **only** to DF-09 access log and DF-10 audit metadata. It does NOT modify DF-01 / DF-02 / DF-03 (image / moderation verdict), which never record IP at all. It does NOT appear in DF-14 (analytics). It does NOT appear in user-facing UI / cookies / signed URLs.
- **Privacy wording alignment**: Privacy / Cookie drafts must say "the network layer (Cloudflare, edge) necessarily receives the precise IP for HTTPS termination and DoS protection; we do not persist the precise IP, and we do not send IP (in any form) to analytics. Security logs use IPv4 `/24` truncation + IPv6 `salt + hash(/64)` per §11.3."

### 11.4 Provider-tier alignment with §3 / S-XX

Every S-XX row's evidence tier (`FACT / PROPOSED / UNKNOWN_PENDING_OWNER / BLOCKED`) is the source of truth. If the third-party matrix says `FACT`, the privacy / terms drafts can publish the value directly. If it says `PROPOSED`, the drafts must be marked "proposed default; final value pending Owner decision". If it says `UNKNOWN_PENDING_OWNER` or `BLOCKED`, the drafts MUST use a placeholder and must NOT publish the value.

Specifically:

- Cloudflare Pages / Workers / R2 / D1 / Queues retention defaults are `PROVIDER_DEFAULT` (factual category; specific log retention period per service is **NOT yet independently verified**: `PROPOSED_PENDING_OWNER`). The `30d logs / 90d recommendation` is `PROPOSED_PENDING_OWNER`.
- **Cloudflare processing region**: `PROVIDER_DEFAULT` (factual that Cloudflare uses an edge network; specific data-residency region requires deployment-time verification → `UNKNOWN_PENDING_OWNER` until deployment evidence is on file).
- fal.ai / OpenAI processing regions are `PROVIDER_DEFAULT` (factually accurate as a category; the specific region is `UNKNOWN_PENDING_OWNER` until operator account region is selected).
- **OpenAI moderation endpoint not-for-training**: FACT per OpenAI published API terms (`https://platform.openai.com/docs/guides/moderation` and OpenAI API Terms of Use, retrieved 2026-08-18). S-07 cell carries this verbatim.
- **OpenAI moderation endpoint free of charge**: FACT per OpenAI published docs for `omni-moderation-latest` when used as a moderation endpoint (retrieved 2026-08-18). Re-verify per release.
- **Stripe 7-year financial retention**: FACT per Stripe ToS / Stripe Data Retention documentation. S-13 cell carries the FACT annotation; the row cites the underlying Stripe documentation URL and retrieved date when first promoted. **The 7y figure is Stripe-default; the Service's INTERNAL D1 copy of payment records has its own retention window (`pending-OD-07`) and is NOT automatically 7y just because Stripe's hosted copy is.**
- `S-16 = LICENSE-authority ledger` (CodeFormer upstream license) is the binding source for §3.1 and §10.1 `C-RISK-01`; the upstream LICENSE text remains on the public record; the §4.5 hard-bans on downloading, self-hosting, modifying, or redistributing CodeFormer source code, weights, or container images are captured in `C-RISK-01` + `C-RISK-31`.

**Anti-self-attestation rule.** 苏盾 can mark a provider `FACT` for an item that is verifiable from provider-published documentation (with URL + retrieved date in the matrix cell). 苏盾 CANNOT mark a provider `IMPLEMENTED` or `VERIFIED` because those require production evidence; 苏盾 is the contract author, not an independent auditor. `IMPLEMENTED`/`VERIFIED` may only be set by an independent reviewer (大内总管 or named second-party) AND only when the matching production evidence is on file (deployment commit hash, network capture, or DPA counter-signed).

The `04B Contract Gate` reviewer's checklist includes: for every `data_id` in `data-flow-inventory.csv`, the matching `S-XX` evidence tier supports the user-facing disclosure word for word (no upgrade, no degradation).

## 12. Independent review and second-party sign-off

`Compliance_GO` is not a self-attestation. It is the result of an independent Compliance Gate run by 大内总管 (orchestrator) who is not the writer of this document. The independent reviewer may add findings, but cannot re-classify P0 as P1 — that is a 苏盾 call subject to Owner override (recorded in writing, see `docs/control/owner-decisions-v7.md` Owner risk acceptance pattern).

## 13. 下游交接 (Downstream handoff)

- 给苏笔 (Copy Freeze): use `claims-and-forbidden-language.md` as the binding list. Do not write copy that fails any of the §1 / §4 / §5 checks.
- 给苏设计 (Visual Source): do not use any visual pattern in §3. The Visual brief in PRD §15.1–§15.3 is authoritative; this list adds enforcement.
- 给前端 (Frontend): render the safe-hat sentences in §5; do not load analytics scripts in jurisdictions that require affirmative consent before consent is granted; honor `Sec-GPC: 1`.
- 给后端 (Backend): implement the moderation chain in §4; implement the deletion cascade in §7; implement the rate limits in §6; do not log the items marked forbidden in the analytics / log forbidden-field list.
- 给QA (QA): use the §7 / §8 reviewer checklists in `claims-and-forbidden-language.md`; verify the §11 Compliance Gate checks 1–12 in staging.
- 给苏运维 (Ops): during the `public_indexing = false` hold, the machine resources (`/robots.txt`, `/llms.txt`) MUST return HTTP 200 and MUST be crawlable; `/sitemap.xml` MUST return HTTP 200 with **zero public-route URL entries** (engineers / reviewers can still inspect an empty / placeholder sitemap); `/robots.txt` MUST NOT be noindex. The canonical legal page routes in §8.1 (`/privacy`, `/terms`, `/refund`) MUST return HTTP 200 with `noindex,follow` in BOTH `<meta name="robots">` and the `X-Robots-Tag` header; legal URLs MUST NOT be in `sitemap.xml` until the Owner Gate flips `public_indexing` to `true`. No GSC / Bing / IndexNow / third-party crawl / index / submission API call may fire. The post-flip posture (legal URLs in `sitemap.xml`, no `noindex`) is documented in §8.1 for the §11.0 release-Gate reviewer only — it is NOT a current-binding contract.
- 给苏策 QA: this contract links to the PRD §10.4 (license fail-closed) and §9 (moderation chain). The QA reviewer must verify that the implementation does not bypass any of the §4 moderation steps.

## 14. 验收清单 (Self-checks — compliance self-audit, before `DONE_CANDIDATE`)

- [x] Every data category in `data-flow-inventory.csv` has a `retention_default` and a `retention_owner_decision` value (either a number or a `pending-OD-XX` placeholder), with `evidence_status` tier (`FACT / PROPOSED / UNKNOWN_PENDING_OWNER / BLOCKED`).
- [x] Every service in `third-party-service-matrix.csv` has `dpa_signed` + `dpa_signed_evidence` and `training_use` + `training_use_evidence` filled with the evidence-tier vocabulary above.
- [x] `legal-sample-manifest.csv` documents the admission policy and has zero admitted samples. **Header and every row have exactly the same column count.**
- [x] Each legal draft mirrors the corresponding upstream section and has `pending-OD-XX` placeholders for every number, period, region, or provider.
- [x] Privacy / Cookie drafts wording reflects network-layer reality for IP (§11.3), not "never collect precise IP".
- [x] Provider evidence tier in `S-XX` rows matches the user-facing disclosure word for word (§11.4).
- [x] The moderation chain in §4 explicitly fails closed at every link. The output side (§4.1 step 6) does NOT degrade to `low_confidence`; it fail-closes (§4.4).
- [x] §4.3 carries the official OpenAI `omni-moderation-latest` category-support table with `image-supported` vs `text-supported` distinction; `sexual/minors` is marked **Text-only** as the source-of-truth product boundary.
- [x] The forbidden language list in `claims-and-forbidden-language.md` covers the upstream PRD's NOT-DO and Visual brief.
- [x] No P0 risk in §10.1 is being silently accepted. Each is either `closed` (mitigation documented), `open` (with the owner / gate that must close it), or `BLOCKED` (the gate cannot close until the upstream input lands).
- [x] No `pending-OD-XX` placeholder is silently resolved with a guessed number.
- [x] This document does not say "lawyer-approved", "GDPR-compliant", "CCPA-compliant", or any equivalent. The lawyer sign-off is a separate gate (§11.0).
- [x] The Gate semantics separate `04B Contract Gate` (this document's outcome), `BA1` (cross-team), and `Release Compliance_GO` (post-implementation). The order is documented in §11.0.
- [x] DF-14 does NOT list any `moderation_*` field (`moderation_endpoint` / `moderation_latency_ms` / `moderation_categories_flagged`) in its allowed-fields vocabulary. The forbidden-fields list extends to all variants.

## 15. Status and gate posture

- This document is `DONE_CANDIDATE` for the **`04B Contract Gate`** (苏盾 self-audit complete; ready for independent Compliance reviewer).
- `04B Contract Gate` outcome vocabulary: `Contract_ACCEPTED` / `Contract_NEEDS_REPAIR`.
- `BA1` requires both `04A Contract Gate = Contract_ACCEPTED` and `04B Contract Gate = Contract_ACCEPTED`. **BA1 is NOT pre-requisite for `04B Contract Gate`.**
- `Release Compliance_GO` (`Compliance_GO`) requires `BA1_OK` AND post-implementation verification. **It is NOT the same gate as `04B Contract Gate`.**
- 苏盾 is NOT the compliance gate business authority for the Pricing Gate. 04A / 苏账 owns Pricing; 苏盾 owns Compliance; they are independent Gates with cross-input allowed but no overlap on acceptance authority.

---

**[DONE_CANDIDATE — `04B Contract Gate` pending independent Compliance reviewer (大内总管) before `Contract_ACCEPTED`]**
