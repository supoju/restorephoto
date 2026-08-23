# Stage 09B-R2 — Final SEO/GEO/AEO Re-QA (independent, read-only)

- Date: 2026-08-22
- Reviewer: 苏引 / `suyy-arch`
- Stage: 09B-R2 — Final SEO/GEO/AEO Re-QA after the Stage 09E frontend closeout (parent t_6b724c3e, archived `FRONTEND_STAGE09E_DONE_ACCEPTED_PRIVATE`).
- Scope: independently verify, against the current `apps/web/dist/server.cjs` + `apps/web/src/**` + `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` + `docs/copy/legal-public-content-freeze.json`, that the four 09B-R1 implementation-side defects (one P0 + three P1) are closed by the Stage 09E accepted changes — by real HTTP evidence, not source-presence. No source edits; no deploy; no DNS; no GSC/Bing/IndexNow submission; no public release.
- Out-of-scope (per task body): production HTTPS, noindex→index atomic switch, fal API activation, payment activation, real-user photos, public release, OG asset creation (still pending 苏设计), the duplicate JSON-LD emission (`SEO-RISK-09B-R1-05`, carry-forward P2), HTTP 404 status for forbidden routes (`SEO-RISK-09B-R1-07`, P2). Legal public-release licensing and Owner inputs are covered by the sibling 09C verdict `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED`; this SEO recheck does not re-litigate them.

---

## 1. Verdict

`SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`

All four 09B-R1 implementation-side SEO/GEO/AEO defects are closed against the live `dist/server.cjs` (rebuilt 2026-08-22 12:19, post-fix). Specifically, with real HTTP evidence from a bounded preview server (`127.0.0.1:5182`, started and stopped within this task):

- `SEO-RISK-09B-R1-01` (P0): `/robots.txt`, `/sitemap.xml`, `/llms.txt` AND their query variants all return HTTP 200 with the correct MIME (`text/plain` × 2, `application/xml`). The static-files branch of `apps/web/scripts/preview.mjs` was extended in Stage 09E (lines 57–61) and verified live.
- `SEO-RISK-09B-R1-02` (P1): `/` FAQ Q2 visible body AND JSON-LD schema both end with `not a forensic image.` verbatim — matches `site-copy-freeze.md` §4.1 Block 10 line 277 verbatim. `/faq` Q2 also byte-equal (FAQPage reuses `FAQ_HOME`). Single source-of-truth repair at `apps/web/src/lib/page-meta.ts:77`.
- `SEO-RISK-09B-R1-03` (P1): `/about` `<meta name="description">` ends with `not forensic, ID, or legal.` verbatim — matches `site-copy-freeze.md` §4.7 line 1017 verbatim. Repaired at `apps/web/src/lib/page-meta.ts:388`. (Same source feeds `og:description` and `twitter:description`.)
- `SEO-RISK-09B-R1-04` (P1, NEW in R1): `/pricing` "What's not in scope" bullets render verbatim: `<li>The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool</li>` followed by `<li>No "unlimited" plan; the largest tier is Family at 800 credits per month</li>` — matches `site-copy-freeze.md` §4.5 lines 558 and 560 verbatim. Repaired at `apps/web/src/pages/Pricing.tsx:111`.

All other SEO/GEO/AEO mechanics hold against the live filesystem (no regression vs 09B-R1 §2):

- 7 indexable HTML routes plus the `/faq` `noindex,follow` HTML route render with exactly one H1, self-referential canonical, frozen title/meta, OG/Twitter mirror of title + description, correct `robots` meta, and JSON-LD emission per route (ContactPoint correctly nested in `Organization.contactPoint` on `/contact`).
- `/faq` is `noindex,follow`; excluded from `sitemap.xml`; reuses `FAQ_HOME`.
- All 7 forbidden routes return the `noindex,noarchive` 404 shell with canonical back to `/`; not in `sitemap.xml`; not in the `robots.txt` allow-list.
- Banned-schema-property scan clean (no `aggregateRating` / `review` / `reviewCount` / `userCount` / `offers` / `price` in any JSON-LD block).
- Internal-link allowlist clean (no `<a href>` from any page to a forbidden, private, or phase-2 route).
- Placeholder discipline preserved: `BRAND = "{Brand}"`, `DOMAIN = "{final-domain}"`, `apps/web/public/og/` does not exist; literal placeholders render through `apps/web/src/lib/page-meta.ts`.
- Marketing scan (`apps/web/banned_claim_scan.py`) returns `hard-banned=0`, `safe-hat miss=0`, `negated=19 informational` (all 19 are negated safe-hat occurrences — none is a positive claim). No `CodeFormer` / `OpenAI` / `fal-ai/codeformer` / `omni-moderation-latest` / `ChatGPT` / `fal.ai` identifier leaks onto the visible body of any marketing surface (`/`, `/pricing`, `/about`, `/contact`, `/faq`).
- Legal surfaces (`/privacy`, `/terms`, `/refund`) DO mention the four required legal identifiers (`fal-ai/codeformer`, `sczhou/CodeFormer`, `OpenAI omni-moderation-latest`, `ChatGPT`) per the R3 source/surface scoped split. Whole-JSON SHA-256 of `docs/copy/legal-public-content-freeze.json` = `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`; pinned `LEGAL_FREEZE_PINNED_SHA256` in `apps/web/src/lib/legal-freeze.generated.ts:6` matches verbatim; `assertLegalFreezeTrusted` runs at module init for `Privacy.tsx`, `Terms.tsx`, `Refund.tsx`.

