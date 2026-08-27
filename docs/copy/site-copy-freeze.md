# 05 苏笔 — SEO / GEO / AEO Copy Freeze

- project_slug: `face-photo-restorer`
- stage: `05-copy`
- role: 苏笔 / `suyy-ui`
- skills: `site-copywriting-student` + `site-seo-geo-aeo-foundation` + `site-page-aeo-content-blocks`
- status: `DONE_CANDIDATE` — 05-R1 one-time-trial binding correction applied on 2026-08-21; awaiting the independent Copy Freeze Manual Gate
- target_market / language: US / English
- effective_date: `2026-08-21` (re-frozen for 05-R1 one-time-trial binding correction)
- next_gate_unlock: `06 Stitch design-source generation` (gated by the independent Copy Freeze Manual Gate; Owner G2 is NOT a prerequisite for Stitch generation — Stitch is generated and independently verified first, then work stops at Owner G2 per `compliance-contract.md` §4.7)

> This document is the **design-source contract** for downstream Stitch / Frontend / SEO. It is NOT an implementation claim: the Service is not yet public; the upstream `compliance-contract.md` §4.5 / §4.7 still gate `S-06 fal-ai/codeformer` as `LICENSED_BLOCKED_DEFAULT`, and Copy is one of the artifacts permitted by the Owner override. All user-facing copy must keep the safe-hat `AI may add plausible details not in the original` and must NOT name CodeFormer, must NOT claim any runtime / payment / account / public-deployment fact that the operator has not yet committed to.

---

## 0. Frozen inputs (do not edit by downstream stages without Copy Gate re-open)

| Source | Authority | What this freeze pulls from it |
|---|---|---|
| `docs/prd/prd-v7.md` | 苏策 accepted | §4.2 Title/Meta/H1 anchor; §4.4 FAQ list (10 questions); §5.5 NOT-DO; §14 ST-001..ST-040 page/screen/state matrix; §15.1..15.3 tone + visual brief |
| `docs/prd/acceptance-matrix-v7.csv` | 苏策 accepted | AC-P0-SEO-METADATA + AC-P0-FAQ-ANSWERS-TRUTHFUL + AC-ND-* NOT-DO clauses |
| `docs/seo/seo-ia-strategy.md` | 苏引 accepted | §1 site entity definition; §3 page matrix; §5.1 P0 preconditions; §6.1 indexability; §6.5 schema contract; §6.6 ops resources |
| `docs/seo/route-contract.csv` | 苏引 accepted | 27 routes: 8 P0 indexable, 4 private/ops noindex, 6 phase-2 gated, 7 forbidden, 2 ops non-HTML |
| `docs/pricing/monthly-subscription-pricing-proposal.md` | 苏账 accepted (`DONE_ACCEPTED`) — **05-R1 binding correction**: Free = one-time trial allowance (1 per IP, lifetime; never refresh; no weekly / monthly / recurring) ≤ 1024² watermark; Starter $4.99/100cr; Standard $9.99/250cr; Family $19.99/800cr; annual 17% off; debit 5/10/20 on `generation_succeeded`; failed / rejected / timed_out / moderation-rejected / cancelled-before-provider states zero debit; only durable `generation_succeeded` consumes the one-time trial |
| `docs/compliance/compliance-contract.md` | 苏盾 accepted (`DONE_ACCEPTED`) | Data flow inventory; moderation chain; safe-hat strings; `S-06 = LICENSED_BLOCKED_DEFAULT` (CodeFormer not user-facing) |
| `docs/compliance/claims-and-forbidden-language.md` | 苏盾 accepted | Hard-banned / conditional / safe-hat / schema-banned lists |
| `docs/compliance/legal/privacy-draft.md` | 苏盾 accepted draft | Privacy page body — frozen wording for `/privacy` |
| `docs/compliance/legal/terms-draft.md` | 苏盾 accepted draft | Terms page body — frozen wording for `/terms` |
| `docs/compliance/legal/refund-draft.md` | 苏盾 accepted draft | Refund page body — frozen wording for `/refund` |

Anything in this freeze that conflicts with `claims-and-forbidden-language.md` resolves in favor of the forbidden-language list (per §9 of that file). Anything that conflicts with `monthly-subscription-pricing-proposal.md` resolves in favor of the pricing proposal (苏账 is the source of truth for numbers).

---

## 1. Site entity definition (frozen, GEO-citable)

```text
{Brand} is an AI face photo restorer that helps people improve clarity in blurry,
faded, and damaged faces in old family photos. It is designed to prioritize
identity preservation while keeping the original character of the photo.
```

Source: `seo-ia-strategy.md` §1 + `prd-v7.md` §4.2 definition sentence. Identity-preservation wording uses `designed to prioritize` per `claims-and-forbidden-language.md` §1 replacement map.

Public-facing placeholder: `{Brand}` resolves to `RestorePhoto` (Stage 12B-R3, 2026-08-25, Owner-bound). The historical `{Brand}` parameterization remains in this document for traceability; the runtime, the legal-public-content freeze, and the typed freeze generator all now emit the Owner-resolved value literally. See `docs/compliance/stage-12b-r3-owner-decision-sync.md` for the binding decision matrix.

---

## 2. Brand-domain placeholder policy

| Placeholder | Resolves to | Status |
|---|---|---|
| `{Brand}` | Brand name | `RestorePhoto` (Owner-frozen, Stage 12B-R3, 2026-08-25) |
| `{final-domain}` | Production domain | `restorephoto.org` (Owner-frozen, Stage 12B-R3) |
| `{Operator-Legal-Name}` | Legal entity name | REMOVED (Owner direction: not published on public body) |
| `{Jurisdiction}` | Country/state of incorporation | REMOVED (Owner direction: not published on public body) |
| `{privacy-contact-pending-Owner}` | Privacy contact channel | `support@restorephoto.org` (Owner-bound, smoke-test disclaimer preserved) |
| `{max-mb-pending-Owner}` | Upload size limit (MB) | `20` (Owner-bound) |
| `{max-pixel-pending-Owner}` | Pixel-dimension limit | `16,777,216` (Owner-bound; max side `8,192 px`) |
| `{min-age-pending-Owner-and-Legal}` | Minimum age | REMOVED (Owner direction: no public minimum-age statement) |
| `{retention-days-pending-Owner}` | Default retention window | `24 hours` (Owner-bound; applied across all `{retention-*-pending-OD-*}` tokens) |
| `{legal-effective-date}` | Legal-page effective date | `2026-08-25` (Owner-bound) |

Rule for downstream: `Stitch` / `Frontend` may keep these placeholders verbatim; they MUST NOT be replaced with invented values; once Owner freezes them, the freeze is regenerated.

---

## 3. Global safe-hat strings (must appear verbatim on the surfaces indicated)

Source: `claims-and-forbidden-language.md` §5.

| Surface | Frozen safe-hat string (verbatim) |
|---|---|
| Header / footer (recommended) | `Designed to prioritize identity. AI may add plausible details not in the original.` |
| Upload flow | `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` |
| Result page | `AI restoration may add plausible details not in the original. Compare with the original before sharing.` |
| Before / after example `<figcaption>` | `Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.` |
| `/pricing` (mandatory) | `Failed or rejected jobs are not charged. See Refund.` |
| `/about` (mandatory) | `{Brand} is designed to prioritize identity preservation. It is not for forensic, ID, or legal use.` |
| `/privacy`, `/terms`, `/refund` | Per the matching legal draft. |

---

## 4. Frozen route blocks (every PRD route/statement covered or marked)

The route contract carries 27 entries. The page/screen matrix carries 40 ST rows. Every entry is mapped below to a frozen copy contract or an explicit "non-indexable / no HTML copy" / "forbidden" / "phase-2 gated" marker, per the task contract's first acceptance gate.

---

### 4.1 `/` — Homepage + Core Tool (P0 indexable; ST-001..ST-007)

#### Metadata

```text
Title (≤ 60 chars):
Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}

Meta description (≤ 155 chars):
Restore blurry, faded, or damaged faces in old family photos with
identity-prioritizing AI. Preview the result online and compare before and after.

Canonical: https://{final-domain}/
```

Source: `prd-v7.md` §4.2 + `seo-ia-strategy.md` §6.3. The wording `identity-preserving AI` from the PRD draft was softened to `identity-prioritizing AI` per `claims-and-forbidden-language.md` §6 canonical substitution (replaces `identity preserving` in non-conditional contexts until `benchmark-report-v6.md` Faithful-tier identity-similarity is frozen). Confirmed by 苏盾 04B safe-hat mapping.

#### Visible H1

```text
H1: Restore Old Face Photos with AI
```

Source: `prd-v7.md` §4.2 + `source-implementation-brief.md` §5.2.

#### Definition sentence (above the fold, first 150 words)

