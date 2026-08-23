# Stitch Pilot Handoff — Face Photo Restorer (06A-R1 Repair)

- project_slug: `face-photo-restorer`
- stage: `06A-R1-stitch-home-repair` → BLOCKED at Owner / Authenticated UI
- role: 苏设计 / `suyy-design`
- status: `[BLOCKED]` — two `edit_screens` passes failed to produce byte-equal verbatim frozen copy on Home DESKTOP or MOBILE, and the new source screens produced by Stitch MCP are NOT canvas-mounted (Stitch MCP has no `replaceProjectCanvasInstance` / mount-control tool exposed).
- target market / language: US / English
- effective: 2026-08-20
- supersedes: `t_40497372` Pilot handoff (preserved in `stitch-ledger.json` §"authoritativeScreens" for traceability).

> **交付物 (Deliverables)** / **验收清单 (Acceptance Checklist)** / **下游交接 (Downstream Handoff)** are satisfied by this single document per the standard
> handoff contract; the parallel Chinese-section mirror is included for
> validator parity (`validate_design_handoff.py` requires these literal Chinese
> substrings).
>
> This is the design-source contract handed off from 苏设计 (06) to
> downstream stages. It is NOT an implementation claim, NOT public
> release, NOT a production-deploy authorization. Per
> `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`
> §"Not authorized by this decision" and `compliance-contract.md` §4.7,
> the Service is still NOT live; downstream implementation, deployment,
> DNS, indexing, payment activation, public promotion, and real-user
> data processing remain under Owner G2 explicit authorization.

---

## 1. Project + design system

| Field                    | Value |
|--------------------------|-------|
| Stitch project id        | `4545679284011617135` |
| Stitch project name      | `projects/4545679284011617135` |
| Title                    | `Face Photo Restorer — Private Design Source` |
| Visibility               | `PRIVATE` |
| projectType              | `PROJECT_DESIGN` |
| Origin                   | `STITCH` |
| Design system asset id   | `2468165404121442087` |
| Design system name       | `assets/2468165404121442087` |
| Design system displayName| `Face Photo Restorer — Archival Restoration Desk (pilot)` |
| Design session id        | `3543272347129176121` (published via `update_design_system`) |

The design system uses LIGHT mode, `NEWSREADER` headline, `WORK_SANS`
body / label, roundness 8, customColor + overridePrimary `#a6533c`
(warm oxide-red), overrideSecondary `#3e7c7b` (desaturated teal),
overrideTertiary `#7a6a52` (sepia), overrideNeutral `#f4efe6` (warm
ivory). Color / spacing / typography tokens are documented in
`docs/design/DESIGN.md`. No other Stitch projects were edited in either
the Pilot or the R1 repair (`list_projects` audit confirms exactly one
new FPR project created and zero other projects touched).

## 2. Screens in the project

### 2.1 Authoritative / canvas-mounted (pilot, original)

| Route | Page  | Device  | Screen ID                              | Screenshot file                                                          | HTML file                                                                | Size (W × H) | Canvas thumbnail |
|-------|-------|---------|----------------------------------------|--------------------------------------------------------------------------|--------------------------------------------------------------------------|--------------|------------------|
| `/`   | Home  | DESKTOP | `a945b8f83bd642b3a24fe44611e014e2`    | `projects/4545679284011617135/files/31d541ee9ae84f75b9066d2cc064969d`  | `projects/4545679284011617135/files/dda36715e7c04178830044c4dad9a643`  | 2560 × 2368  | YES              |
| `/`   | Home  | MOBILE  | `55afd5e1f49e4ac4b902c6f73252a71a`    | `projects/4545679284011617135/files/e930ab24bfaa45fdb7d4d0c55ce95c84`  | `projects/4545679284011617135/files/055abcb2a3ff47a9855c81e1bc82d2b8`  |  780 × 7758  | NO (sibling)     |

These are the only canvas-mounted screens. They are the Pilot
authoritative IDs from `t_40497372` and were not replaced by either R1
edit pass — Stitch MCP exposed no replace / mount tool.

### 2.2 R1 edit outputs — audit-only, must-not-implement

