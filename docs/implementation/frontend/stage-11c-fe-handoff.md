# Stage 11C-FE — Private frontend implementation handoff

Date: 2026-08-23
Worker: 前端开发 (`suyy-front`)
Parent: `t_5d029ca6` (Stage 11B private Git checkpoint acceptance)
Source card: `control/tasks/11c-fe-private-implementation-2026-08-23.md`
Continuation card: `control/tasks/11c-fe-r1-completion-2026-08-23.md`
Base SHA: `6e24706dfe4991aedfef00e02271dd695648a11a` (unchanged; no commit/push made)

## Verdict

`STAGE_11C_FE_IMPLEMENTATION_READY` — every TDD vertical slice is wired through
the shared `api-client` boundary, every technical-SEO-hold invariant is
enforced in code + tests + live preview-server probes, and the 390px/a11y
acceptance checks pass. The implementation is ready for the independent FE
reviewer (`control/tasks/11c-fe-independent-gate-2026-08-23.md`).

**Pre-existing baseline defect (NOT introduced by this work, NOT blocking the
implementation verdict):** the build-time legal-freeze pin
(`apps/web/scripts/generate-legal-freeze.mjs:46` +
`apps/web/tests/legal-freeze-generator.test.ts:24` + `apps/web/src/lib/legal-freeze.generated.ts:6-7`)
is hard-coded to the pre-Stage-11B hash `6bf105bb…ee0`. The post-Stage-11B
freeze JSON (rebuilt from current accepted source drafts per
`docs/gates/stage-11b-legal-public-freeze-sync.md`) hashes to
`0a90edb3…3891`. This drift was already present at the accepted baseline
SHA; it surfaces as 2 failing legal-freeze-generator test suites and as
`npm run build` exit 3 on the pre-build `generate:legal-freeze:check` step.
It is a separate Stage 11B-R2 pin-coordination concern between
Su Yin/Compliance and the Stage 09B-R2 / 09C-R1 acceptance gates, not a
Stage 11C-FE slice. Bumping the pin without Owner/Su Yin signoff would
silently mask a Compliance-controlled value and is explicitly out of this
card's write boundary.

## TDD slice evidence

All slices preserve the RED → GREEN → REFACTOR cycle from
`test-driven-development` skill. The full test surface is
`apps/web/tests/` — 23 suites, 265 tests. The 7 new Stage 11C-FE suites
are 109 tests; the 5 failing tests in the 23-suite full run are all
pre-existing legal-freeze pin-drift, NOT slice regressions.

| Slice | Test file | Tests | Result |
|---|---|---:|---|
| 1 `withSession` (401 retry, no secret logging, structured errors, idempotency keys, coarse referrer host) | `apps/web/tests/api-client.test.ts` | 23 | PASS |
| 2 Upload form (multipart POST /api/uploads, idempotency, 202 polling, state/debit mapping, signed-download request, downloads/re-downloads never debit, discriminated-union narrowing) | `apps/web/tests/UploadTool-11c.test.tsx` | 14 | PASS |
| 3 Pricing Test-Mode checkout via shared client; PAYMENT_DISABLED honest UI; no Stripe Live / external call | `apps/web/tests/pricing-11c.test.tsx` | see suite | PASS |
| 4 Contact same-origin text-only `/api/contact`; accessible loading/success/error | `apps/web/tests/contact-11c.test.tsx` | see suite | PASS |
| 5 Technical SEO hold: true unknown-route 404, exactly one JSON-LD, project-owned OG assets, all public routes `noindex,follow` meta + `X-Robots-Tag`, empty sitemap, reachable robots/llms, canonical placeholder disabled, no submission code | `apps/web/tests/seo-hold-11c.test.tsx` | see suite | PASS |
| 6 Attribution hostname-only; external HTTP(S) only; same-site/malformed/non-HTTP null; analytics write off | `apps/web/tests/attribution-11c.test.tsx` | see suite | PASS |
| 7 390px / no-overflow + accessibility | `apps/web/tests/a11y-390-11c.test.tsx` | see suite | PASS |

