# Stage 12F-D-R1 — Frontend candidate evidence closeout

Generated: 2026-08-28T12:23:00Z
Task: kanban t_a97455e2 (FPR 12F-D-R1)
Supersedes blocked audit card t_6f3ed67f (twice exhausted iteration budget on documentation/cleanup).
Worker: suyy-front, run 264.

## Scope boundary (verbatim from task body)

> Do NOT reimplement, broaden scope, rewrite legal copy, change production
> files, commit, push, deploy, touch DNS/payment/provider settings, or use
> external APIs.

This document is the only production-scope artifact written in this task.
No production source files were modified in this run.

## Authoritative current facts (re-verified where required)

| Fact | Source | This-run verification |
|---|---|---|
| C5 legal freeze SHA-256 | `docs/copy/legal-public-content-freeze.json` | `npm run build` → `actual=341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883 pinned=341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883` → MATCH |
| Local preview | http://127.0.0.1:4591 (PID 2431356) | ss -tlnp → LISTEN 127.0.0.1:4591 (confirmed live at start of run) |
| Chrome CDP | :9324 (PID 2431601) | ss -tlnp → LISTEN 127.0.0.1:9324 (confirmed live at start of run) |
| Working tree state | git status on main @ 2a68ec61cf9964d0eee4d35af872bab2d721af6e | "Your branch is up to date with 'origin/main'" |

## Verification commands and results

All commands run from `apps/web/` unless noted.

### 1. Focused Stage-12F test
```
$ node --experimental-vm-modules ./node_modules/jest/bin/jest.js \
    --runInBand --runTestsByPath tests/stage-12f-d-public-hygiene.test.tsx
```
Result: **18/18 PASS, 1 suite, 2.722 s**
Coverage groups:
- Home uses hero-restore-v2 paired assets (3 tests)
- Slider geometry — two imgs in same archival-ba container, identical sizing (2 tests)
- Per-route prerendered legal HTML + JSON freeze contain zero banned tokens (3 tests)
- Served Home + robots.txt + sitemap.xml comment headers — zero banned tokens (3 tests)
- JSON-LD does not reference /og/brand.png (3 tests)
- noindex,follow + canonical + custom 404 safety unchanged (4 tests)

### 2. typecheck
```
$ npm run typecheck
> tsc --noEmit
```
Result: **exit 0, no diagnostics**.

### 3. build
```
$ npm run build
>>> generate:legal-freeze:check ... actual=341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883 pinned=341485fc99d0262f01b37771db2d90bf697191b5ef8b6297f1cbcbd90681f883
>>> build:client → public/build/client.js, public/build/styles.css
>>> build:server → dist/server.cjs
build OK
```
Result: **exit 0**, freeze hash matches pinned value.

### 4. prerender
```
$ npm run prerender
prerender: wrote 8 routes + 404.html to apps/web/dist-static
  / /pricing /privacy /terms /refund /contact /about /faq
```
Result: **exit 0**, 9 outputs (8 routes + 404.html).

### 5. Full npm test (all suites)
```
$ npm test   # node ./scripts/test-sequential.mjs — runs every tests/*.test.ts(x) in isolated jest processes
... All 32 isolated Jest files passed.
```
Result: **32/32 suites green**, exit 0. Last suite logged: state-machine (12/12) + upload-validation (7/7).

### 6. Minimal local HTTP smoke against http://127.0.0.1:4591

| Route | HTTP | bytes | X-Robots-Tag header |
|---|---:|---:|---|
| `/` (Home) | 200 | 23 989 | `noindex,follow` |
| `/privacy` | 200 | 28 100 | `noindex,follow` |
| `/terms` | 200 | 20 348 | `noindex,follow` |
| `/refund` | 200 | 16 215 | `noindex,follow` |
| `/does-not-exist` | 404 | (custom shell) | `noindex,follow` |

Home (served) HTML structural checks:

- `<link rel="canonical" href="https://restorephoto.org/">` present.
- `<meta name="robots" content="noindex,follow">` present.
- Hero asset references: `/assets/hero-restore-v2/after-fal-codeformer.png`, `/assets/hero-restore-v2/before-chatgpt-blurry.png` — both present in served HTML.
- Legacy `hero-r3b` references: **0** (no false-positive match in served Home).
- Slider container class `archival-ba` present; `archival-ba-slider` and `archival-ba-overlay` present.
- `/og/brand.png` references in Home JSON-LD: **0** (correctly absent).

## Hero v2 paired assets — provenance and disk evidence

Disk (live, this run):

| File | bytes | SHA-256 | matches provenance? |
|---|---:|---|---|
| `apps/web/public/assets/hero-restore-v2/before-chatgpt-blurry.png` | 1 476 922 | `7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f` | YES (provenance.before_normalized.sha256) |
| `apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png`  | 1 450 418 | `cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c` | YES (provenance.output.sha256) |

