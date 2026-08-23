# FPR-02 — SEO/SERP/IA Strategy & Route Contract

- project_slug: `face-photo-restorer`
- target_market / language: US / English
- stage: `02-seo-ia`
- owner: 苏引 / `suyy-arch`
- forced_skill: `seo/site-keyword-ia-planning` (canonical path; bare name is ambiguous across two profile dirs)
- authoritative_inputs (already accepted by Research Gate, see `docs/gates/research-gate-accepted.md`):
  - `docs/control/source-implementation-brief.md`
  - `docs/research/research-evidence-report.md`
  - `docs/research/serp-ledger.csv`
  - `docs/research/competitor-capability-ledger.csv`
- status: `DONE` (planning outputs only; no domain purchase, DNS, code, deploy, payment, indexing, real-user data, or public posting)
- last_updated: 2026-08-16

> Evidence boundary reminder (from Research Gate):
> - DDG Lite `kl=us-en` Top-10 is the only SERP actually captured. It is NOT Google US.
> - Volume / KD / CPC for every target query remain `UNKNOWN`. Do not estimate.
> - Identity-preservation is treated as a benchmark + trust problem, NOT a proven product claim.
> - Owner has already decided to build; this document does not reopen build/no-build.

> Frozen CSV row counts (canonical contract size):
> - `docs/seo/keyword-page-map.csv` carries **22 data rows / 23 including header**. Any growth is gated by §2.8 / §5 and must clear the same evidence bar before adding new rows.
> - `docs/seo/route-contract.csv` carries 27 data rows / 28 including header (1 entry per URL pattern; ops resources included for 200-not-in-sitemap contract).
> - `docs/research/serp-ledger.csv` is the only SERP observation; its row count is reference-only and is not duplicated here.

---

## 1. Site entity (GEO definition, frozen)

```text
{Brand} is an identity-preserving AI face photo restorer that helps people
repair blurry, faded, and damaged faces in old family photos.
```

- Category: AI image restoration tool (vertical: face-first, family-photo legacy).
- Audience: family photo owners, genealogists, memory-book / wedding / funeral /
  archive users, scanning services, professional batch users.
- Main task: restore clarity of human faces in old photos while keeping identity.
- Primary differentiator (hypothesis, must be verified by red team before
  marketing-strength claims): identity-preserving restoration with user
  control (Faithful / Balanced / Creative; face-only vs whole photo; per-face
  retry; fail-closed on severe damage).
- Country / language: US, English-only at launch.

---

## 2. Keyword layering

Layering rules used:

- One Do intent = one strong indexable page. Adjacent Do queries that already
  overlap the exact-query SERP by ≥5/10 domains are NOT given their own tool
  page; they are anchored inside the same tool page.
- Know / Compare / Buy / Navigate intents are split only when they have a
  clearly distinct search outcome AND unique content that is not slogan copy.
- Programmatic pages are forbidden in phase 1 (see §7).

### 2.1 Homepage keyword (P0, frozen)

```text
Primary:    face photo restorer
Secondary:  face photo restore
            restore face photo
            restore old face photos
            restore blurry face photo
            AI face photo restoration
```

Reason (accepted facts only):
- DDG Top-10 for `face photo restorer` is 10/10 tool/product pages.
- All five secondary queries have 5–6/10 domain overlap with the exact query
  (see `research-evidence-report.md` §5.1). Splitting them into separate tool
  pages would create same-intent cannibalization, per the IA rule above.

> Note: the 5 secondary queries listed above are the **frozen Title/Meta/H1
> anchor** for `/`. Adding or removing rows in keyword-page-map.csv must NOT
> change this frozen list.

### 2.2 Core tool / product page layer

There is only one core tool page at launch: `/`. The home carries the upload
tool, the before/after, the limitations and identity FAQ. Reasons:

- MVP scope is one job: restore a face in an old photo.
- No second core tool exists yet that warrants a separate indexable page.
- Adding `/face-restorer` or `/face-photo-restore` alongside `/` would be
  same-intent cannibalization (forbidden rule).

### 2.3 Use-case / scenario page layer

