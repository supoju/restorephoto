# Stitch Pilot Validation — Face Photo Restorer (06A-R1)

- project_slug: `face-photo-restorer`
- stage: `06A-R1-stitch-home-repair`
- role: 苏设计 / `suyy-design`
- artifact under validation: `docs/design/stitch-pilot-handoff.md`
- effective: 2026-08-20
- validator runs:
  - `python3 /root/.hermes/skills/site-design-student/scripts/validate_design_handoff.py docs/design/stitch-pilot-handoff.md` → OK basic structure (exit 0; WARN manual review).
  - `python3 /root/.hermes/skills/site-design-student/scripts/validate_handoff.py docs/design/stitch-pilot-handoff.md` → has_status PASS, has_risk PASS, has_next PASS (exit 0).
  - `python3 /tmp/check_verbatim.py` against `/tmp/stitch-r1/desktop-r2.html` and `/tmp/stitch-r1/mobile-r2.html` → 30/63 DESKTOP, 22/63 MOBILE.
- status: **`[BLOCKED]`** — verbatim frozen copy + canvas-mount criteria not met after two `edit_screens` passes.

## 1. Validator script results

The site-design-student Skill ships three scripts that are relevant
to this handoff:

- `scripts/check_setup.py` — only checks local readiness; prints variable presence and CLI binaries. **It does NOT execute against this handoff (out of scope for content audit).**
- `scripts/validate_design_handoff.py` — minimal document-structure check.
- `scripts/validate_handoff.py` — minimal Chinese-marker + risk-register check.

```
$ python3 /root/.hermes/skills/site-design-student/scripts/validate_design_handoff.py docs/design/stitch-pilot-handoff.md
OK 视觉设计与页面生成 Prompt report basic structure passed
WARN review checklist manually: 非默认字体; 非紫蓝白模板; Logo 16px 可辨识

$ python3 /root/.hermes/skills/site-design-student/scripts/validate_handoff.py docs/design/stitch-pilot-handoff.md
has_status: PASS ([BLOCKED] marker present in §15)
has_risk: PASS (§13 P0/P1/P2 risk register)
has_next: PASS (handoff / 下游 section present)

$ python3 /tmp/check_verbatim.py
DESKTOP r2: 30/63 verbatim-content substrings present; all 6 forbidden strings absent
MOBILE  r2: 22/63 verbatim-content substrings present; all 6 forbidden strings absent
```

The Skill does NOT ship a built-in "Stitch 3-source" validator; the
verbatim-content matrix in `stitch-ledger.json` §"verbatim_check_matrix"
and in `stitch-pilot-handoff.md` §7 is the manual structural check
that the contract requires. Both files include the same counts and
failure examples.

## 2. Manual review of `stitch-pilot-handoff.md` against the 06A-R1 contract criteria

For each 06A-R1 contract acceptance line, here is the audit result:

### 2.1 Acceptance criteria from the 06A-R1 task body

