# FPR 11C-FE2 — Cloudflare site Worker + static route production adapter

Assignee: 前端开发 / `suyy-front`
Skills: `frontend-site-automation`, `test-driven-development`
Parent authority: accepted private frontend Gate `t_58db68cf`.
Owner authorization: `control/owner-decisions/owner-staging-production-smoke-authorization-2026-08-24.md`.
Scope: code/build/tests/handoff only. No deploy, DNS, Git commit/push, analytics, public indexing, payment activation, external calls or real user data.

## Target architecture

- API Worker service name: `restorephoto-staging-api`.
- Site Worker service name: `restorephoto-staging`.
- Browser retains exact same-origin `/api/*` contract.
- Site Worker forwards `/api/*` to a Cloudflare Service Binding named `API`; no external API URL/CORS fallback.
- All other requests are served by Workers Static Assets from deterministic production output.

## Required implementation

1. Add a deterministic production prerender build that reuses the accepted React SSR `render()` authority to generate:
   - `/index.html`;
   - one `route/index.html` for every accepted HTML route;
   - custom `404.html` with noindex;
   - current built client JS/CSS and project-owned static assets;
   - robots/sitemap/llms exactly as authorized private staging output.
2. Do not hand-copy page text or create a second route registry. Add a drift test proving prerender routes match server/client registries and sitemap/noindex contract.
3. Add a dedicated Cloudflare site Worker and Wrangler config:
   - Static Assets binding `ASSETS`;
   - Service Binding `API` → `restorephoto-staging-api`;
   - Worker-first only for `/api/*` and explicit security/404/header behavior;
   - `workers_dev=true` for temporary staging;
   - no custom routes or domains.
4. Site Worker:
   - forwards request bytes/method/headers/cookies to `env.API.fetch(request)` for exact `/api` and `/api/*` only;
   - serves all other requests from `env.ASSETS.fetch(request)`;
   - adds `X-Robots-Tag: noindex,follow` to all HTML staging responses, including errors;
   - preserves static MIME and does not add noindex headers to JS/CSS/images;
   - unknown HTML route must return actual 404 with custom page;
   - no open proxy, no arbitrary service target, no secret logging.
5. Static HTML must include real hydration mount and content-hashed or deterministic cache-busted JS/CSS. `/route` and `/route/` must hydrate the same route; no homepage overwrite.
6. Add Miniflare/workerd-compatible tests or equivalent executable Worker adapter tests for:
   - root and every route status/title/H1/noindex/canonical;
   - trailing slash parity;
   - custom 404 status/body/header;
   - JS/CSS/image MIME under `nosniff`;
   - `/api/health`, upload stream and Set-Cookie pass-through using a fake Service Binding;
   - non-API paths never reach Service Binding;
   - hydration boot does not throw in jsdom/current browser harness.
7. Preserve staging `noindex`; do not enable analytics or payment UI beyond current honest Test/disabled states.
8. Run full web tests/build, Worker adapter tests, `wrangler deploy --dry-run`, link/SEO/static asset validators, `git diff --check`, and a secret/path scan. Do not deploy.

## Deliverables

- Production prerender script/output contract (generated build output remains ignored unless existing project convention requires otherwise).
- Dedicated site Worker source/config/package scripts.
- Tests and handoff at `docs/implementation/frontend/stage-11c-fe2-cloudflare-handoff.md`.

Finish only with `STAGE_11C_FE2_READY` + `[DONE]` for independent review, or `[BLOCKED]` with exact evidence.
