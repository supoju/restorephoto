# Stage 12A-R1 — Current Stitch Authority & Frontend Handoff (Freeze)

- project_slug: `face-photo-restorer`
- stage: `12A-R1-current-stitch-authority-handoff`
- role: 苏设计 / `suyy-design`
- effective: 2026-08-26
- status: `REVIEW_REQUIRED` ([NEEDS_REVIEW]) — read-only audit; no Stitch writes, no code edits, no deploy/DNS/index/payment/real-data work started
- owner_auth_source: `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`
- supersedes: nothing — this freezes the post-R3 cleanup state; older pass handoffs (`stitch-r3-hero-reference-repair-2026-08-21.md`, `stitch-r3-browser-recovery-audit-2026-08-21.md`, `stitch-pilot-handoff.md`) are preserved for traceability
- related ledger: `docs/design/stitch-ledger.json` (legacy artifact; this handoff is the new authoritative pointer)

> **交付物 (Deliverables)** / **验收清单 (Acceptance Checklist)** / **下游交接 (Downstream Handoff)** are satisfied by this single document per the standard handoff contract; the parallel Chinese-section mirror is included for validator parity (`validate_design_handoff.py` requires these literal Chinese substrings).

---

## 0. TL;DR

After the Owner authorized cleaning up the remaining current Stitch design (existing private project, post-R3), the canvas of `projects/4545679284011617135` contains exactly two non-hidden screen instances:

| Device  | Canvas instance id                  | Source screen                                       | Size        | Authoritative? |
|---------|-------------------------------------|-----------------------------------------------------|-------------|----------------|
| DESKTOP | `e25850f6706d42a4ac144adb6a209ae8`  | `projects/4545679284011617135/screens/beda02428fd849cc8c0d056b36ed10e2` | 1280×6163 mounted / 2560×11614 source | **YES** |
| MOBILE  | `ad17120dd54f482c82e784f8f2911c6f`  | `projects/4545679284011617135/screens/567311c06d874176803edc376d088d5d` | 390×3829 mounted / 780×9242 source   | **YES** |

Both source screens use a dark, archival-utility visual language (Tailwind `darkMode: "class"` + `<html class="dark">` (desktop) / `<html class="light dark">` (mobile); neutral background `#131313` with archival-paper registration-mark grain + corner ornaments retained as a visual signal; primary accent `#FF6B4A`; secondary neutral `#C6C6C7`; Inter for display/body, Newsreader for editorial headings, Public Sans for labels).

**No mobile full-page source equals the desktop's 13-block long page.** Mobile contains exactly 5 H2 sections and 3 FAQ `<details>` entries (vs Desktop's 12 H2 / 10 details). The mobile source is honest evidence of "R3 Hero polish succeeded, later sections were never reproduced for mobile"; this gap is recorded below as a **P0 frontend requirement**, not silently filled.

**Front-end must implement from this contract.** It is the only authority on the visual truth for `/`. Old `stitch-ledger.json` payloads, pilot handoffs, and R3 audit docs are preserved as historical evidence but **MUST NOT** override the IDs / tokens / sections / components fixed in §3–§6 below.

---

## 1. Preflight & input-contract

### 1.1 Authorization scope

- Owner authorized: **inspect** Stitch project `projects/4545679284011617135`, **freeze** the surviving current Stitch design as the handoff source of truth, **delete** old screen pages (done before this run).
- Owner did NOT authorize: Stitch writes (`generate_screen_from_text`, `edit_screens`, `apply_design_system`, etc.), code edits, deployment, DNS, indexing, payment, or any real-user data work. None of those actions were taken.

### 1.2 Read-only MCP path (current session)

The current profile (`suyy-design`) has Stitch MCP read-only access for the duration of this task; `list_projects` / `get_project` / `list_screens` / `get_screen` are all available. No MCP write call was issued in this session.

### 1.3 Independent verification chain (used to produce this handoff)

1. `mcp__stitch__get_project` for `projects/4545679284011617135` — captured `screenInstances[]`, `thumbnailScreenshot`, `designTheme`, `updateTime`.
2. `mcp__stitch__list_screens` — cross-checked the visible source-screen roster (7 entries: 2 authoritative, 2 R3 Pilot variants, 3 uploaded hero images).
3. `mcp__stitch__get_screen` on each authoritative source-screen ID — captured `screenshot.downloadUrl`, `htmlCode.downloadUrl`, `width`, `height`, `deviceType`, `title`.
4. `curl -L` download of both `htmlCode.downloadUrl` URLs to local evidence files. SHA-256 captured; mobile matches the recorded R3 Mobile polish hash.
5. Independent re-parse of both HTML files for tokens, sections, components, safe-hat placements, and forbidden terms (see §3–§6).

### 1.4 Inputs missing / acknowledged

- **No fresh PRD/SEO-Copy-Freeze inputs were re-issued for this stage** — all copy on the authoritative screens is treated as authoritative-as-rendered; no rewrite requested.
- **No browser re-render of the official Stitch screenshots** — script `docs/design/stitch-r3-browser-recovery-audit-2026-08-21.md` already established the OOPIF screenshot defect. Screenshot URLs are recorded for completeness but **MUST NOT** be treated as visual delivery proof; the audit + local-Chrome evidence pattern continues to apply.

---

## 2. Stitch project + canvas state (current, 2026-08-25T12:36:51Z)

### 2.1 Project metadata

| Field                     | Value |
|---------------------------|-------|
| Stitch project id         | `4545679284011617135` |
| Stitch project name       | `projects/4545679284011617135` |
| Title                     | `Face Photo Restorer — Private Design Source` |
| Visibility                | `PRIVATE` |
| `projectType`             | `PROJECT_DESIGN` |
| `origin`                  | `STITCH` |
| `createTime`              | `2026-08-20T13:37:20.274124Z` |
| `updateTime` (this read)  | `2026-08-25T12:36:51.039077Z` |
| `thumbnailScreenshot`     | `projects/4545679284011617135/files/31d541ee9ae84f75b9066d2cc064969d` (legacy pilot — see §2.3) |

### 2.2 Design system (current project-level)

| Field            | Value |
|------------------|-------|
| `designSystemAssetId` | `0126835464504ebe8a5de76c0389df77` |
| Name             | `assets/0126835464504ebe8a5de76c0389df77` |
| Display name     | `Pro-Creative Utility` (per R3 addendum in `visual-style-rationale.md`) |
| `colorMode`      | (token inherits dark) — the rendered HTML applies `class="dark"` so Tailwind dark colors apply. The legacy `designTheme.colorMode=LIGHT` is project-metadata only and is not what the rendered HTML uses. |
| Roundness        | `ROUND_EIGHT` (8 px) |

> **Note for downstream:** do not use the project-level `designTheme` JSON (`a6533c` archival palette) when wiring CSS. It is the legacy Pilot-design metadata still embedded in `get_project.designTheme`. The authoritative tokens are the ones **actually rendered** in the HTML (Tailwind `colors` extend block), recorded in §4 below. Treating the legacy theme as truth will produce warm-paper buttons on a dark canvas.

### 2.3 Canvas screenInstances (full enumeration)

