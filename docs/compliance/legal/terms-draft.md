# Terms of Service — Draft (Face Photo Restorer)

> Status: 苏盾 (Compliance) draft for Owner / legal review. NOT legal advice. Frozen in template form only — every field that requires a number, period, region, or product decision is marked `UNKNOWN_PENDING_OWNER` or `pending-OD-XX` until the owner confirms. Copy will not go live until a qualified lawyer signs off, the Compliance release freeze is recorded, and the private pricing authority is accepted only for private copy/implementation; paid-live remains gated by Owner dated signoff and BA1 billing calibration.

## 0. Document control

- Effective date: `pending-Owner-Release-Gate`
- Last updated: `2026-08-18`
- Owner of record: `pending-Owner-Operator-Entity`
- Authoritative upstream: `docs/prd/prd-owner-review.md` §2, §5.5, §9, §10, §13
- Companion documents: `privacy-draft.md`, `refund-draft.md`, `cookie-analytics-draft.md`

## 1. Acceptance

By uploading an image or otherwise using the Face Photo Restorer Service (the "Service"), you agree to these Terms. If you do not agree, do not use the Service.

The Service is provided by `{Operator-Legal-Name}` ("we", "us", "our") under the laws of `{Jurisdiction-pending-Owner}`.

## 2. The Service

The Service is an AI face restoration tool. You upload a photo that contains a human face; the Service sends the photo through safety checks and an AI restoration model, and returns a restored image you can download.

The Service is designed for personal / family / memory-book use, not for:

- Forensic, ID-verification, immigration, or any legal use;
- Producing an image intended to deceive a third party about a real person's identity;
- Any unlawful purpose.

We may decline to process, or may stop processing, any image at our sole discretion, including for safety, legal, or technical reasons.

## 3. Your responsibilities

You confirm, at the moment of upload, that:

1. You have the right to upload and have the Service process the image. This includes the right of any third party whose face is recognizable in the image.
2. The image does not depict child sexual abuse material, non-consensual intimate imagery, or content that is illegal in the jurisdiction you upload from or in ours.
3. The image does not contain content that infringes any copyright, trademark, or other intellectual-property right of any third party.
4. You are not using the Service on behalf of a sanctioned party or for any purpose prohibited by applicable export-control or sanctions law.

If you cannot make all of these confirmations, do not upload.

## 4. AI restoration — important limits

The Service runs an AI model. AI restoration is a probabilistic process. The result:

- May add plausible details that were not in the original photo. We surface this in the upload flow and the FAQ.
- Is NOT a forensic-grade or 100% identity-preserving result. We do not warrant the result is suitable for any identity-verification purpose.
- May fail, in which case no charge is made (see `refund-draft.md`).
- Is the product of the upstream `sczhou/CodeFormer` model and the `fal.ai` host. The upstream model license is "non-commercial use only; commercial use requires contacting contributors". We do not represent that hosting on `fal.ai` is, by itself, a commercial license.

**Commercial-launch fail-closed (binding, at runtime / when the Service is offered to users)**: Until and unless `sczhou` / S-Lab grants written commercial use to the operator (recorded in `S-16` of the third-party processor map), **or** the Service migrates to a model whose LICENSE explicitly permits commercial use, the Service is offered **free of charge only** AND **only on Owner-named internal evaluation surfaces**. Any paid tier is `BLOCKED` while this LICENSE status holds; we will not represent a paid launch while the LICENSE question is open. We do not advertise, index, or demo CodeFormer inference on any public landing page. See `compliance-contract.md` §4.5.

The Owner G2-A1 boundary decision (`control/owner-decisions/owner-g2-a1-fal-hosted-api-development-boundary-2026-08-21.md`) authorizes **development-stage use** of the `fal-ai/codeformer` hosted endpoint architecture under a `Commercial use` label the Owner observed on the fal model page. **It is NOT a release-license grant.** The 2026-08-19 first-party evidence (`docs/compliance/fal-codeformer-commercial-use-verification.md`) records the LICENSE field as "Check model page for current terms" with `UNKNOWN_PENDING_FAL_DOCS` for the FAQ model-specific row and `S-Lab` upstream LICENSE remaining "non-commercial use only"; `S-06` stays `LICENSED_BLOCKED_DEFAULT` with `owner_override_not_licensed=true` preserved verbatim. The authorization chain is **NOT** closed by G2-A1; it remains open until Path A (written `sczhou` / S-Lab grant) or Path B (commercially licensed alternative model) closes the gap.