| URL | Search intent | Intent vs `/` | Indexable? | Why |
|---|---|---|---|---|
| `/old-photo-restorer` | Do (whole-photo repair) | Different | NO in phase 1 | Requires whole-photo scratch/crease/fade/print capability that is NOT in MVP. Until shipped, the page must be `noindex` (or not built). |
| `/group-photo-face-restoration` | Do (multi-face, per-face control) | Different | NO in phase 1 | Requires per-face selection, missing-face state, and multi-person consistency benchmark. Until shipped, `noindex`/not built. |
| `/black-and-white-photo-restoration` | Do (style control: keep B&W vs colorize) | Different | NO in phase 1 | Requires an explicit B&W-keep option with separate samples/FAQ. Until shipped, `noindex`/not built. |

### 2.4 Comparison / alternative page layer

| URL | Intent | Indexable? | Why |
|---|---|---|---|
| `/compare/gfpgan-vs-codeformer` | Compare (Know-leaning) | NO in phase 1 | Required only after 苏策 red team produces auditable model comparison data; comparison claims must not be copy from competitor marketing. |
| `/alternatives/restorephotos-io` | Compare / Buy | NO in phase 1 | Forbidden by source-implementation-brief §1.3 / §6.2 (no marketing-led differentiation). Phase 1 differentiator is product behavior, not "vs X" pages. |

### 2.5 Templates / examples page layer

None in phase 1. There is no reusable artifact a user would template from
in this product (the output is a restored photo, not a text template). Adding
`/examples` only when there is a real gallery with multiple families, damage
types, and model settings — and even then, examples should live inside `/`,
not as a separate indexable page, to avoid cannibalization.

### 2.6 Guides / FAQ / Know layer

| URL | Intent | Indexable? | Why |
|---|---|---|---|
| `/faq` | Know / AEO | YES (conditional, see §3.7) | Independent only if its content differs from `/`'s FAQ block. Otherwise FAQ stays on `/` and there is no separate indexable `/faq`. |
| `/guides/does-ai-photo-restoration-change-faces` | Know (trust/risk) | NO in phase 1 | This Know query has its own SERP (see `serp-ledger.csv` `does AI photo restoration change faces` rows). Page becomes indexable ONLY after the model red team produces real failure cases and identity-drift evidence; without that, the page would be slogan copy and is forbidden. Until then, the same answer lives in `/`'s FAQ + limitations block. |
| `/guides/how-to-restore-an-old-family-photo` | Know (HowTo, AEO) | NO in phase 1 | Step-by-step content is acceptable on `/` (How it works block). A separate indexable guide requires unique steps/evidence that the homepage cannot host without bloat. |

### 2.7 Trust / legal / operational layer (always indexable)

`/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`. See
`route-contract.csv` for the full indexability / sitemap contract, and §6.6
for the rules on the ops resources below.

Ops resources (return 200, but NOT indexable HTML pages and NOT listed
inside `sitemap.xml`):

```text
/robots.txt  -> 200; allow / + P0 trust pages; disallow /account /history /api/* + noindex pages
/sitemap.xml -> 200; contains ONLY indexable HTML pages from §6.1
/llms.txt    -> 200; AI-citable Key Facts + brand definition + page list
```

These three are crawlable operational resources, not HTML pages. They
must never appear as `<url>` entries inside `sitemap.xml`.

### 2.8 Explicitly forbidden / not built pages (route-contract.csv §6)

```text
/ai-face-photo-restoration      -> same Do intent as /
/restore-old-face-photos        -> same Do intent as /
/restore-blurry-face-photo      -> not built unless unique config + samples + FAQ
/identity-preserving-photo-restoration -> product principle, NOT a landing page
/face-restorer                  -> same Do intent as /
/face-photo-restore             -> same Do intent as /
/restore-old-photos             -> overlaps with /old-photo-restorer (which itself is noindex until whole-photo capability ships)
```

---

## 3. Page matrix

For every row: one page = one job. The matrix is the canonical source of
truth for what gets indexed; `route-contract.csv` carries the same content
in machine-readable form.

### 3.1 `/` — Homepage + Core Tool (P0)

