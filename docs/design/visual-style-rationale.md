# Visual Style Rationale — Face Photo Restorer

- project_slug: `face-photo-restorer`
- stage: `06A-stitch-design-pilot`
- role: 苏设计 / `suyy-design`
- source: PRD v7 §15.1–§15.3 + Site Copy Freeze §4.1 + Compliance §3 + Design Handoff §2/§3/§10–§12
- status: `DRAFT_PILOT_RATIONALE` (will be re-confirmed in the Stitch 06A Manual Gate)
- target market / language: US / English
- effective: 2026-08-20
- owner: `suyy-design` (苏设计)

> This file compares three evidence-based visual directions for Face Photo
> Restorer and selects one (Archival Restoration Desk) per the standalone
> recommendation in the 06A contract. Stitch tokens are aligned to the
> Stitch-compatible subset (newsreader serif headline + work-sans body,
> light theme, warm ivory neutral, restrained oxide/sepia accent plus
> desaturated teal success, roundness 8) — see `DESIGN.md` for the
> machine-readable token sheet.

---

## 1. Why this comparison matters

For this product, the visual language is the **claim surface**, not just
decoration. Compliance (§3 of `claims-and-forbidden-language.md`) bans
generic AI-marker motifs (purple-blue gradients, glass cards, sparkle,
fake star ratings) and forbids photography that implies a stronger
identity-claim than BA1 owner authorization allows. The product wedge is
*identity-prioritizing restoration of old family photos* — the visual
language must read as a **measured photo-conservation practice**, not as
a flashy AI SaaS demo.

The three directions below are named, evidence-anchored, and each one
respects §15.1 (warm, calm, low-chrome, photographic), §15.2 (editorial
serif headlines, legible sans body, generous spacing), and §15.3 (no
fictional metrics, no glow effects, safe-hat visible on every relevant
surface).

## 2. Direction A — "Archival Restoration Desk" (STRONG-FIT, selected)

### 2.1 Visual thesis

A photo-conservation workbench. Warm photographic-paper canvas, charcoal
ink type, restrained oxide-red for primary actions and a desaturated
teal for "success / restored" states. Editorial serif headlines + a
legible humanist sans for body / labels. Before / after as an **inspection
rail**, not a flourish. Subtle grain and corner-registration marks to
signal provenance / not-auto-generated.

### 2.2 Token direction (Stitch-compatible)

| Layer            | Token                          | Rationale                                               |
|------------------|--------------------------------|---------------------------------------------------------|
| Color mode       | `LIGHT`                        | copy + privacy docs assume light reading surface        |
| Body / label     | `WORK_SANS`                    | humanist, neutral, legible at small sizes               |
| Headline font    | `NEWSREADER`                   | editorial serif; reads like an archive monograph        |
| Custom seed color| warm oxide-red `#A6533C`       | archival conservation red; avoids "AI purple" cliche    |
| Roundness        | `ROUND_EIGHT` (roundness 8)    | confident but not pill-like; reads "paper, not app"     |

### 2.3 Where it wins

- **Claim discipline.** No purple gradient, no glass card, no sparkle.
  The serif headline + thin rules + restrained palette literally make
  purple-and-glow hard to compose by accident.
- **Identity-first narrative fit.** Editorial serif headers read as
  "documented, careful", which aligns with the safe-hat wording *"AI may
  add plausible details not in the original"* — the page admits limits
  the same way the type does.
- **Before / after treatment.** The "inspection rail" lets us treat each
  example as a `<figure>` with a `<figcaption>` (per copy-freeze §3.2 +
  claims §3) and stage a slider / disclosure rail without a marketing
  vibe.
- **Anti-AI markers.** Tone maps to the brand/category brief in
  `references/anti-ai-design-rules.md` (avoid Inter-as-default; warm
  instead of cool; serif instead of sans-super-tight; no glassy cards;
  no fake metrics tile).

### 2.4 Trade-offs honestly stated

- Serif headlines can feel "old" if pushed too far. We keep serif on H1 /
  H2 and resume sans on body / UI labels.
- A warm-paper canvas can read as sepia; we hold the body background to a
  desaturated ivory near `#F4EFE6` so it does not crawl toward yellow.
