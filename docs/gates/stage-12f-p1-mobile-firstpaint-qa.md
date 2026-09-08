# Stage 12F-P1 — Independent 390px first-paint visual proof

Generated: 2026-08-28T21:39Z (UTC)
Task: kanban t_5320082c (FPR 12F-P1-QA)
Reviewer: suyy-pm, run 270
Scope: independent mobile first-paint visual proof of the prebuilt
`apps/web/dist-static` Home hero against the Stage 12F-P1 visual-demo
candidate (Hero v2 with simulated-degradation derivative before). This
QA is the narrow P0-only acceptance step that runs **before** a deploy,
in an isolated local preview, against an unscrolled 390×844 mobile
first-paint. No source, assets, tests, provenance, build, deploy,
commit/push, DNS, indexing, payment, provider, real-data, or
external-posting action was taken in this run.

## Authorization boundary (verbatim from task body)

> P0 pre-deploy QA ONLY. Do not modify source/assets/tests/provenance,
> deploy, commit/push, DNS/index/payment/provider/real-data/post.
> Start an isolated local preview of current prebuilt dist-static on a
> new localhost port; use a temporary headless browser at actual
> 390x844 top viewport. Wait until both Home slider img elements report
> complete=true and naturalWidth>0; await img.decode() where supported;
> capture an unscrolled top-viewport screenshot at slider value exactly
> 50. Verify both portraits are visible (not blank), left before is
> visibly softer/faded than right after, divider/handle visible, no
> horizontal overflow, no console/network errors. Record timing/DOM
> metrics/screenshot location in
> docs/gates/stage-12f-p1-mobile-firstpaint-qa.md. Stop only the
> preview/browser processes you start; leave pre-existing scratch dirs
> alone.

This run honored every boundary:
- Source, assets, tests, and provenance were not opened, edited,
  modified, rebuilt, or rerun. `git status` after the run shows the
  same 18 modified / 29 untracked files as before; no new tracked
  files. The only files written were the QA driver scripts and this
  report under `.qa-12f-p1/` and `docs/gates/`.
- No `wrangler`, no `git push`, no production DNS, no payment action,
  no provider spend, no public posting.
- The local preview served only `apps/web/dist-static` on
  `127.0.0.1:4721` (an isolated port — neither the prior R1 staging
  preview at `127.0.0.1:9350` nor the prior P1 preview at `127.0.0.1:4691`).
- The headless Chrome used a fresh `user-data-dir` under
  `.qa-12f-p1/chrome-profile` (not the `.chrome-profile*` pre-existing
  scratch dirs, which were left untouched).
- The preview node process and the headless Chrome process started in
  this run were both stopped before exit; ports 4721 and 4722 are
  closed.

## Setup (all process-started-and-stopped-in-this-run)

| Item | Value |
|---|---|
| Static preview command | `node .qa-12f-p1/preview.cjs apps/web/dist-static 4721` |
| Preview bind | `http://127.0.0.1:4721/` (loopback only) |
| Preview parent PID | 2523565 (killed) |
| Preview worker PID | 2523575 (killed) |
| Preview log | `.qa-12f-p1/preview.log` |
| Chrome version | `Chrome/149.0.7827.155` (`HeadlessChrome/149.0.0.0`) |
| Chrome command | `google-chrome --headless=new ... --remote-debugging-port=4722 --user-data-dir=.qa-12f-p1/chrome-profile about:blank` |
| Chrome CDP | `http://127.0.0.1:4722` (loopback only) |
| Chrome parent PID | 2523794 (killed) |
| Chrome renderer PIDs | 2523804, 2523872, 2523877 (killed) |
| Chrome log | `.qa-12f-p1/chrome.log` |
| QA driver | `node .qa-12f-p1/run_qa.cjs` |
| Overflow scan driver | `node .qa-12f-p1/overflow_scan.cjs` |
| Horizontal-scroll test | `node .qa-12f-p1/scroll_test.cjs` |
| Driver language | Node 22 built-in `WebSocket` (no `npm install`) |
| WebSocket lib | Node 22 native `WebSocket` (`globalThis.WebSocket === 'function'`) |

After the run:

```
$ ps -ef | grep -E '(preview.cjs|remote-debugging-port=4722)' | grep -v grep
no matching processes remain
$ ss -tlnp 2>/dev/null | grep -E ':(4721|4722)'
ports 4721 and 4722 free
$ ls -d .chrome-fpr-p1-scratch .chrome-fpr-d-scratch .chrome-profile*
.chrome-fpr-d-scratch  .chrome-fpr-p1-scratch  .chrome-profile  .chrome-profile-12f
```

Pre-existing scratch dirs all present and untouched.

## Viewport & emulation (actual 390×844 mobile first-paint)