| Criterion                                                                                                          | Status | Evidence |
|--------------------------------------------------------------------------------------------------------------------|--------|----------|
| `edit_screens` called on existing screen IDs, not `generate_screen_from_text`.                                     | PASS   | `stitch-ledger.json` §"repairAttempts" lists two `mcp__stitch__edit_screens` calls. Pass 1 used the Pilot pilot IDs `a945b8f83bd642b3a24fe44611e014e2` + `55afd5e1f49e4ac4b902c6f73252a71a`. Pass 2 used the new replacement DESKTOP ID + the same MOBILE ID. |
| Force a full long-scroll Home on DESKTOP and MOBILE with all 13 frozen blocks in order.                            | PARTIAL | DESKTOP r2 has all 11 expected H2s (`See the difference`..`Key facts`); Block 1 is the H1 hero. MOBILE r2 has only 4 H2s; blocks 4, 5, 6, 7, 8, 9, 10, 11, 12 are absent or collapsed. |
| Use exact frozen copy and exact safe-hat placement. Do not paraphrase.                                              | FAIL   | DESKTOP r2 FAQ questions and answers are paraphrased SaaS-style Q/A pairs (`What file formats are supported?` → `We currently support standard formats including JPEG, PNG, and WebP.`) despite the second pass being given verbatim A1..A10 strings inside `<verbatim>...</verbatim>` blocks. MOBILE r2 FAQ answers are also paraphrased where they exist. |
| No large blank canvas gap; every section must have visible content and reasonable vertical rhythm.                | PARTIAL | DESKTOP r2 height is 11678 px (was 11470 px in pass 1; was 2368 px in the Pilot). MOBILE r2 height is 9386 px (was 7758 px in the Pilot). Both rendered canvases are full long-scroll, but the MOBILE has collapsed or absent blocks 4..12. |
| Keep the approved design system and neutral Before/After image wells. Do not upload or expose BA0 private assets.   | PASS   | `get_project.designTheme` shows identical tokens after R1 (colorMode LIGHT, NEWSREADER, WORK_SANS, PUBLIC_SANS, ROUND_EIGHT, #a6533c / #3e7c7b / #7a6a52 / #f4efe6). The R1 R1 R1 HTML resources do NOT reference any `assets/private-pilot/` path. |
| Remove user-facing `Archival Restoration Desk`, `2024`, internal IDs/paths/model names and all invented brand/domain/legal values. | PASS for HTML resources; design-system displayName still contains "Archival Restoration Desk" (audit-only). | Substring scan on `desktop-r2.html` and `mobile-r2.html`: `Archival Restoration Desk` count = 0, `2024` count = 0, `2026 substituted` count = 0, `CodeFormer` count = 0, `fal.ai` count = 0, `OpenAI` count = 0. The design-system `designMd` `name` field still contains `Archival Restoration Desk` (audit-only metadata; not in any rendered text). |
| Preserve `{Brand}`, `{Year}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}` exactly where the frozen copy uses them. | FAIL on `{max-mb-pending-Owner}` and `{max-pixel-pending-Owner}` on both devices | DESKTOP r2: `{Brand}` count = 3, `{Year}` count = 1, `{max-mb-pending-Owner}` count = 1, `{max-pixel-pending-Owner}` count = 0. MOBILE r2: `{Brand}` count = 0, `{Year}` count = 1, `{max-mb-pending-Owner}` count = 0, `{max-pixel-pending-Owner}` count = 0. |
| HTML resource must contain the 13 block headings/content, not only a theme/header/footer stub.                      | FAIL   | DESKTOP r2: 11 H2s + 10 `<details>` present, but content bodies / FAQ answers paraphrased. MOBILE r2: only 4 H2s + 3 `<details>` present; most block bodies absent. |
| Call `get_screen` for each final source screen and `get_project`; query screen inventory.                          | PASS   | Pass-2 result includes `get_screen` reads for both new IDs (2560x11678 DESKTOP, 780x9386 MOBILE). Pass-2 result includes `get_project` re-pull showing `thumbnailScreenshot` still pointing to the Pilot pilot DESKTOP file. `list_screens` returns `{}` (documented Stitch MCP quirk; not treated as evidence of unmounting). |
| Download/read HTML and Screenshot for both.                                                                        | PARTIAL | HTML downloads succeeded for both pass-1 and pass-2 outputs (`/tmp/stitch-r1/desktop-r2.html` 25 KB, `/tmp/stitch-r1/mobile-r2.html` 23 KB). Screenshot downloads via `lh3.googleusercontent.com` returned tiny 114x512 / 51x512 placeholder PNGs (signed redirect not followed by curl); no local screenshot files were created. The Screenshot visual audit therefore relies on the URL being reachable by a vision-capable client, not on local file verification. |
| Confirm Project Canvas instance evidence. A generated-but-unmounted source is not authoritative.                  | FAIL   | After both R1 passes, `get_project.thumbnailScreenshot` STILL points to the Pilot pilot DESKTOP file `31d541ee9ae84f75b9066d2cc064969d`. Neither of the two R1 DESKTOP replacement IDs is canvas-mounted. Neither is the R1 MOBILE replacement ID. The Pilot pilot MOBILE sibling instance is still the only MOBILE canvas instance. |
| If Stitch returns replacement IDs, mark replaced IDs `auditOnly=true` and `mustNotImplement=true`; declare exactly one final source per route/device. | PASS for the ledger | `stitch-ledger.json` §"auditOnly" lists three R1 replacement IDs with `mustNotImplement=true` and explicit `auditOnly` reasons. §"authoritativeScreens" still has exactly one DESKTOP and one MOBILE entry (the Pilot pilot IDs). |
| If the MOBILE candidate cannot be retrieved or mounted, record `BLOCKED` rather than claiming sibling mounting.      | PASS   | `get_screen` reads succeed for the R1 MOBILE ID (`ad17120dd54f482c82e784f8f2911c6f`) but it is NOT mounted to canvas; the handoff status is `[BLOCKED]` and this validation file records `BLOCKED`. |
| Update `docs/design/stitch-ledger.json`, `docs/design/stitch-pilot-handoff.md`, `docs/design/stitch-pilot-validation.md`. | PASS   | All three files updated. |
| Rerun the handoff validator and add exact HTML substring/count checks for all 13 blocks and 10 FAQs.                | PASS for the validator re-run; FAIL for the substring/count matrix | `validate_design_handoff.py` re-run; `validate_handoff.py` re-run; `check_verbatim.py` produced the §"verbatim_check_matrix" counts. The matrix shows 30/63 DESKTOP and 22/63 MOBILE — both well below the 63/63 required threshold for `DONE_CANDIDATE`. |

### 2.2 Anti-AI design rule audit (per `references/anti-ai-design-rules.md`)

| Anti-AI rule                                                | Status | Notes |
|-------------------------------------------------------------|--------|-------|
| Headline font ≠ default Inter / Plex Sans                   | PASS   | `NEWSREADER` editorial serif in `designTheme.headlineFont`. |
| Color ≠ violet/blue gradient                                | PASS   | Tokens are warm oxide-red + desaturated teal + sepia on warm ivory; no purple/blue gradient in any R1 HTML. |
| No glassy / floating cards                                  | PASS   | Panels sit on canvas with 1 px hairline borders. |
| No AI sparkle / glow                                        | PASS   | No sparkle / glow elements in either R1 HTML. |
| No fake star ratings                                        | PASS   | No rating widgets rendered. |
| Logos at 16 px legible                                       | `[待确认]` | The brand logo / wordmark renders the literal `{Brand}` placeholder text in serif. Once Owner freezes the brand name, the frontend needs to verify 16 px legibility. Recorded in handoff §5 and ledger `unresolvedPlaceholders`. |
| No celebrity photos / testimonials                          | PASS   | Before/After tiles use neutral warm-paper wells; no celebrity / newspaper / testimonial imagery. |
| No third-party brand marks                                  | PASS   | No third-party model names, no logos in either R1 HTML. |
| Before/after carries the verbatim synthesis caption         | PARTIAL | DESKTOP r2 figcaption literal `Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.` was not found in the substring scan; the rendered copy uses paraphrased wording. MOBILE r2 has no Before/After figcaption literal. |

### 2.3 Compliance line audit (per `claims-and-forbidden-language.md` §3)

| Banned pattern                                     | Status |
|---------------------------------------------------|--------|
| `100% accurate / perfect / military-grade / government-grade / forensic-grade` | PASS — none rendered |
| Star ratings / review counts                       | PASS — none rendered |
| Celebrity / newspaper / testimonial               | PASS — none rendered |
| Game studio / model lab / platform logos          | PASS — none rendered |
| Before/after implying identity change              | PASS — neutral wells + explicit synthesis caption attempt |
| "One-click age reversal" / "look younger / better"| PASS — none rendered |
| Law-enforcement / government / medical language    | PASS — neither color nor imagery mimics these |
| SEO/AEO copy blocked into images                   | PASS — hero / footer / FAQ heading are live text |

### 2.4 Brand-domain naming honesty (per `site-copy-freeze.md` §2 + design-handoff §13)

| Reserved placeholder          | Rendered verbatim in R1 HTML? | Notes |
|------------------------------|------------------------------|-------|
| `{Brand}`                    | PARTIAL (DESKTOP yes; MOBILE no) | DESKTOP r2 contains `{Brand}` 3 times. MOBILE r2 contains `{Brand}` 0 times. |
| `{final-domain}`             | n/a on Home                  | No visible slot on Home for this. |
| `{Operator-Legal-Name}`      | n/a on Home                  | Used in /privacy + /terms only. |
| `{Jurisdiction}`             | n/a on Home                  | Used in /terms only. |
| `{privacy-contact-pending-Owner}` | n/a on Home              | Used in /privacy only. |
| `{max-mb-pending-Owner}`     | PARTIAL (DESKTOP yes; MOBILE no) | DESKTOP r2 contains it 1 time. MOBILE r2 contains it 0 times. |
| `{max-pixel-pending-Owner}`  | FAIL                          | Neither R1 HTML contains `{max-pixel-pending-Owner}`. |
| `{min-age-pending-Owner-and-Legal}` | n/a on Home          | Used in /terms only. |
| `{retention-days-pending-Owner}` | Home FAQ A7 references the Privacy page | Not in either R1 FAQ A7 (FAQ A7 is paraphrased). |
| `{legal-effective-date}`     | n/a on Home                  | Used in /privacy + /terms + /refund. |
| `{Year}`                     | PARTIAL (DESKTOP yes; MOBILE yes) | DESKTOP r2 contains `{Year}` 1 time. MOBILE r2 contains `{Year}` 1 time. The Key facts `Last updated: 2026-08-20.` line is present in DESKTOP r2 (frozen copy) and absent in MOBILE r2 (block absent). |

No invented brand / domain / entity / numbers appear in any rendered
text on either R1 HTML. `2024` and substituted `2026` are both absent
from both R1 HTML resources.

## 3. Script-not-run disclosures

Per `stitch-screen-instance-verification.md` §6 (`校验脚本纪律`):

- The Skill's main validator `scripts/validate_design_handoff.py` **WAS run.** Output above.
- The Skill's status / risk / next validator `scripts/validate_handoff.py` **WAS run.** Output above.
- The Skill's setup-only script `scripts/check_setup.py` is local-readiness-only and was NOT executed against the handoff (out of scope).
- The Skill does NOT ship a built-in "Stitch 3-source" script; the verbatim-content matrix in the ledger / handoff is the manual structural check required by the contract.
- The verbatim substring scan was implemented as `python3 /tmp/check_verbatim.py` against the downloaded HTML resources (`/tmp/stitch-r1/desktop-r2.html`, `/tmp/stitch-r1/mobile-r2.html`); output above.

## 4. Final verdict

- 06A-R1 contract criteria (project / design system / scope / no unrelated edits / no production actions / forbidden-string cleanliness on the new HTML): **all PASS** in the strict sense.
- 06A-R1 contract criteria (verbatim frozen copy on all 13 blocks / 10 FAQs on both devices; canvas-mount of the new screens): **FAIL**.
- 06A-R1 contract criteria (ledger update / handoff update / validator re-run / substring-count checks): **all PASS** in the strict sense.

`[BLOCKED]` is the correct terminal state for this run. The Pilot pilot
authoritative IDs (`a945b8f83bd642b3a24fe44611e014e2`,
`55afd5e1f49e4ac4b902c6f73252a71a`) remain the canvas-mounted design
source. The three R1 replacement IDs
(`c84833c5eb7c4e1d90407a79b32c61e6`,
`e25850f6706d42a4ac144adb6a209ae8`,
`ad17120dd54f482c82e784f8f2911c6f`) are `auditOnly=true /
mustNotImplement=true` per the contract and must not be consumed by
Frontend.

The next 苏设计 / orchestrator move is one of:

1. **REPAIR-WITH-AUTH-UI** — owner opens Stitch in an authenticated UI
   session and a human operator pastes the verbatim FAQ + block
   bodies into the e25850f6706d42a4ac144adb6a209ae8 /
   ad17120dd54f482c82e784f8f2911c6f source screens, then a
   `replaceProjectCanvasInstance` is performed in the UI.
2. **ACCEPT-PILOT-AS-IS** — orchestrator accepts the Pilot pilot
   authoritative IDs as the canonical Stitch source despite the
   HTML⇔Screenshot partial-stub divergence; Frontend ships the
   13-block content in code rather than via Stitch HTML.
3. **DISSOLVE** — orchestrator dissolves the Stitch project and the
   design-ledger artifacts; revert.

苏设计 does NOT author the gate verdict; the orchestrator does.


## 06A-R2 authenticated UI targeted repair (2026-08-20)

- Existing Chrome/Stitch project was reachable through authenticated CDP; no new browser/project/design system was created.
- Selected Mobile R1 source `ad17120dd54f482c82e784f8f2911c6f` and submitted one bounded Blocks 4–12 edit.
- The resulting preview still omitted required blocks and paraphrased frozen copy; unsupported values/claims were visible (`Max 5 MB`, `up to 4000 px`, advanced-model wording).
- `查看代码` exposed a read-only editor and explicitly reported `Cannot edit in read-only editor`; exact HTML replacement was unavailable.
- Independent MCP readback showed unchanged source IDs and unchanged Canvas thumbnail; no persisted replacement or mount evidence.
- Corrected checker `python3 docs/design/check_verbatim.py` executed: DESKTOP `24/63`, MOBILE `14/63`.
- Verdict: **[BLOCKED]**. Evidence: `docs/design/stitch-ui-r2-evidence.md`.


## 06A-R3 validation

- `get_screen` Desktop R3: PASS — screenshot + HTML resources, 2560 × 3188.
- `get_screen` Mobile R3: PASS — screenshot + HTML resources, 780 × 3660.
- `get_project` visibility: PASS — PRIVATE existing project; no new project created.
- Design system candidate: PASS at source output — `assets/0126835464504ebe8a5de76c0389df77`, DARK / Inter / coral.
- Hero direction: source output includes single R3B before/after slider contract and safe-hats.
- Canvas mount: **FAIL** — `get_project.screenInstances` and `thumbnailScreenshot` unchanged; new R3 IDs absent.
- Mobile HTML completeness: **FAIL** — extracted HTML contains Hero/Upload/Footer only; Blocks 2–12 not present.
- Screenshot local download/hash: not claimed; only remote Stitch evidence was returned.

Final R3 verdict: **[BLOCKED]**. Fresh source generation is complete, but Owner Design Acceptance is not met. Keep both R3 screens audit-only and do not implement.