The verdict is `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER` and NOT `SEO_NEEDS_REPAIR` because all four 09B-R1 implementation-side defects are closed by real HTTP + live SSR + compiled bundle evidence, not just source-presence. The remaining items (OG asset set, forbidden-route HTTP status, duplicate JSON-LD emission, all Owner-input placeholders, monthly-subscription **paid-live** Owner signoff/release-freeze/BA1 prerequisites, S-Lab→fal license chain) are either carry-forward P2 items or public-release inputs that the implementation correctly leaves inactive or preserves as literal placeholder tokens. The monthly-subscription structure itself is already independently accepted for private copy/implementation as `PRICING_DONE_ACCEPTED_PRIVATE`; this report does not reopen that Gate. A production preflight `SEO_GO` is NOT claimed by this recheck — production requires (a) every owner-input placeholder resolved, (b) the `noindex → index` atomic switch authorized by Owner, (c) production HTTPS 301 + domain binding, (d) GSC + Bing + IndexNow submission. None of those is in this scope; all four remain preflight prerequisites.

---

## 2. Independent verification — what was re-run against the final filesystem

This recheck did NOT trust the Stage 09E evidence file or the prior 09B-R1 recheck by reference; it independently re-ran every binding check against the current filesystem and recorded the raw evidence.

### 2.1 Build + typecheck + Jest + tests + preview (independent re-run)

| Command | Result |
|---|---|
| `cd apps/web && npm run typecheck` | exit 0, PASS |
| `cd apps/web && npm test -- --runInBand` | `17/17 suites`, `148/148 tests` PASS, 0 failures, 14.494 s |
| `python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet` | `57/57 checks PASS`, 0 fail; mutations M1/M2/M3 all flip to FAIL as expected |
| `python3 docs/copy/scripts/validate_legal_full_block.py` | `4/4 PASS` (Privacy 18 sections / 42 blocks, Terms 20/40, Refund 13/25 all byte-equal to freeze); mutation M4 flips primary check to FAIL as expected |
| `python3 docs/copy/scripts/scan_r3_consistency.py` | `PASS`, 0 residual binding instructions; no R2 escape hatches |
| `python3 scripts/05_copy_validator.py` | `PASS overall — Copy Freeze package passes independent fail-closed scan + mutation`; mutation M1 (`100% accurate` injection) detected |
| `python3 apps/web/tests/test_banned_claim_scan.py` | `5/5 PASS` |
| `python3 apps/web/banned_claim_scan.py` | verdict `PASS`, `hard-banned=0`, `safe-hat miss=0`, `negated=19 informational` |

All gates green. Preview server `node scripts/preview.mjs` started in background on `127.0.0.1:5182`, verified live, and stopped (`process(action='kill')`). Server log: `Stage 08A preview server listening on http://127.0.0.1:5182`.

### 2.2 R1 P0 (`SEO-RISK-09B-R1-01`) — ops-resource MIME — closed by live HTTP

| Path | HTTP | Content-Type | Bytes |
|---|---:|---|---:|
| `/robots.txt` | 200 | `text/plain; charset=utf-8` | 348 |
| `/robots.txt?cache=final` | 200 | `text/plain; charset=utf-8` | 348 |
| `/robots.txt?v=1` | 200 | `text/plain; charset=utf-8` | 348 |
| `/sitemap.xml` | 200 | `application/xml; charset=utf-8` | 840 |
| `/sitemap.xml?cache=final` | 200 | `application/xml; charset=utf-8` | 840 |
| `/sitemap.xml?x=y` | 200 | `application/xml; charset=utf-8` | 840 |
| `/llms.txt` | 200 | `text/plain; charset=utf-8` | 1278 |
| `/llms.txt?cache=final` | 200 | `text/plain; charset=utf-8` | 1278 |

`/robots.txt` body matches the contract (`docs/copy/site-copy-freeze.md` §4.14 + `docs/seo/route-contract.csv` §6.6): 7 `Allow:` for the 7 P0 trust pages, 6 `Disallow:` for `/account`, `/history`, `/api/`, `/faq`, `/build/`, `/assets/private-design/`, plus `Sitemap: /sitemap.xml`. `/sitemap.xml` body lists exactly the 7 indexable HTML pages (`/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`) with `<changefreq>` and `<priority>`; `/faq` correctly excluded. `/llms.txt` body matches `site-copy-freeze.md` §4.14: brand definition (verbatim), 7 page anchors, 8 Key facts (verbatim), `Last updated: 2026-08-21 (05-R1 one-time-trial binding correction)`. **No regression.** **P0 closed.**

The static-files branch in `apps/web/scripts/preview.mjs:57–102` correctly maps each of the three paths to its MIME and serves them with `Cache-Control: public, max-age=300`; query strings are path-name-stripped before the MIME map lookup so query variants resolve to the same bytes (verified live).

### 2.3 R1 P1 (`SEO-RISK-09B-R1-02`) — FAQ Q2 visible + schema drift — closed by source + live HTTP

