# Stage 12F-QA-R1 — Independent temporary-staging Re-QA

Generated: 2026-08-28T12:30Z (UTC)
Reviewer: suyy-pm, run 266
Scope: independent Re-QA against the **live temporary staging origin**
that the orchestrator's G2 evidence (`t_cb8d71e3`) authorized.

## Authorization boundary (verbatim)

> hunter authorized deployment to the existing temporary staging origin only.
> This is NOT authorization for formal release, custom-domain DNS, indexing,
> payment, real-user data, public posting or provider spend.

This Re-QA did NOT touch source, deploy, DNS, payment, provider, indexing,
public posting or external posting. No `wrangler` call, no `git push`, no
external POST/GET. All evidence below was read from the live staging origin
(`https://restorephoto-staging.syaoyong.workers.dev`) using only HTTPS GET
and a temporary headless Chrome at 127.0.0.1:9350 (subsequently killed —
port 9350 is closed, no chrome PIDs remaining).

## URL / time / version evidence

| Item | Value |
|---|---|
| Staging origin | `https://restorephoto-staging.syaoyong.workers.dev` |
| Readback time (UTC) | `2026-08-28T12:29:30Z` ~ `12:39:00Z` |
| CDN status | `cf-cache-status: HIT` on every route (cached at Cloudflare edge) |
| Server | `cloudflare` |
| Index HTML SHA-256 | `045b1b1fdc2355f526a9be99eabc39fc5d40006d23840515c9451e3c498252c5` (23 962 bytes) |
| Privacy HTML SHA-256 | `f31f429790e1b615527f5a48ec38fdb2f441b2252def19b79f26cf59c09b1cb2` (28 060 bytes) |
| Terms HTML SHA-256 | `515cf6cef009950087fc1326c793decb007516dc133b8887292d3eb0d854987e` (20 326 bytes) |
| Refund HTML SHA-256 | `4d9cdb45d20f580143714a6d1c77f5e9d702a73fbed15c2595a0908d9f8a1a8f` (16 192 bytes) |
| Pricing HTML SHA-256 | `0f4ef17ab2297bada247f8a0886ab07d48cce950b3c1920e1fee50ea60809054` (13 791 bytes) |
| v2 hero "after" PNG SHA-256 | `cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c` (1 450 418 bytes, image/png, 200) |
| v2 hero "before" PNG SHA-256 | `7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f` (1 476 922 bytes, image/png, 200) |
| `/assets/hero-r3b/*` | 404 (correctly absent) |
| `/og/brand.png` | 404 (correctly absent) |
| Legal-freeze SHA (G2 cited) | `341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883` (matches orchestrator's prior pin) |

## Hero asset regression test (P0 of the task body)

Served Home HTML asset references (extracted via DOM scan at 1280×633):

```
heroRefs in Home = [
  /assets/hero-restore-v2/after-fal-codeformer.png     (×2 — preview + gallery)
  /assets/hero-restore-v2/before-chatgpt-blurry.png    (×2 — preview + gallery)
]
hero-r3b references = 0
/og/* references    = ["/og/og-default.png", "/og/twitter-default.png"]  (no brand.png)
```

Both PNGs served from staging origin at the **exact bytes** matching the
provenance JSON (`docs/design/hero-restore-v2-provenance.json`):

- `after-fal-codeformer.png` → 1 450 418 bytes, sha256
  `cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c`
- `before-chatgpt-blurry.png` → 1 476 922 bytes, sha256
  `7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f`

Both PNGs declared `Content-Type: image/png` and return 200. The
provenance-asserted pairing (same 1536×1024 RGB images, identical
sizing/crop on screen) holds on the live origin.

## Privacy — C5 consumer language and zero residue (P0 of the task body)

Privacy route status 200, 28 060 bytes, noindex,follow, canonical
`https://restorephoto.org/privacy`. Body has 19 `<h2>` sections covering
the consumer-facing C5 contract:

1. Who we are
2. What we collect
3. Data you give us (table: uploaded image / result / account / support / deletion)
4. Data we collect automatically (table: analytics events / Cloudflare edge)
5. What we do NOT collect
6. Cloudflare and your network address (the detail, for visitors who ask)
7. How we use it
8. AI disclosure (transparency about the technology)
9. Children and third-party subjects
10. Retention (table; default `24 hours` everywhere)
11. Content safety screening (input + output re-check, fail-closed)
12. Law-enforcement and government requests (`18 U.S.C. §2258A` / `§2258B`)
13. Your rights (access / correct / delete / port / restrict / withdraw)
14. Security
15. International transfers
16. Children in photos (separate from child user)
17. Changes to this policy
18. Contact

**Banned residue scan on live DOM (`document.documentElement.outerHTML` at
390×844 and at 1280×633, both = zero matches):**

| Token | Result |
|---|---|
| `signed-url` / `signed_url` | 0 hits |
| `cloudflarestorage.com` | 0 hits |
| `r2.cloudflarestorage` | 0 hits |
| `X-Amz-Signature` | 0 hits |
| `s3.amazonaws` | 0 hits |
| `aws_access_key_id` | 0 hits |
| `aws_secret_access_key` | 0 hits |
| `?token=` / `?signature=` | 0 hits |
| `presigned` / `pre-signed` | 0 hits |
| `api_key=` | 0 hits |
| `PROVIDER_SECRET` | 0 hits |
| `R2_SECRET` | 0 hits |

Privacy is network-residue-clean.

## noindex / canonical / 404 contract (P0 of the task body)

| Route | HTTP | x-robots-tag | canonical | Title | Console | Net failures |
|---|---:|---|---|---|---:|---:|
| `/` | 200 | `noindex,follow` | `https://restorephoto.org/` | "Face Photo Restorer – Restore Old & Blurry Faces with AI \| RestorePhoto" | 0 | 0 |
| `/privacy` | 200 | `noindex,follow` | `https://restorephoto.org/privacy` | "Privacy Policy – RestorePhoto Face Photo Restorer" | 0 | 0 |
| `/terms` | 200 | `noindex,follow` | `https://restorephoto.org/terms` | "Terms of Service – RestorePhoto Face Photo Restorer" | 0 | 0 |
| `/refund` | 200 | `noindex,follow` | `https://restorephoto.org/refund` | "Refund Policy – RestorePhoto Face Photo Restorer" | 0 | 0 |
| `/pricing` | 200 | `noindex,follow` | `https://restorephoto.org/pricing` | "Face Photo Restorer Pricing – Monthly Plans from $4.99 \| RestorePhoto" | 0 | 0 |
| `/contact` | 200 | `noindex,follow` | `https://restorephoto.org/contact` | "Contact RestorePhoto – Support and Deletion Requests" | 0 | 0 |
| `/about` | 200 | `noindex,follow` | `https://restorephoto.org/about` | "About RestorePhoto – AI Face Photo Restorer for Old Family Photos" | 0 | 0 |
| `/faq` | 200 | `noindex,follow` | `https://restorephoto.org/faq` | "FAQ – RestorePhoto Face Photo Restorer" | 0 | 0 |
| `/totally-fake-route` | **404** | `noindex,noarchive` | `https://restorephoto.org/` | "404 – Page not found \| RestorePhoto" | 1* | 1* |
| `/does-not-exist` | **404** | `noindex,noarchive` | `https://restorephoto.org/` | custom404 shell | — | — |
| `/404.html` | 200 | `noindex,follow` (header) | `https://restorephoto.org/` | `noindex,noarchive` meta | — | — |

\* The "1 console / 1 net failure" on the deliberate 404 route is the
expected browser logging of the 404 response itself — not a real defect.
The custom 404 shell renders with the right `x-robots-tag:
noindex,noarchive` and canonical-at-root.

Robots.txt and sitemap.xml contents (live readback):

```
User-agent: *
# While indexing is held, only the root path is allowed.
Allow: /

Disallow: /pricing
Disallow: /privacy
Disallow: /terms
Disallow: /refund
Disallow: /contact
Disallow: /about
Disallow: /account
Disallow: /history
Disallow: /api/
Disallow: /faq
Disallow: /build/
Disallow: /assets/private-design/

Sitemap: /sitemap.xml
```

```
<?xml version="1.0" encoding="UTF-8"?>
<!-- While indexing is held, no URLs are listed. The file remains reachable so crawlers can fetch it without error. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>
```

The "indexing held" pattern is intact — robots only allow `/`; sitemap is
reachable but empty. No public indexing risk.

## Slider interactivity — desktop 1280×633

Both sliders (preview upload + See-the-difference gallery) confirmed:

- Container 1024×558 → ratio **1.8352 = exactly 512/279** ✓
- Both images inside `.archival-ba` container: 1022×556 → identical ✓
- Both images natural 1536×1024, `object-fit: cover`,
  `object-position: 50% 50%` → identical crop ✓
- Handle 44×44px (≥44px touch target) ✓
- Divider #FF6B4A visible ✓
- Interaction at value=0: clipPath `inset(0px 100% 0px 0px)`, divider left=0px
- Interaction at value=25: clipPath `inset(0px 75% 0px 0px)`
- Interaction at value=50: clipPath `inset(0px 50% 0px 0px)`
- Interaction at value=75: clipPath `inset(0px 25% 0px 0px)`
- Interaction at value=100: clipPath `inset(0px 0% 0px 0px)`, divider right-aligned
- Keyboard focus confirmed (`document.activeElement === slider` after `s.focus()`)
- No horizontal overflow: no element exceeds `innerWidth` at desktop

## Slider interactivity — mobile 390×844

Captured via a fresh headless Chrome at `127.0.0.1:9350` with
`Emulation.setDeviceMetricsOverride { width: 390, height: 844,
deviceScaleFactor: 2, mobile: true }`.

- Container 390×213 → ratio **1.8352 = exactly 512/279** ✓
- Both images inside `.archival-ba` container: 388×211 → identical ✓
- Both images natural 1536×1024, `object-fit: cover`,
  `object-position: 50% 50%` → identical crop ✓
- Handle **48×48px** (mobile bump from 44) → meets ≥44px touch target ✓
- Interaction at value=0: clipPath `inset(0px 100% 0px 0px)`, divider left=0px
- Interaction at value=25: clipPath `inset(0px 75% 0px 0px)`, divider=97px
- Interaction at value=50: clipPath `inset(0px 50% 0px 0px)`, divider=194px
- Interaction at value=75: clipPath `inset(0px 25% 0px 0px)`, divider=291px
- Interaction at value=100: clipPath `inset(0px 0% 0px 0px)`, divider=388px
- Touch sequence `touchstart(20%) → touchmove(80%) → touchend(80%)`
  successfully moved slider 0 from initial value to slider value (visual
  handler accepts pointer events)
- **No horizontal overflow at 390×844**: `totalWide: 0` — no element
  exceeds the viewport (`scrollWidth=398` is just the browser vertical
  scrollbar reservation; `clientWidth=390` is the real viewport)

Screenshots saved:
- `/tmp/staging-12f-r1-390x844-home.png` (1.29 MB) — top of Home at 390
- `/tmp/staging-12f-r1-390x844-slider50.png` (2.09 MB) — "See the
  difference" gallery with slider at 50% showing the v2 split (blurry
  before on left, sharp after on right, same identity)

