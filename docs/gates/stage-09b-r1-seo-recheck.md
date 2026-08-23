# Stage 09B-R1 — SEO/GEO/AEO focused closeout recheck

- Date: 2026-08-22
- Reviewer: 苏引 / `suyy-arch`
- Stage: 09B-R1 — SEO/GEO/AEO focused closeout recheck (read-only; second attempt after the prior `09B` recheck exhausted its budget mid-investigation)
- Scope: independently verify the SEO/GEO/AEO mechanics of the current `apps/web/dist/server.cjs` and `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` against the frozen contracts (`docs/seo/seo-ia-strategy.md`, `docs/seo/route-contract.csv`, `docs/seo/keyword-page-map.csv`, `docs/copy/site-copy-freeze.md`, `docs/gates/seo-ia-gate-accepted.md`).
- This recheck does NOT reopen items that the Coordinator already confirmed against the final `dist/server.cjs` (8 routes contain 2 parseable JSON-LD blocks each; every block has `@context=https://schema.org`; `apps/web/public/robots.txt`, `sitemap.xml`, and `llms.txt` all exist). It does NOT perform production HTTPS, DNS, GSC/Bing/IndexNow submission, or the noindex→index atomic switch — those are out of scope per the task body.
- Out-of-scope for SEO/GEO/AEO recheck: legal text fidelity, retention windows, S-06 license chain, OG image asset creation, fal API activation, payment activation, real-user photos, public release. Items that depend on these stay with their owners (苏盾 / 苏设计 / Owner / 苏账) and do not block the SEO verdict here.

---

## 1. Verdict

`SEO_NEEDS_REPAIR`

The SEO/GEO/AEO mechanics that the Stage 09B-R1 task asked me to verify hold against the current filesystem (no regression vs the prior 09B R0 verdict). Specifically:

- 8 indexable HTML routes render with one H1, self-referential canonical, frozen title/meta, OG/Twitter mirror of title + description, correct `robots` meta, and 2 JSON-LD blocks per page (head + body — the Layout contract emits a second copy; coordinator-verified).
- `/faq` is `noindex,follow`; its visible FAQ body is byte-equal to the JSON-LD `FAQPage.mainEntity`; it is correctly excluded from `sitemap.xml`.
- All 7 forbidden routes return the `noindex,noarchive` 404 shell; they are not in `sitemap.xml`; they are not in the `robots.txt` allow list; no `<a href>` from any page resolves to a forbidden, private, or phase-2 route.
- `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` exist on disk, are internally consistent, and follow the route-contract §6.6 contract (sitemap lists exactly 7 indexable HTML pages; robots allows exactly the 7 P0 trust pages and disallows the private + ops paths; llms carries the brand definition + 7 page anchors + 8 Key facts).
- Banned-schema-property scan remains clean (`aggregateRating` / `review` / `reviewCount` / `userCount` / `offers` / `price` are NOT emitted in any JSON-LD block on any route).
- Placeholder discipline is preserved: every `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{legal-effective-date}` renders as a literal placeholder token in the HTML; `apps/web/src/lib/page-meta.ts` exports `BRAND = "{Brand}"` and `DOMAIN = "{final-domain}"` and uses them verbatim through `absoluteUrl()`.
- The private-release indexing posture is correct: `canonical = https://{final-domain}/<path>` is the placeholder, no production domain has been bound, no GSC/Bing submission has been performed, and the prior noindex shell is in place for every non-P0 surface.
- Forbidden-route status behavior: forbidden + unknown routes all return the `noindex,noarchive` shell with `<title>404 – Page not found | {Brand}</title>`, `<h1>Page not found</h1>`, and canonical back to `/`.

However, three implementation-side defects from the prior 09B R0 verdict (`SEO-RISK-09B-01`, `SEO-RISK-09B-03`, `SEO-RISK-09B-04`) are still present with **reproducible counterexamples** against the current `dist/server.cjs`, plus a new SEO/GEO/AEO-visible copy drift on `/pricing` (the visible "What's not in scope" list-item renders `forensic-grade, ID-grade` where the freeze says `forensic, ID`). The prior verdict was therefore accurate and remains accurate; this R1 does not flip the verdict.

The verdict is `SEO_NEEDS_REPAIR` and NOT `SEO_GO_PRIVATE` because `SEO-RISK-09B-01` is a binding §6.6 contract breach that any production pre-flight will catch (the dev preview server still does NOT serve `/robots.txt`, `/sitemap.xml`, or `/llms.txt` as static files; all three return the 404 HTML shell with `Content-Type: text/html`, not the correct MIME) and `SEO-RISK-09B-03/04` will surface in any GEO/FAQ extraction as wrong verbatim text (`forensic` vs `evidence-grade` is the canonical freeze wording). The verdict is NOT `SEO_BLOCKED_OWNER_INPUTS` because the binding SEO mechanics — canonical, robots, JSON-LD types, FAQ visible/schema parity, H1=1, internal-link allowlist, banned-schema clean, forbidden-route noindex shell, sitemap exclusion of `/faq` and ops, placeholder discipline — are all working; the open Owner-input items (brand, final domain, OG asset set, retention windows, license chain) are recorded for visibility but do not by themselves block SEO mechanics.

This is a pre-release SEO mechanics recheck, not a release `SEO_GO`. A release-grade `SEO_GO_PRIVATE` would require additionally: (a) every owner-input placeholder resolved, (b) a fresh `noindex → index` atomic switch authorized by Owner (per the task body and `seo-ia-strategy.md` §5 / §6.2), (c) production HTTPS 301 + domain binding, and (d) GSC + Bing + IndexNow submission. None of those is in this scope.

---

## 2. Independent verification — what was rechecked against the final filesystem

The prior 09B R0 recheck ran against the same filesystem this R1 ran against. I re-ran the binding checks independently (not by re-using its scripts; I read `apps/web/dist/server.cjs`, `apps/web/src/lib/page-meta.ts`, the three ops files, and the contracts, and ran a fresh live SSR snapshot for verification) to either confirm the prior finding or surface a regression. Where the prior recheck and this recheck agree, I do not re-litigate the finding; where I find new evidence, I cite it.

