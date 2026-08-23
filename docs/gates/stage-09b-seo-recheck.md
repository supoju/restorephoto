# Stage 09B — SEO / GEO / AEO implementation recheck

- Date: 2026-08-22
- Reviewer: 苏引 / `suyy-arch`
- Stage: 09B — SEO/GEO/AEO implementation recheck (read-only)
- Scope: Stage 08A frontend (accepted `t_3881202d`) + Stage 08B backend (accepted `t_ba73a312`) vs frozen SEO/IA strategy (`docs/seo/seo-ia-strategy.md`, `docs/seo/route-contract.csv`, `docs/seo/keyword-page-map.csv`, `docs/seo/brand-domain-candidate-ledger.md`), frozen SEO Copy Freeze (`docs/copy/site-copy-freeze.md`), frozen Stage 07 API/Data Contract, and the accepted `seo-ia-gate-accepted.md` Gate authority.
- This is a 苏引 second-party SEO implementation recheck, distinct from 苏策 (09A) PM recheck and 苏盾 (09C) Compliance recheck.
- This is a **pre-release** recheck. Production GSC/Bing submission, real HTTPS binding, and `noindex → index` atomic switch are NOT required or performed. The verdict is an SEO/GEO/AEO mechanics check against the frozen contracts, not a `Release SEO_GO`.
- Re-verification of the prior 09B recheck (`SEO_NEEDS_REPAIR`, written before this attempt) was performed end-to-end against the current filesystem + live `apps/web` preview server. Six findings carried over, with one material correction (`SEO-RISK-09B-03`).

---

## 1. Verdict

`SEO_NEEDS_REPAIR`

The Stage 08 implementation correctly executes every SEO/GEO/AEO mechanic that does not require Owner input:

- All 8 indexable HTML routes return HTTP 200 with exactly one H1, self-referential canonical, frozen title/meta, frozen OG/Twitter surface, correct `robots` meta, and an embedded `application/ld+json` block whose `@graph` types match the frozen §6.5 contract per route.
- Internal hrefs from every page are limited to the 7 frozen P0 routes + the CSS bundle (`/build/styles.css`); forbidden routes (`/ai-face-photo-restoration`, `/restore-old-face-photos`, `/face-restorer`, `/face-photo-restore`, `/restore-old-phots`, `/restore-blurry-face-photo`, `/identity-preserving-photo-restoration`) and private routes (`/account`, `/history`, `/api/*`) are not linked from any page.
- `/faq` is rendered as a `noindex,follow` stub because its visible content is identical to `/`'s in-page FAQ block (per freeze §4.8 conditional indexability rule). It is excluded from `sitemap.xml` for the same reason.
- The `/` homepage is the sole Do intent owner for `face photo restorer` and the 5 frozen secondaries (`face photo restore; restore face photo; restore old face photos; restore blurry face photo; AI face photo restoration`); no synonym shell pages exist.
- The banned-schema-property scan is clean: `aggregateRating`, `review`, `reviewCount`, `userCount`, `offers`, `price` are NOT emitted in any JSON-LD block.
- Heading structure on `/` is GEO/AEO answer-first: 1 H1, 11 H2s (`See the difference`, `What is an AI face photo restorer?`, `How it works`, `Identity preservation, by design`, `Common uses`, `What's coming after launch`, `Your photo stays yours`, `Honest limits`, `Frequently asked questions`, `Need more than the free preview?`, `Key facts`) and 9 H3 sub-steps. Extractable and AI-citable.
- All 8 H1s are unique across the site; all 8 titles are unique; all 8 meta descriptions are unique.
- The `/pricing` FAQ has 7 visible Q&A pairs whose question text byte-equals the FAQPage schema `mainEntity` question text (modulo `&#x27;` ↔ `'` entity decoding).
- All `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{legal-effective-date}` tokens are preserved as literal placeholders (no invented values).
- Banned-claim scan returns `hard-banned=0`, `negated=20` (safe-hat language), `safe-hat-miss=0`. Backtick scan: 0 raw backticks in rendered DOM across all pages. Banned vendor naming (CodeFormer, OpenAI): 0 hits in user copy.
- Frozen `SEO/IA Gate` = `DONE_ACCEPTED`; frozen `PRD v7 Gate` = `DONE_ACCEPTED`; frozen `Stage 07 API/Data Contract` = `DONE_ACCEPTED`. Cross-Gate authority separation holds.

However, six SEO/GEO/AEO defects in the implementation need repair before this recheck can become `SEO_GO_PRIVATE`:

