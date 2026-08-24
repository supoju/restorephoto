# FPR 11C-FE R1 — Continue and finish private frontend implementation

This is a continuation of `t_acc8fd95` run #185. Do not repeat broad orientation or dependency experiments. Preserve its completed Slice 1. Current local state is the source of truth.

## First repair

- Fix the TypeScript discriminated-union narrowing at `UploadTool.tsx` (`ApiFetchResult.envelope` only when `kind === 'error'`).
- Run focused `api-client` and `UploadTool-11c` tests plus typecheck; repair honestly until green.
- Do not add/change dependencies or lockfiles.

## Then finish remaining original task

3. Pricing Test-Mode checkout via shared client; PAYMENT_DISABLED honest UI; no Stripe Live/external call.
4. Contact same-origin text-only `/api/contact`, accessible loading/success/error.
5. Technical SEO hold: true unknown-route 404, exactly one JSON-LD, project-owned OG assets, all public routes `noindex,follow` meta + `X-Robots-Tag`, empty sitemap, reachable robots/llms, canonical placeholder disabled, no submission code.
6. Attribution hostname-only, external HTTP(S) only, same-site/malformed/non-HTTP null; analytics write off.
7. 390px/no-overflow and accessibility checks.

Write handoff and run all required frontend/full validators and deterministic local probes from the original card. Keep the original write/frozen boundaries. No backend edits, Git actions, deploy, DNS, API/payment calls, real photos, analytics/indexing/submission. Finish `STAGE_11C_FE_IMPLEMENTATION_READY` + `[DONE]`.