```
URL:                /
Role:               Homepage + Core Tool (single Do entry point for face restoration)
Primary keyword:    face photo restorer
Secondary keywords: face photo restore; restore face photo;
                    restore old face photos; restore blurry face photo;
                    AI face photo restoration
Search intent:      Do (primary), Know (FAQ/limitations sub-block)
Page role:          首页 + 工具页 (combined, by owner decision)
Canonical:          self
Indexable:          YES
Schema:             Organization, WebSite, WebPage, SoftwareApplication
                    (or WebApplication), FAQPage (only for visible FAQ block),
                    BreadcrumbList (root)
GEO content blocks: definition; how-it-works (steps); before/after samples;
                    identity-preservation principle + three strength modes;
                    limitations & AI-can-invent-details warning;
                    pricing CTA; AI-citable Key Facts; FAQ
AEO questions:
  - What is a face photo restorer?
  - How does AI restore old faces?
  - Will AI change the person's identity?
  - Can it restore multiple faces in one photo?
  - Can it restore black-and-white photos without colorizing them?
  - Is the tool free to try?
  - How long are uploaded photos stored?
  - Are uploaded photos used to train AI models?
  - What happens when a face is too blurry or damaged?
  - What image formats and sizes are supported?
Internal links (outbound from /):
  -> /pricing         (header + footer + pricing CTA block)
  -> /privacy         (footer + upload-time notice)
  -> /terms           (footer)
  -> /refund          (footer + pricing block)
  -> /contact         (footer + deletion-requests)
  -> /about           (footer)
  -> /faq             (only if /faq is indexable; otherwise anchor to in-page FAQ)
Internal links (inbound from /): none required; this IS the entry page.
Header/footer:      yes (header contains Upload CTA; footer contains legal + pricing)
Notes:
  - Identity-preservation claims must be limited to what the red team + benchmarks
    actually show. Until red-team data exists, marketing-strength wording is
    forbidden (per source-implementation-brief §1.3, §4.4, §5.3).
  - AI-citable Key Facts block follows source-implementation-brief §5.6 and
    is refreshed each time a factual claim changes.
```

### 3.2 `/pricing` — Pricing (P0, trust)

```
URL: /pricing
Role: Pricing
Primary keyword: face photo restorer pricing
Secondary: AI face restoration cost; restore old photo credits
Search intent: Buy / Compare (light)
Page role: 定价页
Canonical: self
Indexable: YES
Schema: BreadcrumbList, FAQPage (only for visible FAQ)
GEO content blocks: definition; pricing tiers; free preview rule; what's
                    not charged on failure; refund link; AI-citable facts
Internal links:
  -> /
  -> /refund
  -> /privacy
  -> /terms
Notes: copy waits for 苏账 (pricing). Until 苏账 freezes numbers,
       /pricing may exist as a structural placeholder but must NOT publish
       invented prices.
```

### 3.3 `/privacy` — Privacy (P0, trust / legal)

```
URL: /privacy
Role: Privacy policy
Search intent: Trust / Navigate
Page role: 法律页
Canonical: self
Indexable: YES
Schema: WebPage, BreadcrumbList
GEO content blocks: data inventory; third-party processor map; retention;
                    deletion; training-use disclosure
Internal links:
  -> /terms
  -> /refund
  -> /contact  (for deletion requests)
Notes: copy waits for 苏盾 (compliance). Until then this page is the
       structural placeholder only; do not publish invented retention
       numbers.
```

### 3.4 `/terms` — Terms (P0, trust / legal)

```
URL: /terms
Role: Terms of service
Search intent: Trust / Navigate
Page role: 法律页
Canonical: self
Indexable: YES
Schema: WebPage, BreadcrumbList
Internal links:
  -> /privacy
  -> /refund
  -> /contact
Notes: copy waits for 苏盾.
```

### 3.5 `/refund` — Refund (P0, trust / legal)

```
URL: /refund
Role: Refund policy
Search intent: Trust / Buy
Page role: 法律页
Canonical: self
Indexable: YES
Schema: WebPage, BreadcrumbList
Internal links:
  -> /pricing
  -> /terms
  -> /privacy
  -> /contact
Notes: copy waits for 苏盾 + 苏账; must be consistent with the failed-job
       refund logic in the Data Contract.
```

### 3.6 `/contact` — Contact (P0, trust / ops)

```
URL: /contact
Role: Contact + deletion-request channel
Search intent: Trust / Navigate
Page role: 法律页
Canonical: self
Indexable: YES
Schema: WebPage, BreadcrumbList, Organization (contactPoint)
Internal links:
  -> /privacy
  -> /terms
  -> /refund
```