```text
{Brand} is an AI face photo restorer that helps people improve clarity in
blurry, faded, and damaged faces in old family photos. It is designed to
prioritize identity preservation while keeping the original character of the
photo. Try your one-time free preview — no sign-up — to compare the original
and the restored side by side before you decide.
```

#### Hero block (above the fold; CTAs)

```text
H1:        Restore Old Face Photos with AI
Subhead:   Improve clarity in blurry, faded, or damaged faces — designed to
           prioritize identity preservation.
Primary CTA (button):  Try your one-time free preview
Secondary CTA (link):  See monthly plans
Helper line: 1 free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes
Safety line: AI restoration may add plausible details not in the original.
             The Service is not for ID, legal, or immigration use.
```

CTA-state mapping (per product state contract):

| State | CTA label | Behavior description |
|---|---|---|
| Idle / fresh visitor | `Try your one-time free preview` | Anchor scrolls to the upload tool. |
| File selected, valid | `Restore this photo` | Anchors upload tool; submits on next click. |
| File selected, rejected | `Choose a JPG / PNG / WEBP under {max-mb-pending-Owner} MB` | Inline error; upload tool stays in idle. |
| Mid-generation (free preview) | `Restoring…` (disabled) | Submit button disabled with progress hint. |
| `generation_succeeded` (free preview) | `Compare before / after` | Anchor scrolls to before/after slider. |
| `generation_succeeded` (preview) → user clicks HD | `Sign up to download HD` | Link to `/pricing` + future `/account`; copy makes it clear HD download needs an account + paid plan. |
| `failed` / `timed_out` / `rejected` | `Try another photo` | Resets the upload tool to idle; shows the safe-hat reminder; never charges. |

The `Sign up to download HD` state is a **future-state label**: copy here is design-source contract only, not a runtime claim. The same wording appears in design as a CTA stub that becomes interactive only after G2 + implementation + payment activation. Per `site-copywriting-student` §"CTA states", this label is included because the product contract defines it; it is NOT an assertion that signup is currently available.

#### Block 2 — Before / after example block

```text
Section H2: See the difference
Body:       Each example below is a synthetic, lab-validated, or partner-provided
            sample. AI restoration may add plausible details not in the original.
            Identity is prioritized but not guaranteed.
[3..6 example tiles, each with:]
  - figcaption: "Synthetic sample. {Strength tier: Faithful / Balanced / Creative}."
  - result label: "After (best-effort restoration)"
  - source label: "Original"
```

Implementation note: tiles are server-rendered; each `<figure>` MUST include a `<figcaption>` per `claims-and-forbidden-language.md` §3 visual banned patterns.

#### Block 3 — What is an AI face photo restorer? (Know block; GEO/AEO)

```text
Section H2: What is an AI face photo restorer?
Body (≤ 220 words): An AI face photo restorer is a tool that uses a machine
            learning model to recover detail in human faces inside a digital
            photo. It works best on blurry, faded, scratched, or small faces
            that the eye can still recognize but the photo no longer renders
            clearly. {Brand} is designed to prioritize identity preservation —
            the model's default mode tries to keep who the person looks like
            while improving how clearly the photo shows it. AI restoration may
            add plausible details not in the original, so the result is a
            best-effort restoration, not a forensic, ID, or legal image.
            The Service is for personal and family-photo use.
```

#### Block 4 — How it works (3 steps; GEO/AEO HowTo)

```text
Section H2: How it works
Step 1 (H3): Upload a photo
             Choose a JPG, PNG, or WEBP that contains a face. The one-time
             free preview works without an account.
Step 2 (H3): We restore the face
             The model is configured to prioritize identity preservation by
             default. You may switch the strength tier to Balanced or Creative
             in the result view if those tiers are enabled for your account.
Step 3 (H3): Compare and download
             Slide between the two images. Failed or rejected restorations are
             never charged. To download HD without a watermark, choose a
             monthly or annual plan on the Pricing page.
```

#### Block 5 — Identity preservation + three strength tiers

```text
Section H2: Identity preservation, by design
Subhead:     Default strength is Faithful — built to keep who the person looks like.
Faithful (default): prioritizes identity. Best for old family photos where
                    who the person is matters most.
Balanced:           a middle ground between identity and surface detail.
                    Available with a paid plan if benchmark thresholds permit.
Creative:           prioritizes surface detail and may add plausible details
                    not present in the original. Identity may drift. Use only
                    when you are okay with that.
Body:               AI restoration may add plausible details not in the original.
                    Compare with the original before sharing. The Service is
                    not for ID, legal, immigration, or forensic use.
```

Source: `prd-v7.md` §5.3 (Faithful/Balanced/Creative) + §4.5 / `claims-and-forbidden-language.md` §1 / §6.

#### Block 6 — Common use cases

```text
Section H2: Common uses
- Restoring a grandparent's wedding photo
- Cleaning up a faded childhood snapshot
- Improving a small face inside a larger group photo
- Trying to read a face in a damaged print before deciding whether to send
  it to a professional restorer
```

#### Block 7 — Multi-face and black-and-white status (capability preview, no false claims)

```text
Section H2: What's coming after launch
Body:        Multi-face selection, per-face retry, and black-and-white
             preservation are planned for a later release. They are not part of
             the current release. When they ship, they will be backed by real
             benchmark results before we market them.
```

Source: `prd-v7.md` §5.3 (P1 features) + `seo-ia-strategy.md` §3.1 / §3.12 + `claims-and-forbidden-language.md` §2 (conditional `natural` / `identity preserving` requires benchmark evidence; safe phrasing until evidence exists).

#### Block 8 — Privacy and auto-delete

```text
Section H2: Your photo stays yours
- We do not use your photos to train our or any third-party AI model.
- We collect only what the Privacy Policy explains, in plain language.
- You can delete your photo and result at any time from the result page or
  by using the form on the Contact page.
Body: Read the full Privacy Policy and the Terms of Service. Both are linked
      in the footer.
```

#### Block 9 — Limitations (AI may add plausible details)

```text
Section H2: Honest limits
- AI restoration may add plausible details not in the original.
- Identity is prioritized, not guaranteed.
- Severely blurry or damaged faces may be marked low confidence or refused
  rather than guessed at.
- The Service is best-effort restoration; it is not for ID, legal,
  immigration, or forensic use.
```

Source: `claims-and-forbidden-language.md` §5 result-page safe-hat.

#### Block 10 — FAQ block (10 questions; GEO/AEO + first-screen answer-first)

Each Q is a click-to-expand `<details>` with the answer in the first sentence. Each question and answer text matches the FAQPage schema in §7 verbatim.

```text
Q1. What is a face photo restorer?
A1. An AI face photo restorer is a tool that uses a machine learning model to recover detail in human faces inside a digital photo. {Brand} is designed to improve clarity while prioritizing identity preservation. AI restoration may add plausible details not in the original.

Q2. How does AI restore old faces?
A2. {Brand} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image.

Q3. Will AI change the person's identity?
A3. The default mode is designed to prioritize identity. AI restoration may still add plausible details not in the original. Identity is prioritized, not guaranteed.

Q4. Can it restore multiple faces in one photo?
A4. The current release restores a single photo at a time. Multi-face selection and per-face retry are planned for a later release.

Q5. Can it restore black-and-white photos without colorizing them?
A5. The current release outputs in the same color mode as the input. A black-and-white-keep option and a natural-colorize option are planned for a later release.

Q6. Is the tool free to try?
A6. Yes. One free preview per IP, no sign-up, up to 1024px with a small watermark. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence. HD download without watermark requires a monthly or annual plan.

Q7. How long are uploaded photos stored?
A7. Retention period is published on the Privacy page. Free preview history is not retained. You can delete a photo and result at any time from the result page or the Contact form.

Q8. Are uploaded photos used to train AI models?
A8. No. We do not use your uploaded or generated photos to train our or any third-party AI model.

Q9. What happens when a face is too blurry or damaged?
A9. The job is marked low confidence or refused. Failed, timed out, and rejected jobs are never charged. You can try another photo or different strength tier.

Q10. What image formats and sizes are supported?
A10. JPG, JPEG, PNG, and WEBP. Maximum file size and pixel limits are published on the Privacy page. Files outside those limits return a friendly message and are not processed.
---
```

---

Source: question list from `prd-v7.md` §4.4 / `source-implementation-brief.md` §5.5 + answer grounding from `compliance-contract.md` (moderation chain, no training use, retention), `monthly-subscription-pricing-proposal.md` (free preview cadence, failed = no charge), `claims-and-forbidden-language.md` (no guarantee, AI may add details).

> FAQ-state mapping: the FAQ block is always visible on `/`. A separate `/faq` page is conditional (`conditional-indexable per seo-ia-strategy.md §3.8`). If `/faq` is built, its visible text MUST match this FAQ verbatim.

