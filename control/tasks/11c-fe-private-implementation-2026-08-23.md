# FPR 11C-FE — Private frontend/API wiring + technical SEO hold implementation

Assignee: 前端开发 / `suyy-front`
Exact base SHA: `6e24706dfe4991aedfef00e02271dd695648a11a`
Parents: Stage 11B private Git checkpoint acceptance.
Skills: `frontend-site-automation`, `test-driven-development`.

## Authority/read order

1. `docs/gates/stage-11b-independent-acceptance.md`
2. `docs/release/production-paid-delta-contract.md` §§0,2,6,8,9
3. `docs/release/production-paid-handoff.md` §§2–6
4. `docs/api/openapi.yaml`, `docs/api/frontend-state-map.json`, `docs/api/error-codes.json`
5. `docs/copy/site-copy-freeze.md`, `docs/copy/legal-public-content-freeze.json`
6. `docs/design/DESIGN.md` R3 addendum and current implemented R3 source. Do not invent a new visual system.

## Write boundary

- `apps/web/src/lib/api-client.ts` (new)
- `apps/web/src/components/UploadTool.tsx` and dedicated new tests
- `apps/web/src/pages/Pricing.tsx`, `Contact.tsx` and dedicated new tests
- `apps/web/scripts/preview.mjs` and tests
- technical hold files under `apps/web/public/` and route/head/header implementation/tests only where needed
- project-owned default OG assets under `apps/web/public/og/`
- `docs/implementation/frontend/stage-11c-fe-handoff.md`

Do NOT edit `docs/release/**`, `docs/compliance/**`, `docs/copy/**`, pricing/PRD/Owner files, backend files, Git state, frozen legal/state-machine/CTA/copy-guard files, or generated legal-freeze source. No commit/push/deploy.

## TDD vertical slices

For every behavior, first add a failing test and capture the expected RED, then minimal GREEN, then full regression:

1. `withSession`: `POST /api/session/start`, session cookie semantics, one 401 retry only, no secret/token logging.
2. Upload form: real `<form onSubmit>`, consent, multipart POST `/api/uploads`, idempotency key, 202 polling, state/error/debit mapping, retry once where allowed, comparison and signed-download request. Downloads/re-downloads never debit. Default state remains honest when API/provider is disabled.
3. Pricing: plan buttons call Test-Mode checkout endpoint only through the API client; PAYMENT_DISABLED and other errors remain visible/honest. Never infer Stripe Live or perform external calls.
4. Contact: replace timer stub with same-origin `POST /api/contact`; text fields only, no image/file attachment; accessible success/error/loading states.
5. Technical SEO hold: unknown preview routes are true 404; remove duplicate homepage JSON-LD; add project-owned OG/Twitter assets; every public route remains `noindex,follow` in meta and `X-Robots-Tag`; sitemap is HTTP 200 with zero public URL entries; robots/llms remain reachable and no submission code exists. Do not activate `{final-domain}` canonical while `canonical_domain_enabled=false`.
6. Attribution: if emitting analytics payloads, preserve only external HTTP(S) `referrer_host`/hostname; strip path/query/fragment/search terms/free text; same-site, malformed and non-HTTP become null. Analytics write remains disabled.
7. Verify keyboard, labels/live regions, 390px no-horizontal-overflow and current design/copy fidelity with no mass placeholders beyond accepted Owner-pending legal/config tokens.

## Required proof

- focused RED→GREEN evidence per slice
- `npm run typecheck`, `npm test -- --runInBand`, `npm run build` in `apps/web`
- root Stage 07, production/paid, compliance, copy, freeze and legal-freeze validators
- deterministic local preview HTTP probes for routes/404/robots/sitemap/llms/headers; browser task only if local tooling is available, no external URL
- diff boundary audit and secret scan

Finish `STAGE_11C_FE_IMPLEMENTATION_READY` + `[DONE]`. This is private/local implementation only; no deploy, DNS, payment/provider calls, real photos, analytics activation, indexing or submission.