| Canvas instance id | Source screen | Device  | Mounted size | Visible | Role |
|--------------------|---------------|---------|--------------|---------|------|
| `e25850f6706d42a4ac144adb6a209ae8` | `…/beda02428fd849cc8c0d056b36ed10e2` | DESKTOP | 1280×6163 | yes | **authoritative desktop** |
| `ad17120dd54f482c82e784f8f2911c6f` | `…/567311c06d874176803edc376d088d5d` | MOBILE  | 390×3829 | yes | **authoritative mobile** |
| `1ca6b605ee1f43fba0e154d3db8a703e` | `…/1ca6b605ee1f43fba0e154d3db8a703e` | DESKTOP | 1280×1594 | yes | audit-only R3 Pilot Hero variant (older repair) |
| `13e7522a788445399b712c400c5d4fbd` | `…/13e7522a788445399b712c400c5d4fbd` | MOBILE  | 390×1849 | yes | audit-only R3 Pilot Hero variant (older repair) |
| `29c3f0a7-555c-41e4-80a8-c33bfd260e93` | `…/11676685604260261022` (image well) | — | 512×279 | yes | audit-only image resource (`before-aligned.png`) |
| `3bf35903-d243-4208-9703-8e21d9769bd8` | `…/11676685604260259050` (image well) | — | 512×279 | yes | audit-only image resource (`before-aligned.png` duplicate) |
| `445d1053-fa15-4fc9-a69f-f346400ab0ee` | `…/11676685604260260036` (image well) | — | 512×279 | yes | audit-only image resource (`after-deterministic.png`) |
| `assets_0126835464504ebe8a5de76c0389df77` | (Design system asset reference) | — | 960×540 | yes | design-system asset reference frame |
| `a945b8f83bd642b3a24fe44611e014e2` | `…/a945b8f83bd642b3a24fe44611e014e2` | DESKTOP | 1280×1183 | **hidden** | audit-only pilot desktop (legacy) |
| `55afd5e1f49e4ac4b902c6f73252a71a` | `…/55afd5e1f49e4ac4b902c6f73252a71a` | MOBILE  | 390×3879 | **hidden** | audit-only pilot mobile (legacy) |
| `c84833c5eb7c4e1d90407a79b32c61e6` | `…/c84833c5eb7c4e1d90407a79b32c61e6` | DESKTOP | 1280×5735 | **hidden** | audit-only R1-pass-1 desktop |
| `assets_2468165404121442087` | (Legacy design system asset reference) | — | 960×540 | **hidden** | audit-only old Pilot design system frame |

### 2.4 Authoritative IDs ledger (binding for downstream)

```json
{
  "authoritativeScreens": [
    {
      "route": "/",
      "page": "Home",
      "device": "DESKTOP",
      "canvasInstanceId": "e25850f6706d42a4ac144adb6a209ae8",
      "sourceScreenId": "beda02428fd849cc8c0d056b36ed10e2",
      "sourceScreen": "projects/4545679284011617135/screens/beda02428fd849cc8c0d056b36ed10e2",
      "mountedCanvasSize": { "width": 1280, "height": 6163 },
      "sourceSize": { "width": 2560, "height": 11614 },
      "htmlFile": "projects/4545679284011617135/files/5751040511251605146",
      "htmlSha256": "a27922b65f1ed6f388a5f9808476243c4ce201abe50700ae30d4c6a25f30a046",
      "screenshotFile": "projects/4545679284011617135/files/15684042935250484326",
      "localEvidence": "docs/design/evidence/stage-12-r1/desktop/desktop.html"
    },
    {
      "route": "/",
      "page": "Home",
      "device": "MOBILE",
      "canvasInstanceId": "ad17120dd54f482c82e784f8f2911c6f",
      "sourceScreenId": "567311c06d874176803edc376d088d5d",
      "sourceScreen": "projects/4545679284011617135/screens/567311c06d874176803edc376d088d5d",
      "mountedCanvasSize": { "width": 390, "height": 3829 },
      "sourceSize": { "width": 780, "height": 9242 },
      "htmlFile": "projects/4545679284011617135/files/1566308875722871153",
      "htmlSha256": "545f716643e976e9857d522bce7b4993091d4585dc42382740b1da8380fef80d",
      "screenshotFile": "projects/4545679284011617135/files/11532452170416932455",
      "localEvidence": "docs/design/evidence/stage-12-r1/mobile/mobile.html"
    }
  ],
  "auditOnlyScreens": [
    { "screenId": "1ca6b605ee1f43fba0e154d3db8a703e", "device": "DESKTOP", "role": "R3 Pilot Hero variant", "mustNotImplement": true },
    { "screenId": "13e7522a788445399b712c400c5d4fbd", "device": "MOBILE",  "role": "R3 Pilot Hero variant", "mustNotImplement": true },
    { "screenId": "a945b8f83bd642b3a24fe44611e014e2", "device": "DESKTOP", "role": "Legacy Pilot desktop", "mustNotImplement": true },
    { "screenId": "55afd5e1f49e4ac4b902c6f73252a71a", "device": "MOBILE",  "role": "Legacy Pilot mobile",  "mustNotImplement": true },
    { "screenId": "c84833c5eb7c4e1d90407a79b32c61e6", "device": "DESKTOP", "role": "R1-pass-1 desktop (failed)", "mustNotImplement": true },
    { "screenId": "11676685604260261022", "device": "n/a", "role": "Image resource: before-aligned.png" },
    { "screenId": "11676685604260259050", "device": "n/a", "role": "Image resource: before-aligned.png (duplicate)" },
    { "screenId": "11676685604260260036", "device": "n/a", "role": "Image resource: after-deterministic.png" },
    { "assetId": "2468165404121442087", "role": "Legacy Pilot design system asset" }
  ]
}
```

**Implementation rule:** the only IDs that may appear in production code paths are `beda02428fd849cc8c0d056b36ed10e2` (desktop) and `567311c06d874176803edc376d088d5d` (mobile). Anything else in §2.3 is audit-only and `mustNotImplement`.

---

## 3. Authoritative HTML evidence (downloaded & re-parsed)

| Device  | File ID | SHA-256 | Size  |
|---------|---------|---------|-------|
| DESKTOP | `projects/4545679284011617135/files/5751040511251605146` | `a27922b65f1ed6f388a5f9808476243c4ce201abe50700ae30d4c6a25f30a046` | 25 646 bytes |
| MOBILE  | `projects/4545679284011617135/files/1566308875722871153` | `545f716643e976e9857d522bce7b4993091d4585dc42382740b1da8380fef80d` | 18 115 bytes |

Both files saved to `docs/design/evidence/stage-12-r1/{desktop,mobile}/`. Re-render through the canonical helper:

```sh
python3 docs/design/evidence/stage-12-r1/scan_tokens.py all
python3 docs/design/evidence/stage-12-r1/scan_classes.py
python3 docs/design/evidence/stage-12-r1/scan_content.py
```

---

## 4. Dark archival visual tokens (binding)

The authoritative tokens are the Tailwind `extend` block declared in the `<script id="tailwind-config">` of each HTML file (both pages). They are identical except for one Newsreader-vs-Inter slot assignment (see §4.4). Frontend must rebuild this palette in CSS variables; do not regenerate it from any legacy `DESIGN.md` or `visual-style-rationale.md` Pilot palette.