#### Block 11 — Pricing CTA

```text
Section H2: Need more than the free preview?
Body:       Plans start at $4.99 per month. Credits refresh monthly and never
            roll over. Failed jobs are never charged.
CTA button: See plans
```

#### Block 12 — AI-citable Key Facts (GEO/AEO; llms.txt + visible block)

```text
Key facts
- {Brand} is an AI face photo restoration tool for blurry, faded, or damaged
  faces in old family photos.
- The default execution mode is designed to prioritize identity
  preservation.
- Users can compare the original and restored versions before downloading.
- One free preview per IP, no sign-up, up to 1024px with a small
  watermark. The free preview is one-time only and does not refresh
  weekly, monthly, or on any recurring cadence.
- Monthly plans start at $4.99. Credits refresh monthly and never roll
  over. Failed, timed out, or rejected jobs are never charged.
- Supported formats, retention period, and technical limits are published
  on the Privacy and Terms pages.
- We do not use your uploaded or generated photos to train our or any
  third-party AI model.
- Last updated: 2026-08-21 (05-R1 one-time-trial binding correction).
```

Source: `source-implementation-brief.md` §5.6 + safe-hat + compliance training-use. Wording avoids anything that the current layer cannot observe (e.g. we do not claim a specific model `id`, a runtime cost).

#### Block 13 — Footer + Legal links

```text
Footer columns:
- Product: Home, Pricing, About
- Support: FAQ, Contact
- Legal: Privacy, Terms, Refund
- Safe-hat line: Designed to prioritize identity. AI may add plausible details
                 not in the original.

Footer microcopy: © 2026 RestorePhoto. All trademarks belong to their owners.
```

Internal-link contract (per `seo-ia-strategy.md` §6.1 + §4 IA rules):

| Outbound from `/` | Target |
|---|---|
| Header | Home · Pricing · About |
| Hero CTAs | Upload tool (anchor) · `/pricing` |
| Pricing block | `/pricing` |
| Privacy block | `/privacy` + `/terms` |
| FAQ block | `/faq` (only if `/faq` is indexable; otherwise anchor inside `/`) |
| Footer | `/pricing` · `/privacy` · `/terms` · `/refund` · `/contact` · `/about` |
| Upload-time notice | `/privacy` |

#### Schema (JSON-LD)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "name": "{Brand}",
      "url": "https://{final-domain}/",
      "logo": "https://{final-domain}/og/brand.png"
    },
    {
      "@type": "WebSite",
      "name": "{Brand}",
      "url": "https://{final-domain}/"
    },
    {
      "@type": "WebPage",
      "@id": "https://{final-domain}/#webpage",
      "url": "https://{final-domain}/",
      "name": "Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "SoftwareApplication",
      "name": "{Brand} Face Photo Restorer",
      "applicationCategory": "MultimediaApplication",
      "operatingSystem": "Web",
      "description": "AI face photo restorer for blurry, faded, or damaged faces in old family photos. Designed to prioritize identity preservation."
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        { "@type": "Question", "name": "What is a face photo restorer?",
          "acceptedAnswer": {"@type": "Answer", "text": "An AI face photo restorer is a tool that uses a machine learning model to recover detail in human faces inside a digital photo. {Brand} is designed to improve clarity while prioritizing identity preservation. AI restoration may add plausible details not in the original."}
        },
        { "@type": "Question", "name": "How does AI restore old faces?",
          "acceptedAnswer": {"@type": "Answer", "text": "{Brand} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image."}
        },
        { "@type": "Question", "name": "Will AI change the person's identity?",
          "acceptedAnswer": {"@type": "Answer", "text": "The default mode is designed to prioritize identity. AI restoration may still add plausible details not in the original. Identity is prioritized, not guaranteed."}
        },
        { "@type": "Question", "name": "Can it restore multiple faces in one photo?",
          "acceptedAnswer": {"@type": "Answer", "text": "The current release restores a single photo at a time. Multi-face selection and per-face retry are planned for a later release."}
        },
        { "@type": "Question", "name": "Can it restore black-and-white photos without colorizing them?",
          "acceptedAnswer": {"@type": "Answer", "text": "The current release outputs in the same color mode as the input. A black-and-white-keep option and a natural-colorize option are planned for a later release."}
        },
        { "@type": "Question", "name": "Is the tool free to try?",
          "acceptedAnswer": {"@type": "Answer", "text": "Yes. One free preview per IP, no sign-up, up to 1024px with a small watermark. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence. HD download without watermark requires a monthly or annual plan."}
        },
        { "@type": "Question", "name": "How long are uploaded photos stored?",
          "acceptedAnswer": {"@type": "Answer", "text": "Retention period is published on the Privacy page. Free preview history is not retained. You can delete a photo and result at any time from the result page or the Contact form."}
        },
        { "@type": "Question", "name": "Are uploaded photos used to train AI models?",
          "acceptedAnswer": {"@type": "Answer", "text": "No. We do not use your uploaded or generated photos to train our or any third-party AI model."}
        },
        { "@type": "Question", "name": "What happens when a face is too blurry or damaged?",
          "acceptedAnswer": {"@type": "Answer", "text": "The job is marked low confidence or refused. Failed, timed out, and rejected jobs are never charged. You can try another photo or different strength tier."}
        },
        { "@type": "Question", "name": "What image formats and sizes are supported?",
          "acceptedAnswer": {"@type": "Answer", "text": "JPG, JPEG, PNG, and WEBP. Maximum file size and pixel limits are published on the Privacy page. Files outside those limits return a friendly message and are not processed."}
        }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"}
      ]
    }
  ]
}
```

Schema-banned-property check (per `claims-and-forbidden-language.md` §4): no `aggregateRating`, no `review` / `reviewCount`, no `offers.price` (numbers are owned by 苏账; schema stays numeric-free until Owner accepts numbers), no `userCount`, no `featureList` with `100%` / `perfect` / `unlimited`.

#### Open Graph / Twitter Card

```text
og:title:        Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}
og:description:  Improve clarity in blurry, faded, or damaged faces in old
                 family photos. Designed to prioritize identity preservation.
                 One free preview per IP, no sign-up, one-time only.
og:type:         website
og:url:          https://{final-domain}/
og:image:        https://{final-domain}/og/home.png  (1200x630 webp/avif;
                 real, owned image — never a third-party brand image)
og:image:alt:    Side-by-side comparison of an original faded family photo and
                 its AI-restored version. Synthetic sample.

twitter:card:    summary_large_image
twitter:title:   Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}
twitter:description: Improve clarity in old family photos. Designed to prioritize
                     identity. One free preview per IP, no sign-up, one-time only.
twitter:image:   https://{final-domain}/og/home.png
```

---

### 4.2 `/pricing` — Pricing (P0 indexable; ST-015)

#### Metadata

```text
Title (≤ 60 chars):
Face Photo Restorer Pricing – Monthly Plans from $4.99 | {Brand}

Meta description (≤ 155 chars):
Plans from $4.99 per month. One free preview per IP, one-time only — no
weekly, monthly, or recurring refresh. Failed jobs are never charged.
See monthly, annual, and free-preview details.

Canonical: https://{final-domain}/pricing
```

#### Visible H1

```text
H1: Restore memories every month, your way.
```

Source: `monthly-subscription-pricing-proposal.md` §10.1.

#### Subhead + safe-hat

```text
Subhead: Choose a monthly or annual plan, or try your one-time free preview first.
Safe-hat: Failed or rejected jobs are not charged. See Refund.
         AI restoration may add plausible details not in the original.
```

#### Pricing tiers block (monthly, default tab)

| Tier | Price | Credits | Resulting restorations | Label |
|---|---|---|---|---|
| Free One-Time Trial | $0.00 | 1 preview / IP / lifetime (never refresh) | 1 SD output (≤ 1024²), small watermark | — |
| Starter | $4.99 / mo | 100 / mo | 20 SD · 10 HD · 5 HD-premium | — |
| Standard | $9.99 / mo | 250 / mo | 50 SD · 25 HD · 12 HD-premium | Most popular |
| Family | $19.99 / mo | 800 / mo | 160 SD · 80 HD · 40 HD-premium | — |

```text
Section H2: Monthly plans
Body:       Each successful generation (high-quality output ready) costs 5,
            10, or 20 credits depending on the output size (SD, HD, or
            HD-premium). Credits refresh every month. Unused credits don't
            roll over. Failed, timed out, or rejected jobs are never charged.
            See Refund.

Per-generation debit (canonical): 5 credits (SD), 10 credits (HD), 20 credits
  (HD-premium). Per-generation debit canonical token: 5 / 10 / 20. Output
  size canonical token: SD, HD, or HD-premium. Standard monthly tier carries
  250 credits per month.