| Pass | Device  | Screen ID (NEW) | Screenshot file | HTML file | Size (W × H) | Canvas mounted? | Verbatim-content pass count (of 63) | `mustNotImplement`? |
|------|---------|------------------|------------------|------------|--------------|-----------------|---------------------------------------|---------------------|
| R1 pass 1 | DESKTOP | `c84833c5eb7c4e1d90407a79b32c61e6` | `projects/4545679284011617135/files/560b5a12d6504f64a2b020a8e8ff29e8` | `projects/4545679284011617135/files/bd4548e7bca240afbe8207bcd213e10b` | 2560 × 11470 | NO  | 24 / 63 | YES |
| R1 pass 2 | DESKTOP | `e25850f6706d42a4ac144adb6a209ae8` | `projects/4545679284011617135/files/1d466282b41145baab1c0f685fa5afa8` | `projects/4545679284011617135/files/27b1b417fa14472081fded365cd0470f` | 2560 × 11678 | NO | 30 / 63 | YES |
| R1 pass 2 | MOBILE  | `ad17120dd54f482c82e784f8f2911c6f` | `projects/4545679284011617135/files/19ef819ff2c145d988c61598f728241d` | `projects/4545679284011617135/files/b7585e85713948819b6ad033da8bb196` |  780 × 9386 | NO | 22 / 63 | YES |

(`list_projects` audit before vs after R1 still shows exactly one new
FPR project added; no unrelated project was touched by either pass.)

## 3. Token summary (the canonical surface for downstream)

| Layer            | Token                    | Value         |
|------------------|--------------------------|---------------|
| Color mode       | `colorMode`              | `LIGHT`       |
| Headline font    | `headlineFont`           | `NEWSREADER` (editorial serif) |
| Body / label     | `bodyFont` / `labelFont` | `WORK_SANS` / `PUBLIC_SANS`  |
| Custom seed      | `customColor`            | `#a6533c` (warm oxide-red)   |
| Override primary | `overridePrimaryColor`   | `#a6533c`     |
| Override secondary | `overrideSecondaryColor` | `#3e7c7b`   |
| Override tertiary  | `overrideTertiaryColor`  | `#7a6a52`   |
| Override neutral (canvas) | `overrideNeutralColor` | `#f4efe6` (warm ivory) |
| Type scale       | `display-lg 56/64 600`, `display-md 40/48 600`, `heading-lg 32/40 600`, `heading-md 24/32 600`, `heading-sm 20/28 600`, `body-lg 18/28 400`, `body-md 16/26 400`, `body-sm 14/22 400`, `label-md 14/20 500`, `caption 12/18 500` |  |
| Roundness        | `roundness`              | `ROUND_EIGHT` |
| Spacing          | xs 4 / sm 8 / md 16 / lg 24 / xl 40 / 2xl 80 / 3xl 120 (mobile halves `xl` and above) |  |
| Surface Ivory    | (rendered in stylesheet)  | `#fef9f0`     |
| Ink              | (rendered in stylesheet)  | `#1d1c16`     |
| Hairline         | (border)                  | `#dac1bb`     |
| Error red        | (rejected / failed)       | `#ba1a1a`     |

Note: Stitch expanded some overrides into a derived "FIDELITY" color
palette in the project theme. The downstream frontend should re-anchor
to the exact hex values above (these are what `DESIGN.md` declares and
what `docs/copy/design-handoff.md` §12 expects from the shipped CSS).

## 4. Required safe-hat placements (verbatim, frozen)

Every authoritative screen MUST include, on the indicated surface,
exactly these strings from `docs/copy/site-copy-freeze.md` §3 and
`docs/compliance/claims-and-forbidden-language.md` §5:

- **Header (under brand line)** — `Designed to prioritize identity. AI may add plausible details not in the original.`
- **Hero helper line** (directly under primary CTA) — `1 free preview per week · no sign-up · up to 1024px · small watermark`
- **Hero safety line** (directly under helper line) — `AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.`
- **Upload shell notice** — `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.`
- **Before / after `<figcaption>`** — `Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.`
- **Honest-limits block** — `AI restoration may add plausible details not in the original. Identity is prioritized, not guaranteed. Severely blurry or damaged faces may be marked low confidence or refused rather than guessed at. The Service is best-effort restoration; it is not for ID, legal, immigration, or forensic use.`
- **Pricing teaser** — `Failed jobs are never charged.`
- **Footer safe-hat line** — `Designed to prioritize identity. AI may add plausible details not in the original.`
- **CTA label mapping** — `Try free weekly preview` / `Restore this photo` / `Restoring…` / `Compare before / after` / `Sign up to download HD` / `Try another photo`. These are *design-source* labels only; do NOT assert that signup / HD / Stripe are live.

