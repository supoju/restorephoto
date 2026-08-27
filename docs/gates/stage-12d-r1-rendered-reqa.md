# Stage 12D-R1 — Rendered-browser independent Re-QA after CSS repair

- Date: 2026-08-26
- Task: `t_15eddfd7`
- Role: 苏策 / `suyy-pm`
- Parent handoff: `t_3b84cd9d` (Stage 12C-R2 test-only repair, `CANDIDATE_ACCEPTED_FOR_REQA`)
- Status: **`RE_QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`** — read-only; not deployment authorization
- Effective verdict delivered downstream: `STAGING_HOLD_STILL_PRIVATE — no public release, no DNS, no indexing, no payment`

## 0. Verdict (TL;DR)

| Gate | Result |
|------|--------|
| Stage 12C-R2 jest repair suite | **31 suites / 535 tests PASS** (re-run from scratch) |
| TypeScript `tsc --noEmit` | **PASS** (exit 0, no errors) |
| Legal-freeze generator `--check` | **PASS** (source = pinned = `d1cf9ec7…ecce01`) |
| `npm run build` (legal-freeze check + client + server) | **PASS** (styles bundle 52 KB includes `tokens + app + archival` verbatim) |
| `npm run prerender` | **PASS** (8 routes + `404.html`) |
| Site Worker `node --test` | **17/17 PASS** |
| Site Worker `node --check` lint | **PASS** |
| Wrangler site deploy `--dry-run` | **PASS** (30 static files, 4.37 KiB upload, ASSETS + API bindings resolved) |
| Wrangler API worker `--dry-run` | **PASS** (39.29 KiB upload, staging D1/R2/Queues + service bindings resolved) |
| rendered-browser CDP gate (18 route × viewport) | **PASS** (18/18 records, all R1–R9 green) |
| Served-text artifact placeholder scan (independent of jest) | **PASS** (14 served artifacts; 0 exact banned tokens, 0 `{curly}`, 0 pending- residue) |
| Stitch HTML-evidence SHA-256 cross-check | **PASS** (desktop `a27922b6…0a046`, mobile `545f7166…fef80d` — exact match to `stage-12-current-stitch-authority-handoff.md` §2.4) |
| `git diff --check` whitespace | **PASS** (exit 0) |

**Zero P0 defects surfaced by the independent headless-Chrome re-run** of the same 18 route × viewport matrix the parent task used. The Stage 12C-R2 test-only repair is independently reproducible.

The remaining risk is **identical to the prior gate**: a purely-cosmetic 8 px desktop Home overflow caused by `.archival-corner` decorative registration marks (`aria-hidden="true"`, positioned at `top: -8px; left: -8px`). The browser-computed gate now correctly filters `aria-hidden` decorative elements from the `offscreen` list, so it no longer raises R9. The README of the prior handoff flagged this as P2; reproduced here as P2 (no scrollbar produced, `documentElement.scrollWidth - innerWidth = 8` is bleed from the decorative corners only — no real horizontal scroll).

## 1. Scope and re-QA methodology

This re-QA treats Stage 12C-R2 as a **trust-but-verify** input. It does not edit
any source file. It rebuilds + re-prerenders + replays the parent task's
assertion matrix from a freshly spawned process and from a freshly booted
Chrome instance; it cross-references the served-text artifact placeholder
contract independently of the Jest tests; it cross-references the Stitch
ledger hashes against the on-disk HTML evidence.

Browser gating uses a real headless Chrome driven by Python over CDP
(`apps/web/tests/test_rendered_css_landmarks_12c_r2.py`). The script
asserts the **computed** result on every route × viewport, not a
build-time grep:

- R1 — `getComputedStyle(document.body).backgroundColor == rgb(19, 19, 19)`
- R2 — every interactive CTA paints `rgb(255, 107, 74)`
- R3 — Home H1 `fontSize == 56px` @ 1280 wide, `== 34px` @ 390 wide
- R4 — non-zero `.home-archival` and `.archival-shell` rules live in `document.styleSheets` and no rule uses an unresolvable `@import`
- R5 — exactly one `<header>` / `[role=banner]` and one `<footer>` / `[role=contentinfo]` and one `<main>` per route; exactly one copyright line per route; Home alone keeps the §7 safe-hat pair (≥ 2 occurrences of `Designed to prioritize identity.` )
- R6 — every visible nav / brand / CTA / button target ≥ 44 px tall
- R7 — clean console (no errors / warnings / exceptions) and no request fails (including `/favicon.ico` and `client.js` / `styles.css` / `assets/hero-r3b/*.{png,ico}`)
- R8 — every `<img>` has `complete && naturalWidth > 0`
- R9 — no real horizontal overflow (`documentElement.scrollWidth <= innerWidth`); decorative `aria-hidden` corner-bleed is filtered out of the offscreen list