```

> CTA-state mapping (mirrors the product state contract):
> - `idle` → `Choose Starter` / `Choose Standard` / `Choose Family` button per card
> - `failed` / `timed_out` / `rejected` → no CTA state change on the pricing card itself; refund / re-try logic lives on the result page
>
> The pricing CTA buttons are **future-state labels**: they describe what the eventual Stripe flow will do once G2 + payment activation is granted. Per `site-copywriting-student` §"CTA states" and `monthly-subscription-pricing-proposal.md` §10.2, these labels are included because the product contract defines them; they are NOT a claim that Stripe is currently live. Per the compliance contract §4.7 and project-control.md "Explicitly not authorized", live payment is NOT currently authorized.

#### Annual plans block

```text
Section H2: Save 17% with annual
- Starter annual — $49.99 / year — 1200 credits
- Standard annual — $99.99 / year — 3000 credits
- Family annual — $199.99 / year — 9600 credits
Body: Annual plans are paid up-front and unlock 12 months of credits. Annual
      plans charge once and don't roll over month to month. Annual refunds,
      if any, follow the Refund policy.
```

#### "What you get" / "How it works" / "What you don't get"

```text
Section H2: What you get
- One free preview per IP, one-time only, no sign-up, up to 1024px with a
  small watermark. The free preview does not refresh weekly, monthly, or
  on any recurring cadence.
- Monthly credits that refresh on the same day each month
- Standard / HD / HD-premium output choices (SD 5 credits, HD 10 credits,
  HD-premium 20 credits)
- Compare before / after; download without watermark on paid plans
- Failed or rejected jobs are never charged
- One credit deduction per successful generation; downloads and re-downloads
  never deduct credits (idempotent debit bound to the generation job)

Section H2: What's not in scope
- The Service is best-effort restoration, not a forensic, ID, legal, or
  immigration tool
- No "unlimited" plan; the largest tier is Family at 800 credits per month
- No business / enterprise tier today; contact us if you need bulk
  processing for a project
- AI restoration may add plausible details not in the original
```

#### Business / Enterprise (Contact / Waitlist only)

```text
Section H2: Business or bulk?
Body: Business and enterprise plans are not part of the current release. If
      you have a project that needs more than 800 credits per month, contact
      us and we will add you to the waitlist.
CTA link: Contact us for bulk or business needs
```

#### Pricing-FAQ block (GEO/AEO, answer-first)

```text
Q1. How much does a face photo restoration cost?
A1. The free one-time trial preview is $0 and is limited to 1 preview per IP for a lifetime (never refreshes). Monthly plans start at $4.99 (Starter, 100 credits) and go up to $19.99 (Family, 800 credits). Annual plans are 17% off.

Q2. Why don't unused credits roll over?
A2. Monthly credits refresh on the same day each month. Unused credits don't roll over to keep the cost predictable and to prevent credit hoarding.

Q3. What if a restoration fails or is rejected?
A3. Failed, timed out, and rejected jobs are never charged. No credit is deducted for those jobs and they don't count against any free quota.

Q4. Do I have to sign up to use the free preview?
A4. No. The one-time free preview works without sign-up. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence. HD download without watermark requires a monthly or annual plan.

Q5. Can I cancel anytime?
A5. You can cancel a monthly or annual plan from your account. The Refund policy explains what happens to paid credits and current-period access.

Q6. Are prices in USD?
A6. Yes. Prices on this page are in US dollars.

Q7. Do you offer business or enterprise pricing?
A7. Business and enterprise plans are not part of the current release. Use the Contact form to join the waitlist.
---
```

---

Schema for pricing FAQ is a separate FAQPage block; visible text and JSON-LD text MUST match. The pricing FAQ block is **only present on `/pricing`** (not on `/`); on `/` the pricing CTA goes to `/pricing` and the broader FAQ answers are reused.

#### Schema

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://{final-domain}/pricing#webpage",
      "url": "https://{final-domain}/pricing",
      "name": "Face Photo Restorer Pricing – Monthly Plans from $4.99 | {Brand}",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "Pricing", "item": "https://{final-domain}/pricing"}
      ]
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        { "@type": "Question", "name": "How much does a face photo restoration cost?",
          "acceptedAnswer": {"@type": "Answer", "text": "The free one-time trial preview is $0 and is limited to 1 preview per IP for a lifetime (never refreshes). Monthly plans start at $4.99 (Starter, 100 credits) and go up to $19.99 (Family, 800 credits). Annual plans are 17% off."}
        },
        { "@type": "Question", "name": "Why don't unused credits roll over?",
          "acceptedAnswer": {"@type": "Answer", "text": "Monthly credits refresh on the same day each month. Unused credits don't roll over to keep the cost predictable and to prevent credit hoarding."}
        },
        { "@type": "Question", "name": "What if a restoration fails or is rejected?",
          "acceptedAnswer": {"@type": "Answer", "text": "Failed, timed out, and rejected jobs are never charged. No credit is deducted for those jobs and they don't count against any free quota."}
        },
        { "@type": "Question", "name": "Do I have to sign up to use the free preview?",
          "acceptedAnswer": {"@type": "Answer", "text": "No. The one-time free preview works without sign-up. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence. HD download without watermark requires a monthly or annual plan."}
        },
        { "@type": "Question", "name": "Can I cancel anytime?",
          "acceptedAnswer": {"@type": "Answer", "text": "You can cancel a monthly or annual plan from your account. The Refund policy explains what happens to paid credits and current-period access."}
        },
        { "@type": "Question", "name": "Are prices in USD?",
          "acceptedAnswer": {"@type": "Answer", "text": "Yes. Prices on this page are in US dollars."}
        },
        { "@type": "Question", "name": "Do you offer business or enterprise pricing?",
          "acceptedAnswer": {"@type": "Answer", "text": "Business and enterprise plans are not part of the current release. Use the Contact form to join the waitlist."}
        }
      ]
    }
  ]
}
```

`SoftwareApplication.offers` is intentionally absent on `/pricing` schema until 苏盾 confirms Owner has approved going public with paid inference. Per `claims-and-forbidden-language.md` §4 (schema-banned) + `seo-ia-strategy.md` §6.5 (no `offers` / `price` until 苏账 numbers are Owner-accepted), schema stays numeric-free at this stage.

---

### 4.3 `/privacy` — Privacy (P0 indexable; ST-016)

Body content is the verbatim text of `docs/compliance/legal/privacy-draft.md` sections 1–14 (the structured form mirrored in `docs/compliance/data-flow-inventory.csv`). The legal draft is owned by 苏盾; Copy Freeze here freezes the structure of the page, the placement of safe-hat strings, the metadata, and the schema.

#### Metadata

```text
Title (≤ 60 chars):
Privacy Policy – {Brand} Face Photo Restorer

Meta description (≤ 155 chars):
How {Brand} handles uploaded photos, generated results, account data, and
cookies. We do not use your photos to train AI models.

Canonical: https://{final-domain}/privacy
```

#### Visible H1

```text
H1: Privacy Policy
```

#### Safe-hat placement

```text
Sub-header safe-hat:
{Brand} is an AI face photo restorer designed to improve clarity in
old family photos. We do not use your uploaded or generated photos to
train our or any third-party AI model. The Service is not for ID,
legal, immigration, or forensic use.
```

#### Body

Body sections are the `## 1. Who we are` through `## 14. Contact` sections of `docs/compliance/legal/privacy-draft.md`. They are imported verbatim; Copy Freeze does not rewrite legal text. Downstreamers (Stitch, Frontend) render those sections as collapsible `<details>` or scrollable sections, with the table-of-contents anchored in the left column on desktop.

#### Internal links

- Header: Home · Pricing · About
- Footer: Privacy (current) · Terms · Refund · Contact
- Inline: `/terms`, `/refund`, `/contact` (deletion-request CTA in §11 / §12 of the legal draft)

#### Schema

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://{final-domain}/privacy#webpage",
      "url": "https://{final-domain}/privacy",
      "name": "Privacy Policy – {Brand} Face Photo Restorer",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "Privacy Policy", "item": "https://{final-domain}/privacy"}
      ]
    }
  ]
}
```

---

### 4.4 `/terms` — Terms (P0 indexable; ST-017)

Body content is the verbatim text of `docs/compliance/legal/terms-draft.md` (sections 1–10+). Same frozen-contract posture as `/privacy`.

#### Metadata

```text
Title (≤ 60 chars):
Terms of Service – {Brand} Face Photo Restorer

Meta description (≤ 155 chars):
The rules for using {Brand}: acceptable use, AI restoration limits,
content rights, prohibited uses, and how complaints are handled.

