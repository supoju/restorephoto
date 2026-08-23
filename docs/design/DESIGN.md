# DESIGN.md — Face Photo Restorer (private design source)

- project_slug: `face-photo-restorer`
- stage: `06A-stitch-design-pilot`
- role: 苏设计 / `suyy-design`
- source-of-truth: `docs/copy/site-copy-freeze.md` + `docs/copy/design-handoff.md` + `docs/compliance/claims-and-forbidden-language.md` + `docs/benchmark/private-pilot-fixed-seed-report.md`
- private ledger: `docs/design/stitch-ledger.json`
- effective: 2026-08-20
- status: PILOT_DESIGN_SYSTEM (single-project, single-design-system; awaiting 06A Gate)
- target market / language: US / English
- applied to: ONE Stitch project, `Face Photo Restorer — Private Design Source`

> This file is the single token source that Stitch will consume. It
> inherits copy freeze verbatim and pairs every visible claim with its
> safe-hat. It does NOT introduce a brand name, a domain, a legal entity,
> retention days, an upload size, or a minimum age — those remain
> `pending-Owner` and surface as visible placeholders on the page.

## 1. Design system name

`Face Photo Restorer — Archival Restoration Desk (pilot)`

## 2. Color

| Token            | Value     | Use                                                        |
|------------------|-----------|------------------------------------------------------------|
| `colorMode`      | `LIGHT`   | Required: light theme (legal copy assumes light reading)   |
| `customColor`    | `#A6533C` | Warm oxide-red primary seed (archival conservation red)    |
| `overridePrimaryColor` | `#A6533C` | Applied on `Try free weekly preview` / `See plans` CTAs |
| `overrideSecondaryColor` | `#3E7C7B` | Desaturated teal "success / restored" accent          |
| `overrideTertiaryColor` | `#7A6A52` | Sepia-paper tertiary (rules, divider lines)             |
| `overrideNeutralColor`  | `#F4EFE6` | Warm ivory page canvas (NOT pure white)               |
| Ink              | `#18242B` | Dark charcoal — body, headlines, dividers                  |
| Soft gray        | `#5B5C55` | Secondary text / muted captions                            |
| Hairline         | `#D9CFBE` | Panel borders, registration corner marks                   |
| Error red        | `#8B2C24` | Reserved for `rejected` / `failed` / `timed_out` markers   |

> Why no purple / blue gradient? See
> `docs/design/visual-style-rationale.md` §2.4 and
> `docs/compliance/claims-and-forbidden-language.md` §3.

## 3. Typography

| Role        | Stitch token          | Notes                                                |
|-------------|-----------------------|------------------------------------------------------|
| Headline    | `NEWSREADER`          | Editorial serif; reads like an archive monograph     |
| Body / Label| `WORK_SANS`           | Humanist sans; legible at 14–16 px body              |
| Display     | inherits `NEWSREADER` | Hero H1 only; no separate display family            |

**Type scale (px / leading / weight):**

| Level        | Size | Leading | Weight | Use                                       |
|--------------|-----:|--------:|-------:|-------------------------------------------|
| display-lg   |   56 |     64  |    600 | Hero H1 (Hero / desktop)                  |
| display-md   |   40 |     48  |    600 | Hero H1 (Hero / mobile)                   |
| heading-lg   |   32 |     40  |    600 | Block H2 (desktop)                        |
| heading-md   |   24 |     32  |    600 | Block H2 (mobile) / H3 (desktop)          |
| heading-sm   |   20 |     28  |    600 | H3 (mobile)                               |
| body-lg      |   18 |     28  |    400 | Definition sentence / How-it-works bodies |
| body-md      |   16 |     26  |    400 | Default body / FAQ answers                |
| body-sm      |   14 |     22  |    400 | Helper text / footnotes                   |
| label-md     |   14 |     20  |    500 | Button labels / nav                       |
| caption      |   12 |     18  |    500 | figcaption / legal microcopy              |

The Hero H1 reads the editorial serif; body reads as the humanist sans.
A serif-on-sans contrast keeps the safe-hat copy visually anchored and
makes the warm-paper canvas read as paper, not as a colored UI bg.

## 4. Shape