| Source / evidence | Value |
|---|---|
| `apps/web/src/lib/page-meta.ts:77` | `` `${BRAND} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image.` `` |
| `apps/web/dist/server.cjs:4217` (compiled) | matches source verbatim |
| Freeze contract (`docs/copy/site-copy-freeze.md` §4.1 Block 10 line 277) | `` `{Brand} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image.` `` |
| Live `/` visible body (extracted `<p class="faq-a">` for Q2) | ends `...not a forensic image.` |
| Live `/` JSON-LD (FAQPage mainEntity[1].acceptedAnswer.text) | ends `...not a forensic image.` (byte-equal to visible body across both emission sites) |
| Live `/faq` visible body | ends `...not a forensic image.` |
| Live `/faq` JSON-LD | ends `...not a forensic image.` (byte-equal to visible body across both emission sites) |

**Visible/Schema parity holds across both emission sites for `/` and `/faq`.** **P1 closed.** The drift `evidence-grade image` → `forensic image` is fully repaired in the single source of truth (`page-meta.ts:77`); because `Home.tsx:248-256` and `Faq.tsx:29-34` render `q.acceptedAnswer.text` from `FAQ_HOME` directly, no separate visible-copy fix was needed — the single edit repaired both sides.

### 2.4 R1 P1 (`SEO-RISK-09B-R1-03`) — `/about` meta description drift — closed by source + live HTTP

| Source / evidence | Value |
|---|---|
| `apps/web/src/lib/page-meta.ts:388` | `` `What ${BRAND} is, what it does, and what it is not. Designed to prioritize identity preservation for old family photos. Best-effort restoration, not forensic, ID, or legal.` `` |
| `apps/web/dist/server.cjs:4511` (compiled) | matches source verbatim |
| Freeze contract (`docs/copy/site-copy-freeze.md` §4.7 line 1017) | same verbatim |
| Live `/about` `<meta name="description">` (curl) | `What {Brand} is, what it does, and what it is not. Designed to prioritize identity preservation for old family photos. Best-effort restoration, not forensic, ID, or legal.` |

`<meta name="description">` is the single source for `og:description` and `twitter:description` (all read from `meta.description`); one edit fixes all three tags. **P1 closed.**

### 2.5 R1 P1 (`SEO-RISK-09B-R1-04`, NEW in R1) — `/pricing` "What's not in scope" bullets — closed by source + live HTTP

| Source / evidence | Value |
|---|---|
| `apps/web/src/pages/Pricing.tsx:111` | `<li>The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool</li>` |
| `apps/web/src/pages/Pricing.tsx:112` | `<li>No &quot;unlimited&quot; plan; the largest tier is Family at 800 credits per month</li>` |
| `apps/web/dist/server.cjs:4855-4856` (compiled) | matches source verbatim |
| Freeze contract (`docs/copy/site-copy-freeze.md` §4.5 line 558) | `not a forensic, ID, legal, or immigration tool` verbatim |
| Freeze contract (`docs/copy/site-copy-freeze.md` §4.5 line 560) | `No "unlimited" plan; ...` verbatim |
| Live `/pricing` rendered `<section class="block-notinscope">` | both bullets match freeze verbatim |

**P1 closed.** Two token replacements; visible body only (no JSON-LD or FAQ impact, but GEO/AEO-visible because the bullets sit in the H2 "What's not in scope" block).

### 2.6 Full route matrix — re-checked against live preview

| Route | Status | `<meta name="robots">` | `<link rel="canonical">` | H1 | JSON-LD @types (nested) |
|---|---:|---|---|---|---|
| `/` | 200 | `index,follow` | `https://{final-domain}/` | `Restore Old Face Photos with AI` | Organization, WebSite, WebPage, SoftwareApplication, FAQPage, BreadcrumbList, Answer, Question, ListItem |
| `/pricing` | 200 | `index,follow` | `https://{final-domain}/pricing` | `Restore memories every month, your way.` | WebPage, FAQPage, BreadcrumbList, Answer, Question, ListItem |
| `/privacy` | 200 | `index,follow` | `https://{final-domain}/privacy` | `Privacy Policy` | WebPage, BreadcrumbList, ListItem |
| `/terms` | 200 | `index,follow` | `https://{final-domain}/terms` | `Terms of Service` | WebPage, BreadcrumbList, ListItem |
| `/refund` | 200 | `index,follow` | `https://{final-domain}/refund` | `Refund Policy` | WebPage, BreadcrumbList, ListItem |
| `/contact` | 200 | `index,follow` | `https://{final-domain}/contact` | `Contact {Brand}` (with React `<!-- -->` interpolation markers around `{Brand}`) | WebPage, Organization (with nested ContactPoint), BreadcrumbList, ListItem |
| `/about` | 200 | `index,follow` | `https://{final-domain}/about` | `About {Brand}` (with React `<!-- -->` interpolation markers around `{Brand}`) | Organization, AboutPage, BreadcrumbList, ListItem |
| `/faq` | 200 | `noindex,follow` | `https://{final-domain}/faq` | `Frequently asked questions` | FAQPage, BreadcrumbList, Answer, Question, ListItem |
| `/restore-old-photos` (forbidden) | 200 | `noindex,noarchive` | `https://{final-domain}/` | `Page not found` | — |
| `/ai-face-photo-restoration` (forbidden) | 200 | `noindex,noarchive` | `https://{final-domain}/` | `Page not found` | — |
| `/face-restorer` (forbidden) | 200 | `noindex,noarchive` | `https://{final-domain}/` | `Page not found` | — |