### 3.7 `/about` — About (P0, trust)

```
URL: /about
Role: About the brand / product / operator
Search intent: Trust / Navigate
Page role: 实体说明
Canonical: self
Indexable: YES
Schema: Organization, AboutPage, BreadcrumbList
Internal links:
  -> /privacy
  -> /terms
  -> /contact
```

### 3.8 `/faq` — FAQ (P0, conditional indexability)

```
URL: /faq
Role: FAQ (AEO support)
Search intent: Know
Page role: 指南页
Canonical: self
Indexable: CONDITIONAL (only if FAQ content differs from /'s in-page FAQ
          block). If identical, /faq is noindex and the FAQ stays on / only.
Schema: FAQPage, BreadcrumbList
GEO content blocks: each question as a clear Q&A pair; one H2 per question;
                    direct, factual answer in the first sentence; linked to
                    the relevant / section or /privacy / /terms where the
                    claim is grounded
Internal links:
  -> /
  -> /pricing
  -> /privacy
  -> /terms
  -> /refund
```

### 3.9 `/account` — User account (P0, private)

```
URL: /account
Role: User account
Search intent: Navigate
Page role: 私有页
Canonical: self
Indexable: NO (noindex, not in sitemap)
Schema: none required
Internal links:
  -> /history (noindex)
  -> /pricing (noindex link only)
```

### 3.10 `/history` — Private job history (P0, private)

```
URL: /history
Role: User private job history
Search intent: Navigate
Page role: 私有页
Canonical: self
Indexable: NO (noindex, not in sitemap, auth required)
Schema: none required
```

### 3.11 `/api/*` — API surface (P0, ops)

```
URL prefix: /api/*
Role: backend API surface
Indexable: NO (noindex; never in sitemap; auth + signed URLs)
Schema: none
Notes: API endpoints must never be exposed as HTML pages.
```

### 3.12 Phase-2 page shells (NOT built in phase 1, see §5)

These pages are intentionally NOT created in phase 1. They are listed only so
苏策 and 苏笔 can plan content for them when the underlying product capability
exists and there is real evidence to fill them.

```
- /old-photo-restorer               -> Do (whole-photo)        -> noindex / not built
- /group-photo-face-restoration     -> Do (multi-face)         -> noindex / not built
- /black-and-white-photo-restoration-> Do (style control)      -> noindex / not built
- /compare/gfpgan-vs-codeformer     -> Compare (Know)          -> noindex / not built
- /guides/does-ai-photo-restoration-change-faces -> Know (trust/risk) -> noindex / not built
- /guides/how-to-restore-an-old-family-photo     -> Know (HowTo)        -> noindex / not built
```

These pages must NOT be added to the sitemap, must NOT be linked from the
header/footer, and must NOT be promoted in copy. They may exist as
`noindex` internal artifacts only when their preconditions in §5 are met.

---

## 4. IA rules (applied)

- Homepage (`/`) links to all P0 trust pages (`/pricing`, `/privacy`,
  `/terms`, `/refund`, `/contact`, `/about`) via header/footer; same pages
  link back to `/`.
- `/faq` (if indexable) cross-links with `/` and `/pricing`/`/privacy`/
  `/terms`/`/refund`.
- Private pages (`/account`, `/history`) are noindex and never in sitemap.
- No orphan pages: every indexable page has at least one inbound internal
  link from `/` or from another indexable page.
- No same-intent cannibalization: each Do intent has exactly one indexable
  page; phase-2 scenarios are noindex or unbuilt until their preconditions
  pass.
- Programmatic SEO is forbidden in phase 1 (see §7).

---

## 5. P0/P1/P2 page index gate (acceptance criteria)

A page is indexable in the given phase ONLY when its preconditions are met.
This protects the initial crawl budget and prevents thin pages from being
indexed before they have real evidence.

### 5.1 P0 (ship at launch, indexable)