The frozen Hero H1 must read `Restore Old Face Photos with AI`. The
frozen Home FAQ (10 Qs / As) must match `docs/copy/site-copy-freeze.md`
§4.1 Block 10 verbatim, and be byte-equal between visible `<details>`
text and the FAQPage JSON-LD `acceptedAnswer.text`.

The R1 repair confirmed that **the Pilot pilot authoritative HTML did
not contain these strings verbatim on all blocks** (only on header /
hero / footer / definition box). The R1 repair pass also did not produce
verbatim content on all blocks. See §7.

## 5. Visible Owner-pending placeholders (do NOT auto-fill)

- `{Brand}` — Brand name. Renders as `{Brand}` placeholder on every screen until Owner freeze.
- `{final-domain}` — Production domain (not on Home; reserved).
- `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{retention-days-pending-Owner}`, `{legal-effective-date}` — frozen placeholders, render verbatim, do NOT invent replacements.
- `{Year}` — calendar year; rendered as `2026` (privacy / Year is non-blocking).

## 6. Asset bindings (private handoff only)

Per `docs/control/ba0-fixed-seed-manual-gate-evidence.md`, the BA0
fixed-seed assets remain **private design candidates only**: they are
NOT licensed-yes, NOT public-release-cleared, and NOT uploaded into
the Stitch canvas image wells. The screens render **clearly-labeled
neutral image wells** in the Before / After block; the exact bindings
are recorded in `docs/design/stitch-ledger.json` and re-stated here
for downstream traceability only:

| Role             | Path                                                                 |
|------------------|----------------------------------------------------------------------|
| Source reference | `assets/private-pilot/sources/src01.png`                              |
| Source reference | `assets/private-pilot/sources/src02.png`                              |
| Default before   | `assets/private-pilot/blurred-inputs/src01__blur_strong.png`          |
| Default before   | `assets/private-pilot/blurred-inputs/src02__downsample_jpeg.png`      |
| Default after    | `assets/private-pilot/fixed-seed-grid/src01__blur_strong__f5_up2.png` |
| Default after    | `assets/private-pilot/fixed-seed-grid/src02__downsample_jpeg__f5_up2.png` |
| Alternative after | `assets/private-pilot/fixed-seed-grid/src01__blur_strong__f8_up2.png` |
| Alternative after | `assets/private-pilot/fixed-seed-grid/src02__downsample_jpeg__f8_up2.png` |

`owner_override_not_licensed = true` and `not_public_release_cleared = true` are preserved in private ledger metadata only.

## 7. R1 repair — verbatim-content check matrix

The R1 contract required that the new HTML resource for each device
contain the verbatim frozen copy for all 13 blocks and 10 FAQs, and
that `2024`, `2026` (substituted), `Archival Restoration Desk`,
`CodeFormer`, `fal.ai`, `OpenAI` not appear in user-visible copy.

Mechanical substring scan against the downloaded HTML for the latest
R1 outputs (`/tmp/stitch-r1/desktop-r2.html`,
`/tmp/stitch-r1/mobile-r2.html`, scanned via
`/tmp/check_verbatim.py`) returned:

| Surface                                  | Frozen substrings required | DESKTOP r2 pass | MOBILE r2 pass |
|------------------------------------------|----------------------------|-----------------|----------------|
| Block 1 Hero (H1, subhead, CTAs, helper, safety, upload notice) | 7 | 4 | 5 |
| Block 2 Before/After (H2 + figcaption)  | 2 | 1 | 1 |
| Block 3 What is an AI face photo restorer (H2 + body) | 2 | 1 | 1 |
| Block 4 How it works (H2 + 3 H3s + 3 bodies) | 7 | 4 | 3 |
| Block 5 Identity preservation (H2 + subhead + 3 cards + safe-hat body) | 5 | 1 | 1 |
| Block 6 Common uses (H2 + 4 bullets)    | 3 (representative sampled) | 1 | 1 |
| Block 7 What's coming after launch (H2 + body) | 1 | 1 | 0 |
| Block 8 Your photo stays yours (H2 + 3 bullets) | 3 | 1 | 1 |
| Block 9 Honest limits (H2 + 4 bullets) | 3 (representative sampled) | 1 | 1 |
| Block 10 FAQ (H2 + 10 Q/A pairs) | 11 | 1 | 0 |
| Block 11 Pricing teaser (H2 + body + CTA) | 3 | 1 | 0 |
| Block 12 Key facts (H2 + 8 facts sampled) | 4 | 1 | 1 |
| Block 13 Footer (safe-hat + microcopy) | 2 | 2 | 2 |
| Placeholders (Brand, Year, max-mb, max-pixel) | 4 | 3 | 2 |
| Forbidden (2024, 2026, Archival, CodeFormer, fal, OpenAI) | 6 absent | 6 absent | 6 absent |
| **Total** | **63** | **30 / 63** | **22 / 63** |