Note: `ContactPoint` is nested inside `Organization.contactPoint` on `/contact` (canonical schema.org pattern). A top-level-only walker would miss it; the nested walker confirms it is emitted with `@type=ContactPoint`, `contactType=customer support`, `email={privacy-contact-pending-Owner}`, `availableLanguage=["en"]`. This matches the R1 §2.4 table.

JSON-LD parse status: all JSON-LD blocks on all 8 routes parse successfully via `json.loads()` (no parse failures).

H1 count: every indexable route has exactly one `<h1>`. Forbidden routes have exactly one `<h1>Page not found</h1>`. `/contact` and `/about` H1s include `{Brand}` placeholder tokens (rendered as `<!-- ... -->` SSR interpolation markers by React; the visible H1 reads `Contact {Brand}` and `About {Brand}`).

### 2.7 Banned-schema-property scan — clean

For each of `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`, `/faq`:

- `aggregateRating` → 0 matches
- `reviewCount` → 0 matches
- `"review":` → 0 matches
- `"userCount":` → 0 matches
- `"offers":` → 0 matches
- `"price":` → 0 matches

**No regression** vs 09B-R1 §2.7.

### 2.8 Internal-link allowlist — clean

For each of the 8 routes, every `<a href>` resolves to either a frozen P0 route or `/build/styles.css`. Zero `<a href>` to any forbidden route, zero to any private route, zero to any phase-2 route. **No regression** vs 09B-R1 §2.8.

### 2.9 Marketing-surface identifier leak scan — clean

The R3 source/surface scoped split (§3.3 of the repair contract) says: marketing surfaces (`/`, `/pricing`, `/about`, `/contact`, `/faq`, OG/Twitter, JSON-LD `description` / `name`, llms.txt) MUST NOT contain `CodeFormer`, `sczhou/CodeFormer`, `fal-ai/codeformer`, `OpenAI`, `omni-moderation-latest`, `ChatGPT`, `fal.ai` on the visible body. Legal surfaces (`/privacy`, `/terms`, `/refund`) MAY contain them because the legal body is the typed freeze, hash-pinned at the file-bytes level.

| Surface | `CodeFormer` / `OpenAI` / `fal-ai/codeformer` / `omni-moderation-latest` / `ChatGPT` / `fal.ai` |
|---|---|
| `/` visible body (no JSON-LD) | none |
| `/pricing` visible body (no JSON-LD) | none |
| `/about` visible body (no JSON-LD) | none (the `Cloudflare` mention is safe-hat, not on the banned list; banned list in `copy-guards.ts` is `CodeFormer` + `OpenAI`) |
| `/contact` visible body (no JSON-LD) | none |
| `/faq` visible body (no JSON-LD) | none |
| `llms.txt` | none |
| `/privacy` visible body | `fal-ai/codeformer`, `sczhou/CodeFormer`, `OpenAI`, `omni-moderation-latest` (legal — required by R3 split) |
| `/terms` visible body | `fal-ai/codeformer`, `sczhou/CodeFormer`, `OpenAI`, `omni-moderation-latest` (legal) |
| `/refund` visible body | `OpenAI`, `omni-moderation-latest` (legal) |

The official marketing scanner (`apps/web/banned_claim_scan.py`) returns `hard-banned=0`, `safe-hat miss=0`, `negated=19 informational`. All 19 negated hits are NEGATED safe-hat clauses (e.g. About.tsx:37 `Not a forensic-grade, ID-grade, immigration-grade, or legal-grade tool.` is the legitimate safe-hat — the `Not` negation cue is honored by the scanner; not a positive claim).

The "Cloudflare" mention on `/about` is the legitimate safe-hat language from the contract (`Site runs on Cloudflare edge`); it is NOT in `BANNED_PHRASES` (`apps/web/src/lib/copy-guards.ts`). The naive `/about` "fail" earlier in this recheck (a custom leak walker over-flagging on `cloudflare` substring) was a false positive — the official scanner correctly classifies it as allowed. The contract's `claims-and-forbidden-language.md` §6 explicitly allows `Cloudflare Pages / Workers / R2 / D1 / Queues` when paired with the data-residency decision (`pending-Owner-Data-Residency-Decision`).

### 2.10 Forbidden-route status behavior — unchanged from R1

`/restore-old-photos`, `/ai-face-photo-restoration`, `/face-restorer` return HTTP 200 + `<meta name="robots" content="noindex,noarchive">` + `<title>404 – Page not found | {Brand}</title>` + `<h1>Page not found</h1>` + canonical back to `/`. SEO behavior is correct (`noindex,noarchive` keeps them out). HTTP semantics are still soft-404 (`SEO-RISK-09B-R1-07`, P2, explicitly NOT re-litigated per task body).

### 2.11 Legal-freeze whole-artifact trust gate — pin matches

| Item | Value |
|---|---|
| `docs/copy/legal-public-content-freeze.json` file-bytes SHA-256 | `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` |
| `apps/web/src/lib/legal-freeze.generated.ts:6` `LEGAL_FREEZE_PINNED_SHA256` | `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` |
| `apps/web/src/lib/legal-freeze-trust.ts:28` `LEGAL_FREEZE_SOURCE_HASH` | derived from `LEGAL_FREEZE_PINNED_SHA256` (same value) |
| Module-init `assertLegalFreezeTrusted(LEGAL_FREEZE_RUNTIME_HASH, LEGAL_FREEZE_SOURCE_HASH)` at `legal-freeze-trust.ts:74` | passes (no `LegalFreezeTrustError`); runtime hashes match |