| Token       | Value       | Use                                                |
|-------------|-------------|----------------------------------------------------|
| `roundness` | `ROUND_EIGHT` | Confident corners without pill geometry           |

Every primary CTA = 8 px corner radius. Cards sit on the canvas with a
1 px hairline; no floating glassy / heavy-shadow treatments.

## 5. Spacing

| Token name | Value (px) | Use                                            |
|------------|-----------:|------------------------------------------------|
| xs         |          4 | caption ↔ icon                                 |
| sm         |          8 | helper line ↔ safety line                      |
| md         |         16 | block-internal vertical rhythm                 |
| lg         |         24 | block-internal padding (cards / fields)         |
| xl         |         40 | block-to-block separation                      |
| 2xl        |         80 | section-to-section separation (desktop)        |
| 3xl        |        120 | hero ↔ first block separation (desktop)         |

Mobile halves all "xl" and above. Hero on mobile collapses to `xl`
between hero and the next block.

## 6. Tone (prose level)

- Authoritative but quiet. Editorial archive, not SaaS.
- Sentences favor present tense + plain language. Marketing power is held
  back by safe-hat and "designed to prioritize" phrasing per
  `claims-and-forbidden-language.md` §6.
- No emojis. No sparkle. No exclamation points in body / FAQ / pricing
  copy. "Most popular" tag is allowed on the Standard tier card; no
  other tag is added.
- Definition and methodology always appear before benefit language.
  Example order: definition block → how-it-works → strength tiers →
  safety language.

## 7. Required safe-hat placements (binding)

These MUST appear verbatim on the indicated surface. If a design variant
omits any one of them, the variant is BLOCKED and must be regenerated.
Source: `site-copy-freeze.md` §3 + `claims-and-forbidden-language.md` §5
+ `design-handoff.md` §3.x.

| Surface                                  | Required safe-hat (verbatim)                                                                                  |
|------------------------------------------|---------------------------------------------------------------------------------------------------------------|
| Hero (above the fold)                    | `AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` |
| Hero helper line (directly under CTA)    | `1 free preview per week · no sign-up · up to 1024px · small watermark`                                       |
| Upload shell (visual only, design-state) | `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` |
| Block 2 (Before / After)                 | `Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.` (per `<figcaption>`) |
| Block 9 (Honest limits)                  | `AI restoration may add plausible details not in the original. Identity is prioritized, not guaranteed. Severely blurry or damaged faces may be marked low confidence or refused rather than guessed at. The Service is best-effort restoration; it is not for ID, legal, immigration, or forensic use.` |
| Pricing teaser (Block 11)                | `Failed jobs are never charged.`                                                                              |
| Footer (safe-hat line)                   | `Designed to prioritize identity. AI may add plausible details not in the original.`                          |

> Any visible claim that is not in the frozen copy-freeze is forbidden.
> "Sign in" / "Sign up" / "Upgrade" / "Locked" / "Refunded" CTAs MUST NOT
> be added in this pilot (they are future-state, not ship-state).

## 8. Page/state matrix (Pilot scope only)

| Route / State                       | Visibility   | Device   | Authoritative?         |
|-------------------------------------|--------------|----------|------------------------|
| `/` Home — happy path (full scroll) | yes          | DESKTOP  | YES (this Pilot)       |
| `/` Home — happy path (full scroll) | yes          | MOBILE   | YES (this Pilot)       |
| `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about` | deferred | both | NO (deferred to next stage; route-contract copy matrix exists; awaiting Owner G2) |
| `/account`, `/history`, `/api/*`    | noindex      | both     | NO (private / auth)    |

## 9. Visible Owner-pending placeholders (do NOT auto-fill)

Per `site-copy-freeze.md` §2 + `design-handoff.md` §13, the following
remain visible placeholders on every rendered surface. Substitution is
gated by Owner freeze + Copy re-open.

- `{Brand}` — Brand name
- `{final-domain}` — Production domain
- `{Operator-Legal-Name}` — Legal entity
- `{Jurisdiction}` — Country/state of incorporation
- `{privacy-contact-pending-Owner}` — Privacy contact channel
- `{max-mb-pending-Owner}` — Upload size limit (MB)
- `{max-pixel-pending-Owner}` — Pixel-dimension limit
- `{min-age-pending-Owner-and-Legal}` — Minimum age
- `{retention-days-pending-Owner}` — Default retention window
- `{legal-effective-date}` — Legal-page effective date
- `{Year}` — Calendar year (renderable)