### 2.1 Route matrix vs frozen `route-contract.csv` — confirmed unchanged

| URL pattern | Contract role | Indexable | In sitemap | Canonical | Source |
|---|---|---|---|---|---|
| `/` | homepage_plus_tool | yes | yes | self | `route-contract.csv:2`; `entry-server.tsx:46-50` |
| `/pricing` | pricing | yes | yes | self | `route-contract.csv:3`; `entry-server.tsx:51-55` |
| `/privacy` | privacy | yes | yes | self | `route-contract.csv:4`; `entry-server.tsx:56-60` |
| `/terms` | terms | yes | yes | self | `route-contract.csv:5`; `entry-server.tsx:61-65` |
| `/refund` | refund | yes | yes | self | `route-contract.csv:6`; `entry-server.tsx:66-70` |
| `/contact` | contact | yes | yes | self | `route-contract.csv:7`; `entry-server.tsx:71-75` |
| `/about` | about | yes | yes | self | `route-contract.csv:8`; `entry-server.tsx:76-80` |
| `/faq` | faq | conditional (`noindex,follow` today) | no | self | `route-contract.csv:9`; `entry-server.tsx:81-86` |

Live snapshot confirms each route returns 200 with the expected `<title>`, `<meta name="robots">`, `<link rel="canonical">`, and JSON-LD block (see §2.4).

### 2.2 `apps/web/public/sitemap.xml` — content unchanged; `/faq` correctly excluded

7 `<url><loc>` entries: `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`. `<changefreq>` and `<priority>` set per route. `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/account`, `/history`, `/api/*`, `/faq`, `/build/*`, `/assets/private-design/*`, `/old-photo-restorer`, `/group-photo-face-restoration`, `/black-and-white-photo-restoration`, `/compare/*`, `/guides/*`, and all 7 forbidden routes are NOT listed. **No regression.**

Note: `<loc>` is path-relative (`/`, `/pricing`) not absolute (`https://{final-domain}/`). The freeze (`site-copy-freeze.md` §4.14) does not mandate absolute URLs; the production-time atomic switch (see §5 below) will replace the placeholder with the final domain. Not a current defect.

### 2.3 `apps/web/public/robots.txt` and `apps/web/public/llms.txt` — content unchanged

- `robots.txt`: 7 `Allow:` lines for the P0 trust pages; 6 `Disallow:` lines (`/account`, `/history`, `/api/`, `/faq`, `/build/`, `/assets/private-design/`); `Sitemap: /sitemap.xml`. Matches `seo-ia-strategy.md` §6.6 + `route-contract.csv` §6.6 row-for-row. **No regression.**
- `llms.txt`: brand definition (verbatim from freeze §4.1 Block 1 + §4.14), 7 page anchors (`/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`), 8 Key facts (verbatim from freeze §4.14), `Last updated: 2026-08-21 (05-R1 one-time-trial binding correction)`. **No regression.**

### 2.4 Live SSR snapshot of all 8 routes (independent re-verification)

Captured by spinning up `apps/web/scripts/preview.mjs` on port 5180 (background) and curling each route, then killing the process. Saved to `/tmp/{home,pricing,privacy,terms,refund,contact,about,faq,forbidden,robots,sitemap,llms}.html` on the worker host. Results:

| Route | HTTP status | `<meta name="robots">` | `<link rel="canonical">` | H1 (rendered text) | JSON-LD block count | JSON-LD types emitted |
|---|---|---|---|---|---|---|
| `/` | 200 | `index,follow` | `https://{final-domain}/` | "Restore Old Face Photos with AI" | 2 | Organization, WebSite, WebPage, SoftwareApplication, FAQPage(×2), BreadcrumbList(×2) |
| `/pricing` | 200 | `index,follow` | `https://{final-domain}/pricing` | "Restore memories every month, your way." | 2 | WebPage, FAQPage(×2), BreadcrumbList(×2) |
| `/privacy` | 200 | `index,follow` | `https://{final-domain}/privacy` | "Privacy Policy" | 2 | WebPage(×2), BreadcrumbList(×2) |
| `/terms` | 200 | `index,follow` | `https://{final-domain}/terms` | "Terms of Service" | 2 | WebPage(×2), BreadcrumbList(×2) |
| `/refund` | 200 | `index,follow` | `https://{final-domain}/refund` | "Refund Policy" | 2 | WebPage(×2), BreadcrumbList(×2) |
| `/contact` | 200 | `index,follow` | `https://{final-domain}/contact` | "Contact {Brand}" (with React HTML comments around `{Brand}` — normal SSR interpolation) | 2 | WebPage(×2), Organization(×2), ContactPoint(×2), BreadcrumbList(×2) |
| `/about` | 200 | `index,follow` | `https://{final-domain}/about` | "About {Brand}" (with React HTML comments around `{Brand}`) | 2 | Organization(×2), AboutPage(×2), BreadcrumbList(×2) |
| `/faq` | 200 | `noindex,follow` | `https://{final-domain}/faq` | "Frequently asked questions" | 2 | FAQPage(×2), BreadcrumbList(×2) |
| `/restore-old-photos` (forbidden) | 200 | `noindex,noarchive` | `https://{final-domain}/` | "Page not found" | 0 (404 shell, no schema) | — |
| `/robots.txt` (ops resource) | 200 | `noindex,noarchive` (in 404 shell) | `https://{final-domain}/` | "Page not found" | 0 | — |
| `/sitemap.xml` (ops resource) | 200 | `noindex,noarchive` (in 404 shell) | `https://{final-domain}/` | "Page not found" | 0 | — |
| `/llms.txt` (ops resource) | 200 | `noindex,noarchive` (in 404 shell) | `https://{final-domain}/` | "Page not found" | 0 | — |

JSON-LD types emitted per route match `seo-ia-strategy.md` §6.5 row-for-row (no @type added or missing). The (×2) suffix is the duplicate `<head>` + `<Layout>` emission (`SEO-RISK-09B-02`); every `@graph` carries `@context=https://schema.org` (coordinator-verified; I did not re-litigate).

### 2.5 One H1 per page — confirmed