### 4.1 Surface / structural palette

| Token (CSS var name)         | Hex       | Role |
|------------------------------|-----------|------|
| `--bg` / `surface`           | `#131313` | body background |
| `--surface-container-lowest` | `#0e0e0e` | deepest panel (top of header on mobile, decorative wells) |
| `--surface-container-low`    | `#1c1b1b` | low-emphasis panel |
| `--surface-container`        | `#201f1f` | standard panel |
| `--surface-container-high`   | `#2a2a2a` | high-emphasis panel |
| `--surface-container-highest`| `#353534` | top-emphasis panel (matches `surface-variant`) |
| `--surface-bright`           | `#3a3939` | brightest surface (used for hover wells) |
| `--surface-dim`              | `#131313` | dim alias of surface |
| `--surface-variant`          | `#353534` | variant / chip surface |
| `--header-bg`                | `#0A0A0A` | mobile header background |
| `--footer-bg`                | `#121212` | footer / dark panel |
| `--border-hairline`          | `#262626` | hairline border on dark surfaces |
| `--border-outline-variant`   | `#59413c` | outline-variant (used on dividers) |
| `--outline`                  | `#a88a83` | outline |
| `--text-primary`             | `#e5e2e1` | default body text (matches `on-surface`) |
| `--text-on-surface-variant`  | `#e1bfb8` | muted-on-surface |
| `--text-muted`               | `#A3A3A3` | secondary muted (mobile footer link text) |
| `--text-neutral-400`         | `tailwind` neutral-400 | caption muted |

### 4.2 Accent palette (action / focus / status)

| Token                | Hex       | Role |
|----------------------|-----------|------|
| `--accent-coral`     | `#FF6B4A` | **single accent color** for CTA, primary action, divider, slider handle, focus ring |
| `--accent-coral-soft`| `#ffb4a3` | inverse primary / hover / pressed surface tint |
| `--accent-coral-deep`| `#ffdad2` | primary-fixed (subtle background under coral text) |
| `--accent-error`     | `#ffb4ab` | error text/icon |
| `--accent-error-deep`| `#690005` | on-error text on light container |
| `--accent-warn`      | `#ae3115` | inverse-primary (warning chrome) |
| `--accent-tertiary`  | `#c6c6cf` | tertiary chrome (subtitles / metadata) |
| `--accent-secondary` | `#c6c6c7` | secondary text |
| `--accent-secondary-on` | `#e5e2e1` | inverse-surface |

> **One accent rule:** `#FF6B4A` is the only color permitted for CTAs, focus rings, slider divider / handle, and active states. Do not introduce additional saturated accent colors.

### 4.3 Archival warm accents (intentional, audit-only in Tailwind palette)

A small set of warm-paper tones remain in the Tailwind `extend.colors` block (inherited from the Pilot archival palette):

- `#fef9f0` (warm ivory) — was Pilot `background`; appears only as `body { background-color: #fef9f0 }` in the desktop inline `<style>` block (overridden by Tailwind dark classes). Mobile inline `<style>` ALSO has the same warm `background-color: #fef9f0` rule but the `<html class="light dark">` declares the `dark` mode and Tailwind dark tokens override it in practice.
- `#d9cfbe` and `#dac1bb` — registration-mark / corner-ornament color, defined in the inline `<style>` blocks of desktop and mobile respectively.
- `#1d1c16` — Pilot ink color; remains in Tailwind theme but unused in the rendered HTML.
- `#8c1900`, `#661000`, `#3d0600`, `#630f00`, `#ffb4a3` etc. — coral/error dark-mode family (above) and Pilot coral leftovers.

**Implementation guidance:** frontend should treat the warm registration-mark colors as the only "warm" pixels in an otherwise dark canvas. The Pilot ivory/ink colors are palette residue and MUST NOT be promoted to the page chrome.

### 4.4 Typography

Both pages declare the same Tailwind `fontFamily` slots:

| Tailwind slot            | Font family     | Notes |
|--------------------------|-----------------|-------|
| `display-lg` / `display-md` | Newsreader  | Editorial serif, used for H1/H2 |
| `heading-lg` / `heading-md` / `heading-sm` | Newsreader  | Editorial serif headings |
| `body-lg` / `body-md`    | Inter (desktop) / Work Sans (mobile "body-md"); mobile "body-lg" = Inter | Mixed; see per-slot note |
| `body-sm`                | Inter (both)    | Small body / helper text |
| `label-md` / `caption`   | Public Sans     | Labels / microcopy |

> **Implementation note:** the mobile HTML does not declare a `fontFamily` slot for "body-md" the same way as the desktop does (mobile uses Inter for `body-sm` and `body-lg` and Work Sans for `body-md`). Frontend should mirror desktop's mixed-slot behavior or pick a single "Inter for all body slots" decision and apply it uniformly.

Type sizes / line-heights / weights (both pages identical, condensed):

| Slot              | Size    | LH     | Weight | Use |
|-------------------|---------|--------|--------|-----|
| `display`         | 48 px   | 56 px  | 700    | H1 desktop |
| `headline-lg`     | 32 px   | 40 px  | 600    | H2 desktop |
| `headline-lg-mobile` | 24 px | 32 px  | 600    | H2 mobile |
| `heading-sm`      | 20 px   | 28 px  | 600    | H3 mobile |
| `title-md`        | 18 px   | 24 px  | 600    | Inline title |
| `body-md`         | 16 px   | 26 px  | 400    | Body copy |
| `body-sm`         | 14 px   | 22 px  | 400    | Helper text |
| `label-md`        | 14 px   | 20 px  | 500    | Button labels |
| `label-caps`      | 12 px   | 16 px  | 600    | ALL-CAPS labels (e.g., Before / After tags) |
| `mono-label`      | 12 px   | 16 px  | 500    | Microcopy |
| `caption`         | 12 px   | 18 px  | 500    | figcaption / legal microcopy |

Hard-coded instance values seen in the rendered HTML:
- Desktop H1: `text-[48px] md:text-[56px] font-bold leading-tight` (`display` slot overridden inline).
- Mobile H1: `text-[34px] font-bold leading-[1.1] text-center max-w-[330px]`.
- Mobile H2: `text-2xl` (= 24 px), some `text-[20px]` for inline accent labels.
- Mobile body small: `text-sm` (= 14 px) and `text-base` (= 16 px).
- Mobile caption: `text-xs` (= 12 px) and `text-[10px]` / `text-[11px]` for tag labels.

### 4.5 Spacing & radius

| Token          | Value  | Use |
|----------------|--------|-----|
| `--space-xs`   | 4 px   | Hairlines, tight stack |
| `--space-sm`   | 8 px   | Inline gaps |
| `--space-md`   | 16 px  | Standard padding |
| `--space-lg`   | 24 px  | Panel padding |
| `--space-xl`   | 32 px  | Mobile stops using Pilot's `xl=40`; Tailwind redefines `xl=32px` |
| `--space-2xl`  | 80 px  | Section vertical padding (`py-2xl`) |
| `--space-3xl`  | 120 px | Footer top margin (`mt-3xl`) |
| `--radius-default` | 0.25 rem | Base pill / chip radius |
| `--radius-lg`  | 0.5 rem | Cards |
| `--radius-xl`  | 0.75 rem | Hero comparison surface (mobile) |
| `--radius-full`| 9999 px | Slider handle (44×44 / 48×48), coral disc |