| Page | Precondition |
|---|---|
| `/` | upload + restore + before/after + limitations + FAQ block ready; pricing CTA links to `/pricing`; legal pages exist (even as structural placeholders) |
| `/pricing` | 苏账 has frozen numbers and refund-failure rules; copy consistent with `/refund` and Data Contract |
| `/privacy` | 苏盾 has frozen data inventory + third-party processor map + retention + training-use |
| `/terms` | 苏盾 has frozen terms; consistent with `/privacy` |
| `/refund` | 苏盾 + 苏账 consistent with Data Contract failed-job logic |
| `/contact` | real contact channel + deletion-request channel online |
| `/about` | brand entity definition frozen (matches GEO definition in §1) |
| `/faq` | only if content differs from `/` in-page FAQ |

### 5.2 P1 (post-launch, indexable when preconditions met)

| Page | Preconditions for indexability |
|---|---|
| `/old-photo-restorer` | whole-photo scratch/crease/fade/colorize/print capability shipped; dedicated samples and FAQ; canonical does NOT point back to `/` (must be unique content) |
| `/group-photo-face-restoration` | per-face selection + missing-face state + multi-person consistency benchmark + dedicated samples + FAQ |
| `/black-and-white-photo-restoration` | explicit B&W-keep option + natural-colorize option + dedicated samples showing both styles + dedicated FAQ |
| `/compare/gfpgan-vs-codeformer` | 苏策 red team data + auditable metrics + honest scope (no marketing copy) |
| `/guides/does-ai-photo-restoration-change-faces` | 苏策 red team failure cases + identity-drift evidence + cited limitations; otherwise stays on `/`'s in-page FAQ |
| `/guides/how-to-restore-an-old-family-photo` | unique HowTo content not duplicating `/`'s "How it works" block; otherwise stays on `/` |

### 5.3 P2 (long-term, optional)

| Page | Notes |
|---|---|
| `/alternatives/restorephotos-io` | forbidden as a marketing comparison; only allowed if it becomes a real behavior-vs-behavior comparison backed by red team data |
| `/templates/*`, `/examples/*` | only if there is a real reusable artifact (e.g. family-album template, before/after gallery with metadata) |
| `/for-photographers`, `/for-genealogists`, etc. | only when those audiences have distinct entry flows AND dedicated samples |

### 5.4 Explicitly forbidden (no route exists)

```text
/ai-face-photo-restoration
/restore-old-face-photos
/restore-blurry-face-photo      (until preconditions in §5.2 met)
/identity-preserving-photo-restoration
/face-restorer
/face-photo-restore
/restore-old-photos             (overlaps with /old-photo-restorer; both noindex)
/api/*                          (in HTML, not in sitemap)
```

---

## 6. Indexability, canonical, schema, and metadata contract

### 6.1 Indexability

| URL | index | follow | in sitemap | auth required |
|---|---|---|---|---|
| `/` | yes | yes | yes | no |
| `/pricing` | yes | yes | yes | no |
| `/privacy` | yes | yes | yes | no |
| `/terms` | yes | yes | yes | no |
| `/refund` | yes | yes | yes | no |
| `/contact` | yes | yes | yes | no |
| `/about` | yes | yes | yes | no |
| `/faq` | yes if preconditions met | yes | yes | no |
| `/account` | no | no | no | yes |
| `/history` | no | no | no | yes |
| `/api/*` | no | no | no | yes |
| Phase-2 pages (`/old-photo-restorer`, `/group-photo-face-restoration`, `/black-and-white-photo-restoration`, `/compare/*`, `/guides/*`) | no until §5.2 passes | n/a | no | n/a |

### 6.2 Canonical

- Every indexable page carries a self-referential canonical.
- No synonym slugs are created and canonicalized back to `/` (this is the
  classic thin-page anti-pattern and is forbidden here).
- All canonicals must use the production domain (`https://{final-domain}/`).
  The final domain is `[待确认]`; do not hard-code any domain in this
  document.

### 6.3 Title / Meta / H1 baseline

`/` baseline (per source-implementation-brief §5.2; no deviation without SEO-Copy Freeze):

```text
Title:        Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}
Meta desc:    Restore blurry, faded, or damaged faces in old family photos with
              identity-preserving AI. Preview the result online and compare
              before and after.
H1:           Restore Old Face Photos with AI
Canonical:    https://{final-domain}/
```

Other P0 pages follow the same "one Title, one Meta, exactly one H1" rule,
each unique.

### 6.4 Open Graph / Twitter Card

Every indexable page must expose:

```text
og:title, og:description, og:image, og:url, og:type (website for /, article for guides)
twitter:card (summary_large_image), twitter:title, twitter:description, twitter:image
```