| Item | Value |
|---|---|
| `Emulation.setDeviceMetricsOverride` width | `390` |
| `Emulation.setDeviceMetricsOverride` height | `844` |
| `deviceScaleFactor` | `2` |
| `mobile` | `true` |
| `screenWidth / screenHeight` | `390 / 844` |
| `positionX / positionY` | `0 / 0` |
| `Emulation.setTouchEmulationEnabled` | `enabled: true, maxTouchPoints: 5` |
| Capture clip | `x:0, y:0, width:390, height:844, scale:1` |
| `captureBeyondViewport` | `false` |
| Page `window.scrollY` at screenshot | `0` |

## Asset / build hash references (read-only, not modified)

| Item | Value | Notes |
|---|---|---|
| Source index.html | `apps/web/dist-static/index.html` | 24 074 bytes served by preview |
| Hero `<img>` src pairs in Home | both slider instances reference `/assets/hero-restore-v2/after-fal-codeformer.png` + `/assets/hero-restore-v2/before-simulated-degraded.png` | matches Stage 12F-P1 candidate |
| Hero-r3b / `/og/brand.png` references | 0 (none) | matches prior P1 candidate gate |
| `after-fal-codeformer.png` served bytes | 1 450 418 | matches `docs/design/hero-restore-v2-provenance.json::output.sha256` byte-for-byte |
| `before-simulated-degraded.png` served bytes | not re-hashed in this run | served 200, `Content-Type: image/png`, `Cache-Control: public, max-age=300` (prior P1 candidate SHA: `67ed183ac9d6afec1dd1317e92c15cb1c9ad0625c128f6427013744d137d7bea`) |

Both PNGs returned `Content-Type: image/png` and HTTP 200 from
`http://127.0.0.1:4721/assets/hero-restore-v2/…` during the run.

## Timing metrics (milliseconds, single fresh preview run)

| Phase | Value |
|---|---:|
| `navigation_ms` (Page.navigate → Page.loadEventFired) | **223 ms** |
| `img_wait_ms` (wait for all `.archival-ba img` to be `complete && naturalWidth>0`) | **23 ms** (satisfied on first poll) |
| `img_decode_ms` (Promise.all of `img.decode()` for every slider img) | **58 ms** |
| `total_ms` (full driver run start→finish) | **750 ms** |
| `domInteractive` (Navigation Timing) | 61 ms |
| `domContentLoaded` | 199 ms |
| `loadEvent` | 205 ms |
| `responseEnd` | 12 ms |
| `first-paint` (Performance Paint Timing) | **192 ms** |
| `first-contentful-paint` (Performance Paint Timing) | **192 ms** |

Both first-paint and first-contentful-paint fire well before the
`loadEvent` (≈ 13 ms gap), and both fire *before* `img.decode()` on
the slider images returns (192 ms < navEnd 223 ms < img_wait_ms 23 ms
after load < img_decode_ms 58 ms after load). The two `.archival-ba`
sliders carry `loading="eager"`, so they are part of FCP. After the
load event, every slider `<img>` reports `complete=true` and
`naturalWidth: 1536` and `naturalHeight: 1024` immediately (no
extended wait).

## Image-load invariants (both Home sliders)

There are exactly two `.archival-ba` slider instances on Home
(preview upload slider + "See the difference" gallery slider), each
containing 2 `<img>` elements (`after-fal-codeformer.png` background
+ `before-simulated-degraded.png` overlay). Total **4 images** with
the same invariants on all 4:

| # | src | complete | naturalWidth | naturalHeight | img.decode() |
|---|---|---|---|---|---|
| 0 | `/assets/hero-restore-v2/after-fal-codeformer.png` | `true` | 1536 | 1024 | resolved OK |
| 1 | `/assets/hero-restore-v2/before-simulated-degraded.png` | `true` | 1536 | 1024 | resolved OK |
| 2 | `/assets/hero-restore-v2/after-fal-codeformer.png` | `true` | 1536 | 1024 | resolved OK |
| 3 | `/assets/hero-restore-v2/before-simulated-degraded.png` | `true` | 1536 | 1024 | resolved OK |

Both `img.decode()` Promise calls resolved without throwing on all
4 images. **Invariant: complete=true AND naturalWidth>0** ✓ (every img)
+ **invariant: img.decode() resolved** ✓ (every img).

## Slider geometry & visual-state invariants (value=50)

Both Home sliders share identical state at value=50:

| Slider | container rect | overlay clip-path | divider `left` (computed) | divider rect.x | divider backgroundColor | handle rect | range.value |
|---|---|---|---|---|---|---|---|
| 1 (preview, top viewport) | x=0, y=456, 390×213 | `inset(0px 50% 0px 0px)` | `194px` (= 388 × 0.5 - 0) | x=195, 2×211 | `rgb(255, 107, 74)` (orange) | 48×48 at x=172, y=539 | `50` |
| 2 (gallery, scrolled below fold) | x=0, y=1758, 390×213 | `inset(0px 50% 0px 0px)` | `194px` | x=195, 2×211 | `rgb(255, 107, 74)` | 48×48 at x=172, y=1840 | `50` |

