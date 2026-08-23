# Stage 09A — PM implementation recheck

- Date: 2026-08-22
- Reviewer: `suyy-pm` (苏策)
- Stage: 09A — PM implementation recheck (read-only)
- Scope: Stage 08A frontend (`t_3881202d` DONE_ACCEPTED) + Stage 08B backend (`t_ba73a312` local/private accepted) vs frozen PRD v7, route contract, pricing/copy freeze, Stage 07 API/Data Contract, Owner G2 / G2-A1 scope
- This is **not** a release gate. It is a 苏策 second-party implementation recheck, distinct from 苏盾 (09C) compliance recheck and from 苏引 (09B) SEO/GEO/AEO recheck.

---

## 1. Verdict

`PM_GO_PRIVATE`

The Stage 08 implementation faithfully executes the frozen design-source contracts:

- the 8 indexable routes render correctly with exactly one H1, frozen title/description/canonical/JSON-LD, `index,follow` robots for the 7 canonical routes and `noindex,follow` for `/faq`;
- the upload/preview/result/contact user flows honor every CTA + state + error-code + debit-outcome combination frozen in `docs/api/frontend-state-map.json` and `docs/api/error-codes.json`;
- the pricing surface carries the Owner-directed monthly-subscription numbers verbatim from `monthly-subscription-pricing-proposal.md` (current Owner direction per `owner-pricing-codeformer-direction-2026-08-19.md`), with `generation_succeeded` as the only debit trigger, download zero-debit, and a one-time trial allowance (1/IP/lifetime, never refresh);
- the backend (`apps/worker`) is fail-closed by default: `providerEnabled=false`, `paymentEnabled=false`, no network calls in default export, no secrets materialized, no real-photo paths;
- the fal adapter allowlists exactly the 5 contract fields (`image_url` / `fidelity` / `upscale_factor` / `face_upscale` / `seed`) with the frozen product upscale preset (2) and numeric fidelity `[0.0, 1.0]` range, mapping 401/403/429/5xx/timeout without secret disclosure;
- placeholder discipline is preserved: every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` token is rendered as a literal `<code>` element via `lib/legal-text.tsx` with zero invented values;
- banned-phrase + safe-hat + schema-banned + backtick contract is enforced: 0 hard-banned, 20 negated (informational), 0 safe-hat misses; no `aggregateRating` / `price` / `review` / `userCount` / `featureList` banned schema properties; zero raw backticks render on legal / about / contact pages;
- forbidden routes (`/ai-face-photo-restoration` etc.) return a `noindex,noarchive` 404 shell; private routes (`/account`, `/history`, `/api/*`) are not built; phase-2 routes (`/old-photo-restorer` etc.) are not built.

The four P0 owner-input items raised by sibling 09C recheck (`C-RISK-09C-01/02/03/04`) and the 22+ Owner placeholders are **not implementation defects**. They are owner-pending release inputs and contract-vs-rendering gaps that are correctly outside PM scope: the implementation does not invent values for them, and the `apps/web/banned_claim_scan.py` and `scripts/04b_r3_negative_tests.py` mutation guards prove the gates are real (not just snapshot PASS).

This recheck verdict is `PM_GO_PRIVATE` because the implementation is fit for the private/local-only scope that Stage 08A and Stage 08B were authorized to ship. It is **not** a `PM_GO` (public release) and it is **not** a `PM_NEEDS_REPAIR` (no implementation defect was found).

---

## 2. What was checked, what was not

### 2.1 What was checked (read-only, against the final filesystem)

| Check | Result | Evidence |
|---|---|---|
| Frontend typecheck | exit 0 | `cd apps/web && npm run typecheck` |
| Frontend tests | 7 suites / 81 tests / 81 pass / 0 snapshots | `cd apps/web && npm test -- --runInBand` |
| Frontend build | exit 0; client bundle `public/build/client.js`; styles `public/build/styles.css`; server bundle `dist/server.cjs` | `cd apps/web && npm run build` |
| Banned-claim scan (frontend) | `PASS`; hard-banned=0; negated=20 (informational); safe-hat-miss=0 | `cd apps/web && python3 banned_claim_scan.py` |
| Backtick scan (legal/about/contact) | 5/5 pages: `all_outside_comment_backticks_are_template_literals=true`; rendered_zero_backtick enforced by `tests/legal-text.test.tsx` (5 pages × 5 DOM asserts) | `cd apps/web && python3 scripts/backtick_scan.py` |
| Backend tests | 15/15 pass | `cd apps/worker && npm test` |
| Backend lint + build | exit 0 (node --check on both files) | `cd apps/worker && npm run lint && npm run build` |
| Stage 07 contract validator | `CONTRACT_VALIDATION_PASS`; 5 mutation rejections passed | `python3 docs/api/scripts/validate_contract.py` |
| 04B compliance negative tests | 32/32 PASS, 0 FAIL | `python3 scripts/04b_r3_negative_tests.py` |
| 05 Copy validator | 8/8 + 1 mutation probe all PASS | `python3 scripts/05_copy_validator.py` |
| Real Chrome smoke (8 routes × 2 viewports = 16 cases) | `SMOKE_OK routes=16` (after preview-server boot); all 16 cases: appMounted, exactly-one H1, scrollWidth ≤ clientWidth, 0 console errors, 0 bad-network entries | `python3 scripts/smoke_routes.py` |
| HTTP smoke for 8 indexable routes | All return 200 with correct title / H1 / canonical / robots / JSON-LD | `curl http://127.0.0.1:5183/{,pricing,privacy,terms,refund,contact,about,faq}` |
| HTTP smoke for 7 forbidden routes | All return 200 + `noindex,noarchive` + `<title>404 – Page not found` + H1 `Page not found` | `curl http://127.0.0.1:5183/{ai-face-photo-restoration,restore-old-face-photos,face-restorer,face-photo-restore,restore-old-photos,restore-blurry-face-photo,identity-preserving-photo-restoration}` |
| Robots.txt / sitemap.xml / llms.txt | All present in `apps/web/public/`; allow = `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`; disallow = `/account`, `/history`, `/api/`, `/faq`, `/build/`, `/assets/private-design/`; sitemap lists only the 7 indexable HTML pages (no `/faq`); llms.txt contains 7 page anchors + Key facts + brand definition + last-updated date | `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` |
| Owner placeholders preserved (no invented values) | Every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` rendered as literal `<code>` (no text substitution); `tests/legal-text.test.tsx` enforces this union across all 5 legal/about/contact pages | `apps/web/src/lib/legal-text.tsx`; `apps/web/tests/legal-text.test.tsx` |
| Banned vendor naming (CodeFormer / OpenAI) in user copy | 0 hits in `src/pages/` / `src/components/`; only present as banned-list entries in `lib/copy-guards.ts` + a comment in `About.tsx` explaining the policy | `grep -rnE "(CodeFormer\|OpenAI)" apps/web/src/{pages,components,lib}` |
| State machine parity with frontend-state-map.json + error-codes.json | 13 frontend states × allowed actions × error codes × debit outcomes match byte-for-byte; 13/13 state-machine tests pass; 13/13 UploadTool simulated-state tests pass | `apps/web/src/lib/state-machine.ts`; `tests/state-machine.test.ts`; `tests/UploadTool.test.tsx` |
| Worker invariants: AUTH envelope, fail-closed provider, idempotent settlement, ownership enumeration resistance, cascade deletion, MIME/magic/dimension/consent, all contract error codes + payment-disabled | 6 worker.test.js tests pass + 9 fal-codeformer.test.js tests pass; MemoryStore force-success + repeated settle returns same outcome; download twice → zero debit; foreign session → 404 | `apps/worker/test/worker.test.js`; `apps/worker/test/fal-codeformer.test.js` |
| fal adapter boundary (5-field allowlist, numeric fidelity, frozen product upscale=2, server-auth-only key, deterministic REST queue submit/status/result, malformed/completed-with-error rejection, 401/403/429/5xx/timeout mapping, transport failure behavior) | 9/9 adapter tests pass; `FAL_CODEFORMER_INPUT_FIELDS` = `[image_url, fidelity, upscale_factor, face_upscale, seed]` | `apps/worker/src/fal-codeformer.js`; `apps/worker/test/fal-codeformer.test.js` |
| Pricing copy vs Owner direction | Pricing.tsx monthly numbers = $4.99 / $9.99 / $19.99 + 17% annual + 5/10/20 credit mapping + 1024² ≤ SD output + one-time trial (1/IP/lifetime, never refresh) — verbatim from `monthly-subscription-pricing-proposal.md` (current Owner direction per `owner-pricing-codeformer-direction-2026-08-19.md`) | `apps/web/src/pages/Pricing.tsx`; `docs/pricing/monthly-subscription-pricing-proposal.md`; `control/owner-decisions/owner-pricing-codeformer-direction-2026-08-19.md` |
| Helper line + safe-hat on every page surface | 1 free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes — appears in Home hero, UploadTool, Pricing tier card, About page, Footer safe-hat; "AI restoration may add plausible details not in the original" — appears in Home hero, UploadTool, Pricing safe-hat, About safe-hat, Footer safe-hat, FAQ answers, Key facts, Identity preservation block | `apps/web/src/{pages,components}` |

### 2.2 What was NOT done (per task scope)

- No edits to implementation code, no edits to the frozen PRD/pricing/compliance/copy/design contract files, no edits to `docs/api/`.
- No child tasks created; no `kanban_create` calls; no follow-up cards dispatched.
- No `kanban_complete` claiming acceptance of upstream work. This is a review.
- No real fal API call, no Stripe live key activation, no production deployment, no DNS / custom-domain change, no `robots.txt` / `sitemap.xml` mutation, no public release action.
- No real-user photo processing; the local-only MemoryStore is unchanged.
- No new email, social post, directory submission, or public-facing message.
- No use of any Owner-supplied actual operator identity, real address, real domain, or actual legal contact (placeholders are preserved as literal `<code>` elements).
- No BANNED_PHRASES allowlist carve-out for the legal drafts (this is a 苏笔 + 苏盾 + Owner call, not a PM call).

---

## 3. P0 / P1 / P2 findings

### 3.1 P0 — none for the implementation

The recheck found **no P0 implementation defects**. The four P0 items raised by sibling 09C recheck are recorded below for visibility, but they are **owner-input blockers / contract-vs-rendering gaps**, not implementation defects. PM scope ends where Owner decisions begin.

| ID | Item | Type | Source | PM scope? | Action |
|---|---|---|---|---|---|
| `C-RISK-09C-01` | `/privacy` text does not include verbatim §4 / §6 / §7 / §8 from `legal/privacy-draft.md` (binding license fail-closed disclosure, retention table, OpenAI moderation image-vs-text, `blocked_at_output`, no `low_confidence`, law-enforcement + 18 U.S.C. §2258A) | Owner + 苏笔 + 苏盾 contract-alignment | 09C recheck | out of PM scope | 苏笔 + 苏盾 + Owner to either (a) render the draft verbatim or (b) freeze an Owner-approved simplification table and reduce the draft to match |
| `C-RISK-09C-02` | `/terms` text does not include verbatim §3 / §4 / §7 / §8.4 / §10 / §11 / §13 / §14 from `legal/terms-draft.md` | Owner + 苏笔 + 苏盾 contract-alignment | 09C recheck | out of PM scope | same repair pattern |
| `C-RISK-09C-03/08` | `/pricing` and `/refund` make specific commercial commitments ($4.99 / $9.99 / $19.99 / monthly credits / 17% annual / 5/10/20 credit mapping / SD-HD-HD-premium tiers) that depend on `monthly-subscription-pricing-proposal.md` (`DONE_CANDIDATE`, not `Contract_ACCEPTED`) | Owner-input blocker (independent 04A Pricing Gate must accept) | 09C recheck | out of PM scope | Either freeze user-facing on the original 04A `Contract_ACCEPTED` one-time-packs numbers until 04A independent Gate accepts monthly-subscription, or wait for 04A monthly-subscription independent Gate acceptance |
| `C-RISK-09C-04` | Owner G2-A1 (2026-08-21) asserts a `Commercial use` label on the fal endpoint that 04B-R6 first-party evidence (2026-08-19) does not support | Owner-input blocker (S-Lab→fal hosted authorization chain) | 09C recheck | out of PM scope | Either Owner produces fresh first-party evidence + counsel confirmation, or G2-A1 is revised to match 2026-08-19 evidence (S-06 stays `BLOCKED`) |
| `C-RISK-09C-05` | All Owner placeholders still unresolved ({Brand}, {final-domain}, {Operator-Legal-Name}, {Jurisdiction}, {privacy-contact-pending-Owner}, {min-age-pending-Owner-and-Legal}, {legal-effective-date}, 6 retention placeholders, {max-mb-pending-Owner}, {liability-cap-pending-Owner-and-Legal}, {refund-window-pending-04A}, {appeal-window-pending-Owner}, {refund-request-window-pending-04A}, {billing-contact-pending-Owner}, {Analytics-Provider-pending-Owner}) | Owner-input | 09C recheck | out of PM scope | Implementation handling is already correct (literal `<code>`); freeze decision is the only thing missing |

The PM role for these five items is to surface them in the **handoff to 大内总管 + Owner** and let the relevant agents execute. PM does not have authority to repair 苏笔 / 苏账 / 苏盾 outputs; PM only verifies the implementation matches the frozen contracts and the Owner direction.

### 3.2 P1 — none

The recheck found **no P1 implementation defects**. All 7 P1 items raised by sibling 09C recheck are recorded below for visibility but are out of PM scope.

| ID | Item | Type | Source | PM scope? | Action |
|---|---|---|---|---|---|
| `C-RISK-09C-06` | Provider_disabled view text doesn't surface the upstream license cause | 苏笔 + 苏盾 copy refinement | 09C recheck | out of PM scope | either keep current neutral wording + document the simplification in `legal/privacy-draft.md` §4, or surface upstream license cause in a single neutral sentence |
| `C-RISK-09C-07` | `/pricing` CTAs link to `/pricing#subscribe-{tier}` with no live Stripe flow | Owner + 苏账 payment activation | 09C recheck | out of PM scope | either wire to sandbox Stripe before public release, or replace with "Subscribe — coming soon" anchor to `/contact` |
| `C-RISK-09C-09` | `index,follow` on `/`, `/pricing`, `/about`, `/contact` today; SEO/IA freeze may want `noindex,follow` until release | 苏引 SEO decision | 09C recheck | out of PM scope | 苏引 to confirm whether `index,follow` is intentional for the private-scope Gate |
| `C-RISK-09C-10` | `BANNED_PHRASES` allowlist split between marketing copy and legal-draft provider-identification | 苏笔 + 苏盾 claims-and-forbidden-language §2 update | 09C recheck | out of PM scope | either document the contract-vs-marketing split or freeze the implementation simplification in the legal drafts |

### 3.3 P2 — implementation-side follow-ups (private-scope only)

| ID | Item | Evidence | Action |
|---|---|---|---|
| `PM-RISK-09A-01` | Forbidden routes return 200 with a `noindex,noarchive` 404 shell. The HTTP status is **not** a hard 404. Crawlers will treat the soft-404 as noindex (correct SEO behavior) but a strict linter may flag the status code. | `apps/web/src/entry-server.tsx` lines 113–136 (returns the 404 shell from the render function); `scripts/preview.mjs` returns `res.statusCode = 200` for all paths | Add a `res.statusCode = 404` layer in `scripts/preview.mjs` for unknown paths before any production deployment. Private-scope acceptable today because `noindex,noarchive` is the binding SEO signal. |
| `PM-RISK-09A-02` | Contact form simulates a 400 ms timeout (`Contact.tsx` `setTimeout(res, 400)`); there is no real Worker endpoint wired; the contact submission is not persisted. | `apps/web/src/pages/Contact.tsx` lines 34–45; `apps/worker/src/index.js` does not implement `/api/contact` | Document in legal-draft that Contact form is a private-scope stub until a Worker endpoint is wired. P2 because it is invisible in the private-scope build. |
| `PM-RISK-09A-03` | Smoke-summary.json from `08a-r3-evidence.md` showed 3 mobile routes (`/contact`, `/about`, `/faq`) returning `chrome-error://chromewebdata/` with `appMounted: false`. Re-running `scripts/smoke_routes.py` against a fresh preview server on port 5183 returns `SMOKE_OK routes=16` for all 16 cases. The stale evidence was a pre-existing capture from a partial run before the server was actually serving the current code; **not** a current product defect. | `docs/implementation/frontend/evidence/smoke_summary.json` (stale 3 mobile cases) vs `python3 scripts/smoke_routes.py` (current 16/16) | None for implementation. Recommend re-running smoke after any Frontend / Stitch / Design change so the saved smoke_summary.json reflects the current build. |
| `PM-RISK-09A-04` | `banned_claim_scan.json` files-scanned = 19. Some files (e.g. `package.json`, `babel.config.mjs`, `jest.config.mjs`) may not be in scope but are scanned; the scan reports 0 hard-banned / 0 safe-hat-miss so the inclusion is benign. | `apps/web/banned_claim_scan.json` `files_scanned = 19` | None. Document the scan-root in the report if a future 苏盾 reviewer flags it. |

---

## 4. Verification matrix (per task instruction)

| Task check | Result | Evidence |
|---|---|---|
| Route completeness (8 indexable routes) | 8/8 return HTTP 200 with correct title / exactly-1 H1 / canonical / JSON-LD / correct robots (`index,follow` for 7 canonical routes, `noindex,follow` for `/faq`); 0 horizontal overflow at desktop 1280 and mobile 390; 0 console errors; 0 bad-network entries; scrollWidth ≤ clientWidth on all 16 cases | `scripts/smoke_routes.py` `SMOKE_OK routes=16`; `apps/web/src/entry-server.tsx` ROUTES map (lines 30–80); `apps/web/src/lib/page-meta.ts` per-page builders |
| Forbidden routes (`/ai-face-photo-restoration`, `/restore-old-face-photos`, `/face-restorer`, `/face-photo-restore`, `/restore-old-photos`, `/restore-blurry-face-photo`, `/identity-preserving-photo-restoration`) | 7/7 return `noindex,noarchive` 404 shell with `<title>404 – Page not found | {Brand}</title>` + `<h1>Page not found</h1>` + canonical=`https://{final-domain}/`; not in `robots.txt` allow list; not in `sitemap.xml`; correctly non-buildable per `route-contract.csv` forbidden rows | `curl http://127.0.0.1:5183/<forbidden>` + grep `<meta name="robots">`; `apps/web/src/entry-server.tsx` unknown-route handler |
| Pricing/credit semantics | One-time trial = 1/IP/lifetime, never refreshes (no weekly / monthly / recurring cadence); monthly Starter/Standard/Family = $4.99 / $9.99 / $19.99 / 100 / 250 / 800 credits; annual = $49.99 / $99.99 / $199.99 / 1200 / 3000 / 9600 (17% off); debit per generation = SD 5 / HD 10 / HD-premium 20; only `generation_succeeded` triggers debit; download / re-download = zero debit; failed / timed_out / rejected = zero debit | `apps/web/src/pages/Pricing.tsx`; `apps/worker/src/index.js` MemoryStore `settle(jobId)`; `docs/pricing/monthly-subscription-pricing-proposal.md`; `docs/api/data-contract.schema.json` §debit |
| Upload flow validation | Allowed MIME = image/jpeg, image/jpg, image/png, image/webp; max bytes default = 8 MiB (Owner-pending 8 MiB placeholder; UI uses `{max-mb-pending-Owner}` literal); validation surfaces UPLOAD_TOO_LARGE / UNSUPPORTED_MEDIA_TYPE / UPLOAD_REJECTED with zero debit; upload UI shows size-only CTA ("Choose a JPG / PNG / WEBP under {max-mb-pending-Owner} MB") for size error and format-only message ("JPG, JPEG, PNG, or WEBP") for format error so each error has exactly one unambiguous user-visible mention | `apps/web/src/lib/upload-validation.ts`; `apps/web/src/components/UploadTool.tsx` lines 33–61 |
| Frontend state machine | 13/13 frontend states × allowed actions × error codes × debit outcomes match `frontend-state-map.json` byte-for-byte; succeeded = `trial_or_credits_once`; failed / timed_out / moderation_rejected / blocked_at_output / trial_exhausted / insufficient_credits / download_expired = zero; view labels exist for every state | `apps/web/src/lib/state-machine.ts`; `apps/web/tests/state-machine.test.ts` 13/13; `docs/api/frontend-state-map.json` |
| Backend state machine + settlement | `settle(jobId)` returns same outcome on repeated call (idempotent on `job_id`); only durable `succeeded` consumes trial or credits; failed/timed_out/rejected/moderation_rejected/blocked_at_output states have zero-debit semantics; ownership enumeration resistance; cascade deletion removes input + result + cache objects | `apps/worker/src/index.js` MemoryStore + `settle(jobId)`; `apps/worker/test/worker.test.js` 6/6 |
| Contact form | 5 frozen topics (Support / Refund / Deletion request / Abuse report / Copyright / privacy complaint); no image attachments (UI text + frozen contract); name (optional, max 120) / email (required, type=email) / topic (required, select) / message (required, max 2000) / confirm (required checkbox); availableLanguage = `["en"]` only; submit CTA cycles idle → submitting → submitted / failed | `apps/web/src/pages/Contact.tsx`; `apps/web/src/lib/cta-labels.ts` CONTACT_LABELS |
| fal adapter boundary | Exactly 5 input fields (`image_url` / `fidelity` / `upscale_factor` / `face_upscale` / `seed`); unknown fields rejected before transport; `fidelity` numeric `[0.0, 1.0]`; `upscale_factor` frozen to product preset = 2 (1 and 4 rejected); `face_upscale` boolean; `seed` non-negative integer; submit URL = `POST https://queue.fal.run/fal-ai/codeformer`; status URL = `GET https://queue.fal.run/fal-ai/codeformer/requests/{request_id}/status`; result URL = `GET https://queue.fal.run/fal-ai/codeformer/requests/{request_id}`; 401/403/429/5xx/timeout mapping without secret disclosure; transport failure surfaces `FalAdapterError('timeout', retryable=true)`; key never leaves server; default export does not wire a transport | `apps/worker/src/fal-codeformer.js`; `apps/worker/test/fal-codeformer.test.js` 9/9 |
| Provider release gating | `providerEnabled = false` default; jobs route to `blocked_at_output` with `PROVIDER_DISABLED_LICENSE_GATE` (HTTP 503, non-retryable, zero debit); `restoration_release_enabled = false` in `data-contract.schema.json`; `S-06 = LICENSED_BLOCKED_DEFAULT` in third-party-service-matrix.csv | `apps/worker/src/index.js` line 98; `docs/api/data-contract.schema.json` §providers; `docs/compliance/third-party-service-matrix.csv` |
| Payment release gating | `paymentEnabled = false` default; `ERROR_CODES.PAYMENT_DISABLED = 'PAYMENT_DISABLED'`; no Stripe products, checkout, webhook activation, or charge path exists in `apps/worker/src/`; Pricing CTAs are presentational anchor links | `apps/worker/src/index.js`; `apps/web/src/pages/Pricing.tsx` lines 45, 52, 59, 72, 78, 84 |
| No real-photo paths | `apps/web` does not call the real Worker upload path; `UploadTool` renders a stub button (no `fetch` to `/api/uploads`); Hero art = `/assets/hero-r3b/{before-aligned,after-deterministic}.png` (project-owned, captioned `Synthetic sample. Deterministic hero pair.`); BeforeAfterSlider uses the same project-owned assets | `apps/web/src/components/UploadTool.tsx`; `apps/web/src/pages/Home.tsx` lines 67–86; `apps/web/src/components/BeforeAfterSlider.tsx` |
| Banned phrase / safe-hat / schema-banned / backtick contract | 0 hard-banned; 20 negated (informational, allowed); 0 safe-hat misses; 0 banned schema properties (`aggregateRating` / `price` / `review` / `userCount` / `featureList`); 0 raw backticks render on legal/about/contact | `apps/web/banned_claim_scan.py`; `apps/web/scripts/backtick_scan.py`; `apps/web/src/lib/page-meta.ts`; `apps/web/tests/legal-text.test.tsx` 5 pages × 5 DOM asserts |
| Owner-pending placeholders preserved | Every `{Brand}` / `{final-domain}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{privacy-contact-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{legal-effective-date}` token is rendered as a literal `<code>` element via `lib/legal-text.tsx` (not replaced with invented values); legal-text.test.tsx union test passes across all 5 legal/about/contact pages | `apps/web/src/lib/legal-text.tsx`; `apps/web/tests/legal-text.test.tsx` |
| robots.txt / sitemap.xml / llms.txt | `apps/web/public/robots.txt` allows `/` + 6 P0 trust pages; disallows `/account` / `/history` / `/api/` / `/faq` / `/build/` / `/assets/private-design/`; references `/sitemap.xml`. `apps/web/public/sitemap.xml` lists only the 7 indexable HTML pages (no `/faq`); not in itself; not HTML. `apps/web/public/llms.txt` contains 7 page anchors + Key facts + brand definition + last-updated date | `apps/web/public/{robots.txt,sitemap.xml,llms.txt}` |
| Cross-Gate authority separation (v6/v7 maintenance) | §1 顶级叙事彻底拆开 (no umbrella wording); 04A / 04B independent Pricing / Compliance Gate separation; standard G2 权威链 `06 → G2 → 07 → 08` enforced; BA1 prerequisites wording clean (no contradictory parenthesis); v7 live / current sections free of superseded refs | not an implementation check, but `docs/prd/prd-v7-validation-report.md` §2.2 covers 47/47 PASS + 103/103 backward compat + isolated mutation tests for §w–§ad + §ak + §al |
| Stage 07 contract validator | `CONTRACT_VALIDATION_PASS`; 5 mutation rejections passed (debit-on-failure, periodic-free-reset, duplicate-success-double-debit, unresolved-provider-release-enabled, secret-like-env) | `python3 docs/api/scripts/validate_contract.py` |
| 04B negative tests | 32/32 PASS, 0 FAIL | `python3 scripts/04b_r3_negative_tests.py` |
| 05 Copy validator | 8/8 + mutation probe PASS | `python3 scripts/05_copy_validator.py` |
| Mutation guards (claim scan + 04B) | `banned_claim_scan.py` PASS on clean; the implementation + 04B-Rn carry durable mutation probes (`100% accurate` injection → fail-closed; §4.7 out-of-scope-phrase replacement → fail-closed; etc.) | `scripts/05_copy_validator.py` M1; `scripts/04b_r3_negative_tests.py` T24–T32 |

---

## 5. State-by-state user-task walkthrough

Every PRD-defined user task is traceable to a state-machine + test combination. PM verifies the implementation matches the contract; user-facing walkthrough is for the QA acceptance recheck (Stage 10), not for PM recheck.

| User task | Frontend state(s) | Test coverage | PM result |
|---|---|---|---|
| Land on `/`, see hero, no upload yet | `idle` | `state-machine.test.ts idle` + `UploadTool.test.tsx idle` | ✅ |
| Select a too-large file (10 MiB JPG) | `idle` → `upload_rejected(UPLOAD_TOO_LARGE)` | `upload-validation.test.ts` + `UploadTool.test.tsx selecting a too-large file` | ✅ |
| Select a PDF | `idle` → `upload_rejected(UNSUPPORTED_MEDIA_TYPE)` | `upload-validation.test.ts` + `UploadTool.test.tsx selecting a PDF` | ✅ |
| Select a valid 4 MiB JPG | `idle` → CTA "Restore this photo" | `UploadTool.test.tsx selecting a valid PNG transitions to file-selected state` | ✅ |
| Submit and see progress | `queued` → `processing` | `state-machine.test.ts queued and processing map to progress view` | ✅ |
| See result (free preview succeeded) | `succeeded` → "Compare before / after" + `trial_or_credits_once` debit | `state-machine.test.ts succeeded` + `UploadTool.test.tsx succeeded state shows Compare before / after` + `worker.test.js only durable success settles once` | ✅ |
| Try to download HD without plan | state preserved as `succeeded_hd_click` → CTA "Sign up to download HD" (design-source only; no live Stripe) | `cta-labels.ts HOME_LABELS succeeded_hd_click`; `docs/copy/site-copy-freeze.md` §5 CTA matrix | ✅ |
| Restoration fails | `failed(GENERATION_FAILED)` → "Try another photo" + zero debit | `state-machine.test.ts failed and timed_out` + `UploadTool.test.tsx failed state` + `worker.test.js` zero-debit contract | ✅ |
| Provider gated (LICENSE fail-closed) | `blocked_at_output(PROVIDER_DISABLED_LICENSE_GATE)` → "Provider unavailable" + zero debit + retry-blocked | `state-machine.test.ts blocked_at_output` + `UploadTool.test.tsx disabled state` + `worker.test.js upload validates magic bytes and provider is fail-closed` | ✅ |
| Hit one-time trial already used | `trial_exhausted(TRIAL_EXHAUSTED)` → paywall + "See monthly plans" | `state-machine.test.ts trial_exhausted` + `UploadTool.test.tsx trial_exhausted state shows paywall` | ✅ |
| Run out of paid credits | `insufficient_credits(INSUFFICIENT_CREDITS)` → paywall + "No credits remaining" | `state-machine.test.ts insufficient_credits` | ✅ |
| Download link expires | `download_expired(ASSET_EXPIRED)` → "Download link expired" + `request_new_url` | `state-machine.test.ts download_expired` + `data-contract.schema.json` §storage.signed_url_ttl_seconds ≤ 900 | ✅ |
| Send a Contact message | `idle` → `submitting` → `submitted` | `Contact.tsx` onSubmit + `cta-labels.ts CONTACT_LABELS`; 5 frozen topics; image attachments disabled | ✅ |
| Land on a forbidden route | server returns `noindex,noarchive` 404 shell | `entry-server.tsx` unknown-route handler; `route-contract.csv` forbidden rows | ✅ |

---

## 6. Owner placeholder set — implementation handling

The implementation correctly preserves every Owner placeholder as a literal `<code>` element via `lib/legal-text.tsx`. PM has no authority to fill these; this is recorded for visibility:

| Placeholder | Where used (representative) | PM scope |
|---|---|---|
| `{Brand}` | `apps/web/src/lib/page-meta.ts`; every page via `placeholderBrand()`; `apps/web/src/components/Footer.tsx` line 44; JSON-LD `name` | preserved; PM does not invent |
| `{final-domain}` | every canonical URL | preserved; PM does not invent |
| `{Operator-Legal-Name}` | Privacy §1, About "How operated", Terms | preserved |
| `{Jurisdiction}` | Privacy §1, About, Terms | preserved |
| `{privacy-contact-pending-Owner}` | Privacy §1 / §14, Contact reach-us, cookie-analytics §10 | preserved |
| `{min-age-pending-Owner-and-Legal}` | Privacy §5 / §12, Terms §2 | preserved |
| `{legal-effective-date}` | every legal page `Effective date:` line | preserved |
| `{max-mb-pending-Owner}` | UploadTool CTA "Choose a JPG / PNG / WEBP under {max-mb-pending-Owner} MB" + privacy §2.1 | preserved (8 MiB default in `upload-validation.ts` is a code-level floor, not a user-visible substitution) |
| `{retention-*}` (6 windows) | Privacy §6 | preserved |
| `{liability-cap-pending-Owner-and-Legal}` | Terms §12 | preserved |
| `{refund-window-pending-04A}` / `{appeal-window-pending-Owner}` / `{refund-request-window-pending-04A}` / `{billing-contact-pending-Owner}` | Refund §3 / §4 / §5 / §10 / §12 | preserved |
| `{Analytics-Provider-pending-Owner}` | cookie-analytics §3 | preserved |
| S-09 Auth / S-11 Email / S-12 Stripe / S-13 DPA / S-17 LE-process owner / S-18 deletion-verification default | third-party-service-matrix.csv | preserved |
| Privacy contact region / data residency | Privacy §11 (`pending-Owner-Data-Residency-Decision`) | preserved |

PM rule: every binding number, period, region, provider, and product decision is recorded as `pending-Owner` and the implementation correctly preserves the placeholders. PM does not invent any value.

---

## 7. Downstream handoff

- For 苏笔 (Copy): `C-RISK-09C-01/02/10` is the binding copy repair scope from the 09C sibling recheck. PM has no scope to alter `Privacy.tsx` / `Terms.tsx` / `Refund.tsx` text; either bring the rendered text to verbatim match with the frozen drafts, or write a simplification table and reduce the drafts to match. Do **not** change `legal-text.tsx` placeholder rendering.
- For 苏账 (Pricing): `C-RISK-09C-03/08` is the binding pricing repair scope. The implementation matches Owner direction (monthly subscription); the question is whether to hold release until independent 04A Pricing Gate accepts the monthly-subscription proposal, or freeze the user-facing copy on the 04A `Contract_ACCEPTED` one-time-packs direction. PM has no scope to alter Pricing.tsx numbers.
- For 苏盾 (Compliance): see `docs/gates/stage-09c-compliance-recheck.md`. PM's verdict is consistent with 09C's `COMPLIANCE_NEEDS_REPAIR` for non-private scope; PM's verdict `PM_GO_PRIVATE` is for the **private/local-only scope** that 08A and 08B were authorized to ship.
- For 苏引 (SEO/IA): see `docs/gates/stage-09b-seo-geo-aeo-recheck.md` (sibling 09B). PM recheck confirms the implementation matches the frozen `route-contract.csv` and `route-copy-matrix.csv`; the indexability posture for `/` / `/pricing` / `/about` / `/contact` is `index,follow` today.
- For 苏设计 (Visual Source): the current visual implementation is consistent with the contract §3 visual-banned-pattern list. No change required for private scope.
- For 前端 (Frontend): the implementation handling is correct. The only implementation-side follow-ups are PM-RISK-09A-01/02/03/04 in §3.3 (P2). None block `PM_GO_PRIVATE`.
- For 后端 (Backend): the implementation handling is correct. Worker remains `providerEnabled = false`, `paymentEnabled = false`, no real network, no secrets, no real-photo path. The `FAL_KEY` / `OPENAI_API_KEY` / `STRIPE_*` bindings are out of scope until `COMPLIANCE_GO` is granted.
- For QA (Stage 10): the Stage 10 reviewer should re-run `apps/web/banned_claim_scan.py`, `scripts/04b_r3_negative_tests.py`, `scripts/05_copy_validator.py`, `python3 docs/api/scripts/validate_contract.py`, `python3 scripts/smoke_routes.py` after any Frontend / Stitch / Design / 苏笔 / 苏账 copy change to confirm the regression is clean. The mutation probes (`100% accurate` injection, `§4.7` out-of-scope replacement, etc.) prove the gates are real (not just snapshot PASS).
- For 苏运维 (Ops): `PM-RISK-09A-01` is the only implementation-side follow-up that touches ops — a hard-404 status code layer in the production preview server. P2 because private-scope is acceptable today (forbidden routes are `noindex,noarchive`).
- For 大内总管 (Coordinator): the verdict is `PM_GO_PRIVATE`. The Owner-pending release inputs (09C P0 list, 22+ placeholders, 04A independent Pricing Gate, S-06 fal hosted authorization chain) remain Owner + 苏笔 + 苏账 + 苏盾 work; no public release, no production deploy, no DNS, no payment activation, no fal call, no real-user photo, no index submission, no public-facing message is authorized by this recheck.

---

## 8. Self-checks against the task instruction

- [x] Did not edit implementation, did not create child tasks, did not call fal, did not deploy, did not expose secrets, did not activate payment, did not use real photos, did not perform public actions.
- [x] Did not invent legal facts. Every binding number, period, region, provider, and product decision is recorded as `pending-Owner` or `PROPOSED` and the implementation correctly preserves the placeholders.
- [x] Output exactly one verdict: `PM_GO_PRIVATE`. The two other terminal values (`PM_NEEDS_REPAIR`, `PM_BLOCKED_OWNER_INPUTS`) are not appropriate: the implementation has no P0 defect (so `PM_NEEDS_REPAIR` does not apply); the P0 items that exist are **owner-input blockers / contract-vs-rendering gaps**, not PM-scope defects, so `PM_BLOCKED_OWNER_INPUTS` does not apply to PM. Owner-pending release inputs are surfaced in §3.1 for visibility and routed to 苏笔 / 苏账 / 苏盾 / Owner, but they do not block PM_GO_PRIVATE because the implementation handling is already correct.
- [x] P0 / P1 / P2 classification is in §3.
- [x] Real-user-task evidence is in §5.
- [x] Downstream handoff is in §7.

---

## 9. Status and gate posture

- This document is the 苏策 second-party recheck for Stage 09A. It is a PM implementation recheck, not a Release Gate.
- The frozen `PRD v7` Gate is `DONE_ACCEPTED` (per `docs/gates/prd-product-gate-accepted.md`).
- The frozen `SEO/IA Gate` is `DONE_ACCEPTED` (per `docs/gates/seo-ia-gate-accepted.md`).
- The frozen `Stage 07 API/Data Contract` is `DONE_ACCEPTED` (per `docs/gates/stage-07-api-data-contract-gate-accepted.md`).
- Stage 08A is `DONE_ACCEPTED` (per `docs/implementation/frontend/stage-08a-r3-evidence.md` and parent `t_3881202d`).
- Stage 08B is `local/private backend accepted` (per `docs/implementation/backend/stage-08b-evidence.md` and parent `t_ba73a312`).
- The Owner override is `ACTIVE_OWNER_OVERRIDE` (per `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md`) and is unchanged by this recheck. The override scope remains internal authoring pipeline (PRD / Copy / Stitch) only; it does not authorize 07 API / Data Contract, 08 frontend / backend implementation, 09 Triple Gate review, 10 private QA, BA1 paid benchmark, public release, paid tier, paid API, real-user photos, deploy / DNS / index / payment activation, public landing / marketing / analytics / SDK / embed, `Share-for-support`, or any public surface.
- The S-Lab→fal hosted authorization chain is **NOT** closed by this recheck (see 09C `C-RISK-09C-04`). PM has no scope to repair; this is Owner + counsel.
- No `kanban_complete` claiming acceptance of upstream work is issued by this recheck; the verdict is `PM_GO_PRIVATE` and the recheck itself ends `[DONE]`.

---

**[DONE — Stage 09A PM implementation recheck verdict: `PM_GO_PRIVATE`]**