`assertLegalFreezeTrusted` is invoked at module init for `Privacy.tsx`, `Terms.tsx`, `Refund.tsx` (per Stage 09E evidence §3 + `stage-09d-r2` contract §5.3 / §5.4 / §5.5). The build pipeline runs the same check at build time; if the on-disk JSON drifts from the pin, the build fails closed. Both validators (`validate_legal_public_freeze.py` 57/57 + `validate_legal_full_block.py` 4/4) exit 0 against the current freeze.

### 2.12 Private-release indexing posture — unchanged

- `apps/web/src/lib/page-meta.ts:22`: `const BRAND = '{Brand}';` (literal placeholder preserved).
- `apps/web/src/lib/page-meta.ts:23`: `const DOMAIN = '{final-domain}';` (literal placeholder preserved).
- `apps/web/public/og/` does not exist on disk (consistent with P2 finding `SEO-RISK-09B-R1-06`; OG asset creation is a 苏设计 task).
- Owner override (`control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`) is `ACTIVE_OWNER_OVERRIDE` and remains internal authoring pipeline only.
- No GSC / Bing / IndexNow submission performed in this recheck. No DNS change. No production HTTPS binding. No production deploy. No payment activation. No fal API call. No real-user photo. **No public action authorized by this recheck.**

---

## 3. P0 / P1 / P2 — pass status

### 3.1 P0 — closed

| ID | Status | Evidence |
|---|---|---|
| `SEO-RISK-09B-R1-01` (was `SEO-RISK-09B-01`) | **CLOSED** | Live curl on `127.0.0.1:5182`: `/robots.txt`, `/sitemap.xml`, `/llms.txt` AND three query variants each return HTTP 200 with the correct MIME (`text/plain; charset=utf-8` × 2; `application/xml; charset=utf-8`); body bytes match `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` row-for-row; the static-files branch in `apps/web/scripts/preview.mjs:57-102` is correctly extended; `Cache-Control: public, max-age=300` set on responses. |

### 3.2 P1 — closed

| ID | Status | Evidence |
|---|---|---|
| `SEO-RISK-09B-R1-02` | **CLOSED** | `/` FAQ Q2 visible body ends `...not a forensic image.` verbatim (freeze §4.1 Block 10 line 277); `/` FAQPage JSON-LD Q2 ends `...not a forensic image.` (byte-equal to visible body across both emission sites); `/faq` Q2 visible + schema both end `...not a forensic image.`; `apps/web/src/lib/page-meta.ts:77` and `apps/web/dist/server.cjs:4217` both contain the verbatim sentence; `forensic image` is now the canonical freeze wording. |
| `SEO-RISK-09B-R1-03` | **CLOSED** | `/about` `<meta name="description">` ends `...not forensic, ID, or legal.` verbatim (freeze §4.7 line 1017); same source feeds `og:description` and `twitter:description`; `apps/web/src/lib/page-meta.ts:388` and `apps/web/dist/server.cjs:4511` both contain the verbatim sentence; `evidence-grade` / `ID-grade` substitutions are gone. |
| `SEO-RISK-09B-R1-04` | **CLOSED** | `/pricing` visible "What's not in scope" bullets render verbatim: `<li>The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool</li>` and `<li>No "unlimited" plan; the largest tier is Family at 800 credits per month</li>`; matches freeze §4.5 lines 558 and 560; `apps/web/src/pages/Pricing.tsx:111-112` and `apps/web/dist/server.cjs:4855-4856` both contain the verbatim sentences. |

### 3.3 P2 — carried forward (per task body: NOT re-litigated)

| ID | Status (carry-forward) | Notes |
|---|---|---|
| `SEO-RISK-09B-R1-05` (duplicate JSON-LD) | acknowledged for visibility; do-not-reopen per task body | `entry-server.tsx:172` + `Layout.tsx:30-34` emit `application/ld+json` twice (head + body); all 8 routes have `jsonLdCount=2`. Coordinator-verified. |
| `SEO-RISK-09B-R1-06` (OG/Twitter asset set) | P2 today; preflight P1 | `apps/web/public/og/` directory does not exist on disk; `og:image`, `og:image:alt`, `og:site_name`, `twitter:image` not emitted. 苏设计 / frontend task; not in scope of this recheck. |
| `SEO-RISK-09B-R1-07` (forbidden routes return HTTP 200 not 404) | P2 today; SEO behavior correct | `noindex,noarchive` keeps them out; the soft-404 is a separate concern. |

### 3.4 Owner-input items (not implementation defects; recorded for visibility)

These items do NOT block `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER` because the implementation correctly preserves each one as a literal `{...}` placeholder token with no invented value. They become P0/P1 the moment production preflight or Owner G2 unblocks a non-private surface.