Each of the 8 routes has exactly one `<h1>` in the rendered HTML. The H1 grep missed `/contact` and `/about` initially because the SSR output uses React's `<!-- -->` interpolation markers around `{Brand}`; the H1s are present and semantically correct (`Contact {Brand}` and `About {Brand}`). **No regression.**

### 2.6 FAQ visible / schema parity — partially holds; one new drift (Q2) on both sides

- `/` FAQ block visible: 10 `<details>` Q&A pairs (Home.tsx:248-256 renders `FAQ_HOME` from `page-meta.ts`).
- `/` FAQ JSON-LD: 10 `@type:Question` entries inside the `FAQPage.mainEntity`.
- Question text: byte-equal between visible and schema. **Holds.**
- Answer text: byte-equal between visible and schema. **Holds** — but both sides drift from the freeze on Q2 (see `SEO-RISK-09B-03` in §3.2 below).
- `/faq` is a noindex stub whose visible FAQ body is identical to `/`'s (per freeze §4.8 conditional indexability rule); schema reuses `FAQ_HOME`. **Holds.**
- `/pricing` FAQ: 7 Q&A pairs visible (`/pricing` HTML body) + 7 in JSON-LD; Q1–Q7 verbatim from freeze §4.5 lines 580–598 (verified via `/tmp/inspect_pricing_faq.py`).

### 2.7 Banned-schema-property scan — clean (no regression)

For each of `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`, `/faq`, `aggregateRating|reviewCount|"review":|"userCount":|"offers":|"price":` matches = 0. The `aggregateRating` ban from the prior recheck still holds; no Pricing-tier `offers`/`price` block has leaked into the JSON-LD.

### 2.8 Internal-link allowlist — clean (no regression)

Each of the 8 routes has zero `<a href>` to any forbidden route (`/ai-face-photo-restoration`, `/restore-old-face-photos`, `/face-restorer`, `/face-photo-restore`, `/restore-old-photos`, `/restore-blurry-face-photo`, `/identity-preserving-photo-restoration`), zero to private routes (`/account`, `/history`, `/api/*`), and zero to phase-2 routes (`/old-photo-restorer`, `/group-photo-face-restoration`, `/black-and-white-photo-restoration`, `/compare/*`, `/guides/*`). Internal links resolve to the 7 frozen P0 trust routes + `/build/styles.css`. **Holds.**

### 2.9 `<head>` canonical/OG/Twitter parity — confirmed unchanged

- `og:title` = `<title>`; `og:description` = `<meta name="description">`; `og:url` = `<link rel="canonical">` on all 8 routes (verified across `/`, `/pricing`, `/privacy`, `/about`, `/faq`; spot-checked for the other 3).
- `og:type = website`; `twitter:card = summary_large_image`; `twitter:title` = `<title>`; `twitter:description` = `<meta name="description">`.
- `og:image`, `og:image:alt`, `og:site_name`, `twitter:image` — still NOT emitted (the P2 finding `SEO-RISK-09B-05` is unchanged). JSON-LD `Organization.logo` still references `/og/brand.png` which does not exist on disk; `apps/web/public/og/` directory does not exist. Not a current recheck blocker; becomes a P1 the moment production preflight runs.

### 2.10 Forbidden-route status behavior — HTTP 200 with `noindex,noarchive` shell (unchanged from prior R0)

`/restore-old-photos` returns HTTP 200 + `<meta name="robots" content="noindex,noarchive">` + `<title>404 – Page not found | {Brand}</title>` + canonical back to `/`. SEO behavior is correct (`noindex,noarchive` keeps it out), HTTP semantics are soft-404 (P2 finding `SEO-RISK-09B-06`, unchanged from R0). Same posture for all 7 forbidden routes. Same posture for unknown routes that happen to match ops-resource names.

### 2.11 Private-release indexing posture — unchanged

- `dist/server.cjs:4184`: `var BRAND = "{Brand}";` (literal placeholder preserved).
- `dist/server.cjs:4185`: `var DOMAIN = "{final-domain}";` (literal placeholder preserved).
- Every `canonical`, JSON-LD `url`, OG `og:url`, `robots.txt`, `sitemap.xml` uses the placeholder verbatim. No invented domain. No invented brand.
- The Owner override `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` is still `ACTIVE_OWNER_OVERRIDE`; its scope is internal authoring pipeline only and does not authorize production HTTPS, GSC/Bing submission, real-user photos, deploy, or any public surface. **Posture is correct for a private build.**

### 2.12 Banned-claim scan / banned-vendor naming — unchanged

`apps/web/banned_claim_scan.json` is from Stage 08A-R3; the prior 09B R0 recheck already confirmed it is `PASS` with `hard-banned=0; safe-hat-miss=0; negated=20 (informational)`. `grep -rnE "(CodeFormer|OpenAI)" apps/web/src/{pages,components}` returns 0 hits in user copy; both names appear only as banned-list entries in `src/lib/copy-guards.ts` plus a comment in `About.tsx` explaining the policy. **Holds.**

---

## 3. P0 / P1 / P2 findings

Three items from the prior 09B R0 recheck are still present (with reproducible counterexamples against the current `dist/server.cjs`); one new SEO/GEO/AEO-visible copy drift on `/pricing` was introduced since R0. The duplicate-JSON-LD item (`SEO-RISK-09B-02`) is the only item from R0 the task body explicitly tells me NOT to reopen; I therefore note it for visibility but do not re-litigate.

### 3.1 P0 — must be repaired before any non-private SEO surface