`og:image` must be a real, owned, properly-sized image; never a third-party
brand image or a placeholder pulled from a competitor.

### 6.5 Schema

| Page | Required schema (JSON-LD) |
|---|---|
| `/` | Organization, WebSite (with `SearchAction` only if site search exists; otherwise omit), WebPage, SoftwareApplication or WebApplication, FAQPage (only the visible FAQ), BreadcrumbList (root) |
| `/pricing` | BreadcrumbList; FAQPage if a visible FAQ exists |
| `/privacy` | WebPage, BreadcrumbList |
| `/terms` | WebPage, BreadcrumbList |
| `/refund` | WebPage, BreadcrumbList |
| `/contact` | WebPage, BreadcrumbList, Organization (contactPoint) |
| `/about` | Organization, AboutPage, BreadcrumbList |
| `/faq` (if indexable) | FAQPage, BreadcrumbList |

Rules:
- Do NOT fabricate aggregateRating, review counts, user counts, prices,
  ratings, or "free" claims in any schema.
- FAQPage schema must match the FAQ block that is visible in the HTML; do
  not embed questions the page does not answer.
- `SoftwareApplication` / `WebApplication`: only include `offers` / `price`
  when 苏账 has frozen those numbers.

### 6.6 robots / sitemap / llms / favicon

```text
/robots.txt      -> 200; allows / and P0 trust pages; disallows /account,
                    /history, /api/*, and any noindex pages.
                    NOT an indexable HTML page; NOT listed inside sitemap.xml.
/sitemap.xml     -> 200; contains ONLY indexable HTML pages from §6.1.
                    NOT an indexable HTML page; NOT listed inside itself.
/llms.txt        -> 200; AI-citable Key Facts + brand definition + page list.
                    NOT an indexable HTML page; NOT listed inside sitemap.xml.
/favicon.ico     -> 200; no 404
```

These three ops resources (`/robots.txt`, `/sitemap.xml`, `/llms.txt`) are
crawlable and return 200, but they are NOT HTML pages and must NOT be
listed inside `sitemap.xml`. The contract for these rows lives in
`route-contract.csv` with `indexable=no`, `in_sitemap=no`, and
`noindex_reason=ops-resource-not-html`.

---

## 7. Programmatic SEO boundaries (phase 1)

Programmatic SEO is FORBIDDEN in phase 1. Reasons:

- The only Do intent we serve in MVP is "restore a face in one photo".
- All observed adjacent Do queries already overlap the exact-query SERP by
  5–6/10; creating one URL per near-synonym is the textbook thin-page
  pattern and would cannibalize `/`.
- There is no unique data point, scenario, template, sample, or FAQ that
  distinguishes a programmatic page from `/` at MVP scope.

A programmatic page may be added in phase 2 ONLY when it has at least one
unique element AND the underlying product capability is shipped:

```text
unique scenario  -> different input condition (e.g. damaged-passport photo,
                     multi-generation family album)
unique sample    -> different before/after set (not reused from /)
unique FAQ       -> different questions / answers (not duplicated from /)
unique data      -> a benchmark number, comparison, or output different
                     from any other page on the site
unique comparison-> a real A-vs-B backed by red-team data
unique output    -> a different artifact (e.g. printable PDF, frame-ready PNG)
```

The phase-2 candidate set in §5.2 must clear the same bar; they are NOT
exempt from "unique value required" simply because they are listed there.

---

## 8. Risks

### 8.1 Cannibalization risks (P0)

1. `/` vs `/ai-face-photo-restoration`        — same Do intent, identical SERP overlap. Forbidden.
2. `/` vs `/restore-old-face-photos`          — same Do intent, identical SERP overlap. Forbidden.
3. `/` vs `/restore-blurry-face-photo` (without unique config + samples + FAQ) — same Do intent, would be a thin page. Forbidden.
4. `/`'s identity-preservation block vs `/identity-preserving-photo-restoration` — second would be slogan copy; forbidden.

### 8.2 Thin-content risks (P0)

1. Phase-2 scenario pages created before the underlying capability ships.
2. A `/faq` page that duplicates `/`'s in-page FAQ.
3. Programmatic near-synonym pages.
4. Guide pages (Know) written from marketing copy instead of red-team evidence.