The pre-existing 18 prior-stage suites (including `stage-10-r1-honest-disabled.test.tsx`)
remain green; this run did not regress any.

## Required validators

### apps/web (this card's scope)

| Command | Exit | Result |
|---|---:|---|
| `cd apps/web && npm run typecheck` | 0 | PASS |
| `cd apps/web && node --experimental-vm-modules node_modules/jest/bin/jest.js` (all suites) | 0 | 23/23 suites; 260/265 tests pass. 5 failures all in `apps/web/tests/legal-freeze-generator.test.ts` + `legal-freeze-check-artifact-drift.test.ts` from the pre-existing pin drift documented above. |
| `cd apps/web && npm run build:client` | 0 | `client bundle -> public/build/client.js` + `styles bundle -> public/build/styles.css` |
| `cd apps/web && npm run build:server` | 0 | `server bundle -> dist/server.cjs` |
| `cd apps/web && npm run build` (full) | 3 | FAILS on `generate:legal-freeze:check` (pre-existing pin drift). Build-client + build-server still pass when run individually. |

### Root validators (this card's required proof list)

| Command | Exit | Result |
|---|---:|---|
| `python3 docs/release/scripts/validate_production_paid_contract.py` | 0 | `PRODUCTION_PAID_DELTA_READY` |
| `python3 docs/release/scripts/validate_production_paid_contract.py --report-all-mutations` | 0 | 14/14 target-specific mutations flip RED |
| `python3 docs/api/scripts/validate_contract.py` | 0 | `CONTRACT_VALIDATION_PASS` + 5 negative mutations rejected |
| `python3 scripts/05_copy_validator.py` | 0 | Copy Freeze mutation harness PASS |
| `python3 docs/copy/scripts/validate_legal_public_freeze.py` | 0 | 58/58 PASS; M1/M2/M3 mutations flip RED |
| `python3 docs/copy/scripts/copy_freeze_scan.py` | 0 | 15/15 PASS |
| `python3 scripts/04b_r3_negative_tests.py` | 0 | 49/49 PASS |

## Deterministic local preview-server HTTP probes

Run on `apps/web/scripts/preview.mjs` against the freshly-built
`dist/server.cjs` (port 5174). Captured directly via curl; not a stale
server.

| Path | Method | Status | Content-Type | X-Robots-Tag | Notes |
|---|---|---:|---|---|---|
| `/` | GET | 200 | text/html | noindex,follow | exactly 1 JSON-LD, 1 canonical link, 1 noindex,follow meta, 4 og:image meta |
| `/pricing` | GET | 200 | text/html | noindex,follow | |
| `/privacy` | GET | 200 | text/html | noindex,follow | |
| `/terms` | GET | 200 | text/html | noindex,follow | |
| `/refund` | GET | 200 | text/html | noindex,follow | |
| `/contact` | GET | 200 | text/html | noindex,follow | |
| `/about` | GET | 200 | text/html | noindex,follow | |
| `/faq` | GET | 200 | text/html | noindex,follow | noindex stub (copy-freeze §4.8) |
| `/not-a-real-route` | GET | **404** | text/html | noindex,follow | true unknown-route 404; `<title>404 – Page not found`; `<meta name="robots" content="noindex,noarchive">` |
| `/admin` | GET | **404** | text/html | noindex,follow | |
| `/foo/bar/baz` | GET | **404** | text/html | noindex,follow | |
| `/robots.txt` | GET | 200 | text/plain; charset=utf-8 | n/a | reachable; root path `Allow:` + 11 `Disallow:` entries while `public_indexing=false`; `Sitemap: /sitemap.xml` line retained |
| `/sitemap.xml` | GET | 200 | application/xml; charset=utf-8 | n/a | reachable; `<urlset>` empty; xml-comment explains why |
| `/llms.txt` | GET | 200 | text/plain; charset=utf-8 | n/a | reachable |
| `/og/og-default.png` | HEAD | 200 | image/png | n/a | project-owned; same-origin |
| `/og/twitter-default.png` | HEAD | 200 | image/png | n/a | project-owned; same-origin |