(The pre-launch internal authoring pipeline — PRD, English Copy authoring, design-source generation — proceeds under the Owner override recorded in `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` per `compliance-contract.md` §4.7; that override does NOT make the Service available to users and does NOT change this clause.)

## 5. Fees and credits

The monthly subscription pricing structure is `DONE_ACCEPTED_PRIVATE` for private copy and implementation under `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`. Every paid-live value remains `PROPOSAL_PENDING_OWNER`; payment and provider integrations remain `disabled`. No checkout flow, provider or payment activation, public release, deployment, DNS, indexing, or live fal call is authorized until all three prerequisites are recorded: Owner dated signoff, Compliance release freeze, and BA1 real billing calibration. Until then, no paid-live flow is implied.

The rules below are the binding charge semantics:

- We debit credits exactly once on durable `generation_succeeded` of a billable unit. Idempotency by `job_id`: one successful generation may debit at most once. The downloadable output and the durable result are produced at the same `generation_succeeded` event; the debit is not deferred to download.
- Download, re-download, signed-URL regeneration, and signed-URL re-issue are **zero-debit** events. Replaying the same `job_id` does not debit again.
- Failed, timed-out, rejected (input moderation), moderation-rejected, `blocked_at_output`, and cancelled-before-provider jobs are **zero-debit**. They do not produce a result, do not consume the one-time trial, and do not enter the paid-debit table.
- A retry that creates a **new** `job_id` and reaches durable `generation_succeeded` is a new billable event; a retry that fails is zero-debit.
- Free access is a **one-time trial** only. It is **1 per IP per lifetime** and **never refreshes** on any weekly, monthly, or recurring cadence. A failed, timed-out, cancelled-before-provider, or moderation-rejected job does not consume the trial; only a durable `generation_succeeded` consumes it once.
- Credits, packs, refunds, and disputes are governed by `refund-draft.md` and the Data Contract.
- We may change prices prospectively with reasonable notice.
- We may refuse any purchase we suspect is fraudulent or abusive.

## 6. Refunds, failures, and disputes

See `refund-draft.md`. In short: failed, timed-out, and rejected jobs are not charged. Charges that have already been made for a failed job are refunded automatically (default) or returned as credits at your election.

## 7. Content moderation and removals

We run `OpenAI omni-moderation-latest` on every uploaded image before the restoration model is invoked. This is the OpenAI image moderation endpoint (free, separate from ChatGPT Plus, images up to 20 MB). It is NOT a complete detection system for CSAM, illegal, or exploitative content — specifically:

- The image-supported category set differs from the text-supported set: `sexual/minors` is supported in the text input path only; the image path does not flag this category reliably.
- We supplement the endpoint with abuse handling, rate limits, takedown, and a restricted human-review back-office (`DF-17`).

We also run a **post-inference moderation pass**: after the AI model returns the generated image, the Service calls `OpenAI omni-moderation-latest` against the generated result (the same `S-07` endpoint, on the output side). This OpenAI output moderation is the primary signal. An optional secondary signal — `fal-ai/imageutils/nsfw` (`S-08`) when enabled — runs in addition, not as a substitute. A hit on either input-moderation or output-moderation:

- Refuses to process the image (input) or blocks display / download / sharing of the result (output).
- Marks the job as `rejected` (input) or `blocked_at_output` (output). There is **no `low_confidence` UI state**; the result either passes the OpenAI output moderation + the safe-hat sentence or does not reach you.
- Preserves minimal audit metadata (moderation call id, category name, boolean verdict, timestamp) for the audit retention window; we do NOT retain the image or the moderation score.
- Unavailability, timeout, unvalidated-model-version, or malformed-body on the OpenAI output call → also `blocked_at_output`. An absent output signal is a hard block, not a logged note.
- Suspends or terminates access for repeat abuse.

The full image-vs-text category table lives in `compliance-contract.md` §4.3.

## 8. Intellectual property

### 8.1 Your content

You retain all rights you already had in the image you upload. By uploading, you grant us a limited, worldwide, non-exclusive, royalty-free license to host, transmit, and process the image solely to operate the Service for you. This license ends when we delete the image per §6 of `privacy-draft.md`, except for the minimal audit metadata.

