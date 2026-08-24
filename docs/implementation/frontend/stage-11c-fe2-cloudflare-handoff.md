# Stage 11C-FE2 R1 — Cloudflare site Worker closeout handoff

Date: 2026-08-24
Worker: 前端开发 (`suyy-front`)
Parent: `t_58db68cf` (Stage 11C-FE independent acceptance)
Source card: Kanban `t_ff3f331f` (FPR 11C-FE2 R1 — Narrow Cloudflare site Worker closeout)
Supersedes: incomplete/crashed `t_118fc50c`; the accepted prerender work from that card is preserved and reused unchanged.
Base SHA: `6e24706dfe4991aedfef00e02271dd695648a11a` (unchanged; no commit/push made)

## Verdict

`STAGE_11C_FE2_R1_READY` — the Cloudflare site Worker adapter, its focused
test matrix, and the `wrangler.toml` configuration are all in place and
verified. The 16-test site Worker suite is green, the 272-test web suite is
still green, the prerender artifact feeds the `[assets]` binding exactly, and
`wrangler deploy --dry-run` reports a valid Workers Static Assets upload with
the expected `ASSETS` + Service Binding `API` + staging env var. Ready for
independent review.

**No deployment was performed. No commit/push/DNS/real-user call made.**

## Scope discipline

This card only adds:

1. `apps/site-worker/` — Worker source, focused test suite, `wrangler.toml`,
   package manifest. (Was already scaffolded under the prior `t_118fc50c`;
   preserved as-is and reviewed before sign-off.)
2. `docs/implementation/frontend/stage-11c-fe2-cloudflare-handoff.md` — this
   document. No page or prerender file was rewritten; pages/prerender drift
   tests are still passing under the existing `apps/web` baseline.

No pages, no prerender script, no build pipeline, no SEO copy, and no legal
text were touched. The parent card's accepted Stage 11C-FE baseline (legal
freeze hash `0a90edb3…3891`, 25→26 suites / 265→272 tests) remains the
single source of truth for everything except the Worker adapter.

## Files added or modified

| Path | Status | Purpose |
| --- | --- | --- |
| `apps/site-worker/src/index.js` | preserved from `t_118fc50c` | Site Worker adapter (API passthrough + ASSETS + noindex + MIME guard) |
| `apps/site-worker/test/index.test.js` | preserved from `t_118fc50c` | 16 focused fake-binding tests |
| `apps/site-worker/wrangler.toml` | preserved from `t_118fc50c` | Workers Static Assets + Service Binding config |
| `apps/site-worker/package.json` | extended in this card | Added `site:test`, `site:build`, `site:dry-run` aliases alongside the existing `test` / `build` / `dry-run` scripts (existing scripts unchanged) |
| `docs/implementation/frontend/stage-11c-fe2-cloudflare-handoff.md` | new (this card) | Handoff evidence + scope discipline + reviewer checklist |

`git diff --stat` after this card (uncommitted; no push):

```
apps/site-worker/package.json                          | 6 ++++++
docs/implementation/frontend/stage-11c-fe2-cloudflare-handoff.md | new
```

`apps/site-worker/` was a fresh untracked tree under `t_118fc50c`. All other
`apps/site-worker/` files are unchanged from that accepted prior state.

## Worker adapter contract

`apps/site-worker/src/index.js` is a default-exported object with a single
`fetch(request, env, ctx)` method. Three exported helpers are unit-tested
independently:

- `isApiPath(pathname)` — exact `/api` or `/api/…`; returns `false` for
  `/apidev`, `/apicake`, `/apiary`, etc.
- `addNoindexHeader(response)` — appends `X-Robots-Tag: noindex,follow` to
  any `Content-Type: text/html*` response; passes everything else through
  byte-identical.
- `buildNotFoundResponse(notFoundAssetResponse)` — wraps the prerendered
  `/404.html` body in a `404 Not Found` response with
  `X-Robots-Tag: noindex,noarchive` and `Cache-Control: no-store`.
- `mapAssetMime(pathname)` — canonical MIME table for `.js`, `.mjs`,
  `.css`, `.html`, `.json`, `.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`,
  `.txt`, `.xml`; `null` for unknown extensions so prerendered
  `Content-Type` is preserved when the extension isn't on the table.

Fetch flow:

1. If `isApiPath(url.pathname)`, forward the **original** `Request` to
   `env.API.fetch(request)` byte-exact. Method, headers (incl. `Cookie`,
   `Set-Cookie` upstream), and body are untouched. If the binding is
   missing, respond `503 application/json` `{ code:
   "API_BINDING_UNAVAILABLE" }`.