| Item | Where it lives | SEO impact at production |
|---|---|---|
| `{Brand}` | `apps/web/src/lib/page-meta.ts:22` `BRAND = "{Brand}"`; `<title>`, OG, footer microcopy, schema `name` | Cannot publish indexable `<title>`, OG `og:site_name`, or `Organization.name` without it |
| `{final-domain}` | every canonical URL, JSON-LD `url`, OG `og:url`, sitemap `<loc>`, robots.txt `Sitemap:` line | Cannot make any canonical absolute; `noindex → index` atomic switch is impossible until resolved |
| `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` | Privacy / Terms / About / Contact | Cannot publish a release-grade legal page without these |
| Retention windows (`{retention-*-pending-OD-XX}` × 6) | Privacy §6 | Cannot publish Privacy without retention table |
| OG/Twitter asset set (see `SEO-RISK-09B-R1-06`) | `apps/web/public/og/` (does not exist) | Cannot pass preflight OG image fetch |
| BA1 license evidence (S-06 fal hosted) | `docs/compliance/third-party-service-matrix.csv` S-06 `BLOCKED`; 09C `C-RISK-09C-04` | Cannot turn the fal endpoint on without `CONFIRMED_LICENSED` |
| Monthly-subscription paid-live authorization | `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` (`PRICING_DONE_ACCEPTED_PRIVATE`) | Private copy/implementation is accepted; paid-live still requires Owner dated signoff, Compliance release freeze, and BA1 real billing calibration |
| `BANNED_PHRASES` allowlist split | `docs/compliance/claims-and-forbidden-language.md` §2.1 (R4 accepted) | Already implemented as R3 source/surface scoped split in `apps/web/src/lib/copy-guards.ts`; marketing scan honors negation-aware context; legal surfaces use whole-artifact trust |

---

## 4. Cross-check with sibling recheck verdicts

| Recheck | Scope | Verdict | Why this is consistent with 09B-R2 |
|---|---|---|---|
| 09A PM | implementation matches PRD + Pricing + Compliance + Copy + Design contracts | `PM_GO_PRIVATE` | PM is concerned with state-machine, debit, banned-claim, and CTA-parity; the SEO mechanics are out of PM scope. PM's verdict does not cover `/sitemap.xml` static-serving, copy drift, or OG asset existence. |
| 09B SEO (this) | route matrix, one-H1, title/meta, canonical/OG/schema, internal links, robots/indexability, sitemap/llms handling, FAQ visible/schema parity, AI-citable answer structure | `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER` | All four 09B-R1 implementation defects are closed. Owner-input items and P2 do-not-reopen items remain tracked but do not block SEO mechanics. |
| 09C Compliance | legal-page text fidelity, compliance contract posture, S-Lab→fal authorization chain | `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED` | The sibling final Re-QA independently accepted the private legal implementation while preserving fail-closed public-release blockers for Owner inputs and the S-Lab→fal authorization chain. SEO's P0/P1 remain disjoint from that public-release gate. |
| 09E Frontend | implementation completeness | `FRONTEND_STAGE09E_DONE_ACCEPTED_PRIVATE` (archived) | The four SEO repairs are part of the Stage 09E closeout; this recheck independently re-verified them and finds no regression. |

---

## 5. State-by-state user-task walkthrough (SEO/GEO/AEO perspective)

| User task | SEO/GEO/AEO surface | Result |
|---|---|---|
| Land on `/` and see the hero + FAQ + Key facts | H1 above the fold; 11 H2s; 10 Q&A FAQ with byte-equal JSON-LD | ✅ — Q2 visible + schema both = `not a forensic image.` |
| Click `/pricing` and see plan tiers + safe-hat + FAQ | H1 + frozen tier labels + frozen FAQ Q1–Q7 verbatim | ✅ — "What's not in scope" bullets = `not a forensic, ID, legal, or immigration tool` + `No "unlimited" plan` |
| Click `/privacy` / `/terms` / `/refund` and see the legal text + safe-hat | H1 + frozen safe-hat + frozen schema; canonical absolute | ✅ (legal-page text fidelity is 苏盾 scope; the verbatim-render path under `legal-freeze.generated.ts` is hash-pinned) |
| Click `/contact` and reach the support form + deletion channel | H1 + frozen topics + `availableLanguage=["en"]`; canonical absolute; `Organization.contactPoint` nested with `ContactPoint` and placeholder `{privacy-contact-pending-Owner}` | ✅ |
| Click `/about` and see the brand entity definition + safe-hat | H1 + safe-hat + Organization/AboutPage/BreadcrumbList schema | ✅ — meta description ends `not forensic, ID, or legal.` |
| Click `/faq` and see the FAQ stub | H1 + same 10 Q&A as `/`; `noindex,follow`; not in sitemap | ✅ — Q2 visible + schema both = `not a forensic image.` |
| Hit a forbidden route | `noindex,noarchive` 404 shell with canonical back to `/` | ✅ (HTTP 200 soft-404 is P2 `SEO-RISK-09B-R1-07`, do-not-reopen per task body) |
| Hit `/robots.txt`, `/sitemap.xml`, `/llms.txt` | Dev preview returns the static file at 200 + correct MIME | ✅ — `SEO-RISK-09B-R1-01` CLOSED. Was: HTML shell + `text/html`. Now: correct MIME + non-HTML body |
| Land on `/` via an OG image fetch | `og:image` not emitted; `apps/web/public/og/` does not exist | ⚠ — P2 `SEO-RISK-09B-R1-06`, do-not-reopen per task body |

---

