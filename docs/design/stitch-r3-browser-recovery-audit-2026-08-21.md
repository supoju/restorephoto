# Stitch R3 Browser Recovery Audit — 2026-08-21

## Verdict

**NO-GO / BLOCKED.**

The Stitch browser session was recovered, the previously orphaned R3 screens were mounted into the private project, the accepted R3B image files were uploaded, and a Gemini 3.1 Pro in-place repair was persisted. The resulting Desktop and Mobile screens still fail the delivery contract.

No frontend, backend, deployment, DNS, indexing, payment, or public release work was started.

## Project

- Project: `projects/4545679284011617135`
- Visibility: `PRIVATE`
- Browser session: authenticated Stitch UI in VNC Chrome/CDP `127.0.0.1:9222`
- Final verified project update time: `2026-08-21T12:08:13.992300Z`
- Applied dark design system asset: `assets/0126835464504ebe8a5de76c0389df77` (`Pro-Creative Utility`)

## Mounted authoritative instances

### Desktop

- Instance ID: `e25850f6706d42a4ac144adb6a209ae8`
- Source Screen: `projects/4545679284011617135/screens/beda02428fd849cc8c0d056b36ed10e2`
- Final screenshot file: `projects/4545679284011617135/files/10336652068612180932`
- Final HTML file: `projects/4545679284011617135/files/11952868688831039637`
- Canvas size: `1280×5384`

### Mobile

- Instance ID: `ad17120dd54f482c82e784f8f2911c6f`
- Source Screen: `projects/4545679284011617135/screens/567311c06d874176803edc376d088d5d`
- Final screenshot file: `projects/4545679284011617135/files/7232483365651468464`
- Final HTML file: `projects/4545679284011617135/files/14865399159791952146`
- Canvas size: `390×3835`

## Accepted uploaded R3B assets

Stitch created persistent image resources from the approved deterministic pair:

- `before-aligned.png`: `512×279`
- `after-deterministic.png`: `512×279`

The local source files remain:

- `assets/private-design/hero-r3b/before-aligned.png`
- `assets/private-design/hero-r3b/after-deterministic.png`

No fal/CodeFormer image was uploaded or used.

## Persistence evidence

Before the UI recovery, MCP `edit_screens` returned DOM operation events but did not change the HTML/screenshot resource IDs or HTML hashes. Those edits were rejected as non-persistent.

The authenticated Stitch UI submission used Gemini 3.1 Pro with the two mounted screen contexts and the two accepted image files. After completion:

- project `updateTime` advanced;
- both screenshot file IDs changed;
- both HTML file IDs changed;
- `list_screens` listed the uploaded image resources;
- `get_screen` succeeded for both mounted source Screen IDs.

This is a real persisted write, not a Canvas-only transient state.

## HTML gate results

### Desktop

- Positive weekly/per-week terms: `0` — PASS
- One-time/never-refresh terms: `5` — PASS
- Exact CTA occurrences: `2` — PASS
- Exact debit rule occurrences: `1` — PASS
- Exact pricing teaser occurrences: `1` — PASS
- Embedded images: `2` unique — PASS
- Major H2 sequence present: 12 content headings plus footer — structurally acceptable
- Range inputs: `0` — FAIL
- Pointer/touch/mouse move handlers: `0` — FAIL
- Slider-related static markup exists, but it is not a real draggable slider — FAIL
- The Material Symbols handle renders as literal `unfold_more` text in local Chrome — FAIL

### Mobile

- Positive weekly/per-week terms: `0` — PASS
- One-time/never-refresh terms: `4` — PASS
- Exact CTA occurrences: `1` — PASS
- Exact debit rule occurrences: `1` — PASS
- Exact pricing teaser occurrences: `1` — PASS
- Embedded images: `0` — FAIL
- Major H2 sequence: only Hero, comparison, definition, FAQ, pricing — FAIL
- Required 13-block long page is absent — FAIL
- Range inputs: `0` — FAIL
- Pointer/touch/mouse move handlers: `0` — FAIL
- No real Before/After image pair — FAIL

## Visual evidence

### Stitch screenshot artifact defect

The final official Stitch screenshot files are pure black:

- Desktop screenshot: all `6,891,520` pixels are RGB `(0,0,0)`.
- Mobile screenshot: all `1,495,650` pixels are RGB `(0,0,0)`.

Therefore the required official Stitch screenshot visual proof is unusable and fails the screenshot gate.

### Independent local Chrome render

The persisted Stitch HTML itself does render in local Chrome, proving this is not a total HTML black-screen failure:

- Desktop local render: `55,297` unique colors.
- Mobile local render: `5,493` unique colors.
- Evidence:
  - `docs/design/evidence/r3-final/render/desktop-local.png`
  - `docs/design/evidence/r3-final/render/mobile-local.png`

Desktop local rendering shows the approved old-photo pair, dark utility styling, coral CTA, and a static vertical divider/round handle. It is not draggable.

Mobile local rendering shows the dark Hero/upload area and corrected one-time copy, but no accepted Before/After images in the HTML and no complete 13-block long page.

## Remaining blockers

### P0

1. Mobile lacks the approved R3B Before/After images.
2. Mobile lacks the required 13-block complete long page.
3. Desktop and Mobile lack a real draggable/touch-operable Before/After slider.
4. Official Stitch screenshots are pure black and cannot serve as visual delivery evidence.

### P1

1. Desktop slider handle displays literal `unfold_more` text when Material Symbols are unavailable.
2. Project-level legacy `designTheme` remains LIGHT/Newsreader/archival even though the new dark design system is mounted and the Desktop/Mobile HTML uses explicit dark styling.
3. Uploaded file handling created extra image instances/resources on the Canvas; these should be cleaned only after the authoritative screens pass, to avoid deleting source assets prematurely.

## Gate decision

- Pricing Gate: previously accepted.
- Copy Gate: previously accepted.
- Deterministic Hero asset Gate: previously accepted.
- Stitch R3 persistence: PASS.
- Stitch R3 functional/visual delivery: FAIL.
- Owner G2: **not opened**.
- Frontend start: **not authorized**.