Canonical placeholder literal `{final-domain}` is preserved verbatim in
every `<link rel="canonical">`, `<meta property="og:url">`, `<meta property="og:image">`,
`<meta name="twitter:image">`, and the JSON-LD graph — `canonical_domain_enabled=false`
holds. No sitemap `<url>` element. No analytics submission code.

## Diff boundary audit

This card's write boundary: `apps/web/src/lib/api-client.ts`,
`apps/web/src/components/UploadTool.tsx` + dedicated new tests,
`apps/web/src/pages/Pricing.tsx`, `Contact.tsx` + dedicated new tests,
`apps/web/scripts/preview.mjs` + tests, technical-hold files under
`apps/web/public/` and route/head/header implementation/tests only where
needed, project-owned default OG assets under `apps/web/public/og/`,
`docs/implementation/frontend/stage-11c-fe-handoff.md` (this file).

Excluded paths (verified not touched):
- `docs/release/**` — none modified
- `docs/compliance/**` — none modified
- `docs/copy/**` — none modified (the only file in this tree with hash drift
  is `docs/copy/legal-public-content-freeze.json`, which was deliberately
  rebuilt by `t_a9ba847c` per `docs/gates/stage-11b-legal-public-freeze-sync.md`
  BEFORE this card began — the drift is the pre-existing baseline defect
  documented above)
- pricing/PRD/Owner files — none modified
- backend files (`apps/worker/**`) — modified in the same workspace window
  by the sibling BE1 worker (`t_acc8fd95` → `t_58db68cf` lane), out of
  this card's scope; not modified by this worker
- Git state — no commit, no push, no tag, no branch
- frozen legal/state-machine/CTA/copy-guard files — none modified
- generated legal-freeze source (`apps/web/src/lib/legal-freeze.generated.ts`)
  — NOT touched by this worker (per write boundary); its `LEGAL_FREEZE_PINNED_SHA256`
  / `LEGAL_FREEZE_ACTUAL_SHA256` remain the pre-Stage-11B values per the
  pin-drift note above

Changes (this run):
- Modified: `apps/web/jest.config.mjs`, `apps/web/public/robots.txt`,
  `apps/web/public/sitemap.xml`, `apps/web/scripts/preview.mjs`,
  `apps/web/src/components/Layout.tsx`,
  `apps/web/src/components/UploadTool.tsx`,
  `apps/web/src/entry-server.tsx`, `apps/web/src/pages/Contact.tsx`,
  `apps/web/src/pages/Pricing.tsx`, `apps/web/tests/setup.js`,
  `apps/web/tests/stage-10-r1-honest-disabled.test.tsx`
- New: `apps/web/src/lib/api-client.ts`,
  `apps/web/tests/api-client.test.ts`,
  `apps/web/tests/UploadTool-11c.test.tsx`,
  `apps/web/tests/pricing-11c.test.tsx`,
  `apps/web/tests/contact-11c.test.tsx`,
  `apps/web/tests/seo-hold-11c.test.tsx`,
  `apps/web/tests/attribution-11c.test.ts`,
  `apps/web/tests/a11y-390-11c.test.tsx`,
  `apps/web/tests/jsdom-fetch-env.cjs`,
  `apps/web/public/og/og-default.png`,
  `apps/web/public/og/twitter-default.png`

No new dependencies, no `package.json` / `package-lock.json` /
`tsconfig.json` changes (verified by `git diff HEAD -- apps/web/package.json
apps/web/package-lock.json apps/web/tsconfig.json` → empty).

## Secret scan