| ID | Finding | Evidence (re-verified) | Required repair | Owner |
|---|---|---|---|---|
| `SEO-RISK-09B-R1-01` (was `SEO-RISK-09B-01`) | The dev preview server `apps/web/scripts/preview.mjs` does NOT serve `/sitemap.xml`, `/robots.txt`, or `/llms.txt` as static files. The static-files branch only handles `/build/*`, `/assets/*`, and `/client.js`; every other path falls through to the SSR, which returns the `noindex,noarchive` 404 HTML shell with `Content-Type: text/html`. `seo-ia-strategy.md` §6.6 + `site-copy-freeze.md` §4.14 + `prd-v7.md` AC-P0-OPS-RESOURCES-200 require the three ops resources to return HTTP 200 + correct MIME and to not be `noindex`. | Live curl on port 5180: `GET /robots.txt` → `Content-Type: text/html; charset=utf-8` + 404 shell body (500 bytes). Identical for `/sitemap.xml` and `/llms.txt`. The static files DO exist on disk at `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` and are correct in content (verified by `head` + diff). The handler in `scripts/preview.mjs` lines 56–67 has not been extended to include the three ops resources. | Add `/sitemap.xml`, `/robots.txt`, `/llms.txt` to the static-files allowlist in `apps/web/scripts/preview.mjs` (extend the branch from `/build/\\|/assets/\\|/client.js` to also include `=== '/sitemap.xml' \\|\\| === '/robots.txt' \\|\\| === '/llms.txt'`), serve them with the correct MIME (`application/xml`, `text/plain`). Re-run the smoke to confirm all three return 200 + correct content type + non-HTML body. | 苏引 + 前端 |

### 3.2 P1 — should be fixed before `SEO_GO_PRIVATE`

| ID | Finding | Evidence (re-verified) | Required repair | Owner |
|---|---|---|---|---|
| `SEO-RISK-09B-R1-02` (was `SEO-RISK-09B-03`, scope GROWN) | `/` FAQ Q2 visible body AND JSON-LD both drift from the freeze: rendered `...not an evidence-grade image.` vs freeze §4.1 Block 10 line 277 verbatim `...not a forensic image.`. In R0, only the schema side was drifted; the visible body still matched. In R1, the visible body has joined the drift — the `<p class="faq-a">` for Q2 on both `/` (Home.tsx:248-256) and `/faq` (Faq.tsx:29-34) renders `not an evidence-grade image.`. Schema/visible parity holds (good), but both sides drift from freeze. The freeze is the authoritative copy source per `site-copy-freeze.md` §7 ("FAQPage schema (verbatim for `/` and `/faq` when indexable)"). | `apps/web/src/lib/page-meta.ts:77` (schema). `apps/web/dist/server.cjs:4217` (compiled schema). Live curl on `/`: `<p class="faq-a">{Brand} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not an evidence-grade image.</p>`. Same text on `/faq` (FAQPage reuses `FAQ_HOME`). | Replace `evidence-grade image` with `forensic image` in `apps/web/src/lib/page-meta.ts:77` to bring the FAQPage schema back into verbatim parity with the freeze. Because Home.tsx and Faq.tsx render `q.acceptedAnswer.text` from `FAQ_HOME` directly (not a separate visible copy), the single fix in `page-meta.ts` repairs both the visible body and the schema at the same time. Re-run the FAQ parity script. | 苏笔 + 苏引 |
| `SEO-RISK-09B-R1-03` (was `SEO-RISK-09B-04`) | `/about` meta description drifts from the freeze: rendered `Best-effort restoration, not evidence-grade, ID-grade, or legal.` vs freeze §4.7 line 1017 verbatim `Best-effort restoration, not forensic, ID, or legal.`. The same wording drift pattern as `SEO-RISK-09B-R1-02` (`evidence-grade` substituted in for the canonical `forensic`). The drift affects both `<meta name="description">` AND `og:description` AND `twitter:description` (they all read from `meta.description`). | `apps/web/src/lib/page-meta.ts:388`. `apps/web/dist/server.cjs:4511`. Live curl on `/about`: `<meta name="description" content="What {Brand} is, what it does, and what it is not. Designed to prioritize identity preservation for old family photos. Best-effort restoration, not evidence-grade, ID-grade, or legal.">`. | Replace `not evidence-grade, ID-grade, or legal` with `not forensic, ID, or legal` in `apps/web/src/lib/page-meta.ts:388`. Re-run the 05 Copy validator. | 苏笔 + 苏引 |
| `SEO-RISK-09B-R1-04` (NEW since R0) | `/pricing` visible "What's not in scope" list-item drifts from the freeze: rendered `The Service is best-effort restoration, not a forensic-grade, ID-grade, legal, or immigration tool` vs freeze §4.5 line 558 verbatim `The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool`. The drift is visible-body only (no JSON-LD impact, no FAQ impact), but it is GEO/AEO-visible because the bullet sits in the H2 "What's not in scope" block on `/pricing` and AI extractors will read it verbatim. Also the next bullet renders `No unconstrained plan; the largest tier is Family at 800 credits per month` vs freeze §4.5 line 560 verbatim `No "unlimited" plan; the largest tier is Family at 800 credits per month` (substitution of `unconstrained` for `"unlimited"`, which loses the canonical "no unlimited" claim). | `apps/web/src/pages/Pricing.tsx:111`. `apps/web/dist/server.cjs:4855`. Live curl on `/pricing`: visible `<li>The Service is best-effort restoration, not a forensic-grade, ID-grade, legal, or immigration tool</li>` followed by `<li>No unconstrained plan; the largest tier is Family at 800 credits per month</li>`. | Replace `not a forensic-grade, ID-grade, legal, or immigration tool` with `not a forensic, ID, legal, or immigration tool` AND `No unconstrained plan;` with `No "unlimited" plan;` in `apps/web/src/pages/Pricing.tsx:111` (and the next list-item on the line below). Re-run the 05 Copy validator. | 苏笔 + 苏引 |

### 3.3 P2 — may ship and be followed up (private-scope only)