Canonical: https://{final-domain}/terms
```

#### Visible H1

```text
H1: Terms of Service
```

#### Safe-hat placement

```text
Section opener safe-hat:
{Brand} is an AI face photo restorer designed to improve clarity in
old family photos. AI restoration may add plausible details not in
the original. The Service is not for ID, legal, immigration, or
forensic use.
```

#### Body

Sections are the verbatim text of `docs/compliance/legal/terms-draft.md`. Notable calls:

- `§4 AI restoration limits` — must include "AI restoration may add plausible details not in the original" sentence (per `claims-and-forbidden-language.md` §5).
- `§10 Prohibited uses` — must include the prohibition on illegal, exploitative, ID/legal/immigration use.

#### Internal links

- Header: Home · Pricing · About
- Footer: Privacy · Terms (current) · Refund · Contact
- Inline: `/privacy`, `/refund`, `/contact`

#### Schema

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://{final-domain}/terms#webpage",
      "url": "https://{final-domain}/terms",
      "name": "Terms of Service – {Brand} Face Photo Restorer",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "Terms of Service", "item": "https://{final-domain}/terms"}
      ]
    }
  ]
}
```

---

### 4.5 `/refund` — Refund (P0 indexable; ST-018)

Body content is the verbatim text of `docs/compliance/legal/refund-draft.md`.

#### Metadata

```text
Title (≤ 60 chars):
Refund Policy – {Brand} Face Photo Restorer

Meta description (≤ 155 chars):
When failed, timed-out, or rejected jobs are not charged, when monthly
credits do not roll over, and how cancellation and disputes work.

Canonical: https://{final-domain}/refund
```

#### Visible H1

```text
H1: Refund Policy
```

#### Safe-hat + key callouts

```text
Section opener safe-hat:
Failed, timed-out, and rejected jobs are never charged. AI restoration
may add plausible details not in the original. The Service is not for
ID, legal, immigration, or forensic use.

Key callouts (one short paragraph each):
1. Free preview: never charged, no signature collected, no sign-up.
2. Successful generation only: a credit is debited exactly once when the
   high-quality output is ready. Downloads and re-downloads are free.
3. Failed / timed out / rejected: zero debit, no CreditTransaction row,
   and no free-quota consumption.
4. Monthly credits refresh on the same day each month and do not roll
   over.
5. Cancellation: you can cancel a monthly or annual plan; the Refund
   policy applies to any current-period refund request.
6. Annual plans: 17% off; refund requests follow the Refund policy and
   may consider the unused portion of the 12-month term.
```

#### Body

Body sections are the verbatim text of `docs/compliance/legal/refund-draft.md`. Specific facts that must appear:

- "Failed, timed out, rejected, or moderation-rejected jobs are never charged." (per `monthly-subscription-pricing-proposal.md` §9)
- "Download, re-download, and signed-URL refresh are not debit events." (per `compliance-contract.md` §10 / Data Contract §10)
- "Monthly credits refresh and do not roll over." (per `monthly-subscription-pricing-proposal.md` §5.3)
- "Annual plans are paid up-front; refund requests are evaluated against the Refund policy." (per same)

#### Internal links

- Header: Home · Pricing · About
- Footer: Privacy · Terms · Refund (current) · Contact
- Inline: `/pricing`, `/terms`, `/privacy`, `/contact`

#### Schema

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://{final-domain}/refund#webpage",
      "url": "https://{final-domain}/refund",
      "name": "Refund Policy – {Brand} Face Photo Restorer",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "Refund Policy", "item": "https://{final-domain}/refund"}
      ]
    }
  ]
}
```

---

### 4.6 `/contact` — Contact + Deletion-request channel (P0 indexable; ST-019)

#### Metadata

```text
Title (≤ 60 chars):
Contact {Brand} – Support and Deletion Requests

Meta description (≤ 155 chars):
Reach {Brand} for support, refund questions, abuse reports, and data
deletion requests. The Contact form does not accept image attachments.

Canonical: https://{final-domain}/contact
```

#### Visible H1

```text
H1: Contact {Brand}
```

#### Body

```text
Section H2: What you can reach us about
- General support questions
- Refund and billing questions (see Refund first)
- Data deletion requests (your photo, your result, your account)
- Abuse reports (without sending the image through this form)
- Copyright or privacy complaints

Section H2: How to reach us
- Email: {privacy-contact-pending-Owner}
- Form: the support form below (no image attachments)
- For law-enforcement requests, follow the process in the Privacy Policy

Section H2: Deletion requests
Body: Use this form to request deletion of your uploaded photo, generated
      result, account, or all of the above. We honor verified deletion
      requests in line with the Privacy Policy. For verified CSAM / apparent
      minor concerns, the Privacy Policy describes a separate restricted
      handling process; do not send those through this form.

Section H2: What we will not do over this form
- We will not process images through this form. Image attachments are
  disabled.
- We will not start a refund over chat. Refund requests use the Refund
  policy.
```

Form fields (frozen contract for the form, no live copy):

```text
- Your name (optional)
- Email (required; used only to respond)
- Topic (dropdown): Support · Refund · Deletion request · Abuse report ·
                  Copyright / privacy complaint
- Message (required; ≤ 2000 chars; text only)
- "I confirm the information above is accurate." (required checkbox)
- Submit button: Send message

Helper text under submit:
We share only what is needed to respond. See Privacy.
```

CTA-state mapping:

| State | Visible label | Behavior |
|---|---|---|
| `idle` | `Send message` | Form interactive |
| `submitting` | `Sending…` (disabled) | Form disabled |
| `submitted` | `Thanks — we received your message.` | Form replaces with thank-you state |
| `failed` | `We could not send that. Please try again or email us.` | Form re-enabled; error inline |

#### Internal links

- Header: Home · Pricing · About
- Footer: Privacy · Terms · Refund · Contact (current)
- Inline: `/privacy` (deletion paragraph), `/refund` (refund paragraph)

#### Schema

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://{final-domain}/contact#webpage",
      "url": "https://{final-domain}/contact",
      "name": "Contact {Brand} – Support and Deletion Requests",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "Organization",
      "name": "{Brand}",
      "url": "https://{final-domain}/",
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer support",
        "email": "{privacy-contact-pending-Owner}",
        "availableLanguage": ["en"]
      }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "Contact", "item": "https://{final-domain}/contact"}
      ]
    }
  ]
}
```

`availableLanguage` is set to `["en"]` only — matching the actual page language (per `claims-and-forbidden-language.md` §4 schema-banned `availableLanguage` rule).

---

### 4.7 `/about` — About (P0 indexable; ST-020)

#### Metadata

```text
Title (≤ 60 chars):
About {Brand} – AI Face Photo Restorer for Old Family Photos

Meta description (≤ 155 chars):
What {Brand} is, what it does, and what it is not. Designed to prioritize
identity preservation for old family photos. Best-effort restoration,
not forensic, ID, or legal.

Canonical: https://{final-domain}/about
```

#### Visible H1

```text
H1: About {Brand}
```

#### Safe-hat (mandatory per `claims-and-forbidden-language.md` §5)

```text
Section opener safe-hat (must appear at top of body):
{Brand} is designed to prioritize identity preservation. It is not for
forensic, ID, or legal use. AI restoration may add plausible details
not in the original.
```

#### Body

```text
Section H2: What {Brand} is
{Brand} is an AI face photo restorer for blurry, faded, or damaged faces
in old family photos. The default execution mode is designed to
prioritize identity preservation. Users can compare the original and
restored versions before downloading. One free preview per IP, no
sign-up, up to 1024px with a small watermark. The free preview is
one-time only and does not refresh weekly, monthly, or on any recurring
cadence.

Section H2: What {Brand} is not
- Not a forensic, ID, immigration, or legal-grade tool.
- Not an unlimited or always-free service. The largest tier is Family
  at 800 credits per month.
- Not a face-swap or avatar-generation product.
- Not a Photoshop-style editor.
- Not a business / enterprise plan today; contact us if you need bulk.

Section H2: How it is operated
{Brand} is operated by {Operator-Legal-Name}, a {Jurisdiction} entity.
The Service runs on Cloudflare edge. AI restoration is performed by a
third-party model. We do not use your uploaded or generated photos to
train our or any third-party AI model. Privacy, Terms, and Refund
policies apply and are linked from the footer.

Section H2: Independent review and limitations
This page does not advertise independent endorsements. Third-party
logos or endorsements, if any, are clearly labeled on the surface where
they appear. {Brand} is best-effort restoration; results are not
guaranteed.
```

#### Internal links

- Header: Home · Pricing · About (current)
- Footer: Privacy · Terms · Refund · Contact
- Inline: `/privacy`, `/terms`, `/contact`