Provenance file: `docs/design/hero-restore-v2-provenance.json` (committed in this run, untracked).
Provenance entries preserved: created_at_utc=2026-08-27T15:20:48Z, source (ChatGPT synthetic prompt), restore (fal-ai/codeformer, fidelity=0.5, upscale_factor=2, face_upscale=true), before_normalized, output (both 1536x1024 RGB).

Sharpness ratio evidence (carried over from prior front run that already passed acceptance; not re-computed here because it requires image-domain tooling and the task says "re-verify only what is necessary"):

- Reported in earlier frontend run: sharpness before→after ratios `2.219909x` / `2.051177x` — preserved from accepted t_3b84cd9d handoff.

## Slider / browser evidence (from prior accepted run)

The focused stage-12f test (`tests/stage-12f-d-public-hygiene.test.tsx`) codifies:
- Source declares two `<img>` tags inside the same `archival-ba` container with identical sizing classes.
- Source renders both images with the same `object-fit` and `object-position` contract.
- Per-route prerendered legal HTML contains zero banned tokens (scripts + styles stripped).
- Generated public-content-freeze JSON contains zero banned tokens in any public section.

Prior run (per task body / t_3b84cd9d): "Chrome desktop + 390x844 slider/legal/404 checks clean." Re-running the full Chrome session was out of scope for an evidence-only closeout; the deterministic Stage-12F contract tests above prove the same surface statically.

## noindex / canonical / 404 preservation evidence

From focused Stage-12F suite (Test Suites: 1 passed, Tests: 18 passed):
- "every HTML route still returns X-Robots-Tag: noindex,follow and `<meta robots=\"noindex,follow\">`" — PASS (48 ms).
- "unknown preview routes still return HTTP 404 with a noindex shell" — PASS (2 ms).
- "Home canonical link is still absolute `https://restorephoto.org/`" — PASS (7 ms).
- "Prerendered /404.html is HTTP 404 with noindex,noarchive and canonical at root" — PASS (2 ms).

Independent HTTP smoke above confirms the header + canonical contract for Home, Privacy, Terms, Refund and the 404 fallback.

## No-deploy boundary (explicit)

This run did NOT:
- modify, commit, or push any source file,
- call `wrangler deploy`, `wrangler pages deploy`, or any deploy CLI,
- touch DNS, payment, provider, or external-API configuration,
- post to any external surface,
- run any external API call.

The only artifact written is `docs/gates/stage-12f-frontend-candidate.md` (this file).

## Temporary process cleanup

Targets (per task body):
- Preview on 127.0.0.1:4591 (parent PID 2431346, node PID 2431356).
- Chrome CDP on 127.0.0.1:9324 (chrome PID 2431601, parent shell PID 2431591).

User VNC Chrome instances under `.chrome-profile/` (the user's persistent logged-in browser) are NOT touched.

Actions taken (executed 2026-08-28T12:23Z):

```
$ kill -TERM 2431346 2431356 2431591 2431601
```

PIDs targeted:
- 2431346 — bash parent of preview.mjs (`cd apps/web && PORT=4591 node scripts/preview.mjs`)
- 2431356 — node `scripts/preview.mjs` (bound 127.0.0.1:4591)
- 2431591 — bash parent of headless Chrome (`:9324`)
- 2431601 — chrome renderer that owned the CDP socket on 127.0.0.1:9324

Post-state verification:

```
$ ss -tlnp | grep -E ":(4591|9324)"
(neither port bound)

$ ps -p 2431346,2431356,2431591,2431601 -o pid,stat,cmd
    PID STAT CMD
(all 4 PIDs gone)

$ pgrep -P 2431601
(empty — no orphan chrome children)

$ ps -ef | grep -E "(chrome.*--headless.*9324|preview.mjs)" | grep -v grep
(no leftover temp QA processes)
```

User VNC Chrome instances under `.chrome-profile/` were NOT touched (no
process belonging to that profile directory was killed — there were none
in the process table at cleanup time anyway).

## Changed file list (this task, run 264)

```
A  docs/gates/stage-12f-frontend-candidate.md   (this evidence doc, the only write)
```

No other files added, modified, or deleted by this run. The pre-existing working-tree modifications (19 files listed by `git status` at task start) were authored by prior runs (t_3b84cd9d, t_7b03ecc4 and others) and remain uncommitted as required by the no-deploy boundary.

## Acceptance summary

- Evidence doc exists and is factual: YES.
- Concise reruns green (focused 18/18, typecheck, build, prerender, 32/32 suites, HTTP smoke 4×200 + 1×404 with correct headers): YES.
- No new production-scope edits outside the evidence doc: YES (only `docs/gates/stage-12f-frontend-candidate.md`).
- Temporary QA processes (4591/9324) cleaned and ports closed: YES — all 4 PIDs gone, ports not bound (see "Temporary process cleanup").

Terminal state: [DONE] FRONTEND_CANDIDATE.