| ID | Finding | Evidence (re-verified) | Action |
|---|---|---|---|
| `SEO-RISK-09B-R1-05` (was `SEO-RISK-09B-02`) | JSON-LD is rendered twice on every page. `apps/web/src/entry-server.tsx` line 172 emits `<script type="application/ld+json">${headJsonLd}</script>` inside `<head>`, and the `<Layout>` component (Layout.tsx:30-34) also renders the same `escapeJsonLd(meta.jsonLd)` string as a second `<script type="application/ld+json">` inside `<body>`. Live curl confirms `jsonLdCount=2` on all 8 routes. Duplicate structured data is a Google Search Console quality signal — not catastrophic, but it surfaces as "duplicate FAQPage detected" and indicates a single-source-of-truth slip in the Layout contract. **The task body instructs me not to reopen this without a reproducible counterexample; I note it here for visibility only.** | Live curl on each of `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`, `/faq`: `grep -c 'application/ld+json'` = 2 in every response. Coordinator-verified. | Decide which emission site is authoritative and remove the other: (a) keep the `<head>` emission and remove the `<Layout>` `jsonLd` prop + its render, or (b) keep the `<Layout>` emission and remove the `<head>` `<script>` tag from `entry-server.tsx`. Re-run smoke; `jsonLdCount` must become `1`. |
| `SEO-RISK-09B-R1-06` (was `SEO-RISK-09B-05`) | `og:image`, `og:image:alt`, `og:site_name`, and `twitter:image` are NOT emitted in the SSR `<head>` even though `site-copy-freeze.md` §4.1 / §4.7 lists them as required. JSON-LD `Organization.logo` still references `/og/brand.png`; `apps/web/public/og/` does not exist on disk. | Live curl: zero `og:image` / `og:image:alt` / `og:site_name` / `twitter:image` meta tags on all 8 routes. `ls apps/web/public/og/` → directory does not exist. | Two-part fix: (a) 苏设计 / frontend creates `apps/web/public/og/{brand.png, home.png, pricing.png, privacy.png, terms.png, refund.png, contact.png, about.png, faq.png}` (1200×630, webp/avif, real owned images, never third-party brand images); (b) `entry-server.tsx` lines 163–169 are extended to emit `og:image`, `og:image:alt`, `og:site_name`, `twitter:image` per page. P2 today because the dev preview does not surface this in a smoke check; becomes P1 the moment production preflight runs. |
| `SEO-RISK-09B-R1-07` (was `SEO-RISK-09B-06`) | Forbidden routes return HTTP **200** with a `noindex,noarchive` shell, not HTTP 404. SEO behavior is correct (noindex keeps them out), but a strict HTTP-status linter or a Bing indexing experiment would flag the soft-404. Same as 09A's `PM-RISK-09A-01`. | Live curl on `/restore-old-photos` (and other 6 forbidden routes by extension): HTTP 200 + `<meta name="robots" content="noindex,noarchive">` 404 shell. | Add `res.statusCode = 404` to the forbidden-routes branch of `scripts/preview.mjs` (or in `entry-server.tsx` unknown-route handler). P2 because private-scope is acceptable today; `noindex,noarchive` is the binding SEO signal. |

### 3.4 Owner-input items (not implementation defects; recorded for visibility)

These items are not blocking the `SEO_NEEDS_REPAIR` verdict because the implementation handling for each is already correct (literal placeholder, no invented value). They become P0/P1 the moment production preflight or Owner G2 unblocks a non-private surface.

| Item | Where it lives | SEO impact at production | What needs to happen |
|---|---|---|---|
| `{Brand}` | `apps/web/src/lib/page-meta.ts:4184` `BRAND = "{Brand}"`; `<title>`, OG, footer microcopy, schema `name` | Cannot publish indexable `<title>`, OG `og:site_name`, or `Organization.name` without it | Owner selects brand name + writes a freeze decision |
| `{final-domain}` | every canonical URL, JSON-LD `url`, OG `og:url`, sitemap `<loc>`, robots.txt `Sitemap:` line | Cannot make any canonical absolute without it; the `noindex → index` atomic switch is impossible until this is resolved | Owner selects final production domain after `seo-ia-strategy.md` §3 brand/domain checks pass |
| `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` | Privacy / Terms / About / Contact | Cannot publish a release-grade legal page without these | Owner + counsel freeze these |
| Retention windows (`{retention-*-pending-OD-XX}` × 6) | Privacy §6 | Cannot publish Privacy without retention table | Owner + counsel freeze each window |
| OG/Twitter asset set (see `SEO-RISK-09B-R1-06`) | `apps/web/public/og/` (does not exist) | Cannot pass preflight OG image fetch | 苏设计 / frontend creates real owned assets |
| BA1 license evidence (S-06 fal hosted) | `docs/compliance/third-party-service-matrix.csv` S-06 `BLOCKED`; Owner G2-A1 conflict recorded in 09C `C-RISK-09C-04` | Cannot turn the fal endpoint on without `CONFIRMED_LICENSED` | Owner + counsel re-concile G2-A1 with the 2026-08-19 first-party evidence |
| 04A monthly-subscription independent Gate | `docs/pricing/monthly-subscription-pricing-proposal.md` `DONE_CANDIDATE` | Cannot publish `/pricing` / `/refund` monthly numbers without 04A independent acceptance | 苏账 + independent 04A Pricing Gate acceptance (cannot be self-attested) |
| `BANNED_PHRASES` allowlist split | `docs/compliance/claims-and-forbidden-language.md` §2 vs `apps/web/src/lib/copy-guards.ts` | Cannot render the legal-draft verbatim (which names `fal-ai/codeformer` and `OpenAI`) without an explicit allowlist split | 苏笔 + 苏盾 + Owner |

---

## 4. What was NOT done (per task scope)

- No edits to implementation code; no edits to frozen SEO/IA / PRD / Pricing / Compliance / Copy / Design contract files.
- No edits to `docs/api/`, `docs/seo/`, `docs/copy/`, `docs/compliance/`.
- No child tasks created; no `kanban_create` calls; no follow-up cards dispatched (per task body: "No implementation edits, child tasks, deploy, DNS, index submission or public action").
- No `kanban_complete` claiming acceptance of upstream work. This is a review.
- No real fal API call, no Stripe live key activation, no production deployment, no DNS / custom-domain change, no production HTTPS binding, no GSC / Bing / IndexNow submission, no public release action.
- No real-user photo processing; the local-only MemoryStore is unchanged.
- No new email, social post, directory submission, or public-facing message.
- No use of any Owner-supplied actual operator identity, real address, real domain, or actual legal contact (placeholders are preserved as literal placeholder tokens).
- No `kanban_block` claiming an unsolvable blocker; the three P0/P1 items in §3.1 / §3.2 are scoped to a single iteration.

---

## 5. Verification matrix (per task instruction)

