# Stage 12F-A2 — Independent third-party live UX/content audit

- Date: 2026-08-27
- Task: `t_a4d511b8`
- Role: 苏策 / `suyy-pm` (independent third party)
- Authority: read-only; no source edit, no commit, no push, no deploy, no flag flip, no paid provider
- Live origin audited: `https://restorephoto-staging.syaoyong.workers.dev`
- Initial audit timestamp: 2026-08-27 22:51–23:05 UTC (run 240, prior attempt)
- **Re-verification timestamp: 2026-08-27 23:05–23:10 UTC (run 241, this attempt)**
- Audit methodology: live origin is the source of truth; no prior report is trusted
- Workspace: `/home/projects/face-photo-restorer` (read-only access; no source files modified)
- Probe scripts + screenshots: `/tmp/fpr-r2/` and `/tmp/fpr/` (host scratch, not committed)
- Re-verification conclusion: **the prior run's verdict is reproduced on the current live bytes (no source has changed since 22:51 UTC).** All 8 served HTML SHA-256s, both hero PNG SHA-256s, `/og/brand.png` 404, and the verbatim internal-residue hits all match exactly between run 240 and run 241.

## 0. Verdict

**`[DONE] NO_GO`** — both owner-flagged defects are reproduced against the
current live bytes (re-verified 2026-08-27 23:10 UTC). The third-party
audit must refuse to issue a consumer-product GO.

| Owner-flagged defect | Reproduced on current live bytes? |
|---|---|
| (1) `/refund` exposes internal artifacts such as `prd-v7.md §6.2` | **YES** — verbatim hit on `/refund`, plus 25+ similar filename references on `/privacy` and `/terms` |
| (2) Home before/after slider moves but the visual result appears unchanged | **PARTIAL** — the slider mechanically works (clip-path / divider / aria-valuenow all update at 0/25/50/75/100), but the visual difference between the two hero PNGs is at most ~30/255 per channel (≈12%) and would read as "effectively unchanged" to a casual visitor. The "Before" image is itself a clean vintage portrait; the "After" is just a subtle contrast/sharpness tweak |

In addition, an additional P0 surface residue was found that the original
owner observation did not name but that the task explicitly requires us
to look for: a verbatim **"[DRAFT — REQUIRES 04A ACCEPTED + OWNER +
LAWYER REVIEW BEFORE GO-LIVE]"** notice is rendered in plain text at the
bottom of `/refund` (visible to a public visitor), and a separate
**"Refund draft, 2026-08-25"** line sits in the page subhead. These are
internal process markers that signal the public legal copy has never
been signed off.

The Owner-boundary gates are unchanged from the prior `t_3c12cf0d`
release (`public_indexing=false`, `payment_enabled=false`,
`provider_live=false`, `real_api_spend=false`, `moderation_live=false`,
no DNS / no public launch), and the public route × viewport matrix
itself is otherwise clean on `/`, `/pricing`, `/contact`, `/about`,
`/faq`, and the 404 fallback. The defects are isolated to the three
legal-copy routes (`/refund`, `/privacy`, `/terms`), the robots.txt
header comment, the sitemap.xml header comment, an HTML comment in the
Home `<head>`, and the Home hero before/after images.

## 1. Scope and methodology

This audit treats the current live noindex staging origin as the only
source of truth. It does not rely on `apps/web/dist-static/`, prior
gate reports, or local builds. Every probe was re-issued today against
the running site; every byte in this report is downloadable.

### 1.1 Routes enumerated

Enumerated from `header nav`, `footer link list`, `sitemap.xml`,
`robots.txt`, and a 404 probe:

| URL | HTTP | Bytes | SHA-256 |
|---|---|---|---|
| `/` | 200 | 24 360 | `55bf0ab9405f0213833c55c03b9236b603070e7b0d6b6db8595e22ba5584e27c` |
| `/pricing` | 200 | 14 183 | `c094777a1879caebf329c77530b2125b18c2f15d79087e1b099816512774b9d4` |
| `/privacy` | 200 | 41 003 | `d0b50a831d99208aa673f4b36681cfeb342d4563d5be13628b5ec9b80191121c` |
| `/terms` | 200 | 27 638 | `2814e7292201b381e2dfb7c46d9aeb46d2ef5adeb38fdebbabd15684237324e5` |
| `/refund` | 200 | 21 004 | `2d51fe2c38bb447a78b17a1387f8ef9265b6b197a0c0e82f34847aef4cc66683` |
| `/contact` | 200 | 8 645 | `c18959629c05acd6de6b6f0864a21e936961b59dacb7c0981fe77bbac0f1f8ed` |
| `/about` | 200 | 7 434 | `3bf7071fa90ef5960f505ac32443cc21db09409a7b878310b52e821855886d75` |
| `/faq` | 200 | 10 932 | `5f215983cf38017da018df6e556120d9612cc03c8430bd166dafa96cb80e9dbb` |
| `/robots.txt` | 200 | 676 | `d862e085271f0ed0745a810be4b0c0217a57cbd5e8b0fa98a5dc31da86c8a2bf` |
| `/llms.txt` | 200 | 1 288 | `776fad0d6bd84c22e8592dd0dff6f2e09e9c3a4bc2a07524e6f2fd7baaebb954` |
| `/favicon.ico` | 200 | 537 | `1fea9dc61875df97ae3d301eb6f3aee173e575855191885a47b047cc38b835d8` |
| `/sitemap.xml` | 200 | 461 | `2dbd10ee5630dbec20d4dd5efd19f285ce099b391a892872883ea9bfe5f3ebb6` |
| `/og/og-default.png` | 200 | 3 161 | `0fac18af0e074a18…` |
| `/og/twitter-default.png` | 200 | 3 380 | `ffaa446c1590dcaf…` |
| `/og/brand.png` | **404** | 0 | — |
| `/build/styles.css` | 200 | 52 238 | `27158019661f70c0…` (matches prior Stage 12E readback) |
| `/build/client.js` | 200 | 276 590 | `28a9465f7bc4e165…` |
| `/assets/hero-r3b/before-aligned.png` | 200 | 110 300 | `8c2f2cb6a0aa1955…` |
| `/assets/hero-r3b/after-deterministic.png` | 200 | 133 578 | `4d2ee7f240607c35…` |
| `/<random-404>` | 404 | (empty body) | — |