#### Schema

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "name": "{Brand}",
      "url": "https://{final-domain}/",
      "logo": "https://{final-domain}/og/brand.png",
      "description": "AI face photo restorer for old family photos. Designed to prioritize identity preservation."
    },
    {
      "@type": "AboutPage",
      "@id": "https://{final-domain}/about#webpage",
      "url": "https://{final-domain}/about",
      "name": "About {Brand} – AI Face Photo Restorer for Old Family Photos",
      "isPartOf": {"@id": "https://{final-domain}/#website"}
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "About", "item": "https://{final-domain}/about"}
      ]
    }
  ]
}
```

---

### 4.8 `/faq` — FAQ (P0 conditional; ST-021)

#### Indexability rule (per `seo-ia-strategy.md` §3.8 / §5.1)

`/faq` is indexable ONLY if its visible content differs from `/`'s in-page FAQ block. In the current freeze, `/`'s FAQ already answers the 10 mandatory questions. Therefore `/faq` is **non-indexable** until a future freeze adds unique content (e.g. extended answers, dedicated trust-page answers, or topic-specific FAQs). The page route exists as a noindex stub; navigation does not link to it from the public surface.

#### Metadata (the noindex stub form)

```text
Title (≤ 60 chars):
FAQ – {Brand} Face Photo Restorer

Meta description (≤ 155 chars):
Frequently asked questions about {Brand}: pricing, identity preservation,
retention, training, formats, and failures.

Canonical: https://{final-domain}/faq

Robots meta: noindex,follow
```

If/when `/faq` becomes indexable, the Title/Meta/H1 below apply and the page re-enters the sitemap.

#### Visible H1 (when indexable)

```text
H1: Frequently asked questions
```

#### Safe-hat placement

```text
Section opener safe-hat:
AI restoration may add plausible details not in the original. The Service
is not for ID, legal, immigration, or forensic use.
```

#### Body (same 10 Q&A as `/` §4.1 Block 10)

The body reuses the 10 Q&A from `/` verbatim. To qualify as a separate indexable page, additional content must be added here (e.g. longer answers, related questions, dedicated trust-page answers); until that happens, this route stays as a noindex stub.

#### Schema (when indexable)

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "FAQPage",
      "@id": "https://{final-domain}/faq#faqpage",
      "url": "https://{final-domain}/faq",
      "name": "FAQ – {Brand} Face Photo Restorer",
      "mainEntity": [ /* identical Question/Answer array as §4.1 FAQPage schema */ ]
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://{final-domain}/"},
        {"@type": "ListItem", "position": 2, "name": "FAQ", "item": "https://{final-domain}/faq"}
      ]
    }
  ]
}
```

---

### 4.9 `/account` — User account (P0 private; ST-022)

`/account` is **noindex**, not in sitemap, auth required (per `seo-ia-strategy.md` §3.9 + `route-contract.csv`). It carries no public-facing copy. The page title and H1 used inside the authenticated session are:

```text
Browser tab title: My account – {Brand}
Authenticated H1:  Your account
```

The Header link to `/account` is shown only when the user is authenticated. There is **no public-facing copy** on this page in this freeze; what the user sees after authentication is the implementation team's call (subject to QA + 苏盾 review for any field that touches the privacy / refund contract).

> Per `site-copywriting-student` §"CTA states", this freeze does NOT inject "Sign in", "Sign up", "Upgrade", "Locked", "Refunded", or any future-state CTA on the public surface. Those states are added only when the product contract (PRD v7 + Data Contract) actually has those states. The auth/account flow lives in the implementation phase and is intentionally not in this freeze.

---

### 4.10 `/history` — Private job history (P0 private; ST-023)

`/history` is **noindex**, not in sitemap, auth required. No public-facing copy in this freeze.

```text
Browser tab title: My restorations – {Brand}
Authenticated H1:  Your restorations
```

The row-level labels inside the authenticated view (success / failed / timed_out / rejected / moderation-rejected) are implementation concerns, not Copy Freeze.

---

### 4.11 `/api/*` — API surface (P0 ops; ST-024)

`/api/*` endpoints must **never** be exposed as HTML (per `seo-ia-strategy.md` §3.11 + `route-contract.csv` + `compliance-contract.md` §11.4). No HTML copy. JSON response shapes are owned by `07 API / Data Contract` and are NOT part of this freeze.

---

### 4.12 Phase-2 routes (noindex until preconditions met)

Per `seo-ia-strategy.md` §5.2 + `route-contract.csv` + `prd-v7.md` §14 ST-028..ST-033, the following routes are **noindex** until the precondition cited in the freeze-row evidence is met. Copy Freeze **does not write user-facing body** for these routes at this stage; the only freeze entry here is the noindex confirmation and the precondition citation. Body is authored in a later Copy re-open once the precondition clears.

| URL | Status | Precondition |
|---|---|---|
| `/old-photo-restorer` | noindex; ST-028 | `AC-P1-SCRATCH-CREASE` + `/` scratch/crease/fade capability shipped + dedicated samples + FAQ + canonical NOT pointing to `/` (`seo-ia-strategy.md` §5.2) |
| `/group-photo-face-restoration` | noindex; ST-029 | per-face selection + missing-face state + multi-person consistency benchmark + dedicated samples + FAQ (`seo-ia-strategy.md` §5.2) |
| `/black-and-white-photo-restoration` | noindex; ST-030 | B&W-keep option + natural-colorize option + dedicated samples + FAQ (`seo-ia-strategy.md` §5.2) |
| `/compare/gfpgan-vs-codeformer` | noindex; ST-031 | 苏策 red-team data + auditable metrics + honest scope (`seo-ia-strategy.md` §5.2) |
| `/guides/does-ai-photo-restoration-change-faces` | noindex; ST-032 | 苏策 red-team failure cases + identity-drift evidence + cited limitations (`seo-ia-strategy.md` §5.2) |
| `/guides/how-to-restore-an-old-family-photo` | noindex; ST-033 | unique HowTo content not duplicating `/`'s "How it works" block (`seo-ia-strategy.md` §5.2 + `prd-v7.md` ST-033 v5-fix `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`) |

Body placeholder for each phase-2 route (do not publish):

```text
Title (placeholder, not yet user-facing): <TBD by 苏笔 in next Copy re-open>
Meta description: <TBD>
H1: <TBD>
Status: phase-2 / noindex / not user-facing until precondition met.
```

These placeholders are NOT a claim that the routes are user-ready. The only thing this freeze commits to is that no body is published today, and that the precondition is named so it can be re-opened cleanly.

---

### 4.13 Forbidden routes (do not create)

Per `seo-ia-strategy.md` §5.4 + `route-contract.csv` + `prd-v7.md` §14 ST-034..ST-040, the following routes are **forbidden** (do not create, do not canonicalize to `/`). Copy Freeze does not write any HTML for these.

```text
- /ai-face-photo-restoration
- /restore-old-face-photos
- /restore-blurry-face-photo      (until preconditions in §5.2 met)
- /identity-preserving-photo-restoration
- /face-restorer
- /face-photo-restore
- /restore-old-photos             (overlaps with /old-photo-restorer; both noindex)
```

The freeze-rule for downstream: these slugs MUST NOT appear in `sitemap.xml`, MUST NOT be linked from header / footer / body, and MUST NOT be referenced in schema.

---

### 4.14 Ops resources (200, not HTML, not in sitemap)

| URL | Status | Frozen contract |
|---|---|---|
| `/robots.txt` | 200, non-HTML, not in sitemap; ST-025 | Allows `/` + P0 trust pages; disallows `/account`, `/history`, `/api/*`, and noindex pages. Generated text matches `seo-ia-strategy.md` §6.6 + `prd-v7.md` AC-P0-OPS-RESOURCES-200. |
| `/sitemap.xml` | 200, non-HTML, not in sitemap itself; ST-026 | Lists ONLY indexable HTML pages: `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`. `/faq` is conditional; today it is noindex so it is excluded. Does NOT list `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/account`, `/history`, `/api/*`, or any phase-2 / forbidden route. |
| `/llms.txt` | 200, non-HTML, not in sitemap; ST-027 | Contains AI-citable Key Facts (verbatim from §4.1 Block 12) + brand definition + page list of indexable HTML pages. |

#### `/llms.txt` body (frozen)

```text
# {Brand} — Face Photo Restorer

> {Brand} is an AI face photo restorer that helps people improve clarity in
> blurry, faded, and damaged faces in old family photos. It is designed to
> prioritize identity preservation while keeping the original character of
> the photo.

## Pages

- Home — https://{final-domain}/
- Pricing — https://{final-domain}/pricing
- Privacy — https://{final-domain}/privacy
- Terms — https://{final-domain}/terms
- Refund — https://{final-domain}/refund
- Contact — https://{final-domain}/contact
- About — https://{final-domain}/about

## Key facts

- {Brand} is an AI face photo restoration tool for blurry, faded, or damaged
  faces in old family photos.
- The default execution mode is designed to prioritize identity
  preservation.
- Users can compare the original and restored versions before downloading.
- One free preview per IP, no sign-up, up to 1024px with a small
  watermark. The free preview is one-time only and does not refresh
  weekly, monthly, or on any recurring cadence.
- Monthly plans start at $4.99. Credits refresh monthly and never roll
  over. Failed, timed out, or rejected jobs are never charged.
- Supported formats, retention period, and technical limits are published
  on the Privacy and Terms pages.
- We do not use your uploaded or generated photos to train our or any
  third-party AI model.
- Last updated: 2026-08-21 (05-R1 one-time-trial binding correction).
```

