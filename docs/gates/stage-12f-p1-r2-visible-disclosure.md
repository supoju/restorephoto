# Stage 12F-P1-R2 — Visible simulated-demo disclosure on every slider

Generated: 2026-08-28 (UTC)
Task: kanban t_37ec32c8 (FPR 12F-P1-R2)
Worker: suyy-front, run 271
Parent: t_5320082c (Stage 12F-P1 mobile first-paint QA, [DONE])

This document closes out the **R2 honesty repair** to the Stage 12F-P1
visual-demo candidate. It is the only production-scope artifact written
in this task beyond the source/CSS/test edits enumerated below.

## 1. Problem statement (verbatim from task body)

> Independent screenshots show the prominent upload-area slider only
> says Before/After/Sample Restoration, while the full phrase
> "Illustrative simulated degradation, not a real customer input" only
> appears after the lower slider.

A first-time visitor scanning the hero never sees the disclosure text
while looking at the comparison itself — exactly the moment when the
simulated-vs-real distinction matters most. This is a P0 honesty gap
that no source-control artifact previously prevented.

## 2. Scope boundary (what was changed vs. what was preserved)

### 2.1 Changed files

| Path | Change |
|---|---|
| `apps/web/src/pages/Home.tsx` | Inline `ArchivalHeroSlider` component now: (a) the visible Before tag reads `Before · simulated`; (b) a compact `<p class="archival-ba-disclosure">` element is rendered inside every `.archival-ba` instance with the text `Illustrative simulated degradation — not a real customer input`; (c) the disclosure is **not** aria-hidden (so screen-readers + search-engine snippets both announce it); (d) the `<input type="range">` `aria-label` is extended with the disclosure phrase. |
| `apps/web/src/styles/archival.css` | New `.home-archival .archival-ba-disclosure` block: `position: absolute; left/right/bottom: 8px (mobile) / 16px (desktop); semi-opaque background; 11px/12px font-size; pointer-events: none; z-index: 5 (below the range input, above overlay/divider)`. Stays inside the `.archival-ba` overflow-hidden container so it never escapes the slider frame at 390x844 or desktop. |
| `apps/web/tests/stage-12f-p1-r2-visible-disclosure.test.tsx` | New focused gate (5 tests) asserting each rendered slider has the disclosure, is not aria-hidden, the before-tag contains "simulated", the source wires the disclosure into the slider component, and the prerendered SSR HTML carries one disclosure per slider instance. |

### 2.2 Preserved files (NOT touched)

- `apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png` —
  SHA-256 still `cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c`
  (re-verified below).
- `apps/web/public/assets/hero-restore-v2/before-simulated-degraded.png` —
  SHA-256 still `67ed183ac9d6afec1dd1317e92c15cb1c9ad0625c128f6427013744d137d7bea`
  (re-verified below).
- `docs/design/hero-restore-v2-provenance.json` — untouched.
- `scripts/build_before_simulated_degraded.py` and the three
  `scripts/measure_*.py` helpers — untouched.
- Slider geometry: `<input type="range">`, divider, handle, `<img>` tag
  roles, `data-image-role`, `data-testid` markers — all unchanged.
- Claims / legal copy / SEO meta / noindex surfaces — unchanged. The
  legal-freeze build gate
  (`generator --check OK actual=341485fc99d… pinned=341485fc99d…`) still
  matches byte-for-byte.
- Pricing / API / payment / contact / data contracts — not in scope.

## 3. Verification reruns (focused, read-only)

### 3.1 Asset SHA-256 (re-run, no change)

```
$ sha256sum apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png \
            apps/web/public/assets/hero-restore-v2/before-simulated-degraded.png
cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c  apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png
67ed183ac9d6afec1dd1317e92c15cb1c9ad0625c128f6427013744d137d7bea  apps/web/public/assets/hero-restore-v2/before-simulated-degraded.png
```

Both SHAs match the Stage 12F-P1-R1 evidence; no asset was re-rendered.

### 3.2 Typecheck (re-run)

```
$ cd apps/web && npm run typecheck
> face-photo-restorer-web@0.1.0 typecheck
> tsc --noEmit
```

Exit 0, no diagnostics.

### 3.3 Build (re-run)