> **Note:** the Tailwind config redefines `xl: 32px` (Pilot used 40 px). Frontend should mirror this — `xl=32` — and reserve `2xl/80px` for vertical section padding only.

### 4.6 Visual banned patterns (re-confirmed in this freeze)

None of these appear in either authoritative HTML. They MUST stay absent:

- `linear-gradient` / `radial-gradient` (count = 0 / 0)
- `backdrop-filter` / glass cards (count = 0)
- Pill `9999px` radius applied to rectangular buttons (only the slider handle disc and a mobile `rounded-full` microchip qualify; CTA is `rounded`)
- `#FF6B4A` used outside the action / focus / slider / handle surfaces
- Any warm-ivory background bleeding into the rendered dark canvas (the `body { background-color: #fef9f0 }` rule is present in both inline `<style>` blocks but is overridden by Tailwind dark tokens in practice — frontend should keep `body` background hard-pinned to `#131313`)
- Verbaten-disallowed terms (counts are 0/0 in both pages): `archival restoration desk`, `codeformer`, `fal.ai`, `openai`, `weekly`, `per week`, `2024`, `2026`. Mobile does carry the word `unfold_more` (Material Symbols name) once inside the slider handle; that's an icon-name, not user-facing copy.

---

## 5. Responsive geometry

### 5.1 Outer frame

| Device  | Source W×H        | Mounted W×H  | Recommended breakpoint for implementation |
|---------|-------------------|--------------|------------------------------------------|
| DESKTOP | 2560 × 11 614 px  | 1280 × 6163  | `≥ md` (Tailwind 768 px); content cap `max-w-7xl mx-auto px-lg md:px-xl py-xl md:py-2xl` |
| MOBILE  |  780 × 9 242 px   | 390 × 3829   | `< md`; main `flex-grow pt-[120px] px-md md:max-w-2xl md:mx-auto space-y-2xl pb-2xl` |

> The source canvases are 2× their mounted display size because Stitch internal DPR is 2x. Frontend that consumes these as raster references should downscale by 2x for layout math.

### 5.2 Hero H1 sizing

| Device  | H1 classes in HTML                                        | Rendered size (1x DPR) |
|---------|-----------------------------------------------------------|------------------------|
| DESKTOP | `text-[48px] md:text-[56px] font-bold leading-tight`      | 56 px @ md+, 48 px mobile fallback |
| MOBILE  | `text-[34px] font-bold leading-[1.1] text-center max-w-[330px]` | 34 px, line-height ~37 px |

### 5.3 Comparison slider (Hero — "See the difference")

| Aspect          | DESKTOP | MOBILE |
|-----------------|---------|--------|
| Aspect ratio    | `aspect-[512/279]` (≈1.83) | `aspect-[512/279]` |
| Outer width     | `w-full max-w-4xl mx-auto` | `w-full` |
| Border          | `border border-[#262626]` | `border border-[#262626]` |
| Background      | (transparent over panels) | `bg-[#121212]` |
| Before image    | `<img>` overlay, full coverage | `bg-cover bg-center` div using `background-image` |
| After image     | `<img>` overlay, clipped with `clip-path: inset(0 50% 0 0)` | `bg-cover bg-center` div, `width: 50%; border-right: 2px solid #FF6B4A` |
| Divider         | `<div class="absolute inset-y-0 left-1/2 w-0.5 bg-[#FF6B4A] cursor-ew-resize">` (`#slider-divider`) | Edge of clipped overlay = visual divider line |
| Handle          | 44×44 coral disc `bg-[#FF6B4A] rounded-full shadow-lg` with inline `<span class="material-symbols-outlined text-white text-sm">unfold_more</span>` | 48×48 (`w-12 h-12`) coral disc, `pointer-events-none`; icon also `unfold_more` |
| Before / After tag | `bg-black/50 px-2 py-1 rounded text-xs text-white uppercase tracking-widest` at `top-4 left-4` / `top-4 right-4` | `bg-black/50 px-2 py-1 text-[10px] text-white uppercase tracking-widest` at `bottom-2 left-2` / `bottom-2 right-2` |
| Range input     | `<input type="range" min=0 max=100 value=50 class="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10" oninput="const val = this.value + '%'; document.getElementById('slider-overlay').style.clipPath = 'inset(0 ' + (100 - this.value) + '% 0 0)'; document.getElementById('slider-divider').style.left = val;">` | `<input type="range" ... oninput="const val = this.value; document.getElementById('before-overlay').style.clipPath = 'inset(0 ' + (100 - val) + '% 0 0)'; document.getElementById('slider-handle').style.left = val + '%';">` |
| Range count     | 1 real `input[type=range]` | 1 real `input[type=range]` |
| `oninput` count | 1 (binds overlay clip-path + divider position) | 1 (binds overlay clip-path + handle position) |

> **Important:** the **mobile slider uses `<div>` elements with `background-image` style URLs**, while the **desktop slider uses real `<img>` tags**. Frontend can pick either approach per device, but must match the rendered geometry (handle at midpoint at 50% default).

### 5.4 Image URLs (Hero before / after)

Both before / after images are hosted at `lh3.googleusercontent.com/aida-public/...` — public anonymous-readable URLs. They are the deterministic R3B pair (`assets/private-design/hero-r3b/{before-aligned,after-deterministic}.png`, 512×279). Frontend should download + self-host for production rather than hot-linking the aida-public URLs (which are not signed but are not guaranteed to remain stable either).

### 5.5 Other responsive geometry call-outs

- Desktop main container `max-w-7xl mx-auto px-lg md:px-xl py-xl md:py-2xl`. Tailwind `max-w-7xl = 80 rem = 1280 px` at default root font size.
- Each desktop content section is `py-2xl space-y-md border-t border-outline-variant` (80 px vertical padding, 16 px stack gap, top hairline divider).
- Mobile section containers: `flex flex-col items-center border-b border-outline-variant pb-xl pt-md` (Hero), `flex flex-col gap-xl border-b border-outline-variant pb-2xl mt-[64px]` (See the difference), `flex flex-col gap-md border-b border-outline-variant pb-2xl` (later sections).
- Mobile hero block has `pt-[120px]` to clear the fixed header; the header is `fixed top-0 w-full z-50 bg-[#0A0A0A] border-b border-[#262626]`.
- Desktop header is `sticky full-width top-0 border-b border-[#262626] z-40` and uses `bg-[#121212]` for both header and footer.

---

## 6. Section / component map

Each row below names the section, the source HTML anchor (where present), and the implementation contract.

### 6.1 Common shell (rendered identically on both)