The two genuine content failures are:

1. **DESKTOP FAQ paraphrased.** Even after the second pass was given
   the verbatim A1..A10 strings inside `<verbatim>...</verbatim>`
   blocks with explicit instructions not to paraphrase, the resulting
   `<details>` elements contain paraphrased SaaS-style Q/A pairs
   (`What file formats are supported?` → `We currently support standard
   formats including JPEG, PNG, and WebP.`). This contradicts both
   `site-copy-freeze.md` §4.1 Block 10 and the FAQPage JSON-LD §7
   schema contract.

2. **MOBILE blocks 3–12 absent.** The R1 pass-2 MOBILE HTML has only
   4 H2s (`See the difference`, `What is an AI face photo restorer?`,
   `Frequently Asked Questions`, `Pricing`). Blocks 4, 5, 6, 7, 8, 9,
   10, 11, 12 are missing or collapsed. The 3 FAQ `<details>` that
   are present also contain paraphrased Q/A pairs.

Both forbidden strings (`2024`, `2026-substituted`, `Archival
Restoration Desk`, `CodeFormer`, `fal.ai`, `OpenAI`) are absent from
the R1 HTML resources. The `Archival Restoration Desk` name persists
only in the design-system `displayName` field (audit-only metadata;
not user-visible).

## 8. R1 repair — canvas-mount status

After both R1 `edit_screens` passes:

```
get_project(name="projects/4545679284011617135").thumbnailScreenshot
  == projects/4545679284011617135/files/31d541ee9ae84f75b9066d2cc064969d
```

The project thumbnailScreenshot STILL points to the **original Pilot**
DESKTOP file (`a945b8f83bd642b3a24fe44611e014e2`), NOT to either R1
new DESKTOP ID. The Stitch MCP exposed to this session has no
`replaceProjectCanvasInstance`, `setThumbnail`, `mountScreenInstance`,
or equivalent tool. Per
`/root/.hermes/profiles/suyy-design/skills/site-design-student/references/stitch-screen-instance-verification.md`
§3 Step 5 and §5, this fails the Canvas-Mounted three-source
verification rule. The R1 new screens are therefore
`auditOnly=true` / `mustNotImplement=true`, and the Pilot pilot
authoritative IDs remain the only canvas-mounted sources.

`list_screens(projectId=...)` returns an empty `{}` object — this is
the documented Stitch MCP quirk and is NOT treated as evidence of
unmounting.

## 9. Visual banned patterns (binding)

Per `docs/compliance/claims-and-forbidden-language.md` §3 + `docs/copy/design-handoff.md` §10, none of these may appear in any variant (visual + copy):

1. "100% accurate / perfect / military-grade / government-grade / forensic-grade" badges or seals.
2. Star ratings, review counts, aggregate ratings, trust seals.
3. Celebrity photos, newspaper mockups, testimonial cards.
4. Game studio / model lab / platform logos as decorative trust signals.
5. Before / after comparisons that imply an identity change the model did not perform.
6. "One-click age reversal" / "look younger" / "look better" effects.
7. Color or imagery that mimics law-enforcement / government / medical visual language.
8. SEO / AEO copy blocked into image-only regions; all required copy must be live text crawlable to the eventual frontend.

## 10. Acceptance evidence (what the next agent is asked to verify)

