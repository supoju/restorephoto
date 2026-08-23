# 05 苏笔 — Design Handoff
- project_slug: `face-photo-restorer`
- stage: `05-copy → 06-design`
- role: 苏笔 → 苏设计
- status: `DONE_CANDIDATE` — paired with `site-copy-freeze.md` (same freeze ID)
- 05-R1 binding correction: 2026-08-21 — Free access = one-time trial allowance (1 per IP, lifetime; never refresh; no weekly / monthly / recurring). All "Free Weekly Preview" / "1/week/IP" / "weekly free preview" wording in this file is superseded.
- source-of-truth for visible copy: `docs/copy/site-copy-freeze.md`
- source-of-truth for routes + states: `docs/copy/route-copy-matrix.csv`

> This document tells 苏设计 where each frozen copy block lands, how it must be visually structured, and what Stitch must NOT do (no dropping of SEO / no claim injection / no claim of CodeFormer). It does NOT prescribe visual style — that is the Stitch domain — but it does enumerate the structural rules that style must satisfy.

---

## 1. Pages this handoff covers

Every indexable HTML page from `route-contract.csv` §6.1:

| URL | Page role | Layout | Title position | H1 position |
|---|---|---|---|---|
| `/` | Home + Tool | long-scroll, 13 blocks | in `<title>`; visible H1 inside Hero block | Hero block top |
| `/pricing` | Pricing | tabbed (Monthly / Annual); tiers + business-waitlist + pricing-FAQ | in `<title>`; visible H1 at top of body | top of body |
| `/privacy` | Privacy policy | left-rail TOC + scrollable sections on desktop; stacked on mobile | in `<title>`; visible H1 at top of body | top of body |
| `/terms` | Terms of service | same layout as `/privacy` | in `<title>`; visible H1 at top of body | top of body |
| `/refund` | Refund policy | same layout as `/privacy` | in `<title>`; visible H1 at top of body | top of body |
| `/contact` | Contact + form | sections + form | in `<title>`; visible H1 at top of body | top of body |
| `/about` | About | sections (What it is / What it is not / How operated / Independent review) | in `<title>`; visible H1 at top of body | top of body |
| `/faq` | FAQ stub (noindex today) | sections; matches `/` FAQ block content exactly | in `<title>`; visible H1 = "Frequently asked questions" | top of body (when indexable) |