- **P0 / `SEO-RISK-09B-01`** — The dev preview server (`apps/web/scripts/preview.mjs`) does NOT serve `/robots.txt`, `/sitemap.xml`, or `/llms.txt` as static files. Every non-`/build/` + non-`/assets/` + non-`/client.js` URL is routed through the SSR, which returns the noindex 404 HTML shell for those three paths. `seo-ia-strategy.md` §6.6 and `site-copy-freeze.md` §4.14 both require the three ops resources to return HTTP 200 and to not be `noindex`. This is a contract breach that any production pre-flight will catch.
- **P1 / `SEO-RISK-09B-02`** — JSON-LD is rendered **twice** on every page. `entry-server.tsx` emits the JSON-LD once via `<head>` (line 172) and once again via the `<Layout>` `jsonLd` prop (line 144). Google Search Console will surface duplicate FAQPage structured data.
- **P1 / `SEO-RISK-09B-03`** — `/` FAQ Q2 answer text drifts from the freeze, in BOTH the visible `<details>` body AND the JSON-LD `acceptedAnswer.text`. Rendered: `not an evidence-grade image.` Freeze (verbatim): `not a forensic image.` The drift originates in `apps/web/src/lib/page-meta.ts:77` (`FAQ_HOME[1].acceptedAnswer.text`), which is the single source of truth that drives both surfaces (`Home.tsx` reads `q.acceptedAnswer.text` to render the visible body; `homeMeta().jsonLd` reads the same `FAQ_HOME` constant to render the schema). Single-line fix in one file restores parity on both surfaces.
- **P1 / `SEO-RISK-09B-04`** — `/about` meta description drifts from the freeze: rendered `Best-effort restoration, not evidence-grade, ID-grade, or legal.` vs frozen `Best-effort restoration, not forensic, ID, or legal.` (`apps/web/src/lib/page-meta.ts:388`).
- **P2 / `SEO-RISK-09B-05`** — `og:image`, `og:image:alt`, and `twitter:image` are NOT emitted in the SSR `<head>` even though `site-copy-freeze.md` §4.1 / §4.7 list them as required. The `Organization.logo` URL inside the JSON-LD references `https://{final-domain}/og/brand.png`, but `apps/web/public/og/` does not exist on disk. The OG/Twitter asset set is therefore unfulfillable at production until the assets exist + the `<head>` emits the meta tags.
- **P2 / `SEO-RISK-09B-06`** — Forbidden routes return HTTP **200** with a `noindex,noarchive` shell, not HTTP 404. SEO behavior is correct (`noindex,noarchive` keeps them out), but a strict HTTP-status linter or a Bing indexing experiment would flag the soft-404. Same as 09A's `PM-RISK-09A-01`.

The verdict is `SEO_NEEDS_REPAIR` because the six implementation-side defects are scoped, repairable in a single iteration, and do not depend on Owner input. The verdict is NOT `SEO_GO_PRIVATE` because `SEO-RISK-09B-01` is a binding §6.6 contract breach and `SEO-RISK-09B-02` will surface in production pre-flight as duplicate structured data. The verdict is NOT `SEO_BLOCKED_OWNER_INPUTS` because the binding SEO mechanics (canonical, robots, JSON-LD types, FAQ parity of question text, H1=1, internal-link allowlist, banned-schema clean, forbidden-route noindex shell, sitemap exclusion of `/faq` and ops) are all working and the open items that do depend on Owner input (brand, final domain, OG asset creation, BA1 license, 04A independent Pricing Gate, retention windows) are recorded for visibility but do not by themselves block SEO mechanics.

The verdict is pre-release SEO mechanics, not a release SEO gate. A release-grade `SEO_GO_PRIVATE` would require additionally: (a) every owner-input placeholder resolved, (b) a fresh `noindex → index` atomic switch authorized by Owner (per the Recheck task body), (c) production HTTPS 301 + domain binding, and (d) GSC + Bing + IndexNow submission. None of those is in this scope.

---

## 2. What was checked, what was not

### 2.1 What was checked (read-only, against the final filesystem + live preview)