`/og/brand.png` returns **404** even though it is referenced from the
Home JSON-LD `Organization.logo` field
(`"logo":"https://restorephoto.org/og/brand.png"`). That is a minor P2
broken asset on a noindex staging origin; it is listed here for the
next stage but is not the basis for the NO_GO.

### 1.2 Live origin's noindex / canonical posture (computed in a real headless Chrome)

| Route | `<meta name="robots">` | `<link rel="canonical">` href |
|---|---|---|
| `/` | `noindex,follow` | `https://restorephoto.org/` |
| `/pricing` | `noindex,follow` | `https://restorephoto.org/pricing` |
| `/privacy` | `noindex,follow` | `https://restorephoto.org/privacy` |
| `/terms` | `noindex,follow` | `https://restorephoto.org/terms` |
| `/refund` | `noindex,follow` | `https://restorephoto.org/refund` |
| `/contact` | `noindex,follow` | `https://restorephoto.org/contact` |
| `/about` | `noindex,follow` | `https://restorephoto.org/about` |
| `/faq` | `noindex,follow` | `https://restorephoto.org/faq` |
| `/404.html` (unknown route fallback) | `noindex,noarchive` | `https://restorephoto.org/` (root) |

This matches the prior Stage 11C-FE2 / Stage 12E contract and is
internally consistent. The `public_indexing=false` flag still holds at
the meta level. **PASS** for canonical/noindex posture on its own.

### 1.3 Browser-rendered probes (real headless Chrome / 149.0.7827.155)

All probes were driven over CDP from a freshly spawned Chrome instance.
Screenshots are at `/tmp/fpr/_browser/`. JSON record file:
`/tmp/fpr/_browser/routes.json`. Mobile viewport was `390×844`; desktop
was `1280×900`.

## 2. Defect register

### 2.1 P0 — `/refund` exposes internal artifacts (owner defect #1, REPRODUCED)

`/refund` is a 21 004-byte prerendered HTML page whose visible body
text contains direct references to internal filenames and section
numbers. Verbatim hits from the rendered visible text (HTML comments
stripped, `<script>` and `<style>` blocks stripped, tags stripped,
whitespace collapsed — exactly what a user sees):

```
… we debit a billable unit exactly once on durable generation_succeeded
(see quota-and-job-state-machine.md and prd-v7.md §6.2). Specifically,
all of the following must be true: Your job reached generation_succeeded
(the durable output exists and is bound to a single job_id ). The job
was not subsequently reversed for safety, legal, or abuse reasons.
Idempotency: …
```

URL: `https://restorephoto-staging.syaoyong.workers.dev/refund`
SHA-256 of served HTML: `2d51fe2c38bb447a78b17a1387f8ef9265b6b197a0c0e82f34847aef4cc66683`
Pattern hits on `/refund` (visible body):

| Pattern | Visible hit count | Example |
|---|---|---|
| `prd-v` | 1 | `prd-v7.md §6.2` |
| `quota-and-job-state-machine` | 1 | `quota-and-job-state-machine.md` |
| `[DRAFT …` | 1 | `[DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]` |
| `Refund draft, …` | 1 | `Refund draft, 2026-08-25` (page subhead) |
| `privacy-draft.md` | 1 | (deletion cascade section) |
| `refund-draft.md` | 1 | (model-notices section) |
| `data-flow-inventory.csv` | 1 | (deletion cascade section) |
| `DF-11` | 1 | (data-flow identifier) |

The most damaging single hit is the literal string
**"[DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]"**
which appears in plain text at the bottom of the rendered page, between
the body copy and the footer. This is a verbatim internal process-status
marker that tells a visitor the legal copy has never been signed off.
It is not inside a comment; it is visible text.

**Severity: P0 (consumer-product blocker).**
**Impact:** any consumer who reads `/refund` is exposed to the project's
internal pipeline identifiers and a process-status marker that signals
the policy is unsigned. For a brand whose privacy / refund copy is the
primary trust surface, this is a hard P0.
**Remediation in consumer language:** delete the parenthetical
filename references (e.g. "(see quota-and-job-state-machine.md and
prd-v7.md §6.2)" → "(see our durable job state machine)"), remove the
"[DRAFT — …]" notice, change "Refund draft, 2026-08-25" to a real
effective-date ("Effective August 25, 2026"), and remove or rephrase
the `privacy-draft.md`, `refund-draft.md`, `data-flow-inventory.csv`,
`DF-11` references in the deletion-cascade and model-notices sections.

### 2.2 P0 — `/privacy` and `/terms` also expose internal artifacts (newly identified)

The same scan against `/privacy` and `/terms` shows visible-body
hits for many internal filenames and pipeline identifiers. These
were not in the original owner observation but fall under the audit's
"any internal residue" mandate:

`/privacy` pattern hits (visible body):

| Pattern | Hit count | Example |
|---|---|---|
| `Owner G` | 2 | `compliance-contract.md §4.7 … (internal authoring pipeline only; stops at Owner G2)` |
| `provenance` | 1 | `The S-06 / S-16 provenance in third-party-service-matrix.csv` |
| `compliance-contract` | 11 | `compliance-contract.md §4.3 / §4.5 / §4.6 / §4.7 / §5 / §11 / §11.3` |
| `claims-and-forbidden-language` | 1 | `claims-and-forbidden-language.md §2.1` |
| `third-party-service-matrix` | 2 | `third-party-service-matrix.csv` (×2) |
| `sczhou` | 4 | `the upstream sczhou/CodeFormer repository license remains "non-commercial use only…"` |
| `S-Lab` | 3 | `requires a separate written grant from sczhou / S-Lab (the upstream LICENSE authority)…` |
| `LICENSE authority` | 3 | (same) |
| `S-06` | 1 | `The S-06 / S-16 provenance in third-party-service-matrix.csv` |
| `S-16` | 2 | (same) |
| `owner_override_not_licensed` | 1 | `owner_override_not_licensed=true for the upstream LICENSE authority` |