## 10. Visual banned patterns (苏设计 enforces)

Per `claims-and-forbidden-language.md` §3 + `design-handoff.md` §10,
none of these may appear in any generated variant:

1. "100% accurate / perfect / military-grade / government-grade /
   forensic-grade" badges or seals.
2. Star ratings, review counts, aggregate ratings, trust seals.
3. Celebrity photos, newspaper mockups, testimonial cards.
4. Game studio / model lab / platform logos as decorative trust signals.
5. Before / after comparisons that imply an identity change the model did
   not perform.
6. "One-click age reversal" / "look younger" / "look better" effects.
7. Color or imagery that mimics law-enforcement / government / medical
   visual language.
8. Any blocking of the SEO / AEO text into image-only regions; all
   required copy must be live text crawlable to the eventual frontend.

## 11. Asset bindings (private handoff only)

These are bindings to the BA0 fixed-seed assets. Per `ba0-fixed-seed-
manual-gate-evidence.md`, these exist only as **private design
candidates** (not licensed-yes, not public-release-cleared). Stitch
**does not upload** them into the design canvas; instead the design
canvas uses clearly-labeled image wells with these exact relative paths
recorded in `stitch-ledger.json`. If Stitch cannot ingest the local
files, the rendered tiles fall back to neutral placeholder wells with
the binding label visible on each tile.

| Role             | Path                                                              | Note                                  |
|------------------|-------------------------------------------------------------------|---------------------------------------|
| Source reference | `assets/private-pilot/sources/src01.png`                          | private candidate; faces are synthetic adults, no identity claim |
| Source reference | `assets/private-pilot/sources/src02.png`                          | private candidate; same                |
| Default before   | `assets/private-pilot/blurred-inputs/src01__blur_strong.png`      | default degraded input                 |
| Default before   | `assets/private-pilot/blurred-inputs/src02__downsample_jpeg.png`  | default degraded input                 |
| Default after    | `assets/private-pilot/fixed-seed-grid/src01__blur_strong__f5_up2.png` | BA0 default recommendation (private) |
| Default after    | `assets/private-pilot/fixed-seed-grid/src02__downsample_jpeg__f5_up2.png` | BA0 default recommendation (private) |
| Alternative after | `assets/private-pilot/fixed-seed-grid/src01__blur_strong__f8_up2.png` | BA0 alternative (private)        |
| Alternative after | `assets/private-pilot/fixed-seed-grid/src02__downsample_jpeg__f8_up2.png` | BA0 alternative (private)      |

`owner_override_not_licensed = true` (per BA0 evidence §13) is preserved
in private metadata. The user-facing screen copy MUST NOT name
CodeFormer, fal.ai, OpenAI, internal task IDs, local filesystem paths,
or internal audit labels.

## 12. Authoritative scope (what this DESIGN.md authorizes)

- ONE Stitch project: `Face Photo Restorer — Private Design Source`.
- ONE Stitch design system derived from this file.
- ONE DESKTOP Home screen.
- ONE MOBILE  Home screen.

NOT authorized (this Pilot):

- No other routes (`/pricing`, `/privacy`, `/terms`, `/refund`,
  `/contact`, `/about`, `/faq`).
- No editing of unrelated existing Stitch projects.
- No publication, deployment, DNS, indexing, payment activation, real
  user photos, fal.ai calls in this design stage.


## 2026-08-21 R3 template addendum

The R3 template direction is dark / near-black, high-contrast, tool-first, and creator-tool inspired without copying Picsart branding. Use Inter or an equivalent neutral sans, white text, flat `#121212` panels with `#262626` hairlines, a single vivid coral CTA accent `#FF6B4A`, 8px radius, no gradients, no glass, no sparkle, no fake metrics, and a large operable R3B before/after slider above the fold. This is a template candidate only; the existing Archival Restoration Desk tokens remain historical/audit-only and must not be mixed into R3.