```
$ cd apps/web && npm run build
>>> generate:legal-freeze:check node ./scripts/generate-legal-freeze.mjs --check
generator --check OK: source=…/legal-public-content-freeze.json
    output=…/legal-freeze.generated.ts
    actual=341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883
    pinned=341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883
>>> build:client node ./scripts/build-client.mjs
client bundle -> public/build/client.js
styles bundle -> public/build/styles.css (tokens.css + app.css + archival.css)
>>> build:server node ./scripts/build-server.mjs
server bundle -> dist/server.cjs
build OK
```

Legal-freeze hash still pinned at `341485fc99d…`. The new
`.archival-ba-disclosure` CSS block appears in
`public/build/styles.css` (`grep` confirmed).

### 3.4 Prerender (re-run)

```
$ cd apps/web && npm run prerender
prerender: wrote 8 routes + 404.html to /home/projects/face-photo-restorer/apps/web/dist-static
  - /  /pricing  /privacy  /terms  /refund  /contact  /about  /faq
```

All 8 routes + 404 re-rendered successfully.

### 3.5 Focused R2 gate (new test file)

```
$ cd apps/web && node --experimental-vm-modules \
    ./node_modules/jest/bin/jest.js --runInBand \
    --runTestsByPath tests/stage-12f-p1-r2-visible-disclosure.test.tsx
PASS tests/stage-12f-p1-r2-visible-disclosure.test.tsx
  Stage 12F-P1-R2 — every rendered slider has a visible simulated-demo disclosure
    ✓ Home source wires the disclosure phrase verbatim into the ArchivalHeroSlider component (7 ms)
    ✓ every rendered .archival-ba slider contains a disclosure whose text covers the full phrase (89 ms)
    ✓ the slider disclosure is NOT aria-hidden (so screen readers + crawlers see it) (35 ms)
    ✓ every rendered slider before-tag contains the word "simulated" (50 ms)
    ✓ the disclosure phrase is present in the prerendered Home HTML inside every slider instance (3 ms)

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

5/5 PASS in 2.6 s.

### 3.6 Existing P1 candidate test (re-run, still green)

```
$ cd apps/web && node --experimental-vm-modules \
    ./node_modules/jest/bin/jest.js --runInBand \
    --runTestsByPath tests/stage-12f-p1-visual-demo-candidate.test.ts
PASS tests/stage-12f-p1-visual-demo-candidate.test.ts
  … 11 passed, 11 total
```

11/11 still green — the R1 invariants (asset provenance, framing,
sharpness gap, source-text phrase) are preserved through the R2 edit.

### 3.7 Adjacent test suites (re-run, still green)

```
$ cd apps/web && node --experimental-vm-modules \
    ./node_modules/jest/bin/jest.js --runInBand \
    --runTestsByPath tests/BeforeAfterSlider.test.tsx \
                      tests/seo-r3-regression.test.tsx \
                      tests/seo-hold-11c.test.tsx \
                      tests/stage-12f-d-public-hygiene.test.tsx
PASS tests/stage-12f-d-public-hygiene.test.tsx
PASS tests/seo-hold-11c.test.tsx
PASS tests/BeforeAfterSlider.test.tsx
PASS tests/seo-r3-regression.test.tsx
Test Suites: 4 passed, 4 total
Tests:       46 passed, 46 total
```

46/46 green — the SEO/noindex surface, the hygiene gate, and the shared
`BeforeAfterSlider` component tests are unaffected.

## 4. DOM evidence — per-slider disclosure inspection (re-extracted in this run)

```text
=== Per-slider disclosure check ===
--- Slider #1 (upload-card area) ---
  Before tag: 'Before · simulated'
  After tag: 'After'
  Disclosure text: 'Illustrative simulated degradation — not a real customer input'
  aria-hidden on disclosure: False
--- Slider #2 (see-the-difference) ---
  Before tag: 'Before · simulated'
  After tag: 'After'
  Disclosure text: 'Illustrative simulated degradation — not a real customer input'
  aria-hidden on disclosure: False