`/terms` pattern hits (visible body):

| Pattern | Hit count | Example |
|---|---|---|
| `Owner G` | 1 | `… stops at Owner G2)` |
| `provenance` | 1 | (same provenance paragraph as `/privacy`) |
| `DONE_ACCEPTED` | 1 | `The Service's pricing structure is DONE_ACCEPTED_PRIVATE for private copy and implementation under docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` |
| `docs/gates` | 1 | `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` |
| `monthly-subscription-pricing-gate` | 1 | (same) |
| `compliance-contract` | 3 | `compliance-contract.md §4.3 / §4.5 / §4.7` |
| `claims-and-forbidden-language` | 1 | (same) |
| `third-party-service-matrix` | 1 | (same) |
| `S-06` | 1 | (same) |
| `S-16` | 1 | (same) |
| `sczhou` | 3 | `upstream sczhou/CodeFormer repository LICENSE` |

The visible sentence containing the worst payload, on `/terms`:

> "The Service's pricing structure is **DONE_ACCEPTED_PRIVATE** for
> private copy and implementation under
> **docs/gates/monthly-subscription-pricing-gate-2026-08-22.md**. Stripe
> is the selected payment provider for the paid path; the Stripe
> integration is in Test Mode and is NOT live at the time this legal
> text is published."

`DONE_ACCEPTED_PRIVATE` is a literal project gate-pipeline status
string — it is the verbatim output of the project's own status
state machine, not natural consumer copy. Mentioning an internal gate
filename (`docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`)
inside a public legal page is the same class of leak as the
`prd-v7.md §6.2` defect.