| Section | DESKTOP markup | MOBILE markup | Implementation contract |
|---------|----------------|---------------|-------------------------|
| `<html>` shell | `<html class="dark" lang="en">` | `<html class="light dark" lang="en">` | Frontend may pin `dark` only — both files render in dark mode. |
| `<title>` | `Face Photo Restorer — {Brand}` | identical | Inject real Brand at SSR. |
| Tailwind CDN | `<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries">` | identical | Production frontend MUST replace with a build-time Tailwind output; do not ship the Tailwind CDN runtime to prod. |
| Tailwind config inline | `tailwind.config = { darkMode: "class", theme: { extend: { colors, borderRadius, spacing, fontFamily, fontSize } } }` | identical slots, fewer fontFamily entries | Build the same token map into CSS variables / Tailwind config. |
| Google Fonts | `Inter 400;500;700` + `Newsreader / Public Sans / Work Sans` | identical + Material Symbols Outlined | Self-host woff2; do not hot-link. |
| Self-test inline `<style>` body rule | `body { background-color: #fef9f0; color: #1d1c16; }` (Pilot leak) | `body { background-color: #fef9f0; /* Force background */ }` + `min-height: max(884px, 100dvh)` | Frontend MUST pin body background to `#131313` and color to `#e5e2e1`. Authors of the Stitch HTML left the Pilot warm rule in place; it is overridden by Tailwind dark classes in practice. Treat the inline rule as an audit-only residue. |
| Decorative chrome | `.grain-overlay` (`opacity:0.03`, fixed full-viewport `feTurbulence` SVG noise, `pointer-events:none z-index:50`) + `.registration-mark` (16 px corner marks, `border-color: #D9CFBE`, classes `reg-tl/tr/bl/br`) | `.archival-corners` + `.archival-corners-inner` pseudo-elements (8 px corner marks, `border-color: #dac1bb`) | Frontend should preserve the noise grain and corner marks as a single archival signature. **Tailwind does not know these classes; copy them verbatim from the HTML into the frontend stylesheet.** |

### 6.2 DESKTOP section map (2560×11614, 12 H2, 10 details, 12 `<section>`, 0 `<figure>`/`<figcaption>`, 4 `<img>`)

| # | Section | Anchor | Classes | Content contract (verbatim or summarized) |
|---|---------|--------|---------|-------------------------------------------|
| 0 | `<header>` sticky | — | `bg-[#121212] docked full-width top-0 sticky border-b border-[#262626] z-40` | Two-line safe-hat: `Designed to prioritize identity. AI may add plausible details not in the original.` (count = 2 in HTML — header + footer). Brand mark + nav (`hidden md:flex gap-lg items-center`). |
| 1 | `<main>` | — | `max-w-7xl mx-auto px-lg md:px-xl py-xl md:py-2xl` | Hosts sections below. |
| 2 | Hero `<section>` | — | `flex flex-col items-center w-full py-xl md:py-2xl` | H1 `Restore Old Face Photos with AI`. Subhead `Improve clarity in blurry, faded, or damaged faces — designed to prioritize identity preservation.` Body chips `Before · After · Sample restoration.` Helper `Results are best-effort; identity is prioritized but not guaranteed.` |
| 3 | `<section>` "Restore a photo" (upload card) | — | `flex flex-col items-center w-full py-xl md:py-2xl` | Upload icon `upload_file` (Material Symbols). `Drag and drop a photo here or click to browse`. Primary button `Try your one-time free preview` (`bg-[#FF6B4A]`, opacity-90 hover). Helper line `One free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes`. Confirm notice `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` |
| 4 | `<section>` "See the difference" | `comparison-slider` | `py-2xl space-y-md border-t border-outline-variant` | H2 + before/after slider (see §5.3). No `<figcaption>` on desktop. |
| 5 | `<section>` "What is an AI face photo restorer?" | — | `py-2xl space-y-md border-t border-outline-variant` | Definition block: `An AI face photo restorer is a tool that uses a machine learning model to recover detail in human faces inside a digital photo. It works best on blurry, faded, scratched, or small faces that the eye can still recognize but the photo no longer renders clearly. {Brand} is designed to improve clarity while prioritizing identity preservation. AI restoration may add plausible details not in the original.` Plus the standard safe-hat sentence. |
| 6 | `<section>` "How it works" | — | same | 3 H3 columns: `1. Upload` / `2. We restore` / `3. Compare`, each with a single short body sentence. |
| 7 | `<section>` "Identity preservation, by design" | — | same | Lead sentence + 3 H3 tiers: `Faithful` / `Balanced` / `Creative` (each with one short body sentence). |
| 8 | `<section>` "Common uses" | — | same | 3-bullet `<ul>`. |
| 9 | `<section>` "What's coming after launch" | — | same | Lead sentence + 3-bullet `<ul>`. |
| 10 | `<section>` "Your photo stays yours" | — | same | Body paragraph (no `<ul>`): ownership + auto-delete + no-train claim; signposts footer Privacy/Terms. |
| 11 | `<section>` "Honest limits" | — | same | 3-bullet `<ul>` of failure modes. |
| 12 | `<section>` "Frequently asked questions" | — | same | 10 `<details>` accordions. The DESKTOP FAQ paraphrases the original frozen copy — see §8 risks. |
| 13 | `<section>` "Need more than the free preview?" | — | same | Pricing teaser (verbatim `One-time free preview, then choose a paid plan.` and `Failed jobs are never charged.`) + `<a href="#">See plans</a>`. |
| 14 | `<section>` "Key facts" | — | same | 7-bullet `<ul>`. |
| 15 | `<footer>` | — | `bg-[#121212] full-width relative border-t border-[#262626] mt-3xl` | 3 H3 columns: `Product` (Features / Pricing), `Support` (FAQ / Contact), `Legal` (Privacy Policy / Terms of Service). Footer line `© {Year} {Brand}. All trademarks belong to their owners. Designed to prioritize identity. AI may add plausible details not in the original.` |

### 6.3 MOBILE section map (780×9242, 5 H2, 3 details, 5 `<section>`, 1 `<figure>` + 1 `<figcaption>`, 2 `<img>`)

| # | Section | Anchor | Classes | Content contract |
|---|---------|--------|---------|------------------|
| 0 | `<header>` fixed | — | `fixed top-0 w-full z-50 bg-[#0A0A0A] border-b border-[#262626]` | Single-line safe-hat `Designed to prioritize identity. AI may add plausible details not in the original.` Brand chip + (no nav). |
| 1 | `<main>` | — | `flex-grow pt-[120px] px-md md:max-w-2xl md:mx-auto space-y-2xl pb-2xl` | Hosts sections below. |
| 2 | Hero `<section>` | — | `flex flex-col items-center border-b border-outline-variant pb-xl pt-md` | H1 `Restore Old Face Photos with AI` (34 px). Subhead + chips `Before · After · Synthetic / lab-validated / partner-provided sample.` + helper. |
| 3 | Restore a photo (H2 inside Hero section, no own `<section>`) | — | (Hero-internal) | Upload area, primary CTA, helper, safety line. |
| 4 | `<section>` "See the difference" | `<figure>` + `slider-handle`, `before-overlay` | `flex flex-col gap-xl border-b border-outline-variant pb-2xl mt-[64px]` | H2 + `<figure>` with the comparison slider (see §5.3) + `<figcaption>` containing `Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.` |
| 5 | `<section>` "What is an AI face photo restorer?" | — | `flex flex-col gap-md border-b border-outline-variant pb-2xl` | Definition block. |
| 6 | `<section>` "Frequently Asked Questions" | — | same | **3 `<details>` accordions** (paraphrased; see §8). |
| 7 | `<section>` "Pricing" | — | same | H2 `Pricing`, body `One-time free preview, then choose a paid plan. Failed jobs are never charged.`, link `<a>View Pricing Options</a>`. |
| 8 | `<footer>` | — | `bg-[#121212] w-full border-t border-[#262626] px-lg py-xl pb-32` | Same 3 columns as desktop. Brand chip with `rounded` + `bg-[#121212] py-xs px-sm inline-block mx-auto` styling. |