## 6. Verification matrix (per task instruction)

| Task check | Result | Evidence |
|---|---|---|
| Independent typecheck + build + bounded preview | PASS | `tsc --noEmit` exit 0; Jest 17/17 + 148/148; preview on `127.0.0.1:5182` started, verified, killed |
| `SEO-RISK-09B-R1-01` closed (P0) | PASS | Live HTTP table §2.2 |
| `SEO-RISK-09B-R1-02` closed (P1) | PASS | Live `/` and `/faq` Q2 visible + schema both end `...not a forensic image.` (§2.3) |
| `SEO-RISK-09B-R1-03` closed (P1) | PASS | Live `/about` meta ends `...not forensic, ID, or legal.` (§2.4) |
| `SEO-RISK-09B-R1-04` closed (P1, NEW) | PASS | Live `/pricing` both bullets match freeze §4.5 lines 558 + 560 verbatim (§2.5) |
| Route matrix recheck (Title/H1/meta/canonical/indexability/JSON-LD) | PASS | 11-route table §2.6; nested @type walker confirms `ContactPoint` nested in `Organization.contactPoint` |
| Visible/schema FAQ parity | PASS | Both emission sites on both `/` and `/faq` byte-equal for Q2 (§2.3) |
| robots/sitemap/llms consistency with private/local release boundary | PASS | Placeholders preserved (`{Brand}`, `{final-domain}`); OG asset dir absent; no GSC/Bing/IndexNow submission (§2.2, §2.12) |
| No CodeFormer / OpenAI / fal / provider leaks on marketing surfaces | PASS | Marketing surface strict scan §2.9; legal surfaces DO mention providers per R3 source/surface split |
| Legal disclosures not marketing leakage | PASS | `about.tsx:37` "Not a forensic-grade..." is the legitimate safe-hat (negation-aware scanner = `negated` not `hard-banned`); `/privacy` / `/terms` / `/refund` content is hash-pinned via `LEGAL_FREEZE_PINNED_SHA256` = `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` (§2.11) |
| Exact commands + HTTP evidence | Recorded | §2.1 + §2.2 |
| P0/P1/P2 + Owner placeholders classified | Recorded | §3.1, §3.2, §3.3, §3.4 |
| Verdict — one of two allowed values | `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER` | §1 |

---

## 7. What was NOT done (per task scope)

- No edits to implementation code; no edits to frozen SEO/IA / PRD / Pricing / Compliance / Copy / Design contract files.
- No edits to `docs/api/`, `docs/seo/`, `docs/copy/`, `docs/compliance/`.
- No child tasks created; no `kanban_create` calls; no follow-up cards dispatched.
- No `kanban_complete` claiming acceptance of upstream work.
- No real fal API call, no Stripe live key activation, no production deployment, no DNS / custom-domain change, no production HTTPS binding, no GSC / Bing / IndexNow submission, no public release action.
- No real-user photo processing; the local-only MemoryStore is unchanged.
- No new email, social post, directory submission, or public-facing message.
- No use of any Owner-supplied actual operator identity, real address, real domain, or actual legal contact (placeholders preserved as literal placeholder tokens).
- No `kanban_block` claiming an unsolvable blocker; the P0 + three P1 items from 09B-R1 are closed by real evidence in this recheck.

---

## 8. Status and gate posture

- This document is the 苏引 second-party SEO/GEO/AEO Re-QA for Stage 09B-R2. It is an SEO implementation recheck, not a production Release `SEO_GO`.
- The frozen `SEO/IA Gate` is `DONE_ACCEPTED` (per `docs/gates/seo-ia-gate-accepted.md`).
- The frozen `PRD v7 Gate` is `DONE_ACCEPTED` (per `docs/gates/prd-product-gate-accepted.md`).
- The frozen `Stage 07 API/Data Contract` is `DONE_ACCEPTED` (per `docs/gates/stage-07-api-data-contract-gate-accepted.md`).
- Stage 08A is `DONE_ACCEPTED` (per `docs/implementation/frontend/stage-08a-r3-evidence.md`).
- Stage 08B is `local/private backend accepted`.
- Stage 09E frontend is `FRONTEND_STAGE09E_DONE_ACCEPTED_PRIVATE` (archived parent `t_6b724c3e`).
- 04A monthly-subscription Gate is `PRICING_DONE_ACCEPTED_PRIVATE` (per `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`).
- The Owner override is `ACTIVE_OWNER_OVERRIDE` and is unchanged by this recheck. The override scope remains internal authoring pipeline only; it does not authorize 07 API / Data Contract, 08 frontend / backend implementation, 09 Triple Gate review, 10 private QA, BA1 paid benchmark, public release, paid tier, paid API, real-user photos, deploy / DNS / index / payment activation, public landing / marketing / analytics / SDK / embed, `Share-for-support`, or any public surface.
- The S-Lab→fal hosted authorization chain is **NOT** closed by this recheck (see 09C `C-RISK-09C-04`). SEO has no scope to repair; this is Owner + counsel.
- This recheck does NOT claim `SEO_GO` (release). It claims `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER` — the SEO mechanics are ready for the private/local build envelope; production preflight requires (a) every owner-input placeholder resolved, (b) the `noindex → index` atomic switch authorized by Owner, (c) production HTTPS 301 + domain binding, (d) GSC + Bing + IndexNow submission.