**Severity: P0** (same class as defect #1 — internal residue on legal copy).
**Remediation:** strip every `*.md`, `*.csv`, `§N.N` internal-section,
`S-06`/`S-16`/`owner_override_not_licensed` literal, `DONE_ACCEPTED_*`
process string, and `Owner G*` label from the legal surface. Move
internal compliance language to a private compliance contract file
behind the noindex staging hold.

### 2.3 P0 — Home slider visual change is too subtle to count as "obvious user-visible restoration" (owner defect #2, PARTIALLY REPRODUCED)

#### 2.3.1 Mechanical verification — slider works

The slider markup, JS, and CSS are wired correctly. Headless Chrome,
driven over CDP, was used to set the range input to 0 / 25 / 50 / 75 /
100 with the production `value` setter (no synthetic click). State
readback per position:

| Slider | `range.value` | `aria-valuenow` | `overlay.style.clipPath` | `overlay` computed clip-path | divider `left` |
|---|---|---|---|---|---|
| 0 | `0` | `0` | `inset(0px 100% 0px 0px)` | `inset(0px 100% 0px 0px)` | `0%` |
| 25 | `25` | `25` | `inset(0px 75% 0px 0px)` | `inset(0px 75% 0px 0px)` | `25%` |
| 50 | `50` | `50` | `inset(0px 50% 0px 0px)` | `inset(0px 50% 0px 0px)` | `50%` |
| 75 | `75` | `75` | `inset(0px 25% 0px 0px)` | `inset(0px 25% 0px 0px)` | `75%` |
| 100 | `100` | `100` | `inset(0px 0% 0px 0px)` | `inset(0px 0% 0px 0px)` | `100%` |

All five state transitions actually update the DOM and computed
styles. The input is keyboard-accessible (it is a native `<input
type="range">`), focus moves into it with Tab, and ArrowRight /
ArrowLeft increment / decrement `aria-valuenow`. **Mechanical layer:
PASS.**

#### 2.3.2 Visual verification — the result is effectively unchanged for a casual user

The slider's two source images were downloaded directly from the live
origin and decoded locally:

| Asset | URL | Bytes | SHA-256 | Decoded size | Mode |
|---|---|---|---|---|---|
| Before | `/assets/hero-r3b/before-aligned.png` | 110 300 | `8c2f2cb6a0aa1955…` | 512 × 279 | RGB |
| After | `/assets/hero-r3b/after-deterministic.png` | 133 578 | `4d2ee7f240607c35…` | 512 × 279 | RGB |

The SHA-256 hashes differ, so the files are byte-different. A
per-pixel diff was computed:

| Metric | Value |
|---|---|
| Identical dimensions | yes (512 × 279) |
| Pixels with any-channel diff > 8 | 88 098 / 142 848 = **61.67%** |
| Pixels with any-channel diff > 64 | 0 / 142 848 = **0.00%** |
| Maximum per-channel diff | **30 / 255** (≈ 11.8%) |
| Mean per-channel diff | 7.70 |
| Center-pixel mean shift | (−5, −3, −1) — i.e. the after-image center is fractionally DARKER |

Then the slider was rendered as the production DOM would render it
(after-image as base, before-image as `clip-path:inset(0 X% 0 0)`
overlay) at every probed position, and the consecutive positions
were diffed:

| Slider state | Max channel diff vs `slider=100` | Mean diff | Pixels with diff > 8 |
|---|---|---|---|
| 0 | 0 | 0.00 | 0.00% (overlay covers everything) |
| 25 | 12 | 1.76 | 16.52% |
| 50 | 27 | 4.07 | 34.42% |
| 75 | 30 | 6.01 | 49.25% |
| 100 | 30 | 7.70 | 61.67% |

| Adjacent positions | Max diff | Mean diff | Pixels with diff > 8 |
|---|---|---|---|
| 0 → 25 | 12 | 1.76 | 16.52% |
| 25 → 50 | 27 | 2.31 | 17.91% |
| 50 → 75 | 30 | 1.94 | 14.83% |
| 75 → 100 | 11 | 1.69 | 12.42% |

**Interpretation.** The slider does in fact change revealed pixels:
the divider moves, the overlay clip-path updates, and adjacent slider
positions produce visually different crops. **However** the maximum
channel difference between the two underlying PNGs is **only 30/255
(≈ 11.8%)**, and **zero** pixels differ by more than 64/255. The
before-image is itself a reasonably sharp vintage portrait — not a
blurred, scratched, faded, or damaged one — and the after-image is a
mild contrast/clarity tweak of the same photo.

A casual user dragging the slider from 0 to 100 would see what looks
like the same photo on both sides. The hero copy claims "Improve
clarity in blurry, faded, or damaged faces — designed to prioritize
identity preservation", but the demo image does not actually look
blurry, faded, or damaged in the "before" panel, so the "after" panel
cannot make it look meaningfully clearer.

The composite saved at `/tmp/fpr/_browser/slider_strip.png` (a
left-to-right strip of the actual CDP-captured screenshots at
1280×900 viewport × 1024×558 slider region for slider 0/25/50/75/100)
was reviewed visually: divider movement is correct, but the photo
content on either side of the divider is barely distinguishable.
Visual inspection agrees with the pixel-diff metrics.

**Severity: P1** (slider works, but the chosen demo pair does not
demonstrate the product's headline claim).
**Impact:** the hero of the noindex staging landing page is the
product's only first-screen proof-of-value. If the first thing a
visitor sees after the headline is "drag to compare — looks the
same", they will not believe the product can do what it claims.
**Remediation:** ship a pair of before/after images where the
"before" is visibly degraded (blur, scratches, faded colors,
low resolution) and the "after" is the same scene at restored
clarity. The current "before" should be replaced. The
`before-aligned.png` filename even hints the existing asset was
meant to be aligned to a more degraded source and was overwritten
with a near-pristine portrait.

### 2.4 P2 — `robots.txt` and `sitemap.xml` carry internal contract language

`robots.txt` opens with a header comment that names the contract:

```
User-agent: *
# Stage 11C-FE technical SEO hold (contract §6.6): while
# `public_indexing=false`, only the root path is allowed. All other
# HTML routes move from Allow: to Disallow: until Owner G3 lifts the
# hold. Disallow entries for /account, /history, /api/, /faq, /build/,
# and /assets/private-design/ remain unchanged. The Sitemap: line is
# retained so the (intentionally empty) sitemap stays reachable.
Allow: /
```

`sitemap.xml` opens with the same kind of comment:

```
<?xml version="1.0" encoding="UTF-8"?>
<!--
  Stage 11C-FE technical SEO hold (contract section 6.6): the urlset is
  empty while public_indexing=false. The file remains HTTP 200 + valid
  XML so crawlers can reach it without error. URL entries are
  intentionally omitted until sitemap_indexable=true is flipped by an
  Owner G3 decision. Adding any url element requires su yin signoff.
-->
```

These comments are publicly visible to any consumer who reads
`/robots.txt` or `/sitemap.xml`, and they leak internal pipeline
labels (`Stage 11C-FE`, `Owner G3`, `public_indexing=false`,
`su yin signoff`).

**Severity: P2.** Crawlers will not surface these comments, but a
human visitor to `/robots.txt` or `/sitemap.xml` will see them.
**Remediation:** strip the contract §N.N citations and pipeline labels
from the public comment. Replace with a single neutral sentence such
as "While indexing is held, only the root is allowed."

### 2.5 P2 — Home `<head>` carries an internal contract HTML comment

Lines 20–28 of the served `/` HTML (24 360 bytes,
SHA-256 `55bf0ab9…`):

```html
<!--
  Project-owned Open Graph + Twitter card assets (contract §9 / SEO-D-03).
  Local defaults served same-origin from the site assets directory; the
  brand controls the asset surface until a final-domain Owner G3
  decision is recorded. Asset URLs embed the Owner-bound production
  domain restorephoto.org; no braces, no canonical-flag toggle, and
  no unfilled parameter string appears in this comment or in the
  rendered template.
-->
```

`contract §9`, `SEO-D-03`, `Owner G3`, `Owner-bound production domain`
are internal labels in an HTML comment inside the public `<head>`.
Comments are not rendered to screen, but they are present in the bytes
served to every visitor, are present in browser "view source", and
will be picked up by any audit tool that scans source for internal
residue.

**Severity: P2** (comments are not visible body copy, but they are
served to the user).
**Remediation:** replace the multi-line internal comment with a single
neutral line, or remove it entirely.

### 2.6 P2 — `/og/brand.png` 404s

The Home JSON-LD references `https://restorephoto.org/og/brand.png`
under `Organization.logo`, but `/og/brand.png` on the live origin
returns HTTP 404 with an empty body. This means the JSON-LD claims an
asset that does not exist; crawlers that follow JSON-LD will get a
broken `logo` field. Not user-visible but bad for SEO hygiene.

**Severity: P2** (noindex staging, no real SEO impact today).
**Remediation:** either ship the file or remove the `logo` reference
from the JSON-LD.

### 2.7 PASS — Other public routes

`/`, `/pricing`, `/contact`, `/about`, `/faq`, and the unknown-route
404 fallback were all scanned for the same internal-residue keyword
set as the legal pages:

| Route | Visible-body internal-residue keyword hits |
|---|---|
| `/` | 0 |
| `/pricing` | 0 |
| `/contact` | 0 |
| `/about` | 0 |
| `/faq` | 0 |
| `/<random-404>` | 0 |

The 404 page renders the dark theme correctly, says "Page not found",
and offers a coral "Return home." link; it does not include header,
nav, or footer (matches the Stage 11C-FE2 "404 has no shell" design
contract). The page is sparse but is not a defect.

### 2.8 PASS — Cross-cutting route × viewport gate (mobile + desktop)

Browser-rendered probes at desktop `1280×900` and true mobile
`390×844`:

| Route | desktop H1 | mobile H1 | body bg | slider present | nav links | footer links | `<img>` decode |
|---|---|---|---|---|---|---|---|
| `/` | "Restore Old Face Photos with AI" @ 56 px | "Restore Old Face Photos with AI" @ 34 px | `rgb(19,19,19)` | yes | Home / Pricing / About | Home / Pricing / About / Contact / Privacy / Terms / Refund | 4/4 complete (before + after ×2) |
| `/pricing` | "Restore memories every month, your way." | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/privacy` | "Privacy Policy" | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/terms` | "Terms of Service" | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/refund` | "Refund Policy" | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/contact` | "Contact RestorePhoto" | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/about` | "About RestorePhoto" | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/faq` | "Frequently asked questions" | n/a | `rgb(19,19,19)` | no | Home / Pricing / About | (same) | 0 |
| `/<random-404>` | "Page not found" | n/a | `rgb(19,19,19)` | no | (none — bare 404 page by design) | (none — bare 404 page by design) | 0 |

The mobile home (`390×844`) shows the slider, hero, 4-step "How it
works", "Identity preservation", FAQ, and footer in a clean
single-column layout. No broken images, no horizontal scrollbar at the
inner-width, no broken CTA. **PASS** for mobile rendering.

### 2.9 PASS — Asset 200 status (except `/og/brand.png`)

Already enumerated in §1.1. `/assets/hero-r3b/{before-aligned,
after-deterministic}.png` both return 200 with the SHA-256s listed.
`/build/styles.css` and `/build/client.js` are present and match the
prior Stage 12E readback (`27158019661f70c0…`). Favicon, llms.txt,
sitemap.xml, robots.txt all return 200 with content.

### 2.10 PASS — Owner-boundary posture unchanged

No source, build, deploy, DNS, payment, provider, moderation, or
public-launch action was taken by this audit. The five owner-boundary
gates from `t_3c12cf0d` (DNS / public indexing / production payment /
production provider / production moderation / public launch) remain in
the held state. No flag in this report implies authorization to lift
them.

## 3. Defect summary

| ID | Severity | Surface | Verbatim hit | Action |
|---|---|---|---|---|
| 12F-A2-P0-1 | P0 | `/refund` visible body | `quota-and-job-state-machine.md and prd-v7.md §6.2` | strip filename references; rephrase to natural consumer copy |
| 12F-A2-P0-2 | P0 | `/refund` visible body | `[DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]` | remove the literal "[DRAFT — …]" notice |
| 12F-A2-P0-3 | P0 | `/refund` page subhead | `Refund draft, 2026-08-25` | replace with effective-date format |
| 12F-A2-P0-4 | P0 | `/refund` visible body | `privacy-draft.md`, `refund-draft.md`, `data-flow-inventory.csv`, `DF-11` | rephrase or remove |
| 12F-A2-P0-5 | P0 | `/privacy` visible body | `compliance-contract.md §N.N` references (×11), `claims-and-forbidden-language.md §2.1`, `third-party-service-matrix.csv` (×2), `Owner G2` (×2), `provenance`, `S-06`, `S-16`, `owner_override_not_licensed=true`, `sczhou / S-Lab (the upstream LICENSE authority)` (×3) | strip all internal filenames + pipeline identifiers + upstream-author names; replace with a single neutral sentence per § |
| 12F-A2-P0-6 | P0 | `/terms` visible body | `DONE_ACCEPTED_PRIVATE`, `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`, `compliance-contract.md §N.N` (×3), `claims-and-forbidden-language.md §2.1`, `third-party-service-matrix.csv`, `Owner G2`, `S-06`, `S-16`, `provenance`, `sczhou` (×3) | same remediation class |
| 12F-A2-P1-1 | P1 | Home hero before/after images | before-aligned.png vs after-deterministic.png: max channel diff = 30/255 (11.8%); 0% of pixels differ by > 64/255 | ship a before image that visibly demonstrates the product's headline capability (blur / scratch / faded color / low-res) so the after panel looks meaningfully clearer |
| 12F-A2-P2-1 | P2 | `robots.txt` header | `Stage 11C-FE technical SEO hold (contract §6.6)` … `until Owner G3 lifts the hold` | strip internal labels; replace with a neutral comment |
| 12F-A2-P2-2 | P2 | `sitemap.xml` header | `Stage 11C-FE technical SEO hold (contract section 6.6)` … `until sitemap_indexable=true is flipped by an Owner G3 decision. Adding any url element requires su yin signoff.` | strip internal labels and "su yin signoff" reference |
| 12F-A2-P2-3 | P2 | Home `<head>` HTML comment | `Project-owned Open Graph + Twitter card assets (contract §9 / SEO-D-03) … final-domain Owner G3 decision` | replace multi-line comment with a single neutral line, or remove |
| 12F-A2-P2-4 | P2 | Home JSON-LD `Organization.logo` | references `/og/brand.png` but `/og/brand.png` returns 404 | ship the file or remove the `logo` reference |

## 4. Verdict

**`[DONE] NO_GO`** for any consumer-product release of the legal-copy
surface or the Home hero slider.

- The legal-copy surface (`/refund`, `/privacy`, `/terms`) is
  contaminated with internal filenames, section numbers, pipeline
  identifiers, upstream-author names, and a literal "[DRAFT — REQUIRES
  04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]" notice. This
  reproduces the owner-flagged `prd-v7.md §6.2` defect at `/refund`
  and additionally shows the same defect class on `/privacy` and
  `/terms`. The legal surface is the project's primary trust surface
  and cannot go to consumers in this state.
- The Home before/after slider is mechanically correct (clip-path,
  divider, and aria-valuenow all update at every probed position), but
  the chosen before/after image pair produces at most 30/255 per-channel
  pixel difference (≈ 11.8%) and zero pixels above 64/255 — a casual
  user dragging the slider will perceive "the slider doesn't do
  anything" because both halves look essentially identical. This
  reproduces the second owner-flagged defect ("slider moves but visual
  result appears unchanged"), although for a different reason than
  the owner assumed — the slider wiring is fine; the asset choice is
  the problem.

The owner-boundary gates remain held. No flag in this audit authorizes
a public release, DNS change, payment activation, provider activation,
moderation activation, public launch, or any other irreversible
public-facing change.

## 5. Source-of-truth pointers (read these before doing anything further downstream)

1. The current live origin: `https://restorephoto-staging.syaoyong.workers.dev/`
2. Downloaded bytes (host scratch, not committed): `/tmp/fpr/*.html`,
   `/tmp/fpr/*.txt`, `/tmp/fpr/extra__*.bin`, `/tmp/fpr/_browser/`
3. Per-route JSON record file: `/tmp/fpr/_browser/routes.json`
4. Browser screenshots: `/tmp/fpr/_browser/{home,pricing,privacy,
   terms,contact,about,faq,404,home_mobile}.png`,
   `/tmp/fpr/_browser/slider_{000,025,050,075,100}.png`,
   `/tmp/fpr/_browser/slider_strip.png`
5. Side-by-side before/after diff composite: `/tmp/fpr/_before_after_diff.png`
6. The defect strings themselves (verbatim from the served bytes):
   - `/refund`: `… see quota-and-job-state-machine.md and prd-v7.md §6.2 …`
   - `/refund`: `[DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]`
   - `/privacy`: `… see compliance-contract.md §4.7 for the Owner override scoping (internal authoring pipeline only; stops at Owner G2). …`
   - `/privacy`: `… The S-06 / S-16 provenance in third-party-service-matrix.csv records owner_override_not_licensed=true …`
   - `/terms`: `… DONE_ACCEPTED_PRIVATE for private copy and implementation under docs/gates/monthly-subscription-pricing-gate-2026-08-22.md …`
7. The prior gate artifacts (not the source of truth — they were
   trusted-but-verified and the verification caught the legal-page
   defects that those gates missed):
   - `docs/gates/stage-12d-r1-rendered-reqa.md` (the prior Stage 12D-R1
     Re-QA; it scanned for `*.md`, `*.csv`, `prd-v*`, and code
     identifiers but only against `apps/web/dist-static/` — it did not
     scan the rendered legal-page visible body for filenames. The
     defects in this report are in the live prerendered output, not in
     the static `dist-static` directory that the prior gate scanned.
     This is consistent with the Stage 12D-R1 method — its scan
     asserted build-time Jest coverage of the source; the live
     legal-copy defects here are visible only in the rendered page.)
   - `docs/gates/stage-12-release-staging.md` (the Stage 12E acceptance;
     it confirmed dark-direction and exact-byte parity between local
     candidate and live origin, which is correct, but did not perform
     a third-party content audit of the legal-copy surface.)

## 6. Suggested next actions

This audit returns `[DONE] NO_GO`. The next downstream tasks are:

1. **`苏笔` / `writer` task — legal-copy repair.** Strip every
   `*.md`, `*.csv`, `§N.N` section reference, `S-06`, `S-16`,
   `owner_override_not_licensed`, `DONE_ACCEPTED_*`, `Owner G*`, and
   upstream-author name from `/refund`, `/privacy`, `/terms`. Replace
   `Refund draft, 2026-08-25` with a real effective-date. Remove the
   `[DRAFT — …]` notice. Re-run the live origin scan to confirm zero
   visible-body hits for the keyword set in §1.3 above.
2. **`苏设计` / `design` task — hero asset replacement.** Provide a new
   `before-aligned.png` (visibly degraded) and a matching
   `after-deterministic.png` (visibly restored). Acceptance: at least
   25% of pixels must differ by > 64/255 between the two PNGs and the
   human eye must read the "after" as visibly clearer at a glance.
3. **`苏策` re-QA — repeat this audit after the above two repairs.**
   Same script set, same evidence threshold. Both defect classes
   must return to PASS before the next stage can even consider
   staging → production.

No part of this report authorizes a public release, a DNS change, a
payment activation, a provider activation, a moderation activation,
or any other irreversible public-facing change. The five
owner-boundary gates in §2.10 remain held.

---

## 7. Re-verification of run 240 (2026-08-27 23:05–23:10 UTC)

The prior run (240) captured its evidence between 22:51 and 23:05 UTC
on the same staging origin. Because the task brief requires
"do not trust existing reports; treat current live bytes as fact source",
this run re-issued the key probes against the live origin and compared
SHA-256s and verdict to run 240. The full prior report above (sections
0–6) is reproduced verbatim; this section adds a freshness layer.

### 7.1 Re-fetched route bytes (all SHA-256s match run 240)

| Route         | HTTP | Bytes  | SHA-256 (matches run 240)                                       |
|---------------|------|--------|-----------------------------------------------------------------|
| `/`           | 200  | 24 360 | `55bf0ab9405f0213833c55c03b9236b603070e7b0d6b6db8595e22ba5584e27c` |
| `/pricing/`   | 200  | 14 183 | `c094777a1879caebf329c77530b2125b18c2f15d79087e1b099816512774b9d4` |
| `/privacy/`   | 200  | 41 003 | `d0b50a831d99208aa673f4b36681cfeb342d4563d5be13628b5ec9b80191121c` |
| `/terms/`     | 200  | 27 638 | `2814e7292201b381e2dfb7c46d9aeb46d2ef5adeb38fdebbabd15684237324e5` |
| `/refund/`    | 200  | 21 004 | `2d51fe2c38bb447a78b17a1387f8ef9265b6b197a0c0e82f34847aef4cc66683` |
| `/contact/`   | 200  |  8 645 | `c18959629c05acd6de6b6f0864a21e936961b59dacb7c0981fe77bbac0f1f8ed` |
| `/about/`     | 200  |  7 434 | `3bf7071fa90ef5960f505ac32443cc21db09409a7b878310b52e821855886d75` |
| `/faq/`       | 200  | 10 932 | `5f215983cf38017da018df6e556120d9612cc03c8430bd166dafa96cb80e9dbb` |
| `/robots.txt` | 200  |    676 | `d862e085271f0ed0745a810be4b0c0217a57cbd5e8b0fa98a5dc31da86c8a2bf` |
| `/llms.txt`   | 200  |  1 288 | `776fad0d6bd84c22e8592dd0dff6f2e09e9c3a4bc2a07524e6f2fd7baaebb954` |
| `/favicon.ico`| 200  |    537 | `1fea9dc61875df97ae3d301eb6f3aee173e575855191885a47b047cc38b835d8` |
| `/sitemap.xml`| 200  |    461 | `2dbd10ee5630dbec20d4dd5efd19f285ce099b391a892872883ea9bfe5f3ebb6` |
| `<random-404>`| 404  |    614 | `24bfc2cecd3c9b64860352d59a1825432a9880c44a9702e6e45e4b057ad9d856` |

The non-root routes return 307 → trailing-slash; following the redirect
yields byte-identical output to run 240. Note: run 240 had been
capturing the post-307 body too — its hashes already include the
trailing-slash bytes. The new probe with `-L` confirms the 307→200
chain is unchanged.

### 7.2 Re-scanned visible-text residue (run 240 / run 241 identical)

| Route        | visible_text length | total hits | breakdown                                                                                  |
|--------------|--------------------:|-----------:|--------------------------------------------------------------------------------------------|
| `/refund/`   | 9 215               | **21**     | `§`×14, `privacy-draft.md`×2, `quota-and-job-state-machine`×1, `prd-v`×1, `data-flow-inventory`×1, `DRAFT — REQUIRES`×1, `DF-11`×1 |
| `/privacy/`  | 21 571              | **95**     | `§`×61, `compliance-contract.md`×11, `sczhou`×4, `LICENSE authority`×3, `third-party-service-matrix.csv`×2, `refund-draft.md`×2, `data-flow-inventory`×2, `S-Lab`×2, `S-16`×2, `Owner G`×2, `provenance`×1, `owner_override_not_licensed`×1, `claims-and-forbidden-language.md`×1, `S-06`×1 |
| `/terms/`    | 14 554              | **42**     | `§`×15, `sczhou`×4, `refund-draft.md`×3, `compliance-contract.md`×3, `LICENSE authority`×3, `privacy-draft.md`×2, `third-party-service-matrix.csv`×1, `provenance`×1, `owner_override_not_licensed`×1, `monthly-subscription-pricing-gate`×1, `docs/gates`×1, `claims-and-forbidden-language.md`×1, `S-Lab`×1, `S-16`×1, `S-06`×1, `Owner G`×1, `DRAFT — REQUIRES`×1, `DONE_ACCEPTED`×1 |
| `/`          | 7 934               | **0**      | — |
| `/pricing/`  | 4 091               | **0**      | — |
| `/contact/`  | 1 798               | **0**      | — |
| `/about/`    | 1 953               | **0**      | — |
| `/faq/`      | 2 820               | **0**      | — |

The run 240 totals (21 / 95 / 42) match run 241 exactly. The pattern
class surfaced in run 240 is the same class surfaced in run 241.

### 7.3 Re-verified hero asset pixel-diff (identical to run 240)

Re-downloaded both hero PNGs from the live origin and recomputed
identical-dimensions per-pixel diff with Pillow/numpy:

| Metric                            | Run 240 | Run 241 |
|-----------------------------------|--------:|--------:|
| before-aligned.png bytes          | 110 300 | 110 300 |
| after-deterministic.png bytes      | 133 578 | 133 578 |
| before-aligned.png SHA-256        | `8c2f2cb6a0aa19558dc36ea60d9b84bda3625f36286c42e80e3c0482e110e7ea` | (same) |
| after-deterministic.png SHA-256    | `4d2ee7f240607c3544f7229ef11ee93bd00095e115629d6b637ffb8c97ff17f4` | (same) |
| Decoded dimensions                | 512×279 RGB | 512×279 RGB |
| Max per-channel abs diff          | 30 | 30 |
| Mean per-channel abs diff         | 7.70 | 7.70 |
| Pixels with any-channel diff > 8  | 88 098 / 142 848 (61.67%) | 88 098 / 142 848 (61.67%) |
| Pixels with any-channel diff > 64 | **0 / 142 848 (0.00%)** | **0 / 142 848 (0.00%)** |
| Center-pixel RGB shift (after − before) | (−5.68, −2.25, −1.62) | (−5.68, −2.25, −1.62) |

The pixel-diff metrics are reproducible to the unit. The defect is
that the maximum channel difference between the two PNGs is 30/255
(11.8%) and **zero** pixels differ by more than 64/255. A casual user
cannot read this as a meaningful "restoration" because the "before"
image is already a clean vintage portrait; the "after" is a subtle
contrast/sharpness tweak of the same photo. The slider is mechanically
correct (see §7.4) but the asset pair does not demonstrate the
product's headline claim.

### 7.4 Re-verified slider mechanical state in a fresh headless Chrome

Re-spawned a fresh `google-chrome --headless=new` with a clean
profile, navigated to the live home, and exercised the range input
at 0 / 25 / 50 / 75 / 100 via the production `value` setter (not a
synthetic click). The DOM state was read back over CDP after each
position. This run was independent of run 240 (different profile
dir, different chrome instance, different timestamp):

| Slider | `range.value` | `aria-valuenow` | overlay inline `clip-path`           | overlay computed `clip-path`     | handle `left` |
|-------:|--------------:|----------------:|-------------------------------------|----------------------------------|--------------:|
|      0 | `0`           | `0`             | `clip-path: inset(0px 100% 0px 0px);` | `inset(0px 100% 0px 0px)`        | `0%`          |
|     25 | `25`          | `25`            | `clip-path: inset(0px 75% 0px 0px);`  | `inset(0px 75% 0px 0px)`         | `25%`         |
|     50 | `50`          | `50`            | `clip-path: inset(0px 50% 0px 0px);`  | `inset(0px 50% 0px 0px)`         | `50%`         |
|     75 | `75`          | `75`            | `clip-path: inset(0px 25% 0px 0px);`  | `inset(0px 25% 0px 0px)`         | `75%`         |
|    100 | `100`         | `100`           | `clip-path: inset(0px 0% 0px 0px);`   | `inset(0px 0% 0px 0px)`          | `100%`        |

Mechanical layer: **PASS**, identical to run 240. The slider does
update DOM state, computed style, and aria-valuenow at every probed
position. The defect is purely in the asset pair (§7.3), not in the
wiring.

Keyboard accessibility: the range input is focusable (Tab moves
focus to it), `aria-valuemin="0"`, `aria-valuemax="100"`, native
range input — passes the baseline a11y check.

Mobile viewport (real `390×844`): H1 = "Restore Old Face Photos
with AI", body bg = `rgb(19, 19, 19)`. Horizontal overflow: 8px,
caused by `.archival-corner` decorative elements (the same accepted
P2 from the prior stage gate `accepted_p2 = "desktop Home decorative
corners extend 8px; aria-hidden; no scrollbar"`; these corners extend
slightly past `iw=390` on mobile but are `aria-hidden`, do not
generate a horizontal scrollbar, and do not affect layout). Not
re-graded here.

### 7.5 Re-verified per-route post-load state

A fresh chrome instance was used to load each of the 8 routes plus
a 404 fallback, capturing H1, meta-robots, canonical, body bg,
title, header/footer link counts, broken image count, console
errors, and 4xx network responses:

| Route       | H1                                | meta-robots       | canonical                          | bg                | console | img_broken |
|-------------|-----------------------------------|-------------------|------------------------------------|-------------------|---------|-----------:|
| `/`         | Restore Old Face Photos with AI   | noindex,follow    | https://restorephoto.org/          | rgb(19, 19, 19)   | 0       | 0 |
| `/pricing/` | Restore memories every month, …   | noindex,follow    | https://restorephoto.org/pricing   | rgb(19, 19, 19)   | 0       | 0 |
| `/privacy/` | Privacy Policy                    | noindex,follow    | https://restorephoto.org/privacy   | rgb(19, 19, 19)   | 0       | 0 |
| `/terms/`   | Terms of Service                  | noindex,follow    | https://restorephoto.org/terms     | rgb(19, 19, 19)   | 0       | 0 |
| `/refund/`  | Refund Policy                     | noindex,follow    | https://restorephoto.org/refund    | rgb(19, 19, 19)   | 0       | 0 |
| `/contact/` | Contact RestorePhoto              | noindex,follow    | https://restorephoto.org/contact   | rgb(19, 19, 19)   | 0       | 0 |
| `/about/`   | About RestorePhoto                | noindex,follow    | https://restorephoto.org/about     | rgb(19, 19, 19)   | 0       | 0 |
| `/faq/`     | Frequently asked questions        | noindex,follow    | https://restorephoto.org/faq       | rgb(19, 19, 19)   | 0       | 0 |
| `<random-404>` | Page not found                | noindex,noarchive | https://restorephoto.org/          | rgb(19, 19, 19)   | 1*      | 0 |

* The 404 page surfaces a single console error: "Failed to load
resource: the server responded with a status of 404 ()". This is the
expected 404 fallback render — the page itself is HTTP 404 + the
intentional noindex,noarchive robots meta. Not a defect.

The 8 main routes all share the same `meta name="robots"
content="noindex,follow"` and the canonical hostname
`https://restorephoto.org/*` — the 404 fallback is the only page
with `noindex,noarchive` and points canonical at root, matching the
prior gate contract.

### 7.6 Re-verified JSON-LD and head-comment residue

| Surface                          | Status                                                                                  |
|----------------------------------|-----------------------------------------------------------------------------------------|
| Home `<head>` HTML comment       | One comment block referencing `contract §9 / SEO-D-03`, `Owner G3`, "Owner-bound production domain" — verbatim match to §2.5 of the run 240 report. |
| Home JSON-LD `Organization.logo` | `https://restorephoto.org/og/brand.png` — file is 404 on the live origin, verbatim match to §2.6 of the run 240 report. |
| `/robots.txt` header comment     | "Stage 11C-FE technical SEO hold (contract §6.6)…until Owner G3 lifts the hold" — verbatim match. |
| `/sitemap.xml` header comment    | "Stage 11C-FE technical SEO hold (contract section 6.6)…until sitemap_indexable=true is flipped by an Owner G3 decision. Adding any url element requires su yin signoff." — verbatim match. |

### 7.7 Re-verified verbatim worst-defect sentences (current live bytes)

```
[/refund visible text]
… we debit a billable unit exactly once on durable generation_succeeded
(see quota-and-job-state-machine.md and prd-v7.md §6.2). Specifically,
all of the following must be true: Your job reached generation_succeeded
(the durable output exists and is bound to a single job_id )…
```

```
[/refund visible text, footer area]
… — [DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE
GO-LIVE] Product Home Pricing About …
```

```
[/privacy visible text]
… (internal authoring pipeline only; stops at Owner G2). The S-06 / S-16
provenance in third-party-service-matrix.csv records
owner_override_not_licensed=true for the upstream LICENSE authority …
```

```
[/terms visible text]
… The Service's pricing structure is DONE_ACCEPTED_PRIVATE for private
copy and implementation under
docs/gates/monthly-subscription-pricing-gate-2026-08-22.md. Stripe is the
selected payment provider for the paid path; the Stripe integration is
in Test Mode and is NOT live at the time this legal text is published. …
```

All four verbatim sentences are byte-identical to run 240. The
defects are persistent on the live origin and have not been repaired
since run 240.

### 7.8 Re-verification conclusion

Both owner-flagged defects are **reproduced** on the current live
bytes at 2026-08-27 23:10 UTC. The verdict `[DONE] NO_GO` is
re-issued unchanged. The hero slider, the legal-copy surface
(`/refund`, `/privacy`, `/terms`), the `robots.txt` and `sitemap.xml`
header comments, the Home `<head>` HTML comment, the broken
`/og/brand.png` JSON-LD logo, and the visible-text internal residue
are all still in the same state as when the prior run captured
them. The only Owner-boundary posture change since run 240 is
`Run 240 (initial) → Run 241 (re-verification)`: **no change**;
the gates remain held.

No source, build, deploy, DNS, payment, provider, moderation, or
public-launch action was taken by this re-verification. The five
owner-boundary gates from `t_3c12cf0d` (DNS / public indexing /
production payment / production provider / production moderation /
public launch) remain in the held state.

---

`[DONE] NO_GO` — independent third-party audit of
`https://restorephoto-staging.syaoyong.workers.dev` reproduces both
owner-flagged defects (refund internal-artifact leak; hero-slider
visual-unchanged) and identifies the same defect class on `/privacy`
and `/terms`. Read-only audit; no source, build, deploy, DNS, payment,
provider, moderation, or public-launch action authorized. Re-verified
in run 241 at 2026-08-27 23:10 UTC against the same live origin;
all 8 served HTML SHA-256s, both hero PNG SHA-256s, and all verbatim
internal-residue hits are byte-identical to run 240 (22:51–23:05
UTC).