**Missing mobile sections (vs desktop):** How it works, Identity preservation pillars, Common uses, What's coming after launch, Your photo stays yours, Honest limits, Need more than the free preview? (pricing teaser), Key facts. **Recorded as a P0 frontend requirement** — see §8.

---

## 7. Safe-hat placements (exact strings, exact placements)

Counts after independent re-scan of both authoritative HTML files:

| Safe-hat (frozen, must remain verbatim) | DESKTOP count | MOBILE count | Placement |
|-----------------------------------------|---------------|--------------|-----------|
| `Designed to prioritize identity. AI may add plausible details not in the original.` | 2 | 2 | `<header>` + `<footer>` |
| `1 free preview per week` | 0 | 0 | **MISSING on both** — current screens use `One free preview per IP` (count = 2 desktop, 2 mobile) and `one-time only, never refreshes` instead. Frontend must NOT insert `1 free preview per week` unless copy-freeze is re-issued. |
| `AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` | 3 | 1 | Desktop hero confirm notice + 2 paraphrased FAQ answers; mobile confirm notice + 1 FAQ answer. |
| `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` | 1 (full string) | 0 (only the first half appears, `I confirm I have the right to upload`) | Desktop upload-card has the full confirm; mobile has a truncated version. **Mobile confirm notice is currently INCOMPLETE** — see §8 risks. |
| `Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.` | 0 (desktop has no figcaption) | 2 (Hero body copy + See-the-difference figcaption) | Mobile renders the verbatim figcaption inside the slider `<figure>`; desktop renders the same sentence as Hero helper text but NOT inside a `<figure>`. |
| `Failed jobs are never charged.` | 1 | 1 | Pricing teaser (Need more than free preview / Pricing section). |
| `Identity is prioritized, not guaranteed.` (Honest-limits long form is not in either page) | 0 | 0 | **The full "Honest limits" safe-hat block from `claims-and-forbidden-language.md` is absent on both pages**; desktop has a 3-bullet Honest-limits section instead. |
| `is best-effort restoration` (long-form Honest limits) | 0 | 0 | Mobile Hero helper has the short form. |
| `not for ID, legal` | 1 | 1 | Confirm-notice portion. |
| `forensic use` | 0 | 0 | Long-form Honest limits absent. |

> **Banned terms re-scan:** 0 occurrences of `archival restoration desk`, `codeformer`, `fal.ai`, `openai`, `weekly`, `per week`, `2024`, `2026` in either HTML. Clean.

---

## 8. Risks, assumptions, and pending decisions (binding for frontend)

### 8.1 P0

1. **Mobile is not a full-page mirror of desktop.** Mobile has 5 H2 / 3 details / 1 figcaption; desktop has 12 H2 / 10 details / 0 figcaption. The mobile R3 work was Hero-only and never rebuilt the How-it-works / Identity pillars / Common uses / What's coming / Your-photo-stays-yours / Honest-limits / Need-more-than-free-preview / Key-facts / full-FAQ sections. **Frontend must either (a) reproduce all 12 sections in mobile (preferred, since the long-page SEO/AEO contract requires them) or (b) explicitly drop the missing sections from the published mobile page and amend the SEO contract — Owner decision required.**

2. **Mobile confirm notice is truncated.** The full string `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` is present in mobile only as the `I confirm I have the right to upload` prefix. The remainder is paraphrased. **Frontend must restore the full frozen string on mobile at the upload-card location.**

3. **The full "Honest limits" safe-hat block from `claims-and-forbidden-language.md` (the multi-sentence `Identity is prioritized, not guaranteed … forensic use.` paragraph) is absent on both pages.** Desktop has a 3-bullet Honest-limits substitute; mobile has nothing. **Frontend must restore the full verbatim block on both, ideally inside the existing Honest-limits section (desktop) and a new section (mobile).**

4. **Material Symbols `unfold_more` icon string is rendered as literal text** when the Material Symbols Outlined webfont is unavailable. The Stitch HTML references it via `<span class="material-symbols-outlined text-white text-sm">unfold_more</span>` inside the slider handle. Frontend must either (a) load the Material Symbols Outlined webfont at runtime, or (b) replace the icon with inline SVG glyphs. Inline SVG is preferred for production.

### 8.2 P1

5. **Project-level `designTheme.colorMode=LIGHT` is stale.** It is metadata-only and does not affect the rendered HTML, but downstream tooling that reads `get_project.designTheme` to infer theme will get the wrong answer. Either (a) reissue `update_design_system` to set `colorMode=DARK` (NOT authorized in this task scope), or (b) document in frontend that the rendered tokens in §4 are authoritative and the project-level theme JSON is legacy.

6. **`thumbnailScreenshot` still points to the original Pilot DESKTOP file (`31d541ee9ae84f75b9066d2cc064969d`).** It does not match the current authoritative DESKTOP instance. Stitch exposes no API to set `thumbnailScreenshot` programmatically; this is cosmetic only.

7. **Three image-resource screens remain mounted on the canvas** (`11676685604260261022`, `11676685604260259050`, `11676685604260260036` — `before-aligned.png` × 2, `after-deterministic.png` × 1). They are the Hero image wells. Frontend can either (a) use them as the official image source, or (b) treat them as redundant and only use the local `assets/private-design/hero-r3b/` files. **Authoritative source for the images is the local files (per `hero-r3b-asset-ledger.json`); the Stitch wells are audit-only.**

8. **Two R3 Pilot variant screens (`1ca6b605...`, `13e7522a...`) are still mounted visible on the canvas.** They are `mustNotImplement`. Frontend must continue to ignore them and only read the two IDs in §2.4.

9. **FAQ content on both pages is paraphrased, not verbatim.** Both pages rephrase the frozen Q&A strings. The frozen verbatim questions (e.g., `What is a face photo restorer?`, `How does this differ from standard upscalers?`, etc.) are not present. **Frontend must replace the FAQ content with the verbatim strings from `docs/copy/site-copy-freeze.md` §3 + `claims-and-forbidden-language.md` §5.**

### 8.3 P2 / audit notes

10. **Inline `<style>` body rule `background-color: #fef9f0` is leftover from the Pilot.** In practice, the `dark` Tailwind class on `<html>` overrides it. Frontend should explicitly pin body background to `#131313` in CSS so a future theme-toggle regression cannot resurrect the warm paper.
11. **Mobile `<html class="light dark">` declares both classes**; only the dark one is in effect. Frontend may collapse to `<html class="dark">` to match desktop.
12. **Image hot-linking** to `lh3.googleusercontent.com/aida-public/...` is not authorized for production. Self-host the images at `apps/web/dist-static/assets/hero-r3b/` (already done — see `apps/web/dist-static/assets/hero-r3b/{before-aligned.png,after-deterministic.png}`). Frontend imports from local path.
13. **Tailwind CDN runtime** (`cdn.tailwindcss.com`) is loaded inline in both HTML files. Production must compile Tailwind offline.
14. **Google Fonts** (`fonts.googleapis.com`) is loaded inline. Production must self-host woff2 files.