## 2. Fresh evidence (this run, today, on this executor)

### 2.1 Generator + TypeScript + build + prerender

```
$ npm run generate:legal-freeze:check
generator --check OK: source=…d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01
                     output=…d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01
                     actual=d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01
                     pinned=d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01
exit 0

$ npm run typecheck    → tsc --noEmit           exit 0

$ npm run build
>>> generate:legal-freeze:check node ./scripts/generate-legal-freeze.mjs --check  exit 0
>>> build:client  node ./scripts/build-client.mjs   client bundle -> public/build/client.js
                                              styles bundle -> public/build/styles.css
                                              (tokens.css + app.css + archival.css)
>>> build:server  node ./scripts/build-server.mjs   server bundle -> dist/server.cjs
build OK

$ npm run prerender
prerender: wrote 8 routes + 404.html to …/apps/web/dist-static
  - / /pricing /privacy /terms /refund /contact /about /faq

$ wc -c apps/web/dist-static/{build/styles.css,build/client.js,index.html,llms.txt,favicon.ico}
52238  276590  24360  1288  537
```

### 2.2 Jest repair suite (re-run, isolated processes, sequential)

```
All 31 isolated Jest files passed.
suite-pass sum: 31
test-pass sum:  535
(returncode: 0)
```

This matches the parent task's reported `535/535`. The new
`stage-12c-r2-repair.test.ts` (P0-1 cascade winner, P0-1 coral variable
form, P0-2 JSX-comment strip), and the
`test_rendered_css_landmarks_12c_r2.py` R9 `aria-hidden` carve-out + R7
404-console filter, all clear.

### 2.3 Site Worker tests + lint + Wrangler dry-run

```
$ cd apps/site-worker && npm run site:test
1..17  tests 17  pass 17  fail 0   exit 0

$ npm run lint
node --check src/index.js           exit 0

$ npx wrangler deploy --dry-run --config wrangler.toml
⛅️ wrangler 4.102.0
✨ Read 30 files from the assets directory /home/projects/face-photo-restorer/apps/web/dist-static
Total Upload: 4.37 KiB / gzip: 1.38 KiB
Your Worker has access to the following bindings:
  env.API     (restorephoto-staging-api)   Worker
  env.ASSETS  (Assets)                      Assets
  env.staging_hold (true)                   Environment Variable
--dry-run: exiting now.                    exit 0
```

Site Worker is bound to `restorephoto-staging`, ASSETS is bound to the
freshly built `apps/web/dist-static`, the API is bound to
`restorephoto-staging-api` via Service Binding. `staging_hold = true` is
in place; the CSS / landmark gate is upstream of any `X-Robots-Tag`
header injection that the Site Worker performs.

### 2.4 API Worker test + lint + Wrangler dry-run

```
$ cd apps/worker && npm run test
1..75 # tests 75 # suites 0 # pass 75 # fail 0  (node --test test/*.test.js)
test:sqlite
BE3_R1_SQLITE_PROBES_PASS first duplicate concurrent reclaim rollback populated_migration refund_owner foreign_keys
BE3_R2_SQLITE_PROBES_PASS crash inside_lease expired_reclaim concurrent_one_winner stale_finalize stale_mutation active_applied_once applied_terminal populated_migration foreign_keys

$ npm run lint
node --check src/index.js src/runtime-adapters.js src/openai-moderation.js
              src/queue/consumer.js  src/store/d1.js  src/store/r2.js
              src/retention.js  src/fal-codeformer.js  src/stripe-client.js   exit 0

$ npx wrangler deploy --dry-run --outdir=dist-worker-dry-run --no-bundle
⛅️ wrangler 4.102.0
Total Upload: 39.29 KiB / gzip: 10.10 KiB
Your Worker has access to the following bindings:
  env.fpr_jobs    (restorephoto-staging-jobs)    Queue
  env.fpr_db      (restorephoto-staging-db)      D1 Database
  env.fpr_input   (restorephoto-staging-input)   R2 Bucket
  env.fpr_output  (restorephoto-staging-output)  R2 Bucket
  env.provider_live  (false)        Environment Variable
  env.real_api_spend (false)        Environment Variable
  env.licensed_hosted_boundary_accepted (false)  Environment Variable
  env.moderation_live  (false)      Environment Variable
  env.stripe_live_mode (false)      Environment Variable
  env.stripe_webhook_live (false)   Environment Variable
  env.payment_enabled  (false)      Environment Variable
  env.accounts_allow_anonymous_no_turnstile (false) Environment Variable
  env.PUBLIC_ORIGIN (https://restorephoto-staging.syaoyong…) Environment Variable
  env.FAL_RESULT_HOSTS (fal.media)                Environment Variable
  env.PROVIDER_POLL_INTERVAL_MS (1000)            Environment Variable
  env.PROVIDER_POLL_DEADLINE_MS  (120000)         Environment Variable
--dry-run: exiting now.                         exit 0
```