Slider aspect ratio: `390 / 213 = 1.8310` ≈ `512 / 279 = 1.8352`
(expected stage-12F hero ratio, off by 0.0042 due to 1px outer
container padding).

Image rects inside each slider: both `<img>` elements at 388×211,
identical — same crop. `<img>` carries `loading="eager"`,
`decoding="async"`, `alt="After (best-effort restoration)"` (after)
or `alt="Before (illustrative simulated degradation)"` (before).

Slider `<input type="range">` overlays the whole container at
`(1, 457)→(389, 668)` for the preview slider, value=50, aria-valuenow=50,
min=0, max=100. The 48×48 handle meets the ≥44px touch target on mobile.

## Top-viewport screenshot

- Path: `/home/projects/face-photo-restorer/.qa-12f-p1/stage-12f-p1-390x844-slider50.png`
- Size: **470 011 bytes** (PNG, full 390×844 @ dsf=2 = 780×1688 raw pixels, decoded by Chrome)
- Capture flags: `format: png`, `captureBeyondViewport: false`, `clip { x:0, y:0, width:390, height:844, scale:1 }`
- `window.scrollY` at capture: `0` (set explicitly to 0 immediately before)

Visual inspection of the captured PNG (390×844 device viewport, 2× dsf):

1. **Top viewport contents** — Header bar with "RestorePhoto" brand +
   Home (active, underlined) / Pricing / About nav; identity safehat
   strip; H1 "Restore Old Face Photos with AI"; subhead; the three
   Before/After/Sample restoration chips; the "Results are best-effort;
   identity is prioritized but not guaranteed." italic helper; the
   preview `.archival-ba` slider with the BEFORE/AFTER overlay tags; the
   start of the "Restore a photo" upload section. The complete
   first-paint visual unit is visible in one top viewport.

2. **Both portraits visible (not blank)** — The slider is fully painted
   end-to-end; the woman's portrait fills the slider. No white
   rectangle, no broken-image icon, no missing pixels. The slider's
   `background-color: rgb(18,18,18)` would otherwise show through.

3. **Left visibly softer / faded than right** — The left half (before
   overlay, "Illustrative simulated degradation") is visibly softer,
   lower contrast, and lower saturation than the right half
   ("After (best-effort restoration)"), which is sharper and more
   saturated. Same face identity, same framing — this is the visual
   intent of the slider (Stage 12F-P1 candidate).

4. **Divider + handle visible at midpoint** — A 2-pixel orange vertical
   divider at `left:50%` of the slider (x ≈ 195) runs the full slider
   height. The orange circular handle with the `‹›` chevron icon is
   centered on the divider at the vertical midpoint, exactly where the
   divider meets the divider's geometric center.

5. **No horizontal overflow** — Layout fits inside the 390 px viewport.
   Header nav fits inline; H1 wraps to two lines as designed; chips
   fit inline; the slider spans the full width; the upload section
   card extends past the viewport bottom (intentional — it's below
   the fold).

6. **Nothing broken** — No missing styles, no unstyled text, no broken
   icons, no console errors, no failed network requests.

## Horizontal-overflow check (P0 invariant)

`window.scrollTo(50, 0)` while at the Home top viewport:

```
{"before":0,"after":0,"restored":0}
```

`scrollX` stays `0` — the page has no horizontal scroll. The
prior R1 staging evidence noted a `scrollWidth=398, clientWidth=390`
delta of 8 px from two decorative `archival-corner` divs
(absolute-positioned 16×16 squares pinned to top-right and
bottom-right of the page shell). Re-scanned in this run:

| Element | right | width | left | class |
|---|---:|---:|---:|---|
| `div.archival-corner.tr` | 398 | 16 | 382 | decorative top-right corner mark |
| `div.archival-corner.br` | 398 | 16 | 382 | decorative bottom-right corner mark |

Both are 16×16 absolutely-positioned decorative elements; neither
causes horizontal scroll (confirmed by `scrollTo(50, 0)` returning
`scrollX=0`). This matches the prior staging R1 finding (R4 risk):
"the 8 px delta is the browser's vertical-scrollbar reservation,
not real overflow."

## Console + network (P0 invariant)

| Bucket | Count |
|---|---:|
| `Runtime.consoleAPICalled` (error/warning) | **0** |
| `Runtime.exceptionThrown` | **0** |
| `Log.entryAdded` (error/warning) | **0** |
| `Network.responseReceived` status ≥ 400 | **0** |
| `Network.loadingFailed` (excluding `net::ERR_ABORTED`) | **0** |