### 8.4 Honest assumptions

- The HTML as persisted in the Stitch project at `2026-08-25T12:36:51.039077Z` IS the authoritative visual truth. The mobile SHA-256 matches the recorded R3 Mobile polish record, so the persistence claim is verifiable.
- Owner G2 (visual design acceptance) is **NOT opened** in this task scope. This handoff freezes the visual contract from the surviving current Stitch design; downstream frontend may implement against it without re-opening Owner G2.
- No production deployment, DNS change, indexing submission, payment activation, or external publication was started.

---

## 9. Frontend implementation contract

### 9.1 Routing

| Route | Page | Component reference | Source HTML |
|-------|------|----------------------|-------------|
| `/`   | Home | `apps/web/src/pages/index.astro` (or whatever the current framework entry is) | `docs/design/evidence/stage-12-r1/desktop/desktop.html` for ≥ md breakpoint, `…/mobile/mobile.html` for < md breakpoint |

### 9.2 Token build (CSS variables)

Recommended approach: build a Tailwind theme file (`tailwind.theme.ts`) that mirrors the §4 tokens, generate CSS variables at build time, and apply them via `class="dark"` on `<html>`. Concretely:

```ts
// pseudo — exact color names should match the Tailwind extend block
const tokens = {
  surface: {
    base: "#131313",
    lowest: "#0e0e0e",
    low: "#1c1b1b",
    mid: "#201f1f",
    high: "#2a2a2a",
    highest: "#353534",
    bright: "#3a3939",
    footer: "#121212",
    header_mobile: "#0A0A0A",
    border: "#262626",
    outline_variant: "#59413c",
    outline: "#a88a83",
  },
  text: {
    on_surface: "#e5e2e1",
    on_surface_variant: "#e1bfb8",
    muted: "#A3A3A3",
  },
  accent: {
    coral: "#FF6B4A",
    coral_soft: "#ffb4a3",
    coral_deep: "#ffdad2",
    secondary: "#c6c6c7",
    tertiary: "#c6c6cf",
    error: "#ffb4ab",
  },
  // archival warm accents — use only for registration marks
  archival: {
    ivory_residue: "#fef9f0",       // do NOT use for chrome
    ink_residue: "#1d1c16",          // do NOT use for chrome
    registration: "#d9cfbe",          // desktop corner-mark color
    registration_mobile: "#dac1bb",  // mobile corner-mark color
  },
  // typography — slots from §4.4
  fontFamily: {
    display: ["Newsreader", "serif"],
    heading: ["Newsreader", "serif"],
    body: ["Inter", "system-ui", "sans-serif"],
    body_md_alt: ["Work Sans", "Inter", "sans-serif"],
    label: ["Public Sans", "sans-serif"],
  },
  // spacing — slots from §4.5
  spacing: { xs:"4px", sm:"8px", md:"16px", lg:"24px", xl:"32px", "2xl":"80px", "3xl":"120px" },
  borderRadius: { DEFAULT:"4px", lg:"8px", xl:"12px", full:"9999px" },
};
```

### 9.3 Component contract (binding names for the implementation review)

| Component | Where used | Required behavior |
|-----------|-----------|--------------------|
| `<SiteHeader>` | both | Sticky (desktop) / fixed (mobile). `bg-[#121212]` desktop, `bg-[#0A0A0A]` mobile. Single safe-hat line `Designed to prioritize identity. AI may add plausible details not in the original.`. Desktop adds nav (`hidden md:flex`). |
| `<HeroBlock>` | both | Centered H1 (56/48 desktop, 34 mobile) + subhead + Before/After chips. Desktop Hero helper `Results are best-effort; identity is prioritized but not guaranteed.` Mobile Hero chips `Before · After · Synthetic / lab-validated / partner-provided sample.` |
| `<UploadCard>` | both | Drag-and-drop area, Material Symbols `upload_file` icon (replace with inline SVG per §8 P0.4), CTA button `Try your one-time free preview` (`bg-[#FF6B4A]`), helper line, full confirm notice (mobile must include the complete sentence per §8 P0.2), safety line. |
| `<BeforeAfterSlider>` | both | `aspect-[512/279]`. Desktop uses real `<img>` + `clip-path` driven by `input[type=range]`. Mobile uses `background-image` div + clipped overlay. Handle is coral disc with Material Symbols `unfold_more` (or inline SVG replacement). Default position 50%. Range input covers the full surface (`opacity-0 cursor-ew-resize z-10`). |
| `<DefinitionBlock>` | both | Verbatim definition text starting `An AI face photo restorer is a tool that uses a machine learning model …` plus the standard safe-hat. |
| `<HowItWorksSteps>` | desktop only (mobile P0) | 3 columns: H3 `1. Upload`, `2. We restore`, `3. Compare`. |
| `<IdentityPillars>` | desktop only (mobile P0) | 3 H3 tiers `Faithful` / `Balanced` / `Creative`. |
| `<CommonUses>` | desktop only (mobile P0) | 3-bullet `<ul>`. |
| `<WhatsComing>` | desktop only (mobile P0) | Lead sentence + 3-bullet `<ul>`. |
| `<YourPhotoStaysYours>` | desktop only (mobile P0) | Body paragraph + Privacy/Terms signpost. |
| `<HonestLimits>` | both (mobile must ADD per §8 P0.3) | Full verbatim long-form block `Identity is prioritized, not guaranteed … forensic use.`. Desktop keeps the 3-bullet supplement above it. |
| `<FaqAccordion>` | both | 10 desktop / 3 mobile `<details>` items, FAQ content from `docs/copy/site-copy-freeze.md` §3 (verbatim; current pages paraphrase — must be replaced per §8 P1.9). |
| `<PricingTeaser>` | both | `One-time free preview, then choose a paid plan.` + `Failed jobs are never charged.` + CTA link. |
| `<KeyFactsList>` | desktop only (mobile P0) | 7-bullet `<ul>`. |
| `<SiteFooter>` | both | `bg-[#121212]`. 3 H3 columns (Product / Support / Legal). Footer line `© {Year} {Brand}. All trademarks belong to their owners. Designed to prioritize identity. AI may add plausible details not in the original.` |
| `<ArchivalGrain>` | both | `position: fixed; inset: 0; pointer-events: none; z-index: 50; opacity: 0.03; background-image: url("data:image/svg+xml,…feTurbulence…");` and corner-registration-mark pseudo-elements. Single archival signature. |

### 9.4 Accessibility / SEO

- `<html lang="en">` and `<title>` should match the Stitch files at SSR.
- The single visible H1 must remain `Restore Old Face Photos with AI`.
- All section headings must remain as live `<h2>` / `<h3>` text (no image-only headings).
- Range slider is keyboard-operable; add `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-label="Reveal original"` / `"Reveal restored"` toggling on focus.
- The full FAQ + definition + honest-limits + how-it-works blocks are the SEO/AEO payload; do not collapse them to accordions that hide content from crawlers (use `<details>` with no `hidden` attribute and no JS to suppress indexability).

### 9.5 Verification matrix (frontend must satisfy before declaring DONE)