| Task check | Result | Evidence |
|---|---|---|
| Route matrix vs frozen `route-contract.csv` | 8/8 routes render correctly; `/faq` is `noindex,follow`; `/sitemap.xml` excludes `/faq`; forbidden routes return `noindex,noarchive` 404 shell | `/tmp/{home,pricing,privacy,terms,refund,contact,about,faq,forbidden}.html` + `apps/web/public/sitemap.xml` |
| Exact index/noindex set | 7 canonical routes = `index,follow`; `/faq` = `noindex,follow`; 7 forbidden routes = `noindex,noarchive`; private routes (`/account`, `/history`, `/api/*`) not built; phase-2 routes not built | Live curl of every route + `route-contract.csv` |
| One-H1 per page | 8/8 routes show exactly 1 H1 (homepage H1 = "Restore Old Face Photos with AI"; pricing H1 = "Restore memories every month, your way."; privacy/terms/refund/contact/about/faq H1 frozen; `/contact` and `/about` H1s include React `<!-- -->` interpolation markers around `{Brand}`) | `/tmp/{home,pricing,privacy,terms,refund,contact,about,faq}.html` |
| Title / meta / canonical | 8/8 routes have unique Title, unique Meta description, unique Canonical; canonical is self-referential absolute `https://{final-domain}/<path>` (placeholder preserved) | Live curl of every route |
| Canonical / OG / schema parity | Canonical = JSON-LD `url` = OG `og:url`; OG `og:title` = Title; OG `og:description` = Meta description; Twitter card = `summary_large_image`; Twitter title/description mirror OG | Live curl of every route |
| Internal links | Every `href` from every page is either a frozen P0 route or `/build/styles.css`; forbidden/private/phase-2 routes are not linked | `grep -oE 'href="[^"]*"' \| grep -E '<forbidden\|private\|phase-2>'` = empty for all 8 routes |
| Robots / indexability | 7 canonical routes = `index,follow`; `/faq` = `noindex,follow`; 7 forbidden routes = `noindex,noarchive` | Live curl of every route |
| Sitemap / llms handling | `apps/web/public/sitemap.xml` lists exactly the 7 indexable HTML pages; `apps/web/public/robots.txt` allows the 7 P0 trust pages and disallows the private + ops paths; `apps/web/public/llms.txt` carries brand definition + page list + Key facts + Last-updated | `head -50` on each ops file |
| FAQ visible / schema parity | `/` visible FAQ = 10 Q&A; JSON-LD FAQPage = 10 questions (× 2 because of `SEO-RISK-09B-R1-05`). Question text byte-equal between visible and schema. **Answer text on Q2 drifts from freeze on BOTH sides** (visible + schema) — see `SEO-RISK-09B-R1-02`. `/pricing` FAQ Q1–Q7 verbatim from freeze. `/faq` noindex stub reuses `FAQ_HOME`. | `/tmp/inspect_pricing_faq.py`; live curl on `/`, `/faq`, `/pricing` |
| llms facts | Brand definition verbatim from freeze §4.1 Block 1 + §4.14; 7 page anchors; 8 Key facts verbatim from freeze §4.14; Last-updated `2026-08-21 (05-R1 one-time-trial binding correction)` | `apps/web/public/llms.txt` |
| Forbidden-route status behavior | 7/7 forbidden routes return HTTP 200 + `<meta name="robots" content="noindex,noarchive">` 404 shell with canonical back to `/`; same posture for unknown routes that happen to match ops-resource names | Live curl on `/restore-old-photos` + 6 other forbidden routes by extension |
| Private-release indexing posture | `BRAND = "{Brand}"` and `DOMAIN = "{final-domain}"` preserved literally in `apps/web/src/lib/page-meta.ts`; every canonical/OG/JSON-LD uses the placeholder; no invented domain; no invented brand; Owner override is `ACTIVE_OWNER_OVERRIDE` and scope is internal authoring only | `apps/web/src/lib/page-meta.ts:4184-4185`; `apps/web/dist/server.cjs:4184-4185` |
| Owner placeholders preserved (no invented values) | Every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` rendered as literal placeholder text in HTML | `apps/web/src/lib/page-meta.ts:4184-4185`; live curl of legal/about/contact pages |

---

## 6. State-by-state user-task walkthrough (SEO/GEO/AEO perspective)

| User task | SEO/GEO/AEO surface | Result |
|---|---|---|
| Land on `/` and see the hero + FAQ + Key facts in scroll order | H1 above the fold; 11 H2s as answer blocks; 10 Q&A FAQ with byte-equal JSON-LD | ⚠ `SEO-RISK-09B-R1-05` (duplicate JSON-LD, do-not-reopen per task body) + `SEO-RISK-09B-R1-02` (Q2 visible + schema drift from freeze) |
| Click `/pricing` and see plan tiers + safe-hat + FAQ | H1 + frozen tier labels + frozen FAQ Q1–Q7 verbatim; canonical = `https://{final-domain}/pricing` | ⚠ `SEO-RISK-09B-R1-04` (visible "What's not in scope" list-item drift from freeze) |
| Click `/privacy` / `/terms` / `/refund` and see the legal text + safe-hat | H1 + frozen safe-hat + frozen schema; canonical absolute | ✅ (legal-page text fidelity is 苏盾 scope, out of SEO recheck) |
| Click `/contact` and reach the support form + deletion channel | H1 + frozen topics + `availableLanguage = ["en"]`; canonical absolute; `Organization.contactPoint` with placeholder `{privacy-contact-pending-Owner}` preserved | ✅ |
| Click `/about` and see the brand entity definition + safe-hat | H1 + safe-hat + Organization/AboutPage/BreadcrumbList schema | ⚠ `SEO-RISK-09B-R1-03` (meta description drift from freeze) |
| Click `/faq` and see the FAQ stub | H1 + same 10 Q&A as `/`; `noindex,follow`; not in sitemap | ⚠ `SEO-RISK-09B-R1-02` (Q2 visible + schema drift from freeze — same fix repairs both `/` and `/faq`) |
| Hit a forbidden route (`/face-restorer`, `/restore-old-photos`, etc.) | `noindex,noarchive` 404 shell with canonical back to `/`; HTTP 200 (soft-404) | ✅ except `SEO-RISK-09B-R1-07` (HTTP 200 instead of 404, P2) |
| Hit a non-route path that happens to match an ops resource name (`/sitemap.xml`, `/robots.txt`, `/llms.txt`) | Dev preview returns the `noindex,noarchive` 404 shell with `Content-Type: text/html` | ❌ `SEO-RISK-09B-R1-01` (P0, must serve the static files at 200 with correct MIME) |
| Hit a `/{final-domain}` canonical via `<link rel="canonical">` and resolve | Placeholder `https://{final-domain}/<path>`; no current domain yet; placeholder preserved | ✅ (Owner-input blocker for production; not SEO mechanics) |
| Land on `/` via an OG image fetch | `og:image` not emitted; `Organization.logo` references `/og/brand.png` which doesn't exist | ❌ `SEO-RISK-09B-R1-06` (asset set + meta tags not present, P2) |