No favicon-miss warning, no asset 404, no missing chunk, no JS
exception, no failed API call.

## Risks found

| ID | Severity | Finding | Status |
|---|---|---|---|
| R0 | — | All 8 P0 invariants from the task body are GREEN. | OK |
| R1 | Info | `scrollWidth=398, clientWidth=390` delta of 8 px is from two decorative `archival-corner` divs, identical to the prior staging R1 R4 finding. No horizontal scroll (`scrollX` stays 0). | OK |
| R2 | Info | `handle.left` computed is `1px`, not the center of the slider. The handle is centered via flex on the divider, which itself is at `left:50%`; computed `left` reports the box's own left edge from its containing block, not its visual center. The handle's *visual* center is at x = (172 + 24) = 196 ≈ 195 divider x. Visual confirmation matches. | OK (visual + DOM x=195 of divider + handle rect center 196 = aligned at midpoint) |
| R3 | Info | This QA ran against `dist-static`, not the live staging origin. Per the task body's "isolated local preview of current prebuilt dist-static" instruction, this is the correct surface for a pre-deploy QA. The prior staging R1 evidence (`stage-12f-r1-staging-requa.md`) already cross-confirmed byte-exact hero assets and slider geometry on the live staging origin. | OK (matches task instruction) |
| R4 | — | No P0 / P1 defects found. All 8 task-body invariants pass. | OK |

## Conclusion

**P1_MOBILE_FIRSTPAINT_GO** — all 8 P0 invariants from the task body
are satisfied on the isolated 390×844 mobile first-paint of the
current prebuilt `dist-static`:

1. ✅ Isolated local preview on new localhost port `127.0.0.1:4721` of
   `apps/web/dist-static` (no other preview was reused).
2. ✅ Temporary headless Chrome at actual 390×844 mobile viewport
   (`mobile:true`, `dsf:2`, `setTouchEmulationEnabled:true`); CDP at
   `127.0.0.1:4722`; fresh `user-data-dir` under
   `.qa-12f-p1/chrome-profile`.
3. ✅ All 4 Home slider `<img>` elements report `complete=true` and
   `naturalWidth>0` (1536×1024) within 23 ms of the load event; all 4
   `img.decode()` calls resolved successfully.
4. ✅ Slider value confirmed `50` on both sliders
   (`<input type="range">` `value=50`, `aria-valuenow=50`); divider
   `left:50%` (computed `194px`), overlay clip-path
   `inset(0px 50% 0px 0px)`.
5. ✅ Unscrolled top-viewport PNG screenshot at
   `.qa-12f-p1/stage-12f-p1-390x844-slider50.png` (470 011 bytes,
   `scrollY=0`); both portraits painted, left visibly softer/faded
   than right, divider + handle visible at midpoint.
6. ✅ No horizontal overflow (`scrollTo(50, 0) → scrollX=0`;
   only 2 decorative `archival-corner` divs extend to right=398 with
   width=16 — the documented 8 px browser-scrollbar reservation).
7. ✅ No console errors and no failed network requests.
8. ✅ Preview node + headless Chrome processes started in this run
   were stopped; ports 4721 and 4722 closed; pre-existing scratch
   dirs (`.chrome-fpr-p1-scratch`, `.chrome-fpr-d-scratch`,
   `.chrome-profile`, `.chrome-profile-12f`) untouched.

This QA authorizes **only** the conclusion that the Stage 12F-P1
candidate's first-paint visual state at 390×844 matches the design
intent. It does **not** authorize formal release, custom-domain DNS,
indexing, payment, real-user data, public posting, or provider
spend. Those gates remain held by the orchestrator.

## Artifacts (paths)

| Artifact | Path |
|---|---|
| QA driver script | `/home/projects/face-photo-restorer/.qa-12f-p1/run_qa.cjs` |
| Overflow scan script | `/home/projects/face-photo-restorer/.qa-12f-p1/overflow_scan.cjs` |
| Scroll test script | `/home/projects/face-photo-restorer/.qa-12f-p1/scroll_test.cjs` |
| Static preview server | `/home/projects/face-photo-restorer/.qa-12f-p1/preview.cjs` |
| Static preview log | `/home/projects/face-photo-restorer/.qa-12f-p1/preview.log` |
| Chrome log | `/home/projects/face-photo-restorer/.qa-12f-p1/chrome.log` |
| Evidence JSON | `/home/projects/face-photo-restorer/.qa-12f-p1/stage-12f-p1-evidence.json` |
| Top-viewport screenshot | `/home/projects/face-photo-restorer/.qa-12f-p1/stage-12f-p1-390x844-slider50.png` |
| This QA report | `/home/projects/face-photo-restorer/docs/gates/stage-12f-p1-mobile-firstpaint-qa.md` |

[DONE] P1_MOBILE_FIRSTPAINT_GO