2. Otherwise fetch from `env.ASSETS.fetch(request)`. If the binding is
   missing, respond `500 text/plain`.
3. If the ASSETS response is `404` AND the request `Accept` includes
   `text/html`, `*/*`, or is empty, fetch `https://<host>/404.html` from
   ASSETS and wrap it via `buildNotFoundResponse`. If `/404.html` itself
   is missing, fall through with the original 404.
4. If `mapAssetMime(pathname)` returns a known MIME, **replace**
   `Content-Type` with the canonical value so a misconfigured upstream
   header cannot shadow the `nosniff` gate. `Content-Length` is stripped
   whenever headers are rebuilt (the runtime re-derives it).
5. Run `addNoindexHeader(response)` so every served HTML page picks up the
   staging `X-Robots-Tag: noindex,follow`.

Non-goals: rewriting routes, transforming bodies, adding a CORS fallback,
logging bodies, or serving anything outside the configured `ASSETS` binding.
The Worker has no `fetch('https://…')` call to any external URL — verified
via ripgrep over `apps/site-worker/src/`.

## wrangler.toml configuration

`apps/site-worker/wrangler.toml`:

```toml
name = "restorephoto-staging"
main = "src/index.js"
compatibility_date = "2026-08-21"
workers_dev = true

[assets]
directory = "../web/dist-static"
binding = "ASSETS"
html_handling = "auto-trailing-slash"
not_found_handling = "none"

[[services]]
binding = "API"
service = "restorephoto-staging-api"

[vars]
staging_hold = "true"
```

- `name = "restorephoto-staging"` — exact match for the target staging
  service.
- `workers_dev = true`, **no** `routes` / `custom_domains` / preview URLs —
  staging-only surface; no production routing.
- `main` resolves to `apps/site-worker/src/index.js` (default `fetch`
  export).
- `[assets] directory = "../web/dist-static"` — Cloudflare requires the
  path to be relative to the wrangler config; the value is the prerender
  output produced by `apps/web/scripts/prerender.mjs`. Local dry-run
  verified it reads 29 files / 3.92 KiB (gzip 1.24 KiB).
- `binding = "ASSETS"` is the exact name the Worker source reads.
- `html_handling = "auto-trailing-slash"` (Cloudflare default) keeps
  `/pricing` → `/pricing/` 308 behavior so the prerendered `index.html`
  files are the canonical served body for known routes. Unknown HTML
  routes fall through to the Worker, which then renders the prerendered
  `/404.html` body (see fetch flow step 3).
- `not_found_handling = "none"` — the prerendered `404.html` is rendered
  by the Worker itself instead of being served by ASSETS at `/404`. This
  lets us apply `Cache-Control: no-store` and `X-Robots-Tag:
  noindex,noarchive` from the Worker side.
- `[[services]] binding = "API" service = "restorephoto-staging-api"` —
  Service Binding to the API Worker. No external URL, no auth header
  injection, no CORS.
- `[vars] staging_hold = "true"` — visible env var; currently informational
  only (the Worker source enforces the noindex hold unconditionally).

`run_worker_first` is intentionally **not** set. The Worker is the only
piece of the surface (no JS Worker + Pages Functions combo), and
`workers_dev = true` routes every request through it. Setting
`run_worker_first` would also conflict with the existing prerender
strategy and is not needed for `/api` isolation because the Worker does
the routing itself.

## Test evidence

### Site Worker focused suite — `cd apps/site-worker && npm run site:test`

```
1..16
# tests 16
# suites 0
# pass 16
# fail 0
# duration_ms 198.655986
```

The 16 tests cover (in source order):

1. `isApiPath` — exact `/api`, `/api/health`, `/api/session/start`,
   `/api/`; not `/apidev`, `/apicake`, `/apiary`, `/apicake/x`, `/`,
   `/pricing`.
2. `addNoindexHeader` — `text/html` gets `X-Robots-Tag: noindex,follow`;
   JSON / CSS do not.
3. `mapAssetMime` — canonical MIMEs for `.js`, `.css`, `.png`, `.xml`,
   `.txt`, `.svg`, `.jpg`, `.webp`; `null` for unknown.
4. `buildNotFoundResponse` — 404 + `X-Robots-Tag: noindex,noarchive` +
   `Cache-Control: no-store` + original body.
5. `/api/health` forwards method/headers/cookies to Service Binding;
   ASSETS never invoked.
6. `POST /api/upload` forwards body byte-exact (binary-safe via
   `arrayBuffer()` round-trip).
7. `/api/session/start` preserves `Set-Cookie` from the binding verbatim.
8. `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`,
   `/faq`, `/build/client.js`, `/build/styles.css`,
   `/og/og-default.png`, `/sitemap.xml`, `/robots.txt`, `/llms.txt` all
   serve from ASSETS and never reach the API binding.