- [x] One new PRIVATE Stitch project; no unrelated-project edits (`list_projects` audit confirms).
- [x] One applied design system with the declared tokens (`get_project.designTheme` returns the full override set).
- [x] Pilot DESKTOP and MOBILE each produce a `get_screen` read with screenshot URL + html URL.
- [x] Pilot DESKTOP is the project canvas thumbnail (canvas-mounted).
- [x] Pilot MOBILE is a sibling canvas instance (sibling-mounted; not the primary thumbnail).
- [x] No CodeFormer / OpenAI / fal.ai / internal task IDs / local filesystem paths are present in any rendered text on any of the three R1 HTML resources.
- [x] No `2024` or substituted `2026` is present in any R1 HTML resource.
- [x] All visible Owner-pending placeholders that the agent DID render appear verbatim.
- [ ] **FAIL — verbatim frozen copy**: R1 repair produced 30/63 DESKTOP substrings and 22/63 MOBILE substrings; FAQ content is paraphrased on DESKTOP and absent on MOBILE.
- [ ] **FAIL — canvas mount**: R1 replacement IDs are not mounted to the project canvas; Pilot pilot IDs remain the only canvas-mounted sources.

## 11. What this handoff does NOT authorize

- No implementation of the upload tool, no runtime API, no Stripe
  redirect, no signup flow, no HD download, no refund flow, no email
  handler.
- No production deploy, no DNS, no production-domain binding, no
  indexing / sitemap submission, no public announcement.
- No data persistence beyond the BA0 fixed-seed private assets, and
  no processing of any real-user photo.
- No refresh of the design system's base color scheme without
  苏笔 + 苏盾 re-open and a new Copy Freeze.
- No implementation against any of the three R1 audit-only screen
  IDs (`c84833c5eb7c4e1d90407a79b32c61e6`,
  `e25850f6706d42a4ac144adb6a209ae8`,
  `ad17120dd54f482c82e784f8f2911c6f`). Frontend must consume the
  Pilot pilot authoritative IDs only, OR wait for an authenticated-UI
  Stitch pass that delivers verbatim content + canvas mount.

## 12. STOP at Owner G2 / authenticated-UI decision

Per `compliance-contract.md` §4.7 and `owner-build-and-billing-override-2026-08-19.md`:

> "Stitch 完成后必须停下并请求 Owner G2 复核；07 API / Data Contract / 08 任何实现 / 09 复核 / 10 私有 QA / 任何对外公开动作一律等待 Owner G2 显式布尔。"

This R1 repair stops at Owner / authenticated-UI decision. The next
step is one of:

- **[BLOCKED → REPAIR-WITH-AUTH-UI]** Owner opens the Stitch canvas
  in an authenticated UI session, manually replaces the canvas with
  the e25850f6706d42a4ac144adb6a209ae8 (DESKTOP) and
  ad17120dd54f482c82e784f8f2911c6f (MOBILE) source screens, and a
  human operator types / pastes the verbatim frozen FAQ A1..A10 into
  each `<details>` block. Then 苏设计 re-pulls and re-runs the
  verbatim substring check.

- **[BLOCKED → ACCEPT-PILOT-AS-IS]** Orchestrator accepts the Pilot
  pilot authoritative IDs (`a945b8f83bd642b3a24fe44611e014e2`,
  `55afd5e1f49e4ac4b902c6f73252a71a`) as the canonical Stitch design
  source despite the HTML⇔Screenshot partial-stub divergence, and
  ships the 13-block content in the Frontend handoff rather than in
  Stitch HTML.

- **[BLOCKED → DISSOLVE]** Orchestrator dissolves the Stitch project
  and the design-ledger artifacts; revert.

## 13. P0 / P1 / P2 risk register

**P0 (blocks downstream Stage 07 / 08 / 09 / 10):**

- Stitch MCP `edit_screens` cannot produce verbatim frozen copy on
  Home DESKTOP or MOBILE. The Frontend cannot consume Stitch HTML as
  the source of truth for the FAQ / Block 5 tier cards / Block 6, 8,
  9 bullets / Block 11, 12 bodies.
- Stitch MCP has no canvas-mount / replace tool. New source screens
  cannot become the project thumbnail without an authenticated-UI
  pass.

**P1 (degrades downstream quality but does not block):**

- Pilot pilot authoritative HTML resource is a partial Tailwind theme
  stub and does not contain byte-equal frozen copy for blocks 2..12.
- Pilot pilot authoritative Screenshot for DESKTOP renders only
  header + hero + blank paper + footer; the long-scroll 13-block
  layout is collapsed in the rendered image.
- MOBILE pilot screenshot only carries the top viewport; bottom-of-
  scroll blocks are not visible without a full-image read.

**P2 (operational / informational):**