- Oxide-red as primary is uncommon for SaaS; we test it once on the
  primary CTA (`Try free weekly preview`) before declaring it final.

## 3. Direction B — "Clinical Luminosity"

A near-clinical white archive: cool paper white, near-black ink, single
azure accent. Sans-serif everywhere; thin numerical markers; tight
baseline grid. Reads like a laboratory release note.

- **Why it doesn't win.** Copy-freeze ties the product narrative to a
  *family-photo* experience; pure clinical white feels depersonalized,
  and a single azure accent starts to resemble the very "purple/blue AI
  SaaS" the disallowed palette warns against. It also gives no place to
  land an oxide/sepia / teal accent that mirrors the photographic
  subject.

## 4. Direction C — "Restoration Studio Warm"

A warm, full-bleed wood-and-canvas studio mood. Deep cream walls,
charcoal ink, brass accents; photography dominates the page; serif
display for big headlines only. Reads like an actual photo studio
lobby.

- **Why it doesn't win.** A studio warmth over-commits to "professional
  service"; we do not yet have compliance evidence to be perceived as a
  hired restoration service. It would also collide with §15.3 (no
  celebrity / testimonial / "we are the best" framing). It is also
  heavier in image bytes than this pilot's BA0 evidence supports.

## 5. Decision

**Direction A — Archival Restoration Desk** — selected because (1) it
maps cleanly to the safe-hat language without making safe-hats a
design afterthought; (2) it lets Stitch generate a Home page where the
warm-paper canvas makes the upload shell a quiet focal point rather than
a colorful AI marquee; (3) it inherits the existing BA0 private asset
bindings without renaming or re-framing them; and (4) it composes
naturally to the Compliance forbidden-visual list instead of fighting it.

The other two directions are preserved in this file as evidence we
considered the brief before token-locking — they are not active
candidates for the 06A gate.

## 6. Anti-AI design rules that this direction honors

(Per `references/anti-ai-design-rules.md` and the §10 / §12 of the
Design Handoff. These are binding rules for the Pilot; downstream
reviewers re-check them.)

- Headline font is not Inter / not IBM Plex Sans (we use Newsreader —
  an editorial serif).
- Color is not centered on a violet → blue gradient (we use warm
  ivory + oxide-red + desaturated teal on accent surfaces).
- No glassy / floating cards (panels sit on the canvas with thin
  hairline rules).
- No stylized "AI sparkle" motifs, no glow effects, no fake star
  rating bars.
- Logos at 16 px must remain legible — a small monogram is allowed on
  the header but only as a placeholder for the future `{Brand}` wordmark.
- Before / after always uses a `<figure>` + `<figcaption>`; the figcaption
  copy is the frozen "Synthetic / lab-validated / partner-provided
  sample" wording.
- No fabricated metrics tile. No celebrity photo. No third-party brand
  mark in marketing positions.

## 7. What this rationalization is NOT

- This file is not legal advice and does not approve any claim wording.
- This file does not invent a brand name, domain, legal entity, retention
  window, upload size, or minimum age; all of those remain
  `pending-Owner` placeholders per `site-copy-freeze.md` §2.
- This file does not grant production deployment, DNS, indexing,
  payment activation, or public release. See `owner-build-and-billing-
  override-2026-08-19.md` for the explicit list of NOT_AUTHORIZED
  actions that survive the override.


## 2026-08-21 R3 direction addendum

R3 replaces the rejected archival-paper direction with a dark, near-black, high-contrast creator-tool canvas inspired by public creator-editor interaction clarity, without copying Picsart branding, logo, gradient, or layout. Selected R3 tokens: background `#0A0A0A`, panel `#121212`, hairline `#262626`, white text, single coral accent `#FF6B4A`, Inter neutral sans, 8px radius, flat no-shadow surfaces. The accepted R3B deterministic pair remains the sole Hero pair.

R3 source evidence: Desktop `1ca6b605ee1f43fba0e154d3db8a703e`, Mobile `13e7522a788445399b712c400c5d4fbd`, Design System `0126835464504ebe8a5de76c0389df77`. Both are audit-only until Canvas replacement is independently verified.