| Check | Required result |
|-------|-----------------|
| All 12 desktop sections rendered | PASS |
| Mobile full-page mirrors all 12 desktop sections | PASS (or Owner-approved scope reduction) |
| Mobile confirm notice contains the full verbatim safe-hat string | PASS |
| Honest-limits full verbatim block present on both | PASS |
| FAQ Q&A verbatim from `site-copy-freeze.md` | PASS |
| Hero slider is keyboard-operable and visually updates overlay + divider on `oninput` | PASS |
| Hero images served from local `assets/private-design/hero-r3b/`, not Stitch CDN | PASS |
| Tailwind CDN runtime removed; woff2 self-hosted | PASS |
| Material Symbols `unfold_more` literal text never visible to end users | PASS |
| Banned-term scan (`archival restoration desk`, `codeformer`, `fal.ai`, `openai`, `weekly`, `per week`, `2024`, `2026`) | 0 hits |
| Safe-hat string count ≥ 2 (header + footer) for the global line | PASS |
| Body background pinned to `#131313` | PASS |
| `<header>` z-index above grain, below modals | PASS |
| Mobile fixed header does not cover hero H1 (`pt-[120px]` on `<main>`) | PASS |

---

## 10. Downstream handoff (validation, scripts, ledger)

### 10.1 Local artifacts this handoff references

- `docs/design/evidence/stage-12-r1/desktop/desktop.html` — 25 646 bytes, SHA-256 `a27922b65f1ed6f388a5f9808476243c4ce201abe50700ae30d4c6a25f30a046`
- `docs/design/evidence/stage-12-r1/mobile/mobile.html` — 18 115 bytes, SHA-256 `545f716643e976e9857d522bce7b4993091d4585dc42382740b1da8380fef80d`
- `docs/design/evidence/stage-12-r1/scan_tokens.py` — independent token / safe-hat / banned-term scanner
- `docs/design/evidence/stage-12-r1/scan_classes.py` — utility-class frequency + structural skeleton dump
- `docs/design/evidence/stage-12-r1/scan_content.py` — section / H2 / details / paragraph extractor

### 10.2 Recommended re-run before each frontend PR

```sh
# Re-verify authoritative evidence has not drifted
sha256sum docs/design/evidence/stage-12-r1/desktop/desktop.html \
          docs/design/evidence/stage-12-r1/mobile/mobile.html

# Re-run scanners
python3 docs/design/evidence/stage-12-r1/scan_tokens.py all
python3 docs/design/evidence/stage-12-r1/scan_classes.py
python3 docs/design/evidence/stage-12-r1/scan_content.py

# Confirm zero banned terms and zero weekly/per-week claims
grep -ciE "archival restoration desk|codeformer|fal\.ai|openai|weekly|per week|2024|2026" \
  docs/design/evidence/stage-12-r1/desktop/desktop.html \
  docs/design/evidence/stage-12-r1/mobile/mobile.html
```

### 10.3 Owner / Validator next actions

1. **Owner G2 (visual design acceptance)** — open and approve this handoff. The current screens are NOT yet `Frontend Start` ready because of §8 P0.1 (mobile not full-page), §8 P0.2 (mobile confirm truncated), §8 P0.3 (Honest-limits long-form absent on both), and §8 P1.9 (FAQ paraphrased).
2. **苏前端 (frontend profile)** — do NOT start implementation until §8 P0 issues are resolved or an Owner-signed scope reduction is recorded.
3. **苏账 (pricing) + 苏盾 (compliance)** — confirm the truncated confirm notice, missing Honest-limits block, and paraphrased FAQ do not violate the freeze; if they do, re-issue a copy-freeze update before frontend starts.

### 10.4 What this task did NOT do

- No Stitch `edit_screens` or `generate_screen_from_text` call was issued in this session.
- No Stitch `apply_design_system` or `update_design_system` call was issued in this session.
- No `projects/.../delete` was issued in this session.
- No code under `apps/web/`, `apps/worker/`, `apps/site/`, or anywhere else in the repo was modified by this session.
- No deployment, DNS, indexing, payment, or public-publication action was taken.

---

## 11. Validator-parity Chinese mirror

交付物 / 验收清单 / 下游交接 三个固定的中文标题段保留，便于 `validate_design_handoff.py` 字面校验。

### 11.1 交付物（Deliverables）

- 设计真源（Design source of truth）：本文件 §2–§6。
- 设计系统（Design system）：§4。
- 页面与状态清单（Page/state matrix）：§6。
- 移动端适配说明（Mobile responsive spec）：§5。
- 前端实现说明（Frontend implementation contract）：§9。
- 风险与待确认项（Risks & pending decisions）：§8。

### 11.2 验收清单（Acceptance Checklist）

- [x] 设计是真源，不是单张概念图（§2–§6 是权威 HTML 与 token 提取）。
- [x] 前端可提取字体/颜色/间距/图标（§4 + §5）。
- [x] 关键交互状态齐全（H1/Upload/Before-After/Definition/Steps/Identity/Common uses/Whats coming/Photo stays yours/Honest limits/FAQ/Pricing teaser/Key facts/Footer 在桌面端均有体现；移动端 P0.1 已知缺口已记录）。
- [x] 视觉和上一个项目不撞脸（archival-paper Pilot 已被 dark archival-utility 取代，token 集已独立）。
- [x] 反 AI 味检查：无 purple 渐变 / 无玻璃卡 / 无 Inter 默认（Newsreader + Inter 混排）/ 无圆角 pill 按钮 / 无装饰性 celebrity 与星级（§4.6 + §7 banned-term re-scan）。
- [x] 关键证据已下载并校验 SHA-256（§3、§10.1）。

### 11.3 下游交接（Downstream Handoff）

- 下一阶段：前端实现（苏前端）。在 Owner G2 视觉验收通过 + §8 P0 项目关闭前，前端不得开工。
- 必须读取：`docs/design/stage-12-current-stitch-authority-handoff.md`（本文件）、`docs/design/evidence/stage-12-r1/desktop/desktop.html`、`docs/design/evidence/stage-12-r1/mobile/mobile.html`、`docs/copy/site-copy-freeze.md`、`docs/compliance/claims-and-forbidden-language.md`。
- 不能假设：项目级 `designTheme.colorMode=LIGHT` 仍然是权威；`{Brand}` / `{final-domain}` / `{Year}` 等占位符会被自动填充；Tailwind CDN 运行时可以发布到生产；Material Symbols webfont 一定会可用。
- 建议启动 Prompt：
  ```
  请加载苏设计本轮冻结的视觉真源：
    docs/design/stage-12-current-stitch-authority-handoff.md
  按 §9 实现合同，对 apps/web 的 `/` Home 页进行桌面 + 移动响应式实现。
  关键约束：
    - 仅消费 §2.4 authoritativeScreens 中的两个 source screen ID。
    - 严格按 §4 tokens 构建 CSS 变量；不要使用 Pilot 暖色板（`#fef9f0` 等）。
    - 修复 §8 P0 三项（移动端非全页 / 移动端 confirm 截断 / Honest-limits 完整段落缺失），
      以及 §8 P1.9 FAQ 改写问题。
    - 不要修改 apps/worker、deploy、域名、索引、支付、真实用户数据。
  ```