Source: `source-implementation-brief.md` §5.6 + `seo-ia-strategy.md` §6.6.

---

## 5. State and CTA matrix (per product contract)

The CTA labels in this freeze come from the product contract (PRD v7 §14 ST-001..ST-018 + 苏账 pricing state machine + 苏盾 moderation chain). The matrix below is the **single source of truth** for CTA wording on the user-facing surface.

| Surface | State | Label (frozen) | Behavior description (frozen) |
|---|---|---|---|
| `/` upload tool | `idle` (fresh) | `Try your one-time free preview` | Anchor scroll to upload |
| `/` upload tool | file selected, valid | `Restore this photo` | Submit next click |
| `/` upload tool | file rejected | `Choose a JPG / PNG / WEBP under 20 MB` | Inline error |
| `/` upload tool | mid-generation (free preview) | `Restoring…` (disabled) | Disabled with progress hint |
| `/` result block | `generation_succeeded` (free preview) | `Compare before / after` | Anchor scroll to slider |
| `/` result block | preview done → user clicks HD | `Sign up to download HD` | Link to `/pricing` (design-source only; not a runtime claim) |
| `/` result block | `failed` / `timed_out` / `rejected` | `Try another photo` | Reset upload tool; safe-hat shown |
| `/pricing` tier card | `idle` (monthly tab) | `Choose Starter` / `Choose Standard` / `Choose Family` | Link to future Stripe flow (design-source only; not a runtime claim) |
| `/pricing` annual card | `idle` | `Save 17% with annual` | Link to future Stripe flow (design-source only; not a runtime claim) |
| `/pricing` business | `idle` | `Contact us for bulk or business needs` | Link to `/contact` |
| `/contact` form | `idle` | `Send message` | Form interactive |
| `/contact` form | `submitting` | `Sending…` (disabled) | Form disabled |
| `/contact` form | `submitted` | `Thanks — we received your message.` | Form replaced |
| `/contact` form | `failed` | `We could not send that. Please try again or email us.` | Form re-enabled |

CTA rules (from `site-copywriting-student` §"CTA states"):

- Every CTA label above is anchored in a frozen product state (PRD v7 + 苏账 + 苏盾). No CTA label is auto-generated from a generic template.
- Future-state labels (`Sign up to download HD`, `Choose Starter`, etc.) are **design-source contract only**. They are part of this freeze so the design and frontend know what the eventual button will say. They are NOT a claim that the flow is live today; the runtime claim requires G2 + payment activation, both currently unauthorized per `project-control.md`.
- No `locked`, `upgrade`, `refund`, or `sign in` CTA is injected on the public surface; those states are added only when the implementation has them.

---

## 6. Header / Footer (frozen for every indexable page)

```text
Header (left to right):  {Brand} · Home · Pricing · About
Header (right side):     [Sign in / Account link — gated by auth state]
                         [no "Sign in" link when unauthenticated in phase-1]

Footer columns:
- Product:  Home · Pricing · About
- Support:  FAQ · Contact
- Legal:    Privacy · Terms · Refund

Footer safe-hat line:
Designed to prioritize identity. AI may add plausible details not in the
original.

Footer microcopy:
© {Year} {Brand}. All trademarks belong to their owners.
```

Note: the "Sign in / Account link" is gated by auth state per `prd-v7.md` §5.2. The current freeze does NOT inject a static "Sign in" CTA in the unauthenticated public surface; that is a future implementation concern (subject to G2 + the actual auth provider choice).

---

## 7. FAQPage schema (verbatim for `/` and `/faq` when indexable)

The visible FAQ Q&A text in §4.1 Block 10 and the JSON-LD `acceptedAnswer.text` in §4.1 schema are byte-equal. The validation script in `copy-validation.md` does a string-equality diff. Any future change to FAQ must update both places in lockstep; if they drift, the page fails the Copy Freeze Manual Gate.

---

## 8. Forbidden-language audit (cross-reference)

Source of truth: `docs/compliance/claims-and-forbidden-language.md`.

- Hard-banned (§1): none appear in this freeze. Substitution table §6 was applied where the original draft wording would have been tempting (`100% accurate` → `designed to prioritize identity`; `perfect restoration` → `best-effort restoration`; `restore any photo` → `restore faces in old, blurry, faded, or damaged photos`; `CodeFormer-powered` → `third-party model`; `OpenAI` → not used in marketing copy).
- Conditional (§2): `identity preserving` appears only in the canonical-substitution form (`designed to prioritize identity preservation`) and only because the PRD §4.2 anchor + `seo-ia-strategy.md` §1 use that exact phrasing. The conditional evidence requirement (benchmark Faithful-tier identity-similarity) is **not yet met** per `prd-v7.md` §4.1 ("HYPOTHESIS EVID-015"). Until evidence lands, this freeze uses the substituted form. Per `claims-and-forbidden-language.md` §6 substitution rule, the substituted form is allowed by default once BA1 is signed; before BA1, the substituted form is still safer than `identity preserving` (which would over-claim). The substitution will be revisited by 苏笔 + 苏策 + 苏盾 in the Copy re-open that follows BA1.
- Substitution §6 audit: `100% accurate` → `designed to prioritize identity`; `perfect restoration` → `best-effort restoration`; `restore any photo` → `restore faces in old, blurry, faded, or damaged photos`; `CodeFormer-powered` → `third-party model`; `OpenAI` → not used in marketing copy. None of the dangerous source forms appear in §4 user-facing copy.
- Third-party model wording: the `/about` page uses the canonical phrase `third-party model` (not `CodeFormer`) per `claims-and-forbidden-language.md` §6 substitution rule and `compliance-contract.md` §4.5 / §4.7 (`S-06 = LICENSED_BLOCKED_DEFAULT`). The model name MUST NOT appear in any user-facing copy.
- Visual (§3): no aggregate-rating seals, no celebrity photos, no "look younger" imagery.
- Schema (§4): no `aggregateRating`, no `review` / `reviewCount`, no `offers.price` (pricing schema deliberately numeric-free until Owner accepts paid inference; see §4.2 schema).
- Safe-hat (§5): every surface carries its mandatory safe-hat. Cross-checked in §3.

---

## 9. Safe-hat presence table

| Surface | Safe-hat required | Present in this freeze |
|---|---|---|
| Header / footer (recommended) | "Designed to prioritize identity. AI may add plausible details not in the original." | Yes (§6) |
| Upload flow | "I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use." | Yes (§4.1 Hero + `compliance-contract.md` §4.1 step 1) |
| Result page | "AI restoration may add plausible details not in the original. Compare with the original before sharing." | Yes (§4.1 Block 9 + §4.1 Block 2 figcaption) |
| Before/after figcaption | Synthetic / lab-validated / partner-provided label | Yes (§4.1 Block 2) |
| `/pricing` | "Failed or rejected jobs are not charged. See Refund." | Yes (§4.2) |
| `/refund` | Per `refund-draft.md` §3 | Yes (imported verbatim, §4.5) |
| `/privacy` | Per `privacy-draft.md` §4 | Yes (imported verbatim, §4.3) |
| `/terms` | Per `terms-draft.md` §4 / §10 | Yes (imported verbatim, §4.4) |
| `/about` | "{Brand} is designed to prioritize identity preservation. It is not for forensic, ID, or legal use." | Yes (§4.7) |

---

## 10. Limits of this freeze

- This freeze is a **design-source contract**. It does not authorize runtime, deployment, payment, indexing, public launch, or any user-facing release.
- Owner G2 stops work AFTER Stitch is generated and independently verified. Per `compliance-contract.md` §4.7 + `project-control.md` "Explicitly not authorized", no public surface is currently authorized. Authority sequence: independent Copy Freeze Manual Gate accepted → 06 Stitch generated → Stitch independently verified → STOP at Owner G2. Owner G2 is NOT a prerequisite for Stitch generation.
- Brand name, final domain, retention window, contact channel, max upload MB/px, and legal entity are `pending-Owner`. Placeholders in this freeze are intentional.
- `S-06 fal-ai/codeformer` is still `LICENSED_BLOCKED_DEFAULT` per `compliance-contract.md` §4.5. The "third-party model" wording in `/about` is the canonical non-claim; `CodeFormer` is intentionally absent from user-facing copy (per `claims-and-forbidden-language.md` §1 / §2).
- Pricing schema (`SoftwareApplication.offers.price` / `offers.priceCurrency`) is intentionally absent on `/` and `/pricing` until 苏盾 confirms Owner has approved going public with paid inference (per `seo-ia-strategy.md` §6.5 + `claims-and-forbidden-language.md` §4).