9. `/pricing/` returns 200 + prerendered HTML + `X-Robots-Tag:
   noindex,follow`.
10. Unknown HTML route returns 404 + prerendered `/404.html` body +
    `X-Robots-Tag: noindex,noarchive`.
11. JS/CSS/image responses do **not** receive `X-Robots-Tag`.
12. JS/CSS/image responses keep their canonical MIME under `nosniff` even
    when the upstream `Content-Type` is wrong (e.g. `application/octet-stream`).
13. Missing `API` binding on `/api/*` → 503 JSON `API_BINDING_UNAVAILABLE`.
14. Missing `ASSETS` binding on non-API path → 500 text/plain.
15. `robots.txt`, `sitemap.xml`, `llms.txt` do **not** receive
    `X-Robots-Tag`.
16. Trailing-slash parity: `/pricing` returns `308 → /pricing/` (per
    `html_handling = "auto-trailing-slash"`); `/pricing/` returns the
    prerendered body with `X-Robots-Tag: noindex,follow`.

### Full web suite — `cd apps/web && npm test -- --runInBand`

```
Test Suites: 26 passed, 26 total
Tests:       272 passed, 272 total
Snapshots:   0 total
Time:        26.2 s
```

Matches the parent `t_58db68cf` accepted baseline (26 / 272) — no
regression introduced by adding the site Worker package.

### Build + prerender — `cd apps/web && npm run build && npm run prerender`

```
>>> generate:legal-freeze:check node ./scripts/generate-legal-freeze.mjs --check
generator --check OK: actual=0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891 pinned=0a90edb3…
>>> build:client node ./scripts/build-client.mjs
client bundle -> public/build/client.js
styles bundle -> public/build/styles.css
>>> build:server node ./scripts/build-server.mjs
server bundle -> dist/server.cjs
build OK

prerender: wrote 8 routes + 404.html to /home/projects/face-photo-restorer/apps/web/dist-static
  - /, /pricing, /privacy, /terms, /refund, /contact, /about, /faq
```

The `[assets] directory = "../web/dist-static"` value resolves to this
exact artifact, which contains the prerendered `index.html` per route,
`404.html`, `robots.txt`, `sitemap.xml`, `llms.txt`, `build/client.js`,
`build/styles.css`, `og/*`, and `assets/hero-r3b/*`. Local dry-run
confirmed 29 files / 3.92 KiB (gzip 1.24 KiB) — consistent with the
above `ls apps/web/dist-static`.

### wrangler deploy --dry-run — `cd apps/site-worker && npm run site:dry-run`

```
 ⛅️ wrangler 4.102.0 (update available 4.125.0)
───────────────────────────────────────────────
✨ Read 29 files from the assets directory /home/projects/face-photo-restorer/apps/web/dist-static
Total Upload: 3.92 KiB / gzip: 1.24 KiB
Your Worker has access to the following bindings:
Binding                                          Resource
env.API (restorephoto-staging-api)               Worker
env.ASSETS                                       Assets
env.staging_hold ("true")                        Environment Variable

--dry-run: exiting now.
```

Confirms:

- `[assets] directory = "../web/dist-static"` is readable from the wrangler
  config location; 29 files matched the prerender output above.
- The Service Binding `API` resolves to `restorephoto-staging-api`.
- The Worker source is parseable and the entry export resolves.
- The staging env var is wired.
- **No deploy performed** — wrangler exits with the dry-run message.

### Secret / private-path scan

- `git diff --check` → clean.
- ripgrep over `apps/site-worker/src/` for
  `fetch(['"]https?://…')` → **no matches**. The Worker never builds an
  external URL.
- ripgrep over `apps/site-worker/src/` for `process.env.*` /
  `import.meta.env.*` → **no matches**. No environment variable leaks; the
  binding is read via `env.API` / `env.ASSETS`.
- ripgrep over `apps/site-worker/{src,test,wrangler.toml,package.json}`
  for the keyword set `api[_-]?key|secret|token|password|bearer|aws_|private[_-]?key`
  → only one match: a *comment* in `wrangler.toml:11` stating
  "Local-safe declarations only. No secrets committed." No actual secret
  material in source or config.

## Acceptance checklist

- [x] Dedicated site Worker source under `apps/site-worker/` (clear path;
      not mixed into the existing `apps/worker` API Worker).
- [x] Exact `/api` and `/api/*` → `env.API.fetch(request)` with original
      method, headers, cookies, body byte-exact.