| Check | Result | Evidence |
|---|---|---|
| Route completeness (8 indexable HTML routes) | 8/8 return HTTP 200 with exactly one H1, self-referential canonical, frozen title/meta/OG/Twitter, JSON-LD embedded, correct robots meta (`index,follow` for 7 canonical routes; `noindex,follow` for `/faq`) | `curl -s http://127.0.0.1:5173/<route>` + python inspection |
| Forbidden routes | 7/7 (`/ai-face-photo-restoration`, `/restore-old-face-photos`, `/face-restorer`, `/face-photo-restore`, `/restore-old-phots`, `/restore-blurry-face-photo`, `/identity-preserving-photo-restoration`) return the `noindex,noarchive` 404 shell with HTTP **200** (see `SEO-RISK-09B-06`); not in `sitemap.xml`; not in `robots.txt` allow list | `curl http://127.0.0.1:5173/<forbidden>` + grep `<meta name="robots">` |
| Private routes | `/account`, `/history`, `/api/*` return HTTP 200 with the noindex 404 shell (preview-server fallback; in production Cloudflare Pages returns 404) | `curl http://127.0.0.1:5173/<private>` |
| Internal link audit | Every `href` from every indexable page resolves to one of the 7 frozen P0 routes or `/build/styles.css`. Zero forbidden/private/phase-2 routes are linked. | `python3 /tmp/inspect_links.py` |
| JSON-LD type parity per route | `/`: `Organization, WebSite, WebPage, SoftwareApplication, FAQPage, BreadcrumbList`; `/pricing`: `WebPage, FAQPage, BreadcrumbList`; `/privacy`: `WebPage, BreadcrumbList`; `/terms`: `WebPage, BreadcrumbList`; `/refund`: `WebPage, BreadcrumbList`; `/contact`: `WebPage, Organization, BreadcrumbList`; `/about`: `Organization, AboutPage, BreadcrumbList`; `/faq`: `FAQPage, BreadcrumbList`. Matches frozen §6.5 row-for-row. | `python3 /tmp/inspect_seo.py` |
| JSON-LD emission count per page | 2 per page (1 in `<head>`, 1 inside `<Layout>` `#app` body) — see `SEO-RISK-09B-02` | `grep -c 'application/ld+json' /tmp/htdocs/*.html` |
| Banned-schema-property scan | `aggregateRating`, `review`, `reviewCount`, `userCount`, `offers`, `price` are NOT emitted in any JSON-LD block on any route. | `python3 /tmp/inspect_seo.py` |
| `/` FAQ Q&A parity with JSON-LD `acceptedAnswer.text` | 10 visible `<details>` Q&A pairs; 10 questions × 2 = 20 schema answers (the 2× comes from the duplicate JSON-LD emission). Question text byte-equal between visible and schema. **Answer text on Q2 drifts** (`evidence-grade` vs frozen `forensic`); the drift is in BOTH the visible body and the JSON-LD (see `SEO-RISK-09B-03`). | `python3 /tmp/check_copy_drift.py` |
| `/pricing` FAQ parity | 7 visible Q&A pairs; 14 schema entries (duplicate emission). Question text byte-equal between visible and schema on all 7. No answer-text drift. | `python3 /tmp/inspect_pricing_faq.py` |
| `<head>` OG / Twitter parity | `og:title`, `og:description`, `og:type`, `og:url`, `twitter:card`, `twitter:title`, `twitter:description` present on all 8 routes; **`og:image`, `og:image:alt`, `twitter:image` are NOT emitted**; see `SEO-RISK-09B-05`. | `python3 /tmp/check_og_all.py` |
| `<head>` canonical parity vs JSON-LD `url` | Both use `https://{final-domain}/<path>`; placeholder preserved verbatim (no invented host). | `python3 /tmp/inspect_seo.py` |
| `robots` meta parity per route | `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about` = `index,follow`; `/faq` = `noindex,follow`; forbidden = `noindex,noarchive` (404 shell). Matches frozen §6.1 row-for-row. | `python3 /tmp/inspect_seo.py` |
| `/` heading structure (GEO/AEO answer-first) | 1 H1 ("Restore Old Face Photos with AI"), 11 H2s (including `What is an AI face photo restorer?`, `How it works`, `Identity preservation, by design`, `Frequently asked questions`, `Key facts`), 9 H3s. AI-citable. | `python3 /tmp/inspect_seo.py` |
| H1 uniqueness across the site | 8/8 H1s unique (no two pages share the same H1) | `python3 /tmp/check_h1_unique.py` |
| Title / description uniqueness | 8/8 titles unique; 8/8 meta descriptions unique | `python3 /tmp/check_title_uniq.py` |
| `apps/web/public/sitemap.xml` static content | 7 `<url><loc>` entries: `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`. `/faq` correctly excluded. No `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/account`, `/history`, `/api/*`, no forbidden routes. `<changefreq>` and `<priority>` set. URLs are relative (e.g. `<loc>/</loc>`) — GSC will accept when hosted on the production domain; a strict linter would prefer absolute URLs (`https://{final-domain}/<path>`). Recorded as P3 follow-up after `SEO-RISK-09B-01` and the `noindex → index` switch. | `head -50 apps/web/public/sitemap.xml` |
| `apps/web/public/robots.txt` static content | Allows `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`. Disallows `/account`, `/history`, `/api/`, `/faq`, `/build/`, `/assets/private-design/`. References `/sitemap.xml`. `Sitemap:` line uses relative URL — production preflight will normalize to `https://{final-domain}/sitemap.xml`. | `head -30 apps/web/public/robots.txt` |
| `apps/web/public/llms.txt` static content | Frozen brand definition (verbatim from freeze §4.1 Block 1 + §4.14), 7 page anchors, 8 Key facts (verbatim from freeze §4.14), Last-updated line `2026-08-21`. | `head -50 apps/web/public/llms.txt` |
| Dev preview server serving of ops resources | `/sitemap.xml`, `/robots.txt`, `/llms.txt` are NOT served as static files by `apps/web/scripts/preview.mjs`; all three return the noindex 404 HTML shell. See `SEO-RISK-09B-01`. | `curl http://127.0.0.1:5173/{sitemap.xml,robots.txt,llms.txt}` |
| Smoke (16 cases = 8 routes × 2 viewports) | All 16 cases: `appMounted=true`, `h1Count=1`, `scrollWidth == clientWidth`, `consoleErrors=0`, `badNetwork=0`, `jsonLdCount=2` (the duplicate emission finding). | `docs/implementation/frontend/evidence/smoke_summary.json` |
| Banned-claim scan | `PASS`; `hard-banned=0`; `negated=20` (informational); `safe-hat-miss=0`. | `apps/web/banned_claim_scan.json` (regenerated by Stage 08A-R3) |
| Backtick scan (legal / about / contact) | Zero raw backticks in rendered DOM across `/privacy`, `/terms`, `/refund`, `/about`, `/contact`. | Stage 08A-R3 evidence |
| Owner placeholders preserved (no invented values) | Every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` rendered as literal placeholder text in HTML; `tests/legal-text.test.tsx` enforces this union across all 5 legal/about/contact pages. | Stage 08A-R3 evidence; `apps/web/src/lib/legal-text.tsx` |
| Banned vendor naming (CodeFormer / OpenAI) in user copy | 0 hits in `apps/web/src/{pages,components}`; only present as banned-list entries in `src/lib/copy-guards.ts` + a comment in `About.tsx` explaining the policy. | `grep -rnE "(CodeFormer|OpenAI)" apps/web/src/{pages,components,lib}` |
| FAQ content overlap `/` vs `/faq` | 10/10 visible questions byte-equal (modulo entity decoding); confirms `/faq` must be noindex per freeze §4.8 / strategy §3.8. `/faq` correctly emits `robots="noindex,follow"` and is excluded from sitemap. | `python3 /tmp/check_faq_content.py` |
| Cross-Gate authority separation | Frozen `SEO/IA Gate` = `DONE_ACCEPTED`; frozen `PRD v7 Gate` = `DONE_ACCEPTED`; frozen `Stage 07 API/Data Contract` = `DONE_ACCEPTED`. The 09A PM recheck (`PM_GO_PRIVATE`) and 09C Compliance recheck (`COMPLIANCE_NEEDS_REPAIR`) are sibling verdicts. | `docs/gates/{seo-ia-gate-accepted.md,prd-product-gate-accepted.md,stage-07-api-data-contract-gate-accepted.md,stage-09a-pm-recheck.md,stage-09c-compliance-recheck.md}` |

### 2.2 What was NOT done (per task scope)

- No edits to implementation code; no edits to frozen SEO/IA / PRD / Pricing / Compliance / Copy / Design contract files.
- No edits to `docs/api/`, `docs/seo/`, `docs/copy/`, `docs/compliance/`.
- No child tasks created; no `kanban_create` calls; no follow-up cards dispatched.
- No `kanban_complete` claiming acceptance of upstream work. This is a review.
- No real fal API call, no Stripe live key activation, no production deployment, no DNS / custom-domain change, no production HTTPS binding, no GSC / Bing / IndexNow submission, no public release action.
- No real-user photo processing; the local-only MemoryStore is unchanged.
- No new email, social post, directory submission, or public-facing message.
- No use of any Owner-supplied actual operator identity, real address, real domain, or actual legal contact (placeholders are preserved as literal placeholder tokens).
- No `kanban_block` claiming an unsolvable blocker; the six repair items below are scoped to a single iteration.

---

## 3. P0 / P1 / P2 findings

### 3.1 P0 — must be repaired before any non-private SEO surface (e.g. pre-flight against production preflight)

| ID | Finding | Evidence | Required repair | Owner |
|---|---|---|---|---|
| `SEO-RISK-09B-01` | The dev preview server `apps/web/scripts/preview.mjs` does NOT serve `/sitemap.xml`, `/robots.txt`, or `/llms.txt` as static files. The static-files branch only handles `/build/*`, `/assets/*`, and `/client.js`; every other path falls through to the SSR, which returns the `noindex,noarchive` 404 HTML shell. `seo-ia-strategy.md` §6.6 + `site-copy-freeze.md` §4.14 + `prd-v7.md` AC-P0-OPS-RESOURCES-200 require the three ops resources to return HTTP 200 and to not be noindex. | `curl http://127.0.0.1:5173/sitemap.xml` returns the 404 shell HTML, not XML; same for `/robots.txt` and `/llms.txt`. Static files exist on disk at `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` and are correct in content. The handler in `scripts/preview.mjs` lines 56–67 does not include the three ops resources. | Add `/sitemap.xml`, `/robots.txt`, `/llms.txt` to the static-files allowlist in `apps/web/scripts/preview.mjs` (e.g. extend the branch from `/build/\|/assets/\|/client.js` to also include `=== '/sitemap.xml' \|\| === '/robots.txt' \|\| === '/llms.txt'`), and serve them with the correct MIME (`application/xml`, `text/plain`). Re-run the smoke to confirm `/sitemap.xml`, `/robots.txt`, `/llms.txt` return 200 + correct content type. | 苏引 + 前端 |

### 3.2 P1 — should be fixed before `SEO_GO_PRIVATE` (private-scope SEO gate)

| ID | Finding | Evidence | Required repair | Owner |
|---|---|---|---|---|
| `SEO-RISK-09B-02` | JSON-LD is rendered twice on every page. `apps/web/src/entry-server.tsx` line 172 emits `<script type="application/ld+json">${headJsonLd}</script>` inside `<head>`, and line 144 also passes the same `escapeJsonLd(meta.jsonLd)` string as a `jsonLd` prop on `<Layout>` (which renders it again inside `#app`). `smoke_summary.json` confirms `jsonLdCount=2` on all 16 cases. Duplicate structured data is a Google Search Console quality signal — not catastrophic, but it surfaces as "duplicate FAQPage detected" and indicates a single-source-of-truth slip in the Layout contract. | `apps/web/src/entry-server.tsx` lines 138–172; `apps/web/src/components/Layout.tsx` (presumed emission site for the second copy). | Decide which emission site is authoritative: (a) keep the `<head>` emission and remove the `<Layout>` `jsonLd` prop + its render, or (b) keep the `<Layout>` emission and remove the `<head>` `<script>` tag from `entry-server.tsx`. Re-run smoke; `jsonLdCount` must become `1` on all 16 cases. | 苏引 + 前端 |
| `SEO-RISK-09B-03` | `/` FAQ Q2 answer text drifts from the freeze, in BOTH the visible `<details>` body AND the JSON-LD `acceptedAnswer.text`. Rendered: `...best-effort restoration, not an evidence-grade image.` Freeze (verbatim `site-copy-freeze.md` §4.1 Block 10 + §7 FAQPage schema + line 277 + line 406): `...best-effort restoration, not a forensic image.` The drift originates in `apps/web/src/lib/page-meta.ts:77` (`FAQ_HOME[1].acceptedAnswer.text`), which is the single source that drives both surfaces — `Home.tsx` reads `q.acceptedAnswer.text` to render the visible body (`{FAQ_HOME.map(... <p>{q.acceptedAnswer.text}</p> ...)}`), and `homeMeta().jsonLd` reads the same `FAQ_HOME` constant to render the schema's `FAQPage.mainEntity`. **Correction to the prior 09B recheck**: the prior recheck stated "the visible `<details>` body for Q2 still reads `not a forensic image`" — that was incorrect. The visible body also reads `evidence-grade image` (because the visible body and the JSON-LD share the same source). The single-line correction below restores both surfaces. | `apps/web/src/lib/page-meta.ts:77`. `curl -s /tmp/htdocs/home.html \| grep 'not an evidence-grade'` shows both the visible body AND the JSON-LD string `not an evidence-grade image.` | Replace `not an evidence-grade image` with `not a forensic image` in `apps/web/src/lib/page-meta.ts:77`. Re-run the 05 Copy validator + the FAQ parity script; verify the visible body and the JSON-LD both render `not a forensic image.` and the FAQPage `mainEntity[1].acceptedAnswer.text` matches verbatim. | 苏笔 + 苏引 |
| `SEO-RISK-09B-04` | `/about` meta description drifts from the freeze: rendered `Best-effort restoration, not evidence-grade, ID-grade, or legal.` vs frozen `Best-effort restoration, not forensic, ID, or legal.` (per `site-copy-freeze.md` §4.7 meta description, line 1016). The same wording drift pattern as `SEO-RISK-09B-03` (`evidence-grade` substituted in for the canonical `forensic`, plus an added `ID-grade`). | `apps/web/src/lib/page-meta.ts:388`. | Replace `not evidence-grade, ID-grade, or legal` with `not forensic, ID, or legal` in `apps/web/src/lib/page-meta.ts:388`. Re-run the 05 Copy validator. | 苏笔 + 苏引 |

### 3.3 P2 — may ship and be followed up (private-scope only)

| ID | Finding | Evidence | Action |
|---|---|---|---|
| `SEO-RISK-09B-05` | `og:image`, `og:image:alt`, and `twitter:image` are NOT emitted in the SSR `<head>` even though `site-copy-freeze.md` §4.1 / §4.7 list them as required. The `Organization.logo` URL inside the JSON-LD references `https://{final-domain}/og/brand.png`; `apps/web/public/og/` does not exist on disk. The OG/Twitter asset set is unfulfillable at production until the assets exist + the `<head>` emits the meta tags. | `python3 /tmp/check_og_all.py` shows `og.image = null` and `twitter.image = null` for all 8 routes; `apps/web/public/og/` does not exist. | Two-part fix: (a) 苏设计 / frontend creates `apps/web/public/og/{brand.png, home.png, pricing.png, privacy.png, terms.png, refund.png, contact.png, about.png, faq.png}` (1200×630, webp/avif, real owned images, never third-party brand images); (b) `entry-server.tsx` lines 163–169 are extended to emit `og:image`, `og:image:alt`, `twitter:image` per page. P2 today because the dev preview does not surface this in a smoke check; it becomes P1 the moment production preflight runs. |
| `SEO-RISK-09B-06` | Forbidden routes return HTTP **200** + `noindex,noarchive` shell, not HTTP 404. SEO behavior is correct (noindex keeps them out), but a strict HTTP-status linter or a Bing indexing experiment would flag the soft-404. | `curl http://127.0.0.1:5173/<forbidden>` returns `status=200` for all 7 forbidden routes. | Add `res.statusCode = 404` to the forbidden-routes branch of `scripts/preview.mjs` (or in `entry-server.tsx` unknown-route handler). Same as 09A's `PM-RISK-09A-01`. P2 because private-scope is acceptable today; `noindex,noarchive` is the binding SEO signal. |
| (informational) | `sitemap.xml` uses relative URLs (`<loc>/</loc>`) instead of absolute (`<loc>https://{final-domain}/</loc>`). GSC accepts either when the sitemap is hosted on the production domain; Bing requires absolute; a strict linter will flag. | `head -20 apps/web/public/sitemap.xml`. | P3 follow-up after the `noindex → index` atomic switch — convert to absolute URLs at the same time as the canonical domain swap. |

### 3.4 Owner-input items (not implementation defects; recorded for visibility)

These items are not blocking the `SEO_NEEDS_REPAIR` verdict because the implementation handling for each is already correct (literal placeholder, no invented value). They become P0/P1 the moment production preflight or Owner G2 unblocks a non-private surface.

| Item | Where it lives | SEO impact at production | What needs to happen |
|---|---|---|---|
| `{Brand}` | `placeholderBrand()` in `apps/web/src/lib/page-meta.ts`; `<title>`, OG, footer microcopy, schema `name` | Cannot publish indexable `<title>`, OG `og:site_name`, or `Organization.name` without it | Owner selects brand name + writes a freeze decision |
| `{final-domain}` | every canonical URL, JSON-LD `url`, OG `og:url`, sitemap `<loc>`, robots.txt `Sitemap:` line | Cannot make any canonical absolute without it; the `noindex → index` atomic switch is impossible until this is resolved | Owner selects final production domain after `seo-ia-strategy.md` §3 brand/domain checks pass |
| `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` | Privacy / Terms / About / Contact | Cannot publish a release-grade legal page without these | Owner + counsel freeze these |
| Retention windows (`{retention-*-pending-OD-XX}` × 6) | Privacy §6 | Cannot publish Privacy without retention table | Owner + counsel freeze each window |
| OG/Twitter asset set (see `SEO-RISK-09B-05`) | `apps/web/public/og/` | Cannot pass preflight OG image fetch | 苏设计 / frontend creates real owned assets |
| BA1 license evidence (S-06 fal hosted) | `docs/compliance/third-party-service-matrix.csv` S-06 `BLOCKED`; Owner G2-A1 conflict recorded in 09C `C-RISK-09C-04` | Cannot turn the fal endpoint on without `CONFIRMED_LICENSED` | Owner + counsel re-concile G2-A1 with the 2026-08-19 first-party evidence |
| 04A monthly-subscription independent Gate | `docs/pricing/monthly-subscription-pricing-proposal.md` `DONE_CANDIDATE` | Cannot publish `/pricing` / `/refund` monthly numbers without 04A independent acceptance | 苏账 + independent 04A Pricing Gate acceptance (cannot be self-attested) |
| `BANNED_PHRASES` allowlist split | `docs/compliance/claims-and-forbidden-language.md` §2 vs `apps/web/src/lib/copy-guards.ts` | Cannot render the legal-draft verbatim (which names `fal-ai/codeformer` and `OpenAI`) without an explicit allowlist split | 苏笔 + 苏盾 + Owner |

---

## 4. Cross-check with sibling recheck verdicts

The 09A PM recheck verdict was `PM_GO_PRIVATE`. The 09C Compliance recheck verdict was `COMPLIANCE_NEEDS_REPAIR`. The 09B SEO recheck verdict is `SEO_NEEDS_REPAIR`. Each role has its own scope and its own terminal value.

| Recheck | Scope | Verdict | Why this is consistent with 09B |
|---|---|---|---|
| 09A PM | implementation matches PRD + Pricing + Compliance + Copy + Design contracts | `PM_GO_PRIVATE` | PM is concerned with state-machine, debit, banned-claim, and CTA-parity; the SEO-specific defects above are not in PM scope. PM's verdict does not include `/sitemap.xml` static-serving, duplicate JSON-LD, or OG asset existence. |
| 09B SEO | route matrix, one-H1, title/meta, canonical/OG/schema, internal links, robots/indexability, sitemap/llms handling, FAQ visible/schema parity, AI-citable answer structure | `SEO_NEEDS_REPAIR` | The six implementation-side SEO defects above (`SEO-RISK-09B-01/02/03/04/05/06`) are out of PM/Compliance scope and out of any owner-input gating. They must be repaired in a single iteration before this recheck flips to `SEO_GO_PRIVATE`. |
| 09C Compliance | legal-page text fidelity, compliance contract posture, S-Lab→fal authorization chain | `COMPLIANCE_NEEDS_REPAIR` | Compliance's P0 list (`C-RISK-09C-01/02/03/04/05`) is about legal text divergence and S-06 license; SEO's P0 list (`SEO-RISK-09B-01`) is about ops-resource serving. They are disjoint. |

---

## 5. Frozen-contract authority (what SEO_GO_PRIVATE will require later)

These are the SEO/IA + Copy Freeze rules that `SEO_GO_PRIVATE` will check against when production preflight runs. They are NOT required by this pre-release recheck.

- Route indexability matches `docs/seo/route-contract.csv` §6.1 exactly (yes today; same 8 routes).
- `noindex → index` atomic switch per the Recheck task body: when Owner unblocks a non-private surface, switch every public surface — HTML meta `robots`, HTML header canonical/OG, `robots.txt`, `sitemap.xml`, JSON-LD `url`, OG `og:url` — to `https://{final-domain}/` in the same release. The dev preview already uses `https://{final-domain}/...` placeholders; the atomic switch is a one-line find/replace gated by Owner.
- `sitemap.xml` lists exactly the 7 indexable HTML pages with the production domain; `robots.txt` allow-list matches; `llms.txt` brand definition and page list match the production freeze.
- JSON-LD types match `seo-ia-strategy.md` §6.5 row-for-row; no `aggregateRating` / `review` / `reviewCount` / `userCount` / `offers` / `price` in any block.
- `FAQPage` schema byte-equals the visible FAQ Q&A on `/` and (when indexable) on `/faq`.
- `og:image`, `og:image:alt`, `twitter:image` present on every indexable page; underlying assets exist on the production domain; not a placeholder image.
- Canonical is absolute `https://{final-domain}/<path>` for every indexable page.
- All owner-input placeholders (`{Brand}`, `{final-domain}`, retention windows, contact mailboxes, etc.) replaced with their frozen values.
- Forbidden routes return either HTTP 404 or a 200 with `noindex,noarchive` (current implementation is the latter; SEO behavior is correct).
- A 04A-independent-Gate-accepted pricing freeze is in place for `/pricing` / `/refund` monthly numbers.
- A resolved S-Lab→fal hosted authorization chain (S-06 `CONFIRMED_LICENSED` or `BLOCKED` with explicit rationale).

None of these is in scope for this recheck. They are recorded here so the Owner + 大内总管 can sequence the next stages (10 QA private, BA1 license, 04A independent Gate, Owner G2, then production preflight) without losing track of SEO requirements.

---

## 6. Verification matrix (per task instruction)

| Task check | Result | Evidence |
|---|---|---|
| Route matrix vs frozen `route-contract.csv` | 8/8 indexable routes render correctly; `/faq` is noindex,follow; `/sitemap.xml` excludes `/faq`; forbidden routes return noindex 404 shell | `python3 /tmp/inspect_seo.py`; `head -50 apps/web/public/sitemap.xml` |
| One H1 per page | 8/8 routes show exactly 1 H1 (homepage H1 = "Restore Old Face Photos with AI"; pricing H1 = "Restore memories every month, your way."; privacy/terms/refund/contact/about H1 frozen) | `python3 /tmp/inspect_seo.py`; smoke `h1Count=1` on 16/16 cases |
| H1 uniqueness across site | 8/8 unique | `python3 /tmp/check_h1_unique.py` |
| Title / meta / canonical | 8/8 routes have unique Title, unique Meta description, unique Canonical; canonical is self-referential absolute `https://{final-domain}/<path>` | `python3 /tmp/check_title_uniq.py` + `python3 /tmp/inspect_seo.py` |
| Canonical / OG / schema parity | Canonical = JSON-LD `url` = OG `og:url`; OG `og:title` = Title; OG `og:description` = Meta description; Twitter card = `summary_large_image`; Twitter title/description mirror OG | `python3 /tmp/inspect_seo.py` |
| Internal links | Every `href` from every page is either a frozen P0 route or `/build/styles.css`; forbidden/private/phase-2 routes are not linked | `python3 /tmp/inspect_links.py` |
| Robots / indexability | 7 canonical routes = `index,follow`; `/faq` = `noindex,follow`; 7 forbidden routes = `noindex,noarchive`; private routes (`/account`, `/history`, `/api/*`) not built; phase-2 routes not built | `python3 /tmp/inspect_seo.py`; `curl http://127.0.0.1:5173/<forbidden>` |
| Sitemap / llms handling | `apps/web/public/sitemap.xml` lists exactly the 7 indexable HTML pages with `changefreq` + `priority`; `apps/web/public/robots.txt` allows the 7 P0 trust pages and disallows the private + ops paths; `apps/web/public/llms.txt` carries the brand definition + page list + Key facts + Last-updated | `head -50 apps/web/public/sitemap.xml`; `head -30 apps/web/public/robots.txt`; `head -50 apps/web/public/llms.txt` |
| FAQ visible / schema parity | Visible FAQ on `/` = 10 Q&A pairs; JSON-LD FAQPage `mainEntity` = 10 questions (× 2 because of duplicate emission, see `SEO-RISK-09B-02`). Question text byte-equal between visible and schema. Answer text on Q2 drifts (`SEO-RISK-09B-03`); the drift is in both visible body and JSON-LD (they share the source). | `python3 /tmp/check_copy_drift.py` |
| AI-citable answer structure | `/` heading structure is GEO/AEO answer-first: 1 H1, 11 H2s (including `What is an AI face photo restorer?`, `How it works`, `Identity preservation, by design`, `Frequently asked questions`, `Key facts`), 9 H3s (How-it-works sub-steps + footer columns) | `python3 /tmp/inspect_seo.py` |
| Banned vendor naming (CodeFormer / OpenAI) in user copy | 0 hits in `apps/web/src/{pages,components}`; only present as banned-list entries in `src/lib/copy-guards.ts` + a comment in `About.tsx` | `grep -rnE "(CodeFormer\|OpenAI)" apps/web/src/{pages,components,lib}` |
| Schema-banned property scan | `aggregateRating`, `review`, `reviewCount`, `userCount`, `offers`, `price` are NOT emitted in any JSON-LD block on any route | `python3 /tmp/inspect_seo.py` |
| Owner placeholders preserved (no invented values) | Every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` rendered as literal placeholder in HTML; `tests/legal-text.test.tsx` enforces this union across all 5 legal/about/contact pages | Stage 08A-R3 evidence |
| Cross-Gate authority separation | Frozen `SEO/IA Gate` = `DONE_ACCEPTED`; frozen `PRD v7 Gate` = `DONE_ACCEPTED`; frozen `Stage 07 API/Data Contract` = `DONE_ACCEPTED` | `docs/gates/*.md` |

---

## 7. State-by-state user-task walkthrough (SEO/GEO/AEO perspective)

| User task | SEO/GEO/AEO surface | Result |
|---|---|---|
| Land on `/` and see the hero + FAQ + Key facts in scroll order | H1 above the fold; 11 H2s as answer blocks; 10 Q&A FAQ (visible body and JSON-LD share one source; Q2 has copy drift) | ✅ except `SEO-RISK-09B-02` (duplicate JSON-LD) + `SEO-RISK-09B-03` (Q2 schema+visible drift) |
| Click `/pricing` and see plan tiers + safe-hat + FAQ | H1 + frozen tier labels + frozen FAQ; canonical = `https://{final-domain}/pricing` | ✅ |
| Click `/privacy` / `/terms` / `/refund` and see the legal text + safe-hat | H1 + frozen safe-hat + frozen schema; canonical absolute | ✅ |
| Click `/contact` and reach the support form + deletion channel | H1 + frozen topics + `availableLanguage = ["en"]`; canonical absolute | ✅ |
| Click `/about` and see the brand entity definition + safe-hat | H1 + safe-hat + Organization/AboutPage/BreadcrumbList schema | ⚠ `SEO-RISK-09B-04` (meta description drift) |
| Click `/faq` and see the FAQ stub | H1 + same 10 Q&A as `/`; `noindex,follow`; not in sitemap | ✅ |
| Hit a forbidden route (`/face-restorer`, etc.) | `noindex,noarchive` 404 shell with canonical back to `/` | ✅ except `SEO-RISK-09B-06` (HTTP 200 instead of 404) |
| Hit a non-route path that happens to match an ops resource name (`/sitemap.xml`, `/robots.txt`, `/llms.txt`) | Dev preview returns the noindex 404 shell | ❌ `SEO-RISK-09B-01` (must serve the static files at 200) |
| Hit a `/{final-domain}` canonical via `<link rel="canonical">` and resolve | Placeholder `https://{final-domain}/<path>`; no current domain yet; placeholder preserved | ✅ (Owner-input blocker for production; not SEO mechanics) |
| Land on `/` via an OG image fetch | `og:image` not emitted; `Organization.logo` references `/og/brand.png` which doesn't exist | ❌ `SEO-RISK-09B-05` (asset set + meta tags not present) |

---

## 8. Downstream handoff

- For 苏笔 (Copy): the two copy drifts `SEO-RISK-09B-03` (FAQ Q2 answer — affects both visible body and JSON-LD, single source) and `SEO-RISK-09B-04` (`/about` meta description) are binding copy repairs. Replace the `evidence-grade` substitutions with the freeze's canonical `forensic` wording in `apps/web/src/lib/page-meta.ts` lines 77 and 388.
- For 苏设计 (Visual Source): create the OG/Twitter asset set in `apps/web/public/og/` (`brand.png`, `home.png`, `pricing.png`, `privacy.png`, `terms.png`, `refund.png`, `contact.png`, `about.png`, `faq.png`) at 1200×630 webp/avif, real owned images, never third-party brand images. This unblocks `SEO-RISK-09B-05`.
- For 前端 (Frontend): the six implementation-side defects are in `apps/web/scripts/preview.mjs` (P0 + P2), `apps/web/src/entry-server.tsx` (P1), `apps/web/src/components/Layout.tsx` (P1), and `apps/web/src/lib/page-meta.ts` (P1). One iteration. The smoke must be re-run after the repairs.
- For 苏运维 (Ops): `SEO-RISK-09B-06` (HTTP 404 instead of 200 for forbidden routes) is a single-line change to `scripts/preview.mjs`; P2 today.
- For 苏盾 (Compliance): no overlap with this recheck. The 09C Compliance recheck verdict is `COMPLIANCE_NEEDS_REPAIR`; the P0 list there is the legal-page text fidelity + S-06 license chain.
- For 苏策 (PM): no overlap with this recheck. The 09A PM recheck verdict is `PM_GO_PRIVATE`; the implementation is fit for the private/local-only scope that 08A and 08B were authorized to ship.
- For QA (Stage 10): the Stage 10 reviewer should re-run `apps/web/banned_claim_scan.py`, `scripts/04b_r3_negative_tests.py`, `scripts/05_copy_validator.py`, `python3 docs/api/scripts/validate_contract.py`, `python3 scripts/smoke_routes.py` after any Frontend / 苏笔 / 苏账 / 苏设计 change to confirm the regression is clean. After the six `SEO-RISK-09B-01/02/03/04/05/06` repairs land, add: (a) `/sitemap.xml`, `/robots.txt`, `/llms.txt` return HTTP 200 with correct MIME; (b) `jsonLdCount=1` on all 16 smoke cases; (c) FAQ Q2 visible body AND schema answer = `not a forensic image.` verbatim; (d) `/about` meta description = `Best-effort restoration, not forensic, ID, or legal.` verbatim; (e) `og:image`, `og:image:alt`, `twitter:image` present on every indexable page and pointing to real owned assets under `apps/web/public/og/`; (f) forbidden routes return HTTP 404 in the preview server.
- For 大内总管 (Coordinator): the verdict is `SEO_NEEDS_REPAIR`. The repair scope is the six P0/P1/P2 items in §3.1 / §3.2 / §3.3. No public release, no production deploy, no DNS, no payment activation, no fal call, no real-user photo, no index submission, no public-facing message is authorized by this recheck. The Owner-input items in §3.4 stay with the Owner + 苏笔 + 苏账 + 苏盾 + counsel track.

---

## 9. Self-checks against the task instruction

- [x] Did not edit implementation, did not create child tasks, did not call fal, did not deploy, did not expose secrets, did not activate payment, did not use real photos, did not perform public actions.
- [x] Did not require or perform GSC / Bing / IndexNow submission, production HTTPS, or domain binding.
- [x] Did not invent SEO facts. Every binding number, period, region, provider, and product decision is recorded as `pending-Owner` or `PROPOSED` and the implementation correctly preserves the placeholders.
- [x] Explicitly listed which checks cannot pass until `{Brand}` and `{final-domain}` are Owner-frozen (see §3.4 / §5).
- [x] Explicitly listed which checks cannot pass until the `noindex → index` atomic switch is authorized (see §5).
- [x] Classified findings as P0 / P1 / P2 (see §3.1 / §3.2 / §3.3).
- [x] Output exactly one verdict: `SEO_NEEDS_REPAIR`. The two other terminal values (`SEO_GO_PRIVATE`, `SEO_BLOCKED_OWNER_INPUTS`) are not appropriate: the six implementation-side defects in §3.1 / §3.2 / §3.3 are repairable in a single iteration, so `SEO_GO_PRIVATE` does not apply; the binding SEO mechanics (canonical, robots, JSON-LD types, FAQ parity of question text, H1=1, internal-link allowlist, banned-schema clean, forbidden-route noindex shell, sitemap exclusion of `/faq` and ops) are working, so `SEO_BLOCKED_OWNER_INPUTS` does not apply — the open Owner-input items in §3.4 are recorded for visibility but do not block SEO mechanics.

---

## 10. Status and gate posture

- This document is the 苏引 second-party SEO/GEO/AEO recheck for Stage 09B. It is an SEO implementation recheck, not a Release `SEO_GO`.
- The frozen `SEO/IA Gate` is `DONE_ACCEPTED` (per `docs/gates/seo-ia-gate-accepted.md`, accepted 2026-08-16 by 大内总管 / `default`; latest accepted authority is the artifact set after the surgical rollback task `t_1d30fbfe`).
- The frozen `PRD v7 Gate` is `DONE_ACCEPTED` (per `docs/gates/prd-product-gate-accepted.md`).
- The frozen `Stage 07 API/Data Contract` is `DONE_ACCEPTED` (per `docs/gates/stage-07-api-data-contract-gate-accepted.md`).
- Stage 08A is `DONE_ACCEPTED` (per `docs/implementation/frontend/stage-08a-r3-evidence.md` and parent `t_3881202d`).
- Stage 08B is `local/private backend accepted` (per `docs/implementation/backend/stage-08b-evidence.md` and parent `t_ba73a312`).
- The Owner override is `ACTIVE_OWNER_OVERRIDE` (per `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`) and is unchanged by this recheck. The override scope remains internal authoring pipeline (PRD / Copy / Stitch) only; it does not authorize 07 API / Data Contract, 08 frontend / backend implementation, 09 Triple Gate review, 10 private QA, BA1 paid benchmark, public release, paid tier, paid API, real-user photos, deploy / DNS / index / payment activation, public landing / marketing / analytics / SDK / embed, `Share-for-support`, or any public surface.
- The S-Lab→fal hosted authorization chain is **NOT** closed by this recheck (see 09C `C-RISK-09C-04`). SEO has no scope to repair; this is Owner + counsel.
- No `kanban_complete` claiming acceptance of upstream work is issued by this recheck; the verdict is `SEO_NEEDS_REPAIR` and the recheck itself ends `[DONE]`.

---

**[DONE — Stage 09B SEO/GEO/AEO implementation recheck verdict: `SEO_NEEDS_REPAIR`]**