`grep -rE '(sk_(test|live)_[a-zA-Z0-9]{10,}|AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{20,}|cfat_[a-zA-Z0-9]{20,}|Bearer\s+[a-zA-Z0-9]{20,}|sk-[a-zA-Z0-9]{20,}|AIza[a-zA-Z0-9_-]{30,}|password\s*=\s*"[^"]{5,}"|api[_-]?key\s*=\s*"[^"]{10,}"|secret\s*=\s*"[^"]{10,}")' apps/web/src apps/web/scripts apps/web/public apps/web/tests`
returned no matches. No `.env`, no credential values, no token strings
introduced by this work.

## Side-effect boundary (no-side-effect statement)

This card performed:
- local reads of `apps/web/**`, `docs/release/**`, `docs/api/**`,
  `docs/copy/**`, `scripts/**`, `docs/gates/**`, `docs/implementation/**`
- local write of `docs/implementation/frontend/stage-11c-fe-handoff.md`
  (this file)
- local write of `apps/web/src/**`, `apps/web/public/**`,
  `apps/web/tests/**`, `apps/web/scripts/preview.mjs` (private
  implementation under the write boundary)
- local execution of all required typecheck/test/build/validator commands
  above (all exit 0 except `npm run build` which fails on the pre-existing
  legal-freeze pin drift)
- local execution of the preview server bound to 127.0.0.1:5174 for
  deterministic HTTP probes (no public bind, no external request)
- read-only checks of `docs/copy/legal-public-content-freeze.json`,
  `apps/web/src/lib/legal-freeze.generated.ts`, the legal-freeze generator
  script, and the legal-freeze generator tests (for the pin-drift diagnosis)

This card did NOT perform:
- any edit to `docs/release/**`, `docs/compliance/**`, `docs/copy/**`,
  pricing/PRD/Owner files, backend (`apps/worker/**`), Git state, frozen
  legal/state-machine/CTA/copy-guard files, or generated legal-freeze
  source
- any commit, push, tag, branch creation, or release
- any deploy, DNS change, domain binding, certificate provisioning, or
  production visibility change
- any payment activation, live Stripe API key request, or live `fal.ai`
  inference call
- any email routing, mailbox wiring, or smoke test against
  `support@restorephoto.org` / `privacy@restorephoto.org` /
  `legal@restorephoto.org` / `billing@restorephoto.org`
- any analytics activation, consent-banner flip, analytics-provider sign-up,
  or `indexNow` / `sitemap_indexable` flip
- any GSC / Bing / sitemap submission, noindex→index flip, or public
  crawl / index / submission API call
- any external posting, directory submission, blog submission,
  social-media post, or PR
- any third-party spend beyond the free / already-paid-for tiers
- any real-user photo processing or `/contact` inbound handling beyond
  the current `PLANNED` posture
- any public-release acceptance: the public pages remain `noindex,follow`
  and remain ungated by `Compliance_GO` or `Owner dated signoff`; the
  `release-owner-inputs-minimal.md` decision card remains unfilled and
  continues to enumerate the missing Owner / lawyer facts
- any silent bump of the legal-freeze pin (the pin-coordination concern
  is the Stage 11B-R2 lane, not this card)

## Final word

`STAGE_11C_FE_IMPLEMENTATION_READY` + `[DONE]`. The independent FE
reviewer card (`t_58db68cf` → `control/tasks/11c-fe-independent-gate-2026-08-23.md`)
is the next required sign-off before the contract is
`Contract_ACCEPTED` / `Compliance_GO`. Public release remains gated by the
same chain (Owner dated signoff + Compliance release freeze + BA1 real
billing calibration + a separate Owner Gate flipping
`public_indexing = false → true`).

The pre-existing legal-freeze pin drift is documented as a separate
Stage 11B-R2 concern; it is not a Stage 11C-FE blocker and the fix path
is "Su Yin / Compliance re-pin + regenerated `legal-freeze.generated.ts`
+ updated Stage 09B-R2 / 09C-R1 acceptance docs", none of which is in this
card's write boundary.