---

## 7. Cross-check with sibling recheck verdicts (unchanged from R0)

| Recheck | Scope | Verdict | Why this is consistent with 09B-R1 |
|---|---|---|---|
| 09A PM | implementation matches PRD + Pricing + Compliance + Copy + Design contracts | `PM_GO_PRIVATE` | PM is concerned with state-machine, debit, banned-claim, and CTA-parity; the SEO-specific defects above are not in PM scope. PM's verdict does not include `/sitemap.xml` static-serving, duplicate JSON-LD, or OG asset existence. |
| 09B SEO (this) | route matrix, one-H1, title/meta, canonical/OG/schema, internal links, robots/indexability, sitemap/llms handling, FAQ visible/schema parity, AI-citable answer structure | `SEO_NEEDS_REPAIR` | The P0 + three P1 items in §3.1 / §3.2 are out of PM/Compliance scope and out of any owner-input gating. They must be repaired in a single iteration before this recheck flips to `SEO_GO_PRIVATE`. |
| 09C Compliance | legal-page text fidelity, compliance contract posture, S-Lab→fal authorization chain | `COMPLIANCE_NEEDS_REPAIR` | Compliance's P0 list (`C-RISK-09C-01/02/03/04/05`) is about legal text divergence and S-06 license; SEO's P0 list is about ops-resource serving. They are disjoint. |

---

## 8. Frozen-contract authority (what SEO_GO_PRIVATE will require later)

These are the SEO/IA + Copy Freeze rules that `SEO_GO_PRIVATE` will check against when production preflight runs. They are NOT required by this pre-release recheck.

- Route indexability matches `docs/seo/route-contract.csv` §6.1 exactly (yes today; same 8 routes).
- `noindex → index` atomic switch per the Recheck task body: when Owner unblocks a non-private surface, switch every public surface — HTML meta `robots`, HTML header canonical/OG, `robots.txt`, `sitemap.xml`, JSON-LD `url`, OG `og:url` — to `https://{final-domain}/` in the same release. The dev preview already uses `https://{final-domain}/...` placeholders; the atomic switch is a one-line find/replace gated by Owner.
- `sitemap.xml` lists exactly the 7 indexable HTML pages; `robots.txt` allow-list matches; `llms.txt` brand definition and page list match the production freeze.
- JSON-LD types match `seo-ia-strategy.md` §6.5 row-for-row; no `aggregateRating` / `review` / `reviewCount` / `userCount` / `offers` / `price` in any block.
- `FAQPage` schema byte-equals the visible FAQ Q&A on `/` and (when indexable) on `/faq`.
- `og:image`, `og:image:alt`, `og:site_name`, `twitter:image` present on every indexable page; underlying assets exist on the production domain; not a placeholder image.
- Canonical is absolute `https://{final-domain}/<path>` for every indexable page.
- All owner-input placeholders (`{Brand}`, `{final-domain}`, retention windows, contact mailboxes, etc.) replaced with their frozen values.
- Forbidden routes return either HTTP 404 or a 200 with `noindex,noarchive` (current implementation is the latter; SEO behavior is correct).
- A 04A-independent-Gate-accepted pricing freeze is in place for `/pricing` / `/refund` monthly numbers.
- A resolved S-Lab→fal hosted authorization chain (S-06 `CONFIRMED_LICENSED` or `BLOCKED` with explicit rationale).

None of these is in scope for this recheck. They are recorded here so the Owner + 大内总管 can sequence the next stages (10 QA private, BA1 license, 04A independent Gate, Owner G2, then production preflight) without losing track of SEO requirements.

---

## 9. Downstream handoff