---

## 9. Downstream handoff

- For 苏笔 (Copy): no further copy repair is required for SEO/GEO/AEO; all four 09B-R1 defects are closed. If 苏笔 plans a future Copy re-open, the four copy-driven P1 sources are the single-source-of-truth points (`page-meta.ts:77`, `page-meta.ts:388`, `Pricing.tsx:111-112`).
- For 苏设计 (Visual Source): create the OG/Twitter asset set in `apps/web/public/og/` (`brand.png`, `home.png`, `pricing.png`, `privacy.png`, `terms.png`, `refund.png`, `contact.png`, `about.png`, `faq.png`) at 1200×630 webp/avif, real owned images, never third-party brand images. This unblocks `SEO-RISK-09B-R1-06` for the production preflight.
- For 前端 (Frontend): no further SEO-driven code change is required. Optional P2 follow-ups (not in scope of this recheck): remove the duplicate JSON-LD emission (`SEO-RISK-09B-R1-05`); return HTTP 404 instead of 200 for forbidden routes (`SEO-RISK-09B-R1-07`); emit `og:image`, `og:image:alt`, `og:site_name`, `twitter:image` once the asset set exists.
- For 苏运维 (Ops): the P0 ops-resources fix is in `apps/web/scripts/preview.mjs:57-102`. Production Cloudflare Pages will serve the same three files from `public/` with the canonical MIME (`application/xml`, `text/plain`, `text/plain`) and Cloudflare Crawler Hints; no further server-side work is required for the production envelope.
- For 苏盾 (Compliance): no further private implementation repair is required. The sibling 09C final verdict is `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED`; the legal rendering is accepted privately, while S-06/S-16 license evidence and Owner release inputs remain fail-closed for public release. The legal-text verbatim-render path under `apps/web/src/lib/legal-freeze.generated.ts` is hash-pinned and verified by `assertLegalFreezeTrusted`; that is the engineering surface for legal-text fidelity, not SEO.
- For 苏策 (PM): no overlap with this recheck. The 09A PM recheck verdict is `PM_GO_PRIVATE`.
- For QA (Stage 10): add the four new regression assertions to the QA matrix:
  - `/sitemap.xml`, `/robots.txt`, `/llms.txt` AND query variants return HTTP 200 with correct MIME.
  - `/` and `/faq` FAQ Q2 schema answer = `not a forensic image.` verbatim AND Q2 visible body = `not a forensic image.` verbatim.
  - `/about` `<meta name="description">` = `not forensic, ID, or legal.` verbatim.
  - `/pricing` visible "What's not in scope" bullet 1 = `not a forensic, ID, legal, or immigration tool` and bullet 2 = `No "unlimited" plan`.
- For 大内总管 (Coordinator): the verdict is `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`. All four 09B-R1 implementation defects are closed by real HTTP evidence. No production deploy, no DNS, no payment activation, no fal call, no real-user photo, no index submission, no public-facing message is authorized by this recheck. The Owner-input items in §3.4 stay with the Owner + 苏笔 + 苏账 + 苏盾 + counsel track. The next stage is QA private review (Stage 10), which re-runs the QA matrix above.

---

## 10. Self-checks against the task instruction

- [x] Did not edit implementation, did not create child tasks, did not call fal, did not deploy, did not expose secrets, did not activate payment, did not use real photos, did not perform public actions.
- [x] Did not require or perform GSC / Bing / IndexNow submission, production HTTPS, or domain binding.
- [x] Did not invent SEO facts. Every binding number, period, region, provider, and product decision is recorded as `pending-Owner` or `PROPOSED` and the implementation correctly preserves the placeholders.
- [x] Explicitly listed which checks cannot pass until `{Brand}` and `{final-domain}` are Owner-frozen (see §3.4).
- [x] Explicitly listed which checks cannot pass until the `noindex → index` atomic switch is authorized.
- [x] Classified findings as P0 / P1 / P2 (see §3.1 / §3.2 / §3.3); all P0/P1 from R1 are closed.
- [x] Output exactly one verdict: `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`. The other terminal value `SEO_NEEDS_REPAIR` is not appropriate: all four implementation-side defects from 09B-R1 are closed by real HTTP + live SSR + compiled bundle evidence; the remaining items (Owner inputs, OG asset set, forbidden-route HTTP status, duplicate JSON-LD emission) are explicitly NOT re-litigated per the task body or are owner-input placeholders that the implementation correctly preserves.
- [x] Did not reopen `SEO-RISK-09B-R1-05` (duplicate JSON-LD) per the task body's explicit instruction. It is carried in §3.3 for visibility only, with the duplicate counterexample acknowledged (live curl confirms `jsonLdCount=2` on every route) but not re-litigated as a defect.
- [x] Did not reopen `SEO-RISK-09B-R1-07` (HTTP 404 for forbidden routes) — carried as P2 in §3.3, per the task body's explicit do-not-reopen instruction.
- [x] Did not reopen `SEO-RISK-09B-R1-06` (OG asset set) — recorded as P2 carry-forward in §3.3 and §3.4, not in scope of this recheck.
- [x] Did not reopen `C-RISK-09C-*` items — disjoint from SEO scope, per the prior 09B-R1 cross-check.

---

**[DONE — Stage 09B-R2 Final SEO/GEO/AEO Re-QA verdict: `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`]**