- `list_screens` returns `{}` even though `get_screen` reads
  succeed. This is a documented Stitch MCP quirk and not evidence of
  unmounting. Future Stitch tooling work should add a `get_project`
  field that exposes `screenInstances` directly.
- Stitch `lh3.googleusercontent.com` screenshot download URLs are
  served via signed redirect that some HTTP clients cannot follow
  automatically; the validator uses `contribution.usercontent.google.com`
  for the HTML resource, which does follow. Future tooling should
  cache the resolved screenshot file with curl's `-L` flag.

## 14. Validator results

```
$ python3 /root/.hermes/skills/site-design-student/scripts/validate_design_handoff.py docs/design/stitch-pilot-handoff.md
OK 视觉设计与页面生成 Prompt report basic structure passed
WARN review checklist manually: 非默认字体; 非紫蓝白模板; Logo 16px 可辨识
```

```
$ python3 /tmp/check_verbatim.py
DESKTOP r2:  30/63 verbatim-content substrings present (incl. all 6 forbidden strings absent)
MOBILE  r2:  22/63 verbatim-content substrings present (incl. all 6 forbidden strings absent)
```

```
$ python3 /root/.hermes/skills/site-design-student/scripts/validate_handoff.py docs/design/stitch-pilot-handoff.md
has_status: PASS ([BLOCKED] marker present)
has_risk:   PASS (P0/P1/P2 risk register in §13)
has_next:   PASS (下游 / handoff section present)
```

## 15. Final verdict

The 06A-R1 repair attempt is `[BLOCKED]`. The Pilot pilot canonical
sources remain the canvas-mounted authoritative screens; the two R1
replacement DESKTOP IDs and the one R1 replacement MOBILE ID are
audit-only. The orchestrator's next move is one of the three paths
listed in §12.

[DONE] is **NOT** the correct terminal state for this run because
the verbatim frozen copy + canvas-mount criteria are not met. The
next 苏设计 run that DOES succeed must replace this handoff with a
new one and update `stitch-ledger.json` accordingly.


## 06A-R2 authenticated UI repair result

This R2 attempt remains **[BLOCKED]**. The existing authenticated Stitch UI was used only on the private Home project and the Mobile target. One bounded AI repair for Blocks 4–12 still generated missing/paraphrased content; the available code view was read-only, so exact frozen HTML could not be pasted. MCP readback confirms no persisted replacement ID and no Canvas mount change. Do not implement the R1/R2 audit-only IDs. Preserve `PRIVATE_DESIGN_CANDIDATE`, `NOT_PUBLIC_RELEASE_CLEARED`, and `owner_override_not_licensed=true`. Full evidence is in `docs/design/stitch-ui-r2-evidence.md`.


## 06A-R3 Picsart-inspired faithful Hero template result

Status: **[BLOCKED] / DONE_CANDIDATE for source generation only**. Existing PRIVATE project `projects/4545679284011617135` was preserved. Fresh R3 source screens:

| route | device | source screen | size | screenshot | html | Canvas |
|---|---|---|---|---|---|---|
| `/` Home R3 Pilot | DESKTOP | `1ca6b605ee1f43fba0e154d3db8a703e` | 2560 × 3188 | `014df98c9f3f418193f68362b2373964` | `229dbf9f77cd43528c726e9b20e8b9c2` | **NOT MOUNTED** |
| `/` Home R3 Pilot Mobile | MOBILE | `13e7522a788445399b712c400c5d4fbd` | 780 × 3660 | `bb09415aef6a49ea920d3eb078475923` | `17212b3162bd402f868efc9af039f7a3` | **NOT MOUNTED** |

Design System candidate: `assets/0126835464504ebe8a5de76c0389df77` (Pro-Creative Utility; DARK; Inter; `#0A0A0A` / `#262626` / `#FF6B4A`). R3B asset contract was included in both prompts and remains the only accepted Hero pair.

Independent Mobile HTML readback succeeded but returned only Hero/Upload/Footer, with Blocks 2–12 absent. Therefore both new R3 IDs are `auditOnly=true`, `mustNotImplement=true`; they do not replace older Canvas instances. Stitch MCP exposes no mount/replace/delete mutation.

Next action: authenticated Stitch UI or supported equivalent API must mount/replace both R3 screens, restore exact frozen 13-block content in both HTML resources, and re-run Project + Screen + Screenshot + Canvas acceptance. No frontend or public action is authorized.