You confirm you have the rights described in §3.

### 8.2 The Service

The Service, its UI, the model configuration, the parameters, the documentation, and the brand are owned by us or our licensors. You may not copy, reverse-engineer, or resell the Service without our written permission.

### 8.3 Generated result

We claim no ownership of the generated restoration result. We grant you a license to use the result for your personal, non-commercial purposes (and commercial purposes, where you have the rights to the source image). The result is provided "as is" — see §11.

### 8.4 Open-source and model notices

- The default execution candidate is `fal-ai/codeformer` (hosted by `fal.ai`). The upstream `sczhou/CodeFormer` model is licensed for non-commercial use unless we obtain written permission from the contributors.
- The image moderation endpoint is `OpenAI omni-moderation-latest`. ChatGPT Plus does not include the API; we use a separate OpenAI API project.
- The frontend is served by Cloudflare Pages; compute by Cloudflare Workers; storage by Cloudflare R2; structured data by Cloudflare D1; queues by Cloudflare Queues.
- We do not claim endorsement by any of the above providers.

## 9. Account, suspension, termination

- You may stop using the Service at any time.
- If you have an account, you may delete it via `/account` or `/contact`. Account deletion triggers a cascade of asset deletion (see `privacy-draft.md` §6).
- We may suspend or terminate access for violations of these Terms, abuse, or legal requirements, with or without notice depending on severity.
- Sections that by their nature should survive (intellectual property, disclaimers, limitation of liability, indemnity, governing law) survive termination.

## 10. Prohibited uses

You agree not to:

- Upload CSAM, non-consensual intimate imagery, or content illegal in your jurisdiction or ours.
- Upload images of identifiable minors except to restore a family photo at the request of an adult with lawful authority.
- Use the result to deceive a third party about a real person's identity.
- Use the result as evidence in legal, immigration, or identification proceedings.
- Use the result for medical, forensic, military, or governmental identification.
- Attempt to reverse-engineer the model, exfiltrate model weights, or use the Service to train a competing model.
- Bypass rate limits, abuse the Service, or interfere with other users.
- Resell the Service or use it to provide a competing service without our written permission.

## 11. Disclaimers

TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE". WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING THE IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR THAT THE AI RESULT WILL BE FREE OF ADDED OR ALTERED DETAILS, OR SUITABLE FOR ANY PARTICULAR PURPOSE.

## 12. Limitation of liability

TO THE MAXIMUM EXTENT PERMITTED BY LAW, OUR AGGREGATE LIABILITY ARISING OUT OF OR RELATING TO THE SERVICE IS LIMITED TO THE GREATER OF (A) THE FEES YOU PAID US IN THE TWELVE MONTHS BEFORE THE EVENT GIVING RISE TO LIABILITY, OR (B) `{liability-cap-pending-Owner-and-Legal}`. WE ARE NOT LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR FOR LOSS OF PROFITS, REVENUE, DATA, OR GOODWILL.

Some jurisdictions do not allow the limitation of certain damages; in those cases the limits above apply to the maximum extent permitted.

## 13. Indemnification

You agree to defend, indemnify, and hold us harmless from any third-party claim arising out of your breach of these Terms, your upload of content you had no right to upload, or your misuse of the result.

## 14. Governing law and dispute resolution

`pending-Owner-and-Legal`. Default: the laws of `{Jurisdiction-pending-Owner}`, with exclusive jurisdiction in the courts of that jurisdiction. We may add an arbitration clause where the jurisdiction supports it.

## 15. Changes to these Terms

We will post the change log on this page and, for material changes, notify signed-in users by email. Continued use after the effective date of a change constitutes acceptance.

## 16. Contact

- Support, deletion, abuse: `/contact`
- Legal: `{legal-contact-pending-Owner}` placeholder — formal release requires Owner to wire a real address (e.g. `legal@brand-domain`) and verify inbound mail with a smoke test. Public-facing placeholder text on the legal page will read `[legal contact; final address pending release]`.
- DMCA / takedown: `{legal-contact-pending-Owner}` placeholder (subject: "Takedown")

---

**[DRAFT — REQUIRES OWNER + LAWYER REVIEW BEFORE GO-LIVE]**