Private/ops routes (`/account`, `/history`, `/api/*`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`) carry no public HTML copy in this freeze; they are out of scope for Stitch's first design pass.

---

## 2. `/` block layout (the canonical layout reference)

The home page is the only Do-intent page at launch; its block order is the canonical reference for what each block looks like and where the safe-hat lives.

```
+----------------------------------------------------+
| HEADER: brand · Home · Pricing · About             |
+----------------------------------------------------+
| HERO (Block 1)                                     |
|   H1: Restore Old Face Photos with AI              |
|   Subhead                                          |
|   Primary CTA: Try your one-time free preview     |
|   Secondary CTA: See monthly plans                 |
|   Helper line: 1 free preview per IP · no sign-up|
|   Safety line (safe-hat)                           |
+----------------------------------------------------+
| BLOCK 2 — Before / After samples                   |
|   H2: See the difference                           |
|   3..6 tiles, each with <figure>+<figcaption>      |
|   Body explains safe-hat                           |
+----------------------------------------------------+
| BLOCK 3 — What is an AI face photo restorer?       |
|   H2; GEO/AEO definition block                     |
+----------------------------------------------------+
| BLOCK 4 — How it works (3 steps)                   |
|   H2; H3 per step                                  |
+----------------------------------------------------+
| BLOCK 5 — Identity preservation, by design         |
|   H2; three tier cards (Faithful / Balanced /      |
|   Creative) with the safe-hat                     |
+----------------------------------------------------+
| BLOCK 6 — Common uses                              |
|   H2; bulleted list                                |
+----------------------------------------------------+
| BLOCK 7 — What's coming after launch               |
|   H2; P1 capability preview                        |
+----------------------------------------------------+
| BLOCK 8 — Your photo stays yours                   |
|   H2; privacy + auto-delete summary                |
+----------------------------------------------------+
| BLOCK 9 — Honest limits                            |
|   H2; safe-hat prominent                           |
+----------------------------------------------------+
| BLOCK 10 — FAQ (10 questions)                      |
|   H2; <details> per Q with answer-first text       |
+----------------------------------------------------+
| BLOCK 11 — Pricing CTA                             |
|   H2; CTA button -> /pricing                       |
+----------------------------------------------------+
| BLOCK 12 — AI-citable Key Facts                    |
|   H2; bullet list; identical text to /llms.txt     |
+----------------------------------------------------+
| BLOCK 13 — Footer                                  |
|   Columns + safe-hat line + © microcopy            |
+----------------------------------------------------+
```

Each block has a frozen H2/H3 in `site-copy-freeze.md` §4.1. Stitch MUST keep the order; if the design proposes a different order, it must come back to Copy Freeze to re-open (and re-validate) before changing.

---

## 3. Per-block placement details

### 3.1 Hero (`/` Block 1)

- Visible H1 = `Restore Old Face Photos with AI`. (Source: PRD §4.2 + brief §5.2.)
- Subhead = `Improve clarity in blurry, faded, or damaged faces — designed to prioritize identity preservation.`
- Primary CTA button = `Try your one-time free preview`. Anchors to upload tool.
- Secondary CTA link = `See monthly plans`. Anchors to `/pricing`.
- Helper line directly under primary CTA = `1 free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes`.
- Safety line directly under helper line = `AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.`
- Upload tool (file input + button) is mounted in the same visual block as the CTA — no scrolling required to upload.

### 3.2 Before / After (`/` Block 2)

- H2 = `See the difference`.
- Body = `Each example below is a synthetic, lab-validated, or partner-provided sample. AI restoration may add plausible details not in the original. Identity is prioritized but not guaranteed.`
- Each tile MUST be wrapped in `<figure>` with `<figcaption>` carrying the sample label (per `claims-and-forbidden-language.md` §3 visual rules).
- `result` image label = `After (best-effort restoration)`; source label = `Original`.
- Placeholder note for Stitch: until 苏策 provides `EVID-005` / `EVID-015` benchmark data + 苏盾 signs off on `legal-sample-manifest.csv`, the tile content area may be a gray placeholder labeled `Sample illustration pending legal + benchmark sign-off`. This is a design-source placeholder, not a runtime claim.

### 3.3 What is an AI face photo restorer? (`/` Block 3)

- H2 = `What is an AI face photo restorer?`
- Body = the GEO/AEO definition block (≤ 220 words). Includes the safe-hat sentence once.
- This block is the canonical GEO-citable answer to "what is a face photo restorer". Stitch must keep it visible above the fold on mobile (collapsed to ~3 short paragraphs) and at full size on desktop.

### 3.4 How it works (`/` Block 4)

- H2 = `How it works`.
- H3 = `Upload a photo` / `We restore the face` / `Compare and download`.
- Step 1 body mentions free-preview cadence (1 free preview per IP, no sign-up; one-time only; never refreshes weekly, monthly, or on any recurring cadence).
- Step 2 body references the safe-hat (`AI restoration may add plausible details not in the original`).
- Step 3 body references refund / no-charge on failure.

### 3.5 Identity preservation, by design (`/` Block 5)

- H2 = `Identity preservation, by design`.
- Subhead = `Default strength is Faithful — built to keep who the person looks like.`
- Three tier cards: Faithful (default), Balanced, Creative.
- Each card body uses the canonical wording in `site-copy-freeze.md` §4.1 Block 5.
- Card 1 (Faithful) is the default highlight. Card 2 (Balanced) and Card 3 (Creative) carry the P1 `planned` label until benchmark thresholds are met (per `prd-v7.md` §5.3); they are NOT framed as "available today".
- Safe-hat sentence appears below the three cards.

### 3.6 Common uses (`/` Block 6)

- H2 = `Common uses`.
- Bulleted list (4 items) per `site-copy-freeze.md` §4.1 Block 6.

### 3.7 What's coming after launch (`/` Block 7)

- H2 = `What's coming after launch`.
- Body mentions multi-face selection, per-face retry, B&W preservation, natural colorize.
- Phrasing = `planned for a later release`. NOT `coming soon` (per `claims-and-forbidden-language.md` §1). NOT `unlock`.

### 3.8 Your photo stays yours (`/` Block 8)

- H2 = `Your photo stays yours`.
- 3-bullet body covering training-use statement, plain-language privacy, deletion channels.
- Inline link to `/privacy` and `/terms`.

### 3.9 Honest limits (`/` Block 9)

- H2 = `Honest limits`.
- 4-bullet body. Last bullet starts with `The Service is best-effort restoration; it is not for ID, legal, immigration, or forensic use.`

### 3.10 FAQ (`/` Block 10)

- H2 = `Frequently asked questions` (also matches `/faq` H1 when that becomes indexable).
- 10 `<details>` blocks, one per Q in `site-copy-freeze.md` §4.1 Block 10.
- Each `<details>` opens with the question as the clickable summary; the answer is the body, with the first sentence being the direct answer.
- Visible text and FAQPage schema `acceptedAnswer.text` MUST be byte-equal (validation in `copy-validation.md`).

### 3.11 Pricing CTA (`/` Block 11)

- H2 = `Need more than the free preview?`
- Body = `Plans start at $4.99 per month. Credits refresh monthly and never roll over. Failed jobs are never charged. After your one-time free preview, choose a monthly or annual plan for more.`
- CTA button = `See plans`. Links to `/pricing`.

### 3.12 AI-citable Key Facts (`/` Block 12)

- H2 = `Key facts`.
- 7-bullet list, byte-equal to `/llms.txt` body in `site-copy-freeze.md` §4.14.

### 3.13 Footer (`/` Block 13)

- Three columns: Product (Home · Pricing · About); Support (FAQ · Contact); Legal (Privacy · Terms · Refund).
- Safe-hat line: `Designed to prioritize identity. AI may add plausible details not in the original.`
- Microcopy: `© {Year} {Brand}. All trademarks belong to their owners.`

---

## 4. `/pricing` block layout

```
+----------------------------------------------------+
| HEADER                                             |
+----------------------------------------------------+
| HERO                                               |
|   H1: Restore memories every month, your way.     |
|   Subhead: Choose a monthly or annual plan, or      |
|            try your one-time free preview first.   |
|   Safe-hat (Failed or rejected jobs are not       |
|             charged. See Refund.)                  |
+----------------------------------------------------+
| TIER CARDS (3 monthly tiers + 1 free)              |
|   - Free One-Time Trial ($0, 1/IP/lifetime, ≤ 1024²) |
|   - Starter              ($4.99/mo, 100 credits)  |
|   - Standard             ($9.99/mo, 250 credits,  |
|                           "Most popular" tag)      |
|   - Family               ($19.99/mo, 800 credits) |
|   CTA per card: Choose Starter / Standard / Family|
+----------------------------------------------------+
| WHAT YOU GET                                       |
+----------------------------------------------------+
| WHAT'S NOT IN SCOPE                                |
+----------------------------------------------------+
| ANNUAL PLANS (3 cards; CTA: Save 17% with annual)  |
+----------------------------------------------------+
| BUSINESS / BULK (Contact / Waitlist)               |
+----------------------------------------------------+
| PRICING FAQ (7 Q&A, visible + FAQPage schema)      |
+----------------------------------------------------+
| FOOTER                                             |
+----------------------------------------------------+
```

All CTA buttons above are **design-source labels**; Stripe is NOT live. The buttons link to `/pricing#subscribe-{tier-id}` (anchor placeholder); no live form / no live Stripe redirect.

---

## 5. `/privacy` / `/terms` / `/refund` block layout

```
+----------------------------------------------------+
| HEADER                                             |
+----------------------------------------------------+
| H1 (top of body)                                   |
| Sub-header safe-hat                                |
+----------------------------------------------------+
| LEFT-RAIL TOC: section anchors (desktop only)      |
+----------------------------------------------------+
| BODY: imported verbatim from the matching legal    |
| draft                                              |
+----------------------------------------------------+
| FOOTER                                             |
+----------------------------------------------------+
```

The body is the verbatim text of the matching `docs/compliance/legal/*.md` file. Stitch may restyle (typography, color, spacing) but MUST NOT rewrite body text. Stitch MAY add page-level navigation (TOC, "back to top", collapsible sections) but MUST NOT collapse the body content into summaries that drop the safe-hat or the prohibited-uses language.

---

## 6. `/contact` block layout

```
+----------------------------------------------------+
| HEADER                                             |
+----------------------------------------------------+
| H1: Contact {Brand}                                |
+----------------------------------------------------+
| Section: What you can reach us about               |
+----------------------------------------------------+
| Section: How to reach us                           |
|   - Email address (placeholder until Owner freezes)|
|   - Form (text-only, no image attachments)         |
+----------------------------------------------------+
| Section: Deletion requests                         |
+----------------------------------------------------+
| Section: What we will not do over this form        |
+----------------------------------------------------+
| FOOTER                                             |
+----------------------------------------------------+
```

Form fields are frozen in `site-copy-freeze.md` §4.6. The Submit button label cycles through `Send message` / `Sending…` / `Thanks — we received your message.` / `We could not send that. Please try again or email us.` per state.

---

## 7. `/about` block layout

```
+----------------------------------------------------+
| HEADER                                             |
+----------------------------------------------------+
| H1: About {Brand}                                  |
| Mandatory safe-hat opener                          |
+----------------------------------------------------+
| H2: What {Brand} is                                |
+----------------------------------------------------+
| H2: What {Brand} is not (5 bullets)                |
+----------------------------------------------------+
| H2: How it is operated                             |
+----------------------------------------------------+
| H2: Independent review and limitations             |
+----------------------------------------------------+
| FOOTER                                             |
+----------------------------------------------------+
```

The phrase `third-party model` is the canonical wording per `claims-and-forbidden-language.md` §2 / §6 substitution table. Stitch MUST NOT substitute `CodeFormer`, `a hosted model`, or any vendor-specific name.

---

## 8. `/faq` block layout (noindex stub today)

The body reuses the 10 Q&A from `/` Block 10 verbatim. Stitch renders them in the same `<details>` style. Until the page becomes indexable, the only difference between `/faq` and `/` Block 10 is the URL + the page-level framing.

---

## 9. Schema placement (every indexable page)

JSON-LD lives in the page `<head>` (single `<script type="application/ld+json">` containing `@graph`). JSON-LD text MUST match `site-copy-freeze.md` §4 schema blocks verbatim. Rules:

- No `aggregateRating` (banned per `claims-and-forbidden-language.md` §4).
- No `review` / `reviewCount` (banned).
- No `offers.price` / `offers.priceCurrency` (frozen-free until 苏盾 confirms paid inference is authorized; per `seo-ia-strategy.md` §6.5).
- No `userCount` / `interactionCount`.
- `availableLanguage` = `["en"]` only.
- `featureList` does NOT contain `100%` / `perfect` / `unlimited` / `always free`.

---

## 10. OG / Twitter Card placement

`og:title` / `og:description` / `og:type` / `og:url` / `og:image` / `og:image:alt` + matching Twitter card. All frozen in `site-copy-freeze.md` §4.1 OG block. `og:image` MUST be a real, owned image (no third-party brand image, no placeholder stock). Until 苏设计 produces the OG image, leave `og:image` as `https://{final-domain}/og/home.png` placeholder and serve a 1200x630 fallback (e.g. plain `{Brand}` wordmark on a neutral background) that does NOT carry a third-party brand mark.

---

## 11. Header / Footer placement

Header / Footer for every indexable page uses the contract in `site-copy-freeze.md` §6:

- Header: `{Brand}` · `Home` · `Pricing` · `About`. No sign-up / sign-in CTA in unauthenticated state.
- Footer: Product · Support · Legal columns. Safe-hat line. © microcopy.

Stitch must NOT add a static "Sign in" button in the unauthenticated header. Auth-gated surfaces are out of scope for Stitch v1.

---

## 12. What Stitch MUST NOT do

These are the design-source negative rules (Copy Freeze prohibits these; QA + 苏盾 will block any Stitch output that violates them):

- Do NOT drop the safe-hat from any surface listed in `site-copy-freeze.md` §3 / §9.
- Do NOT add star ratings, review counts, aggregate ratings, or trust seals (`claims-and-forbidden-language.md` §3).
- Do NOT use `100% accurate` / `perfect` / `forensic` / `military-grade` / `government-grade` / `medical-grade` badges anywhere (visual + copy).
- Do NOT name `CodeFormer`, `OpenAI`, or any third-party model in user-facing copy on any page (substitute with `third-party model` per `claims-and-forbidden-language.md` §6).
- Do NOT inject "Sign in" / "Sign up" / "Upgrade" / "Locked" / "Refunded" CTA on the public surface — these states don't exist yet in the contract.
- Do NOT add a static "Free" or "Unlimited" badge; the Free plan is `1 preview per IP per lifetime` (one-time only; never refreshes), not unlimited.
- Do NOT add celebrity photos, newspaper mockups, or testimonial cards unless `docs/compliance/legal-sample-manifest.csv` admits the asset and 苏盾 has reviewed (per `claims-and-forbidden-language.md` §3).
- Do NOT redesign `route-contract.csv` §6.6 ops resources as HTML pages; they are non-HTML, 200-status, not-in-sitemap.
- Do NOT promote any phase-2 route (`/old-photo-restorer`, `/group-photo-face-restoration`, `/black-and-white-photo-restoration`, `/compare/gfpgan-vs-codeformer`, `/guides/*`) to a visible link, header item, or footer item; they are noindex until preconditions clear.
- Do NOT add a section titled "Pricing" or "Plans" on `/` that duplicates `/pricing`; `/pricing` is its own page.

---

## 13. Owner-decision dependencies Stitch must NOT decide

The following items remain `pending-Owner` per `site-copy-freeze.md` §2 and `project-control.md`:

- Brand name (`{Brand}` placeholder).
- Final production domain (`{final-domain}` placeholder).
- Operator legal entity (`{Operator-Legal-Name}`, `{Jurisdiction}`).
- Privacy contact email (`{privacy-contact-pending-Owner}`).
- Upload size / pixel limits (`{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`).
- Retention days (`{retention-days-pending-Owner}`).
- Minimum age (`{min-age-pending-Owner-and-Legal}`).

Stitch MUST render these as visible placeholder copy (e.g. `{max-mb-pending-Owner} MB`) until Owner freezes the value. Owner freezing the value triggers a Copy re-open.

---

## 14. Stitch deliverable expectations

When 苏设计 ships the Stitch package, the next reviewer (苏笔 + 苏盾 + 苏引) should be able to:

1. Open each indexable URL in the Stitch preview and verify the Title / H1 / Meta / Canonical / Schema match `site-copy-freeze.md` §4 verbatim.
2. Verify the safe-hat appears on every surface listed in `site-copy-freeze.md` §3 / §9.
3. Verify the FAQ visible text and FAQPage schema are byte-equal (validator: `copy-validation.md`).
4. Verify CTA labels match the matrix in `site-copy-freeze.md` §5 (no auto-injected "Sign in / Upgrade / Locked / Refunded").
5. Verify internal link graph from `/` matches `route-copy-matrix.csv` (no orphan indexable pages; no leaks to noindex / forbidden routes).
6. Verify schema follows `seo-ia-strategy.md` §6.5 + `claims-and-forbidden-language.md` §4 banned list.
7. Verify `og:image` is owned, not third-party.
8. Verify `{Brand}` / `{final-domain}` / etc. placeholders are NOT replaced with invented values.

If any of the eight checks fails, Stitch is sent back to 苏设计 for repair before 苏笔 Copy Freeze Manual Gate closes.

---

## Deliverables (this handoff covers)

| Deliverable | Where |
|---|---|
| Block-by-block layout for every P0 page | §2 (`/`), §3 (`/pricing`), §4 (legal pages), §5 (`/contact`), §6 (`/about`), §7 (`/faq`) |
| Safe-hat placement rule | §8 |
| CTA placement rule | §9 |
| Visual banned patterns | §10 |
| Forbidden-claim mapping (where Stitch must NOT claim anything) | §11 |
| Stitch acceptance checklist | §12 |

## Acceptance (this handoff's contracts)

- [x] Every indexable page from `route-contract.csv` has a block layout defined here.
- [x] Safe-hat placement rule covers every surface required by `claims-and-forbidden-language.md` §5.
- [x] CTA placement rule covers every state in `site-copy-freeze.md` §5.
- [x] Visual banned patterns are listed in §10 with explicit "do NOT use" examples.
- [x] Forbidden-claim mapping (§11) names the third-party model substitution rule and CodeFormer / OpenAI prohibition.
- [x] Stitch acceptance checklist (§12) is a list of binary checks Stitch must run against its own output.
- [x] No code or runtime contract added here — this is purely a design-time / source contract.

## Design-stage risk grading (P0 / P1 / P2)

This handoff inherits every P0 / P1 / P2 from `site-copy-freeze.md` §10.1 + §11.4 + `copy-validation.md` §4. In addition, the design-stage-specific risks are:

| Priority | Risk | Status in this handoff | Owner |
|---|---|---|---|
| P0 | Drop safe-hat from any surface required by `site-copy-freeze.md` §3 / §9 | Mitigated (§3 places safe-hat on every Hero/Result/Pricing/About/Footer surface) | 苏设计 + 苏盾 |
| P0 | Inject star ratings, reviews, aggregate ratings, trust seals | Mitigated (§10 visual banned patterns) | 苏设计 + 苏盾 |
| P0 | Name CodeFormer / OpenAI / any third-party model in user-facing copy | Mitigated (§11 third-party-model substitution) | 苏设计 + 苏盾 |
| P0 | Auto-inject Sign in / Sign up / Upgrade / Locked / Refunded CTA on public surface | Mitigated (§11 prohibits; CTA labels are design-source only) | 苏设计 + Owner |
| P0 | Activate any Stripe-linked CTA before G2 + payment activation | Mitigated (§4 anchors use `/pricing#subscribe-{tier-id}` placeholders, not Stripe) | 苏设计 + 苏盾 + Owner |
| P0 | Replace pending-Owner placeholders with invented values | Mitigated (§13 forbids; placeholders render verbatim) | 苏设计 + Owner |
| P0 | Reintroduce weekly / monthly / recurring free preview wording | Mitigated (header note + §3.1/§3.4 use "one-time only; never refreshes weekly, monthly, or on any recurring cadence") | 苏设计 + 苏笔 + 苏账 + Owner |
| P0 | Continue past Stitch without explicit Owner G2 authorization | Mitigated (§14 enumerates Stitch acceptance checklist; stops at G2) | 苏设计 + Owner |
| P1 | `/faq` indexability decision today is `noindex-stub` | Inherited from `site-copy-freeze.md` §11.4 | 苏设计 + 苏引 |
| P1 | `/about` independent-review link omitted until Owner confirms | Inherited from `site-copy-freeze.md` §11.4 | 苏设计 + Owner |
| P1 | `/pricing` schema `offers` deliberately absent until Owner accepts paid inference | Inherited from `site-copy-freeze.md` §10 + §11.4 | 苏设计 + 苏盾 + Owner |
| P2 | Visual style finalization (Picsart-style faithful hero pair per Stitch source) | Future (Stitch task) | 苏设计 |
| P2 | Brand-name placeholder resolution | Future (Owner freeze) | Owner |
| P2 | Final domain placeholder resolution | Future (Owner freeze) | Owner |

## Next stage (handoff)

| Next stage | Reads | Must NOT do |
|---|---|---|
| 苏设计 06 Stitch design-source generation (NOT authorized at this stage) | `site-copy-freeze.md` + this handoff + `route-copy-matrix.csv` + `copy-validation.md` | Drop safe-hat; inject banned phrases; name CodeFormer; replace placeholders; activate CTA before G2 + payment activation; proceed past Owner G2 |
| Stitch is the consumer of this handoff. The handoff's acceptance checklist (§14) is the binary gate Stitch must self-verify before handing off to 苏笔 Copy Freeze Manual Gate re-validation. |

Per `compliance-contract.md` §4.7: Stitch completion MUST stop at Owner G2 (Design Review). No further stage is authorized. No public surface is authorized.

[END OF DOCUMENT]

[DONE]