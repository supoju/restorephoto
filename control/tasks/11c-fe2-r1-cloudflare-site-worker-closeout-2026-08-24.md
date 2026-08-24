# FPR 11C-FE2 R1 — Narrow Cloudflare site Worker closeout

Assignee: 前端开发 / `suyy-front`
Skills: `frontend-site-automation`, `test-driven-development`
Supersedes incomplete/crashed `t_118fc50c`; preserve and review its accepted prerender work.
Scope: remaining site Worker adapter/tests/handoff only. Do not redo pages/prerender unless a focused test proves a defect. No deploy, Git write, DNS, external calls, analytics, indexing, payment or real data.

## Existing verified baseline

- `npm test -- --runInBand`: 26 suites / 272 tests pass.
- `npm run build && npm run prerender`: pass; 8 routes + 404.
- Existing files: `scripts/prerender.mjs`, `tests/prerender-drift.test.ts`, `dist-static/`.

## Remaining required work

1. Add a dedicated site Worker source under `apps/web/worker/` (or equally clear path):
   - exact `/api` and `/api/*` → `env.API.fetch(request)`;
   - all other paths → `env.ASSETS.fetch(request)`;
   - non-API routes can never touch the service binding;
   - preserve method/body/headers/cookies/Set-Cookie/status for API responses;
   - HTML responses, including custom 404, receive `X-Robots-Tag: noindex,follow` and security headers;
   - JS/CSS/images preserve MIME and do not receive X-Robots-Tag;
   - no open proxy, arbitrary target or logging of request bodies/secrets.
2. Add `apps/web/wrangler.toml`:
   - name `restorephoto-staging`;
   - `workers_dev=true`, `preview_urls=false`, no routes/custom domains;
   - main points to site Worker source;
   - `[assets] directory="./dist-static"`, binding `ASSETS`, `run_worker_first=["/api","/api/*"]` or Wrangler-supported exact equivalent;
   - Service Binding `API` to `restorephoto-staging-api`;
   - explicit HTML handling and custom 404 behavior compatible with Workers Static Assets.
3. Add focused executable tests for fake `ASSETS`/`API` bindings:
   - `/api/health`, upload stream, Set-Cookie/status pass-through;
   - `/apiary`, `/pricing`, unknown path never reach API;
   - HTML noindex/security headers;
   - static JS/CSS/image MIME preserved and no X-Robots-Tag;
   - custom 404 remains 404.
4. Add package scripts `site:dry-run` and/or `site:test` without breaking existing scripts.
5. Run focused tests, full 272+ suite, build/prerender, `wrangler deploy --dry-run`, `git diff --check`, and scoped secret/private-path scan.
6. Write `docs/implementation/frontend/stage-11c-fe2-cloudflare-handoff.md` with exact files/evidence and no deployment claim.

Finish with `STAGE_11C_FE2_R1_READY` + `[DONE]` for independent review, or `[BLOCKED]` with exact evidence.