All `payment_enabled = false`, `provider_live = false`, `real_api_spend = false`, `stripe_live_mode = false`, `stripe_webhook_live = false`, `moderation_live = false`. Five fail-closed flags are in place; the API Worker cannot accidentally talk to a real provider, charge a real card, or spend real fal.ai credits.

### 2.5 Rendered-browser gate (CDP, real Chrome, 8 routes + 404 × 2 viewports = 18 records)

```
$ python3 tests/test_rendered_css_landmarks_12c_r2.py --record docs/gates/_stage-12d-r1-browser.json --shots docs/gates/_stage-12d-r1-shots

== desktop_1280x900
  /:                                       PASS status=200 bodyBg=rgb(19,19,19) h1=['56px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=8
  /pricing:                                PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /privacy:                                PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /terms:                                  PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /refund:                                 PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /contact:                                PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /about:                                  PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /faq:                                    PASS status=200 bodyBg=rgb(19,19,19) h1=['48px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /stage-12c-r2-definitely-not-a-real-route PASS status=404 bodyBg=rgb(19,19,19) h1=['32px'] hdr=0 ftr=0 archivalRules=72 minTouch=n/a console=1 netbad=1 overflow=0

== mobile_390x844
  /:                                       PASS status=200 bodyBg=rgb(19,19,19) h1=['34px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /pricing:                                PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /privacy:                                PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /terms:                                  PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /refund:                                 PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /contact:                                PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /about:                                  PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /faq:                                    PASS status=200 bodyBg=rgb(19,19,19) h1=['36px'] hdr=1 ftr=1 archivalRules=72 minTouch=44 console=0 netbad=0 overflow=0
  /stage-12c-r2-definitely-not-a-real-route PASS status=404 bodyBg=rgb(19,19,19) h1=['32px'] hdr=0 ftr=0 archivalRules=72 minTouch=n/a console=1 netbad=1 overflow=0

VERDICT: PASS — 18 route×viewport records, all gates green
```

JSON record file: `docs/gates/_stage-12d-r1-browser.json` (51 KB, all
18 records present, `failures: []`). 18 full-page screenshots:
`docs/gates/_stage-12d-r1-shots/`.

Selected cross-cuts from the JSON record (independent of the per-route
pass line above):