### 8.3 Brand / SERP risks (P1)

1. Big-brand SERP for `old photo restorer` and related broad queries
   (Fotor, BeFunky, Picsart, VanceAI, PixelBin already present, see
   `serp-ledger.csv`). We do not compete on those in phase 1.
2. Google US Top-10, ads, AI Overview, PAA remain UNKNOWN; we should not
   redesign `/` based on DDG-only signals.

### 8.4 Trust / claim risks (P0)

1. Marketing-strength wording around "identity preserving" before the
   model red team has data.
2. "100% accurate / perfect / always free" claims on the site before
   red-team + unit-economics data.
3. Schema with fabricated aggregateRating / user counts / prices.

### 8.5 Privacy / compliance risks (P0, carried to 苏盾)

1. Privacy text drifting from the real data flow / retention / third-party
   processor map.
2. AI-training-use disclosure drifting from real third-party terms.
3. Refund text drifting from the failed-job state machine in the Data
   Contract.

---

## 9. Evidence and unknowns (handoff to 苏策 and downstream)

### 9.1 Known (DDG US-English, 2026-08-16)

- `face photo restorer` Top 10: restorephotos.io, npgen.com, ezremove.ai,
  thephotorestore.com, imagy.app, ezenhancer.ai, imagehub.ai,
  editthispic.com, restorephoto.co, refini.ai.
- `restore old face photos` and `restore blurry face photo` overlap exact
  query by 6/10.
- `AI face photo restoration` overlaps by 5 domains.
- `old photo restorer` overlap 3/10 and adds BeFunky / Fotor / Picsart /
  VanceAI / PixelBin.
- `does AI photo restoration change faces` is a separate Know SERP.
- `identity preserving photo restoration` is academic + commercial mixed;
  Volume / KD / CPC UNKNOWN.

### 9.2 Unknowns (must not be filled as facts)

- Google US Top-10, ads, AI Overview, PAA, Featured Snippet.
- US Volume / KD / CPC for every query above.
- Real competitor output quality, identity similarity, failure rates,
  multi-face consistency, latency, unit cost.
- Whether competitors' "no signup" flows actually complete without a paywall.
- `group photo face restoration` and `black and white photo restoration`
  exact-query Top-10 and metrics.
- Brand name, final domain, final model / API, retention period, free
  preview resolution / count, account requirement, credits / pricing,
  payment provider, analytics provider, production stack.

### 9.3 Forbidden inferences

- DDG ranking != Google US ranking.
- Competitor copy "preserve identity" / "high fidelity" / "natural" !=
  verified identity preservation.
- DDG Top-10 absence / presence != "low competition" / "high competition".
- Volume / KD / CPC cannot be estimated; if the API does not return a value,
  it stays `UNKNOWN`.

---

## 10. Open / pending items for downstream

These items are non-blocking for SEO/IA planning but must be resolved by
the named owners before the corresponding page is published.

| Item | Owner | Blocks |
|---|---|---|
| Brand name | owner (hunter) | `/about`, OG image, llms.txt brand definition |
| Final domain | owner (hunter) | all canonicals, OG url, sitemap host |
| Final inference model / API | 苏策 | any identity-strength marketing claim on `/` |
| Identity red-team data (≥20 test images, identity similarity, hallucination, multi-face, latency, failure rate) | 苏策 | `/compare/gfpgan-vs-codeformer`, `/guides/does-ai-photo-restoration-change-faces`, identity-preservation marketing strength on `/` |
| Whole-photo capability (scratch/crease/fade/print) | 苏策 + frontend + backend | `/old-photo-restorer` indexability |
| Per-face control + multi-person consistency | 苏策 + frontend + backend | `/group-photo-face-restoration` indexability |
| B&W-keep option | 苏策 + frontend + backend | `/black-and-white-photo-restoration` indexability |
| Pricing numbers, credits, refund logic | 苏账 + 苏盾 | `/pricing`, `/refund` |
| Data inventory, retention, third-party processor map, training-use | 苏盾 | `/privacy`, `/terms` |
| Final metadata copy | 苏笔 | every P0 page's Title / Meta / H1 |
| Visual style rationale | 苏设计 | not blocking for SEO/IA; needed for OG images and brand consistency |

---

[END OF DOCUMENT]