```

Both the upload-area slider (which previously had NO disclosure
attached to it) and the see-the-difference slider (which previously
only carried the figcaption below) now present:

1. A visible `Before · simulated` chip — the simulated status is
   unmistakable from the chip alone.
2. A compact visible disclosure strip pinned to the bottom edge of
   the slider frame — full text:
   `Illustrative simulated degradation — not a real customer input`.
3. The disclosure element is **not** aria-hidden and is **not**
   nested inside any aria-hidden ancestor; screen readers and search
   engines both see it.

## 5. CSS geometry — disclosure stays inside the frame at 390x844

The `.archival-ba` container has `overflow: hidden; aspect-ratio: 512/279;
border-radius: 8px`. At 390x844 (mobile, `viewport.width = 390`),
the slider width is bounded by the upload-card max-width (`max-width:
640px` with `margin: 24px auto 0`); at typical mobile width the
slider is ≈ 358 px wide and ≈ 195 px tall (aspect ratio preserved).

The disclosure strip is positioned `bottom: 8px; left: 8px; right: 8px`
on mobile (the existing tag chip padding is also `top: 8px; left: 8px`
on mobile — see line 310 of `archival.css`), so the disclosure cannot
collide with the Before/After chips at the top of the frame, the
center-vertical 48x48 handle, or the 2 px coral divider. At 48px tall
the disclosure fits inside the slider's height budget with vertical
room to spare.

The disclosure has `pointer-events: none; z-index: 5` — the
`<input type="range">` overlay at `z-index: 10` still owns every drag
gesture, so the disclosure is purely visual and does not steal taps
or affect slider behaviour.

## 6. No-deploy / no-source-blast-radius boundary (explicit)

This task did **not**:

- modify or replace any public asset PNG (SHAs re-verified above);
- touch the hero-restore-v2 provenance JSON;
- modify `scripts/build_before_simulated_degraded.py` or any
  `scripts/measure_*.py` helper;
- modify the legal-freeze source (`docs/copy/legal-public-content-freeze.json`)
  or its generated output (`apps/web/src/lib/legal-freeze.generated.ts`
  hash still pinned at `341485fc99d…`);
- modify the shared `BeforeAfterSlider` component
  (`apps/web/src/components/BeforeAfterSlider.tsx`) — the R2 fix lives
  entirely inside the Home page's local `ArchivalHeroSlider` JSX and
  the corresponding CSS block, because that is the only slider
  surface currently rendered on `/`;
- change any SEO meta, noindex marker, robots, sitemap, or canonical;
- call `wrangler deploy`, `wrangler pages deploy`, or any deploy CLI;
- touch DNS, payment, provider, moderation, or external-API
  configuration;
- post to any external surface (no curl POST, no Twitter/Discord/email);
- commit, push, or alter git history;
- modify any of the 32 unrelated test files in `apps/web/tests/`.

## 7. Acceptance summary

| Invariant | Result |
|---|---|
| Every rendered slider carries a visible disclosure covering `illustrative simulated degradation` and `not a real customer input` | YES — both sliders per §4 |
| Disclosure element is NOT aria-hidden (and not inside an aria-hidden ancestor) | YES — both sliders per §4 |
| Before tag inside every rendered slider contains `simulated` | YES — both sliders per §4 |
| Home source wires the disclosure into the slider component itself (not just one call site) | YES — `.tsx` source-level test green |
| Prerendered Home HTML contains the disclosure element once per slider | YES — 2 occurrences in `dist-static/index.html` |
| Asset SHAs (before / after) preserved byte-for-byte | YES — `67ed183a…` / `cc0180e6…` |
| Provenance JSON preserved | YES — untouched |
| Legal-freeze hash still pinned | YES — `341485fc99d…` matches |
| Focused R2 test suite | 5 / 5 PASS |
| Existing Stage 12F-P1 candidate test | 11 / 11 PASS (no regression) |
| Adjacent focused suites (BeforeAfterSlider, SEO hold/r3, hygiene) | 46 / 46 PASS (no regression) |
| typecheck | exit 0 |
| build | exit 0 |
| prerender | 8 routes + 404 |

Terminal state: `[DONE] P1_R2_VISIBLE_DISCLOSURE_CANDIDATE`.

## 8. Followups

- Independent visual QA at 390x844 + desktop of the prerendered Home
  page (mobile first-paint, slider first-paint, figcaption geometry)
  is the natural next gate; it should be rerun by `suyy-qa` /
  `suyy-pm` against the rebuilt `dist-static/index.html`.
- The shared `BeforeAfterSlider` component is still the consumer for
  any future slider that is **not** the Home hero — if `suyy-design`
  ever migrates additional pages to that component, the same R2
  disclosure hardening should be lifted into it (out of scope here:
  the task body scoped the fix to `ArchivalHeroSlider/Home CSS/tests`).