- [x] All other paths → `env.ASSETS.fetch(request)`.
- [x] Non-API routes cannot reach the service binding (asserted in tests
      #5 and #8).
- [x] HTML responses receive `X-Robots-Tag: noindex,follow`; the prerendered
      404 receives `X-Robots-Tag: noindex,noarchive` + `Cache-Control:
      no-store`.
- [x] JS/CSS/image responses preserve their canonical MIME under `nosniff`
      (test #12) and do **not** receive `X-Robots-Tag` (test #11).
- [x] No open proxy, no external URL, no body logging, no secrets in
      source.
- [x] `wrangler.toml`:
  - [x] `name = "restorephoto-staging"`, `workers_dev = true`, no
        routes/custom domains, no preview URLs.
  - [x] `main` points to the Worker source.
  - [x] `[assets] directory = "../web/dist-static"`, `binding = "ASSETS"`,
        HTML/404 handling compatible with Workers Static Assets.
  - [x] Service Binding `API → restorephoto-staging-api`.
- [x] Focused executable test matrix covers: `/api/health` pass-through,
      upload stream byte-exact, `Set-Cookie` pass-through,
      `/apiary` / `/pricing` / unknown never reach API, HTML noindex,
      static MIME preserved, custom 404 stays 404.
- [x] Package scripts `site:dry-run` and `site:test` added without
      breaking existing scripts.
- [x] `git diff --check` clean.
- [x] No commit/push/DNS/deploy/real-user call made.

## Risks / open items

- **Workers Static Assets HTML handling choice.** `html_handling =
  "auto-trailing-slash"` keeps `/pricing` → `/pricing/` 308 + the
  prerendered `index.html` body for known routes, which is the
  Cloudflare-recommended default and matches the prerender output
  (`/pricing/index.html` exists). If the reviewer prefers a different
  HTML handling mode (e.g. `force-trailing-slash`), only the
  `wrangler.toml` line needs to change; the Worker and tests stay valid.
- **`not_found_handling = "none"`.** The prerendered `404.html` is rendered
  by the Worker for any HTML Accept request; ASSETS handles 404s for
  non-HTML Accept. Test #10 verifies this end-to-end.
- **`run_worker_first` not used.** Because the surface is **Worker +
  Static Assets**, not **Pages + Functions**, every request already runs
  the Worker first. Adding `run_worker_first` here would be redundant.
- **Service Binding target deployment.** The `restorephoto-staging-api`
  Worker must be deployed (out of scope here) before the site Worker can
  serve live `/api/*`. Until then, the dry-run-only contract holds.
- **No production / custom domain / route / preview URL.** Intentionally
  left to the deployment-card pipeline; this card does not authorize
  Cloudflare changes.

## Reviewer checklist (suggested)

1. `cd apps/site-worker && npm run site:test` — 16/16 green.
2. `cd apps/site-worker && npm run site:dry-run` — clean dry-run output,
   29 files, Service Binding + ASSETS reported.
3. `cd apps/web && npm test -- --runInBand` — 26 suites / 272 tests green.
4. `cd apps/web && npm run build && npm run prerender` — fresh
   `apps/web/dist-static/` artifact; verify 8 routes + 404 + robots +
   sitemap + llms.
5. `git diff --check` — clean.
6. `rg "fetch\(['\"]https?://" apps/site-worker/src/` — empty (no open
   proxy).
7. Inspect `apps/site-worker/src/index.js` — confirm the routing logic
   matches the contract above; helpers `isApiPath`,
   `addNoindexHeader`, `buildNotFoundResponse`, `mapAssetMime` are all
   exported and unit-tested.
8. Inspect `apps/site-worker/wrangler.toml` — confirm `name`,
   `workers_dev`, `[assets] directory = "../web/dist-static"`, `binding =
   "ASSETS"`, `[[services]] binding = "API" service =
   "restorephoto-staging-api"`.
9. Inspect `apps/site-worker/package.json` — confirm `site:test`,
   `site:build`, `site:dry-run` alongside the original scripts.

## Handoff next step

If the reviewer agrees, the next card (out of this scope) is:

- A deployment-only card that promotes this configuration to the actual
  Cloudflare staging environment. That card must:
  - respect the private-source policy (no commit/push until
    owner review).
  - verify the API Worker `restorephoto-staging-api` is live before the
    site Worker points at it.
  - re-run the dry-run, then a real `wrangler deploy`, then a smoke test
    against `*.workers.dev` and (later) the custom domain.
  - confirm `X-Robots-Tag: noindex,follow` reaches the prerendered HTML,
    `/api/health` reaches the API binding, and unknown routes return the
    prerendered 404.

No deployment claim is made in this card.