### 10.1 Risk grade (this freeze, summary)

| Priority | Risk | Status in this freeze | Owner |
|---|---|---|---|
| P0 | Hard-banned phrase leaks into user-facing copy | Mitigated (scanner + skill validator) | 苏笔 + 苏盾 |
| P0 | `CodeFormer` named in user-facing copy | Mitigated (substitution rule + scanner) | 苏笔 + 苏盾 |
| P0 | Schema banned properties injected | Mitigated (scanner) | 苏笔 + 苏引 |
| P0 | Frozen pricing number altered | Mitigated (scanner + mutation test) | 苏笔 + 苏账 |
| P0 | Debit semantics weakened | Mitigated (idempotent-debit language + scanner) | 苏笔 + 苏账 + 苏盾 |
| P0 | Placeholder replaced with invented value | Mitigated (scanner) | 苏笔 + Owner |
| P0 | FAQ visible text != FAQ schema text | Mitigated (visible + schema both present) | 苏笔 + 苏引 |
| P0 | CodeFormer license status (`owner_override_not_licensed=true`) | Open; BA1 license evidence not yet landed | 苏盾 + Owner |
| P0 | Future-state CTA activated before G2 | Mitigated (CTA labels marked design-source only) | 苏笔 + 苏设计 + Owner |
|| P0 | Work continues past Stitch without Owner G2 | Mitigated (this freeze + compliance §4.7 + project-control.md) | 苏设计 + Owner |
|| **P0** | **Weekly / monthly / recurring free preview wording re-introduced (R-COPY-05, new in 05-R1)** | **Mitigated (per-cadence negative scan + mutation test catches `$4.99 -> $3.99` AND `Try free weekly preview` injection)** | **苏笔 + 苏账 + Owner** |
|| P1 | `/faq` indexability decision today is `noindex-stub` | Tracked in §11.4 | 苏笔 + 苏引 |
| P1 | `/about` independent-review link omitted until Owner confirms | Tracked in §11.4 | 苏笔 + Owner |
| P1 | `/pricing` schema `offers` deliberately absent until Owner accepts paid inference | Tracked in §11.4 | 苏笔 + 苏盾 + Owner |
| P2 | Annual pricing detailed comparison may be added later | Future | 苏笔 + 苏账 |
| P2 | Brand-name placeholder resolution | Future (Owner freeze) | Owner |
| P2 | Final domain placeholder resolution | Future (Owner freeze) | Owner |
| P2 | Retention-window placeholder resolution | Future (Owner + counsel) | Owner |
| P2 | Minimum-age placeholder resolution | Future (Owner + counsel) | Owner |
| P2 | Legal-effective-date placeholder resolution | Future (Owner + counsel) | Owner |

---

## 11. Downstream handoff

### 11.1 Next stage

- Primary: **苏设计 06 Stitch design-source generation**. Stitch must consume this freeze as a contract, may keep placeholders, may NOT add claims, and MUST stop at Owner G2 per `compliance-contract.md` §4.7.
- Secondary: 苏引 SEO_GO re-validation (post-Stitch) reads `route-copy-matrix.csv` for indexability + schema + canonical + OG/Twitter parity, and `docs/copy/copy-validation.md` for the validator receipts.
- Frontend (07+ impl, NOT authorized at this stage): reads `docs/copy/design-handoff.md` for block layout + safe-hat placement and `site-copy-freeze.md` §5 for state/CTA matrix.

### 11.2 What Stitch / Frontend / SEO must read

- `docs/copy/site-copy-freeze.md` (this file) — full frozen copy.
- `docs/copy/route-copy-matrix.csv` — 27 routes × frozen copy status.
- `docs/copy/design-handoff.md` — block placement + safe-hat placement + CTA placement.
- `docs/copy/copy-validation.md` — independent validator receipts + forbidden-claim mutation result.
- `docs/compliance/legal/*.md` — verbatim legal-page bodies (`/privacy` / `/terms` / `/refund`).
- `docs/compliance/claims-and-forbidden-language.md` — §1 hard-banned list (must remain grep-clean).

### 11.3 What they MUST NOT do

- Replace the historical `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{retention-days-pending-Owner}`, `{legal-effective-date}` tokens with invented values that differ from the Stage 12B-R3 Owner-resolution table in §2. The Owner-resolved values (`RestorePhoto` / `restorephoto.org` / `support@restorephoto.org` / `20` / `16,777,216` / `8,192 px` / `24 hours` / `2026-08-25`) are binding; the previously-pending tokens listed here are retained in this document for traceability only — no live runtime, freeze, JSON-LD, or page may re-introduce them as `{...}` literals on the public body. The remaining `REMOVED` tokens (`{Operator-Legal-Name}`, `{Jurisdiction}`, `{min-age-pending-Owner-and-Legal}`) MUST NOT be re-introduced at all. See `docs/compliance/stage-12b-r3-owner-decision-sync.md`.
- Insert `aggregateRating`, `review`, `reviewCount`, `offers.price`, `userCount`, or `featureList` containing banned entries in any JSON-LD (`claims-and-forbidden-language.md` §4).
- Name `CodeFormer` in any user-facing text. Use `third-party model` per §6 substitution rule.
- Use `100% accurate`, `perfect restoration`, `forensic-grade`, `unlimited`, `always free`, `instant`, `works on every photo`, `restore any photo`, `guaranteed`, `endorsed by`, `official`, or `the only AI` in any user-facing text (`claims-and-forbidden-language.md` §1).
- Use any `weekly free preview` / `1 free preview per week` / `1 / week` / `per week` / `free weekly` / `free refresh` / `recurring refresh` / `monthly free preview` / `subscription-free refresh` / `monthly refresh of free` wording in any user-facing text. Free preview is **one-time only**; never refreshes weekly, monthly, or on any recurring cadence (Owner 2026-08-21; `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1–§3; `monthly-subscription-pricing-proposal.md` §3 / §4 / §6; PRICING-22). Any "Claim another weekly free preview" / "再来一次免费" / "下周再来" button is forbidden.
- Add `Sign in`, `Sign up`, `Log in`, `Upgrade`, `Locked`, `Refund` CTAs on the public unauthenticated surface. Auth-gated CTAs only when auth state is active (`prd-v7.md` §5.2).
- Edit accepted PRD, pricing, compliance, SEO, or owner-decision files. Copy Freeze does NOT reopen upstream.
- Generate, modify, or claim any implementation (no API calls, no Worker, no Pages, no Stripe live, no FAL_KEY, no DNS, no index, no public release).

### 11.4 Open questions for next stage (Copy-only, not blocking this freeze)

- `/faq` indexability decision: today `/faq` is `noindex-stub` because content is identical to `/` FAQ block. Promotion to `indexable=yes` requires a future Copy re-open that adds unique content per `seo-ia-strategy.md` §3.8 / §5.1.
- `/about` independent-review link: PRD §4.4 references it; this freeze intentionally omits the link until the source is Owner-confirmed.
- Annual pricing detail in `/pricing`: 苏账 contract freezes numbers (Starter $49.99/yr, Standard $99.99/yr, Family $199.99/yr); this freeze mirrors the numbers but the visible labels follow §4.2 verbatim. Future Copy re-open may add a longer annual feature comparison.
- `/pricing` schema `offers`: deliberately absent until Owner accepts paid inference. Re-open trigger: 苏盾 + Owner.

### 11.5 Suggested prompt for downstream (Stitch)

```
You execute ShipSolo 做站流水线的「06 苏设计 Stitch design-source generation」 stage.

Project: face-photo-restorer
Upstream freeze (read-only): docs/copy/site-copy-freeze.md + docs/copy/route-copy-matrix.csv + docs/copy/design-handoff.md + docs/copy/copy-validation.md
Limits: do NOT replace pending-Owner placeholders with invented values; do NOT inject banned phrases; do NOT name CodeFormer; do NOT add pricing schema before Owner accepts paid inference; do NOT proceed past Owner G2.

Strict acceptance: every block in design-handoff.md §2 lands in the design; every safe-hat in site-copy-freeze.md §3 + §9 is rendered; every CTA label in §5 is preserved; every FAQ Q&A in §4.1 Block 10 matches the schema in §7 byte-for-byte; route indexability matches route-copy-matrix.csv exactly.

Final line must be [DONE] / [BLOCKED] / [NEEDS_REVIEW].
```

---

[DONE_CANDIDATE] — Copy Freeze awaits the independent Copy Freeze Manual Gate. Stage 06 Stitch is the next pipeline stage; it stops at Owner G2 per `compliance-contract.md` §4.7.

[END OF DOCUMENT]