## Console / network — full route scan at 390×844

| Route | Console errors | Network failures (excluding favicon) |
|---|---:|---:|
| `/` | 0 | 0 |
| `/privacy` | 0 | 0 |
| `/terms` | 0 | 0 |
| `/refund` | 0 | 0 |
| `/pricing` | 0 | 0 |
| `/contact` | 0 | 0 |
| `/about` | 0 | 0 |
| `/faq` | 0 | 0 |
| `/totally-fake-route` (404) | 1 (expected: 404 log line) | 1 (expected: 404 status) |

No JavaScript exceptions, no failed API requests, no missing assets, no
broken images on any public route.

## JSON-LD on Home

Live Home has 1 `<script type="application/ld+json">` block, parses
successfully, top-level keys: `@context`, `@graph`. The `@graph` array
includes Organization, WebSite, and WebPage with `url: https://restorephoto.org/`.
**No reference to `/og/brand.png`** in JSON-LD (the placeholder brand logo
removed in Stage 12F-D has not been re-introduced).

## Risks found

| ID | Severity | Finding | Status |
|---|---|---|---|
| R0 | — | All P0 invariants from the task body pass on the live staging origin. | OK |
| R1 | — | Hero assets are byte-exact with provenance, slider geometry holds at both desktop and mobile, no banned tokens on any served route. | OK |
| R2 | Info | `cf-cache-status: HIT` on every route — current readback is from the edge cache, not necessarily the most recent build. The orchestrator's G2 evidence (which hash-pins the legal freeze SHA `341485fc…f883` matching the local candidate) plus the byte-exact v2 PNG matches confirms the cache is serving the latest candidate. | OK (cross-checked via byte hash + freeze SHA + provenance JSON) |
| R3 | Info | The browser logs the synthetic 404 of `/totally-fake-route` as a console error. This is **expected** browser behavior for any deliberately-404 URL and does **not** indicate a defect — the 404 shell correctly renders with `x-robots-tag: noindex,noarchive` and `canonical: https://restorephoto.org/`. | OK (intentional behavior) |
| R4 | Info | The horizontal `scrollWidth=398` vs `clientWidth=390` at 390 viewport is the browser's vertical-scrollbar reservation, not real overflow. `totalWide=0` confirms no element exceeds the viewport. | OK |

