# Stitch R3 Hero Reference Repair — 2026-08-21

## Scope

Owner accepted the overall dark-page direction and requested a focused Hero repair using the supplied Picsart Photo Restoration screenshot as a layout-method reference.

This repair did not copy Picsart branding, navigation, magenta identity, people, legal text, or unsupported claims. It preserved the accepted deterministic R3B photo pair and the one-time free-preview contract.

## Reference method applied

- Centered H1 and subhead above the tool workspace.
- Desktop two-column workspace: dominant comparison image on the left and upload workspace on the right.
- Mobile stack: H1/subhead, comparison image, upload workspace.
- Dark near-black background, neutral surface cards and restrained coral action/focus color.
- First-view flow: see the restoration difference, then upload a photo.

## Stitch project and authoritative screens

- Project: `projects/4545679284011617135`
- Project visibility: `PRIVATE`
- Verified update time after both repairs: `2026-08-21T12:31:29.960905Z`

### Desktop

- Instance: `e25850f6706d42a4ac144adb6a209ae8`
- Source Screen: `projects/4545679284011617135/screens/beda02428fd849cc8c0d056b36ed10e2`
- Screenshot file: `projects/4545679284011617135/files/15684042935250484326`
- HTML file: `projects/4545679284011617135/files/5751040511251605146`
- Persisted size: `2560×11614`; mounted Canvas instance remains `1280×6666`.

### Mobile

- Instance: `ad17120dd54f482c82e784f8f2911c6f`
- Source Screen: `projects/4545679284011617135/screens/567311c06d874176803edc376d088d5d`
- Screenshot file: `projects/4545679284011617135/files/4834392632902925491`
- HTML file: `projects/4545679284011617135/files/15846386739949470288`
- Persisted size: `780×9242`; mounted Canvas instance remains `390×3772`.

## Input assets

Only the accepted deterministic pair was attached to each focused Stitch UI edit:

- `assets/private-design/hero-r3b/before-aligned.png`
- `assets/private-design/hero-r3b/after-deterministic.png`

Both are `512×279`. No generated replacement person or fal/CodeFormer asset was used.

## Persistence verification

After each focused authenticated Stitch UI edit:

- `get_project` succeeded;
- `list_screens` succeeded;
- Desktop `get_screen` succeeded;
- Mobile `get_screen` succeeded;
- project `updateTime` advanced;
- HTML and screenshot resource IDs were updated and remained readable.

## Desktop Hero gate

- Centered H1: PASS.
- Centered exact subhead: PASS.
- Approximate 56:44 image/upload workspace: PASS.
- Accepted Before/After pair: PASS.
- Full accepted crop retained: PASS.
- Visible Before/After labels: PASS.
- Coral divider and circular inline-SVG handle: PASS.
- Real `input[type=range]`: PASS.
- Range `oninput` updates overlay clip-path and divider position: PASS.
- Upload card and one-time CTA/helper/compliance copy: PASS.
- Weekly/per-week positive copy count: `0` — PASS.
- Later sections retained: 12 H2 elements — PASS for this Hero-only repair.
- A legacy literal `unfold_more` remains in the later “See the difference” block, not in the repaired Hero. It is outside this focused Owner request.

Evidence:

- `docs/design/evidence/r3-hero-reference/desktop.html`
- `docs/design/evidence/r3-hero-reference/desktop-render.png`

## Mobile Hero gate

- Centered H1 and exact subhead: PASS.
- Accepted Before/After pair embedded: PASS (`2` Hero images).
- Full-width accepted crop: PASS.
- Visible labels, coral divider and 48px circular handle: PASS.
- Real `input[type=range]`: PASS.
- Range `oninput` updates overlay clip-path and handle position: PASS.
- Upload card follows the comparison: PASS.
- Full-width one-time CTA and helper/compliance copy: PASS.
- 390px local Chrome render has no visible horizontal overflow or clipped controls: PASS.
- Weekly/per-week positive copy count: `0` — PASS.

Evidence:

- `docs/design/evidence/r3-hero-reference/mobile.html`
- `docs/design/evidence/r3-hero-reference/mobile-render.png`

## Known evidence and full-page limitations

1. Final official Stitch screenshot files are still pure black pixels even though their HTML renders correctly in local Chrome. This remains a Stitch screenshot-service/OOPIF evidence defect. The official screenshots must not be used as visual proof.
2. Browser `Page.captureScreenshot` of the outer Stitch page also fails to composite the OOPIF Canvas and returns an empty dark workspace even after `Zoom to Fit`. MCP persistence plus local Chrome render are the valid evidence paths.
3. Mobile still contains only five H2 sections. This was the pre-existing full-page limitation and was not worsened by this Hero-only repair, but Mobile is still not acceptable as the required complete long page.
4. Project-level legacy LIGHT/Newsreader designTheme metadata still exists. The authoritative screen HTML uses explicit dark/Inter styling.
5. A legacy later-section slider uses old icon markup. The repaired Hero sliders use inline SVG and do not display literal `unfold_more`.

## Mobile Hero polish addendum

A second focused Mobile-only refinement was persisted after Owner feedback that the Mobile Hero still needed optimization.

- Final Mobile screenshot file: `projects/4545679284011617135/files/11532452170416932455`
- Final Mobile HTML file: `projects/4545679284011617135/files/1566308875722871153`
- Final HTML SHA-256: `545f716643e976e9857d522bce7b4993091d4585dc42382740b1da8380fef80d`
- Real range input: `1`
- Real `oninput` binding: `1`
- Hero images: `2`
- Positive weekly/per-week copy: `0`
- Literal `upload_file`: `0`
- Next-section transition in the 390px Chrome render begins at approximately `1110px`, within the requested compact Hero target.
- The accepted image remains the primary visual; the upload card was shortened; CTA, helper and compliance copy remain visible and readable; no horizontal overflow or clipped labels were observed.

Evidence:

- `docs/design/evidence/r3-hero-reference/mobile-polished.html`
- `docs/design/evidence/r3-hero-reference/mobile-polished-render.png`

## Gate decision

- Owner-requested Desktop Hero reference repair: **PASS**.
- Owner-requested Mobile Hero reference repair: **PASS**.
- Stitch persistence: **PASS**.
- Full Desktop page: still requires later-section cleanup before final G2.
- Full Mobile 13-block page: **FAIL / BLOCKED**.
- Official Stitch screenshot evidence: **FAIL / BLOCKED**.
- Owner G2: not opened.
- Frontend/backend/deployment/public release: not started.