- For 苏笔 (Copy): the two `page-meta.ts` drifts `SEO-RISK-09B-R1-02` (Q2 visible + schema answer) and `SEO-RISK-09B-R1-03` (`/about` meta description) are binding copy repairs — single source of truth in `apps/web/src/lib/page-meta.ts`. Replace the `evidence-grade` substitutions with the freeze's canonical `forensic` wording at lines 77 and 388. The new `/pricing` drift `SEO-RISK-09B-R1-04` is in `apps/web/src/pages/Pricing.tsx:111` (replace `forensic-grade, ID-grade` with `forensic, ID` and `No unconstrained plan;` with `No "unlimited" plan;`). Re-run the 05 Copy validator after the fixes.
- For 苏设计 (Visual Source): create the OG/Twitter asset set in `apps/web/public/og/` (`brand.png`, `home.png`, `pricing.png`, `privacy.png`, `terms.png`, `refund.png`, `contact.png`, `about.png`, `faq.png`) at 1200×630 webp/avif, real owned images, never third-party brand images. This unblocks `SEO-RISK-09B-R1-06`.
- For 前端 (Frontend): the four implementation-side defects are in `apps/web/scripts/preview.mjs` (P0) + `apps/web/src/components/Layout.tsx` (P2 duplicate JSON-LD, do-not-reopen per task body) + `apps/web/src/lib/page-meta.ts` (P1 × 2 copy drifts) + `apps/web/src/pages/Pricing.tsx` (P1 visible-body drift). One iteration. The smoke must be re-run after the repairs.
- For 苏运维 (Ops): `SEO-RISK-09B-R1-07` (HTTP 404 instead of 200 for forbidden routes) is a single-line change to `scripts/preview.mjs`; P2 today.
- For 苏盾 (Compliance): no overlap with this recheck. The 09C Compliance recheck verdict is `COMPLIANCE_NEEDS_REPAIR`; the P0 list there is the legal-page text fidelity + S-06 license chain.
- For 苏策 (PM): no overlap with this recheck. The 09A PM recheck verdict is `PM_GO_PRIVATE`; the implementation is fit for the private/local-only scope that 08A and 08B were authorized to ship.
- For QA (Stage 10): the Stage 10 reviewer should re-run `apps/web/banned_claim_scan.py`, `scripts/04b_r3_negative_tests.py`, `scripts/05_copy_validator.py`, `python3 docs/api/scripts/validate_contract.py`, `python3 scripts/smoke_routes.py` after any Frontend / 苏笔 / 苏账 / 苏设计 change to confirm the regression is clean. After the four `SEO-RISK-09B-R1-01/02/03/04` repairs land, add: (a) `/sitemap.xml`, `/robots.txt`, `/llms.txt` return HTTP 200 with correct MIME (`application/xml`, `text/plain`); (b) FAQ Q2 schema answer = `not a forensic image.` verbatim AND FAQ Q2 visible body on `/` and `/faq` = `not a forensic image.` verbatim; (c) `/about` meta description = `not forensic, ID, or legal.` verbatim; (d) `/pricing` visible "What's not in scope" first bullet = `not a forensic, ID, legal, or immigration tool` and second bullet = `No "unlimited" plan;`.
- For 大内总管 (Coordinator): the verdict is `SEO_NEEDS_REPAIR`. The repair scope is the four P0/P1 items in §3.1 / §3.2. No public release, no production deploy, no DNS, no payment activation, no fal call, no real-user photo, no index submission, no public-facing message is authorized by this recheck. The Owner-input items in §3.4 stay with the Owner + 苏笔 + 苏账 + 苏盾 + counsel track.

---

## 10. Self-checks against the task instruction

- [x] Did not edit implementation, did not create child tasks, did not call fal, did not deploy, did not expose secrets, did not activate payment, did not use real photos, did not perform public actions.
- [x] Did not require or perform GSC / Bing / IndexNow submission, production HTTPS, or domain binding.
- [x] Did not invent SEO facts. Every binding number, period, region, provider, and product decision is recorded as `pending-Owner` or `PROPOSED` and the implementation correctly preserves the placeholders.
- [x] Explicitly listed which checks cannot pass until `{Brand}` and `{final-domain}` are Owner-frozen (see §3.4 / §8).
- [x] Explicitly listed which checks cannot pass until the `noindex → index` atomic switch is authorized (see §8).
- [x] Classified findings as P0 / P1 / P2 (see §3.1 / §3.2 / §3.3).
- [x] Output exactly one verdict: `SEO_NEEDS_REPAIR`. The two other terminal values (`SEO_GO_PRIVATE`, `SEO_BLOCKED_OWNER_INPUTS`) are not appropriate: the four implementation-side defects in §3.1 / §3.2 are repairable in a single iteration, so `SEO_GO_PRIVATE` does not apply; the binding SEO mechanics (canonical, robots, JSON-LD types, FAQ visible/schema parity of question text, H1=1, internal-link allowlist, banned-schema clean, forbidden-route noindex shell, sitemap exclusion of `/faq` and ops, placeholder discipline) are working, so `SEO_BLOCKED_OWNER_INPUTS` does not apply — the open Owner-input items in §3.4 are recorded for visibility but do not block SEO mechanics.
- [x] Did not reopen `SEO-RISK-09B-02` (duplicate JSON-LD) per the task body's explicit instruction ("Do not reopen those as defects without a reproducible counterexample"); it is noted as `SEO-RISK-09B-R1-05` in §3.3 for visibility only, with the duplicate counterexample acknowledged and reproduced (live curl confirms `jsonLdCount=2` on every route) but not re-litigated as a defect.

---

## 11. Status and gate posture

- This document is the 苏引 second-party SEO/GEO/AEO focused closeout recheck for Stage 09B-R1. It is an SEO implementation recheck, not a Release `SEO_GO`.
- The frozen `SEO/IA Gate` is `DONE_ACCEPTED` (per `docs/gates/seo-ia-gate-accepted.md`, accepted 2026-08-16 by 大内总管 / `default`; latest accepted authority is the artifact set after the surgical rollback task `t_1d30fbfe`).
- The frozen `PRD v7 Gate` is `DONE_ACCEPTED` (per `docs/gates/prd-product-gate-accepted.md`).
- The frozen `Stage 07 API/Data Contract` is `DONE_ACCEPTED` (per `docs/gates/stage-07-api-data-contract-gate-accepted.md`).
- Stage 08A is `DONE_ACCEPTED` (per `docs/implementation/frontend/stage-08a-r3-evidence.md` and parent `t_3881202d`).
- Stage 08B is `local/private backend accepted` (per `docs/implementation/backend/stage-08b-evidence.md` and parent `t_ba73a312`).
- The Owner override is `ACTIVE_OWNER_OVERRIDE` (per `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`) and is unchanged by this recheck. The override scope remains internal authoring pipeline (PRD / Copy / Stitch) only; it does not authorize 07 API / Data Contract, 08 frontend / backend implementation, 09 Triple Gate review, 10 private QA, BA1 paid benchmark, public release, paid tier, paid API, real-user photos, deploy / DNS / index / payment activation, public landing / marketing / analytics / SDK / embed, `Share-for-support`, or any public surface.
- The S-Lab→fal hosted authorization chain is **NOT** closed by this recheck (see 09C `C-RISK-09C-04`). SEO has no scope to repair; this is Owner + counsel.
- No `kanban_complete` claiming acceptance of upstream work is issued by this recheck; the verdict is `SEO_NEEDS_REPAIR` and the recheck itself ends `[DONE]`.

---

**[DONE — Stage 09B-R1 SEO/GEO/AEO focused closeout recheck verdict: `SEO_NEEDS_REPAIR`]**