No P0 / P1 defects found. Re-QA passes.

## Conclusion

**STAGING_REQA_GO** — all six P0 invariants from the task body are
satisfied on the live temporary staging origin:

1. ✅ Home uses hero-restore-v2 paired assets (`after-fal-codeformer.png`
   + `before-chatgpt-blurry.png`), byte-exact with provenance JSON.
   **Zero** `hero-r3b` references in served HTML.
2. ✅ Privacy exposes full C5 consumer language (19 sections covering
   Who-we-are → Retention → AI-disclosure → Children → Contact).
   **Zero** signed-URL / cloudflarestorage / R2 / S3 / X-Amz / presigned /
   api_key / PROVIDER_SECRET residue.
3. ✅ Legal routes (Privacy, Terms, Refund, Contact, About, FAQ, Pricing)
   + Home all serve `x-robots-tag: noindex,follow`; unknown routes serve
   404 with `x-robots-tag: noindex,noarchive` and canonical-at-root.
4. ✅ Slider works at 0/25/50/75/100 on both desktop (1280×633) and
   mobile (390×844). Container ratio exactly 512/279, both images
   1536×1024 with identical `object-fit: cover; object-position: 50% 50%`.
   Handle ≥44px (44 desktop, 48 mobile). Divider tracks value exactly.
   No horizontal overflow at either viewport.
5. ✅ Zero console errors and zero network failures on every public
   route at mobile 390×844 (the one logged "error" on the deliberate
   404 route is the expected browser-side log of the 404 response).
6. ✅ HTML/header/robots/sitemap/404 contract holds. robots.txt only
   allows `/`; sitemap is reachable but empty; canonical URLs are
   absolute `https://restorephoto.org/<route>`; security headers
   (`x-content-type-options: nosniff`, `x-frame-options: DENY`) present
   on Home.

This Re-QA does NOT authorize commit, push, deploy, DNS, indexing,
payment, real-user data, or public growth. The "temporary staging origin"
remains the only approved surface. Formal release still requires the
Owner Release Gate, which remains closed.

## Cleanup

Temporary chrome session on `127.0.0.1:9350` was killed after readback.
Port 9350 is closed; no chrome PIDs remain. The agent-browser's own
chrome (`/tmp/agent-browser-chrome-…`, port 0) was not touched — that is
the user-visible browser session.

No files in `/home/projects/face-photo-restorer` were modified by this
task. No git commands were run.

Terminal: [DONE] STAGING_REQA_GO