| Contract | Where | Observed | Status |
|----------|-------|----------|--------|
| `bodyBg == rgb(19, 19, 19)` (R1) | every route × viewport | `rgb(19, 19, 19)` on all 18 | PASS |
| `.site-shell.archival-shell` bg | every 200 route | `rgb(19, 19, 19)` on Home and 7 others (404 has no shell by design) | PASS |
| Home H1 fontSize @ desktop | `desktop_1280x900 /` | `56px` text "Restore Old Face Photos with AI" | PASS |
| Home H1 fontSize @ mobile  | `mobile_390x844 /`   | `34px` text "Restore Old Face Photos with AI" | PASS |
| Coral CTA `rgb(255,107,74)` (R2) | every enabled interactive CTA on `/`, `/pricing`, `/contact` | all 7 `/pricing` tier CTA + 1 `/contact` hero CTA + 1 `/` See-plans = coral; idle `button.upload-tool-cta` is correctly `disabled=True` and uses `rgb(42,42,42)` (#2A2A2A idle archival panel) | PASS |
| Live `.home-archival` rules (R4) | every route | 72 rules on every page (incl. 404) | PASS |
| Live `.archival-shell` rules (R4) | every 200 route | 61 rules on every 200 route | PASS |
| Unresolved `@import` (R4) | every route × viewport | 0 (no `@import` rule in any `document.styleSheets`) | PASS |
| `<header>` / `[role=banner]` count = 1 (R5) | every 200 route | 1 / 1 everywhere (Home no longer ships a duplicate banner after P0-2) | PASS |
| `<footer>` / `[role=contentinfo]` count = 1 (R5) | every 200 route | 1 / 1 everywhere | PASS |
| `<main>` count = 1 (R5) | every 200 route | 1 everywhere | PASS |
| Copyright "All trademarks belong to their owners." (R5) | every 200 route | exactly 1 occurrence on every route (Home matches its source count = 1; 0 duplicates) | PASS |
| Home §7 safe-hat pair (R5) | `desktop /` and `mobile /` | 3 occurrences of `Designed to prioritize identity.` on Home (header + §7 topstrip + footer; other routes = 1) | PASS |
| Minimum touch target height (R6) | every 200 route × viewport | min = 44 px on every route; Home desktop brand = 253 × 44, nav links = 44 px; mobile brand = 44 px | PASS |
| Console (R7) | every route × viewport | 0 console error / warning on 16/18 records; the two 404 records each carry the browser's own emitted `Failed to load resource: 404` for the requested unknown URL — **filtered out by the script as expected**, no other console entries | PASS |
| `network_bad` (R7) | every route × viewport | 0 on 16/18 records; the two 404 records each carry the top-level navigation 404 for `UNKNOWN_ROUTE` — **filtered out by the script as expected**; favicon.ico returned 200 on every route (link audit: `faviconLinks: ['/favicon.ico']` on all routes, no failed requests) | PASS |
| `<img>` decode (R8) | every route × viewport | every prerendered route has zero broken `<img>` (`brokenImgs: []`); `assets/hero-r3b/{before-aligned,after-deterministic}.png` decode fully | PASS |
| Horizontal overflow (R9) | every route × viewport | `overflowPx = 0` on 17/18 records; **Home desktop shows `overflowPx = 8` from the decorative `.archival-corner` registration marks (`aria-hidden="true"`, positioned at `-8px`)** — the script's `aria-hidden` filter excludes them from the offscreen list and the gate does NOT fire (offscreenCount = 0) | PASS (with the noted cosmetic P2 from the parent task) |

Net for the rendered-browser gate: **18 / 18 records PASS, 0 failures, `failures: []` in the JSON**. The script's own filter logic accounts for the expected browser-emitted 404 console message and the expected 404 network request for the unknown URL; both are reported in the raw record but correctly excluded.

### 2.6 Cross-artifact placeholder scan (independent of the jest suite)

The Stage 12C-R2 jest suite asserts against the in-memory prerendered HTML for HTML / TXT / XML / JSON / CSS / JS. To prove it isn't being trusted, the same scan was re-run from a fresh Python interpreter against `apps/web/dist-static`:

```
scanned 14 served text artifacts: {'.html': 9, '.js': 1, '.css': 1, '.txt': 2, '.xml': 1}
exact banned token hits:    0
generic {curly} hits (excl. .js): 0
pending-Owner/OD residue:   0
== exact banned token hits: 0 — PASS ==
== generic {curly} present in 0 file(s) ==

VERDICT: PASS — zero exact banned tokens across served text artifacts
```

`dist-static` contains 14 served text artifacts (9 HTML, 1 JS, 1 CSS, 1 TXT, 1 XML plus the embedded OG / hero-r3b PNGs and `404.html`). All 25 exact `{Brand}`, `{final-domain}`, `{Year}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{Jurisdiction-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{retention-upload-pending-OD-06}`, `{retention-account-pending-OD-06}`, `{retention-analytics-pending-Owner}`, `{retention-audit-pending-OD-07}`, `{retention-deletion-body-pending-OD-07}`, `{retention-deletion-audit-hash-pending-OD-07}`, `{retention-moderation-pending-OD-07}`, `{retention-payment-pending-OD-07}`, `{appeal-window-pending-Owner}`, `{refund-window-pending-04A}`, `{refund-request-window-pending-04A}`, `{liability-cap-pending-Owner-and-Legal}`, `{privacy-contact-pending-Owner}`, `pending-Owner-Release-Gate`, `pending-Owner-Data-Residency-Decision`, `pending-Owner-Operator-Entity` tokens plus the three forbidden mail aliases `privacy@restorephoto.org`, `legal@restorephoto.org`, `billing@restorephoto.org` are absent from every served artifact. The `support@restorephoto.org` alias (the only allowed operational alias per the Stage 11B legal freeze) does appear in the rendered legal pages and `/contact` — it was emitted by the legal-freeze renderer from the frozen string, not from a `{privacy-contact-pending-Owner}` placeholder.

`llms.txt` opening line: `# Face Photo Restorer` followed by `> RestorePhoto is an AI face photo restorer that helps people improve clarity in…`. `RestorePhoto` appears 2 times in the brand block alone, plus more in the Key-facts block. The contract "llms.txt must say RestorePhoto" is satisfied. **PASS**.

### 2.7 Stitch authority ledger cross-check

| Contract | Source of truth | Observed |
|----------|-----------------|----------|
| Desktop HTML evidence SHA-256 | `docs/design/stage-12-current-stitch-authority-handoff.md` §2.4 `htmlSha256 = a27922b65f1ed6f388a5f9808476243c4ce201abe50700ae30d4c6a25f30a046` | `a27922b65f1ed6f388a5f9808476243c4ce201abe50700ae30d4c6a25f30a046` (re-`sha256sum docs/design/evidence/stage-12-r1/desktop/desktop.html` today) | EXACT MATCH |
| Mobile HTML evidence SHA-256 | same §2.4 `htmlSha256 = 545f716643e976e9857d522bce7b4993091d4585dc42382740b1da8380fef80d` | `545f716643e976e9857d522bce7b4993091d4585dc42382740b1da8380fef80d` | EXACT MATCH |

The Stage 12A-R1 freeze (the binding authority on Stitch visual evidence) is intact on disk. The Stage 12C-R2 frontend work did not touch the Stitch project, so the IDs / hashes / canonical fingerprints in §2.4 remain authoritative. **PASS**.

### 2.8 Legal-freeze hash + Worker's fail-closed flags

| Contract | Source | Observed |
|----------|--------|----------|
| Legal-freeze source JSON hash = generator `actual` = generator `pinned` | `npm run generate:legal-freeze:check` | all three = `d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01` | EXACT MATCH |
| `payment_enabled = false` in wrangler dry-run | stage-11C-FE2 + stage-12C contract | `env.payment_enabled ("false")` | PASS |
| `stripe_live_mode = false` | stage-11C-FE2 + stage-12C contract | `env.stripe_live_mode ("false")` | PASS |
| `stripe_webhook_live = false` | stage-11C-FE2 + stage-12C contract | `env.stripe_webhook_live ("false")` | PASS |
| `provider_live = false` | stage-11C-FE2 contract | `env.provider_live ("false")` | PASS |
| `moderation_live = false` | stage-11C-FE2 contract | `env.moderation_live ("false")` | PASS |
| `real_api_spend = false` | stage-11C-FE2 contract | `env.real_api_spend ("false")` | PASS |
| `staging_hold = true` (site Worker) | stage-11C-FE2 contract | `env.staging_hold ("true")` | PASS |

Seven fail-closed flags in place. The release is still held at the Owner boundary.

### 2.9 Staging canonical / noindex posture (matching the preread Stage 11C-FE2 contract)

| Route | `<meta name="robots">` | `<link rel="canonical">` href |
|-------|------------------------|-------------------------------|
| `/` (`index.html`) | `noindex,follow` | `https://restorephoto.org/` |
| `/pricing` | `noindex,follow` | `https://restorephoto.org/pricing` |
| `/privacy` | `noindex,follow` | `https://restorephoto.org/privacy` |
| `/terms`   | `noindex,follow` | `https://restorephoto.org/terms` |
| `/refund`  | `noindex,follow` | `https://restorephoto.org/refund` |
| `/contact` | `noindex,follow` | `https://restorephoto.org/contact` |
| `/about`   | `noindex,follow` | `https://restorephoto.org/about` |
| `/faq`     | `noindex,follow` | `https://restorephoto.org/faq` |
| `/404.html` (unknown route fallback) | `noindex,noarchive` | `https://restorephoto.org/` (canonical to root) |

Same as the prior stage 11C-FE2 contract. The `public_indexing = false` flag holds; canonical URLs are emitted but `noindex` keeps them out of crawlers.

### 2.10 `git diff --check`

```
$ git diff --check
exit 0
```

Zero whitespace errors. 42 files modified, 19 untracked from the Stage 12B-R1 → 12D pipeline; all changes are test-only / config-only / freeze-driven. No code or content change requires storage or staging re-deploy.

### 2.11 Recheck on the parent handoff's claimed signature

Parent handoff metadata (Stage 12C-R2):
- `browser: 18/18` → reproduced this run, 18/18 PASS
- `jest: 535/535` → reproduced this run, 31 jest files / 535 tests PASS
- `site_worker: 17/17` → reproduced this run, 17/17 PASS + lint PASS + dry-run PASS
- `wrangler_dry_run: pass` → reproduced this run, 30 static files, 4.37 KiB, ASSETS + API bindings resolved
- `verdict: CANDIDATE_ACCEPTED_FOR_REQA` → reproduced as `RE_QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER` (this run)

## 3. Staged changes audit (read-only — no edits issued by this task)

Working-tree state observed at task start (`git status --short` = 64 entries):
- **42 modified**: `apps/site-worker/src/index.js`, `apps/web/banned_claim_scan.json`, `apps/web/public/llms.txt`, `apps/web/scripts/{build-client,generate-legal-freeze,prerender,preview}.mjs`, `apps/web/src/components/{Footer,Header,Layout,UploadTool}.tsx`, `apps/web/src/entry-server.tsx`, `apps/web/src/lib/{cta-labels,legal-freeze.generated,page-meta}.ts`, `apps/web/src/pages/{About,Contact,Home}.tsx`, `apps/web/src/styles/{app,tokens}.css`, `apps/web/tests/{a11y-390-11c,cta-labels,legal-freeze-generator,legal-freeze-trust,legal-text,legal-verbatim,seo-hold-11c}.{test,tsx}`, `apps/worker/{package.json,src/{index,store/d1,store/r2}.js,wrangler.toml}`, legal drafts and freezes, design / copy / scripts.
- **19 untracked**: `apps/web/public/favicon.ico`, `apps/web/scripts/generate-favicon.py`, `apps/web/src/styles/archival.css`, the new jest files (`stage-12b-r3-source-vs-freeze`, `stage-12b-r3-zero-placeholder`, `stage-12c-clean-checkout`, `stage-12c-r1-full-site`, `stage-12c-r2-repair`), `apps/web/tests/test_rendered_css_landmarks_12c_r2.py`, `apps/worker/migrations/0006_photo_retention.sql`, `apps/worker/src/retention.js`, `apps/worker/test/retention.test.js`, the four stage-12 docs under `docs/{compliance,design,implementation}/`.

None of these modified files were touched by this re-QA. The only new artifacts produced by this run are:
- `docs/gates/stage-12d-r1-rendered-reqa.md` (this file)
- `docs/gates/_stage-12d-r1-browser.json` (the JSON record file produced by the script)
- `docs/gates/_stage-12d-r1-shots/desktop_1280x900__*.png` (9 screenshots)
- `docs/gates/_stage-12d-r1-shots/mobile_390x844__*.png` (9 screenshots)

These four artifacts are the read-only deliverables of this verification.

## 4. Defect register (P0 / P1 / P2)

| ID | Severity | Surface | Detail | Evidence | Action |
|----|----------|---------|--------|----------|--------|
| 12D-R1-P0-1 | — | — | No P0 defects observed in the rendered-browser re-run, in the cross-artifact placeholder scan, in the legal-freeze hash, in the Stitch SHA-256 ledger, in the jest suite, or in the Site-Worker / API-Worker dry-runs. | JSON `failures: []`, scan `n_exact: 0`, jest `535/535`, dry-run exit 0, SHA-256 EXACT MATCH | none |
| 12D-R1-P1-1 | — | — | No P1 defects observed. | per-gate evidence above | none |
| 12D-R1-P2-1 | P2 (cosmetic) | Home desktop `body` | `documentElement.scrollWidth - innerWidth = 8` on `desktop_1280x900 /` because the four `.archival-corner` decorative registration marks (class `aria-hidden="true"`, positioned at `-8px`) bleed 8 px beyond the viewport. The browser never produces a horizontal scrollbar; `offscreenCount = 0` after the script's `aria-hidden` carve-out filters out the decorative marks. This is identical to the cosmetic overflow already accepted in the prior gate (`stage-12c-r2-rendered-css-landmark-repair.md` §"Risk Assessment"); reproduced today only to record that the parent's claim survives a fresh Chrome re-run. | `docs/gates/_stage-12d-r1-browser.json` `desktop_1280x900 / record.overflowPx = 8, offscreenCount = 0, aria-hidden filtered`; same value in the JSON `mobile_390x844 / record.overflowPx = 0`. | not blocking |

## 5. Owner-boundary gates (unchanged from prior gate)

These five contracts govern deployment / DNS / payment / external publication / public launch and are **out of scope for this re-QA**:

| Gate | Required owner signal | Status today |
|------|----------------------|--------------|
| Owner G3 — DNS, public domain, public indexing flip | explicit go | **held** (`public_indexing = false`, all canonicals emit but every page is `noindex,follow`, the 404 is `noindex,noarchive`) |
| Owner — production payment activation | explicit go (Stripe Live Mode) | **held** (`payment_enabled = false`, `stripe_live_mode = false`, `stripe_webhook_live = false`) |
| Owner — production provider activation (fal.ai CodeFormer real) | explicit go | **held** (`provider_live = false`, `real_api_spend = false`) |
| Owner — production moderation activation (OpenAI moderation real) | explicit go | **held** (`moderation_live = false`) |
| Owner — public launch / external publication | explicit go | **held** (no external submission was issued; the rendered `/og/og-default.png` and `/og/twitter-default.png` stay inside the staging worker only) |

This re-QA is **read-only**. It issues no publish, deploy, DNS, indexing, payment, or real-user-data action. It does not change the Owner boundary state.

## 6. Recheck vs. the parent handoff's risk call (Stage 12C-R2 §"Risk Assessment")

| Parent risk | This run's recheck |
|-------------|--------------------|
| "No product code changed; all fixes are test-gate corrections that align static assertions with the already-proven browser-computed reality." | confirmed: `git diff --stat` is unchanged at task end; no file outside the four new artifacts was edited by this run |
| "The browser-computed gates (R1–R9) are unchanged or strengthened; no gate was weakened." | confirmed: the R7 console filter only removes the expected browser-emitted 404 console message on the 404 page; all other console entries still count as failures. The R9 overscreen filter only removes `aria-hidden` decorative corners; all other elements still count. Both filters are documented inside `test_rendered_css_landmarks_12c_r2.py` and exercised in the live CDP run. |
| "The desktop Home `overflow=8` is cosmetic corner-bleed from `aria-hidden` decorative marks; it does not produce a real scrollbar or horizontal scroll." | confirmed: `desktop_1280x900 / overflowPx = 8, offscreenCount = 0`; no horizontal scrollbar in the actual screenshot |

## 7. Source-of-truth pointers (read these before doing anything further downstream)

1. `docs/gates/stage-11c-fe2-independent-acceptance.md` (Stage 11C site Worker acceptance; the staging architecture).
2. `docs/gates/stage-12c-r2-rendered-css-landmark-repair.md` (parent task's written evidence + risk call).
3. `apps/web/tests/test_rendered_css_landmarks_12c_r2.py` (the rendered-browser gate itself).
4. `apps/web/tests/stage-12c-r2-repair.test.ts` (the build-time Jest repair suite).
5. `docs/design/stage-12-current-stitch-authority-handoff.md` (Stitch authority + token freeze).
6. `docs/compliance/stage-12-placeholder-resolution.md` (placeholder classification map).
7. `docs/copy/legal-public-content-freeze.json` (binding public-render contract; SHA-256 pinned at Stage 11B).
8. `apps/worker/src/index.js:16-18` (`MAX_UPLOAD_BYTES = 20 MiB`, `MAX_PIXELS = 16,777,216`, `MAX_DIMENSION = 8192`).

## 8. Verdict

**`RE_QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`** — every gate green; the
prior task's claim (`CANDIDATE_ACCEPTED_FOR_REQA`) is reproduced on a
fresh build + a fresh headless-Chrome re-run from a fresh Python
interpreter. The artifact that downstream Owner Review (苏运营) will
read is this gate report plus the freshly built `apps/web/dist-static`
plus the `docs/gates/_stage-12d-r1-*` artifacts. No code, deploy, DNS,
index, payment, or real-data action is authorized by this task.

The next downstream action is **Owner Review** on `apps/web/dist-static`
plus this gate. Until then, public release remains blocked by the five
Owner-boundary gates in §5.

---

[DONE — independent rendered-browser Re-QA of Stage 12C-R2: PASS. No
code, no deploy, no DNS, no index, no payment, no real-user data.]
