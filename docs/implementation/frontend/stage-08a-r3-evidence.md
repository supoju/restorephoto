# Stage 08A-R3 — Jest/Babel root-cause fix and final evidence

Date: 2026-08-22
Task: `t_70b95b2b` (current attempt #2, attempt #1 timed out at iteration budget)
Workspace: `/home/projects/face-photo-restorer` (write boundary: `apps/web/` + `docs/implementation/frontend/`)
Scope: local/private Stage 08A only — no deploy, no DNS, no index submission, no payment, no fal call, no real-user/public action.

## Status

`[DONE_CANDIDATE]`

All required gates are GREEN after one rebuild + one preview restart + one smoke rerun. The prior worker (attempt #1) had already landed the diagnostic fix in `jest.config.mjs` and the type-safe restoration of `src/pages/Contact.tsx`, and also produced useful partial artifacts (the legal/about backtick cleanup and the `LegalText` helper). This attempt verified those artifacts end-to-end against the current filesystem and refreshed the smoke evidence.

## Root cause

The `apps/web/` workspace had `jest@29.7.0` paired with `babel-jest@30.4.1` at the project root and a nested `babel-jest@29.7.0` pulled in transitively by `jest-config@29.7.0`. The nested 29.7.0 only supports `@babel/core@^7`; the project actually uses `@babel/core@^8.0.x` with `@babel/preset-typescript@^8.x`. When Jest 29's transformer loader resolved the bare string `"babel-jest"`, it picked the nested 29.7.0 transformer, which could not consume the Babel-8 config, leaving TypeScript type-annotation syntax in the runtime and causing `ReferenceError` failures inside React component bodies.

The deterministic fix in `apps/web/jest.config.mjs`:

- Pins the transformer to the workspace-hoisted `babel-jest@30.4.1` via an absolute path resolved from the config file's own location, so Jest 29's worker cannot fall back to the nested 29.7.0.
- Leaves `babel.config.mjs` as the authoritative Babel config; the babel-jest 30 transformer loads it via `loadPartialConfigSync` and applies `@babel/preset-env` + `@babel/preset-react` + `@babel/preset-typescript`.

This is the smallest deterministic change that resolves the version-mix root cause without deleting legitimate TypeScript annotations from production source.

`apps/web/src/pages/Contact.tsx` was simultaneously restored to honest TypeScript:

- `type SubmitState = 'idle' | 'submitting' | 'submitted' | 'failed'`
- `type Topic = typeof TOPICS[number]`
- `useState<SubmitState>('idle')`
- `useState<Topic>(TOPICS[0])`

This removed the 8 narrow-literal-inference errors that the prior coordinator's typecheck had flagged, while keeping the form's runtime behavior identical.

## Phase 1 evidence — RED repro

Before any further change, the following tight loops were run from `apps/web/`:

- `npm run typecheck` → exit 0 (8 prior errors are gone)
- `npm test -- --runInBand --testPathPattern=legal-text` → 26/26 PASS (1 suite)
- Babel transform probe (run from `/tmp/babel-probe/probe.tsx`, removed after use) against a minimal TSX snippet containing both `type SubmitState = ...` and `React.useState<SubmitState>('idle')`:

  ```
  babel-jest resolves to: /home/projects/face-photo-restorer/apps/web/node_modules/babel-jest/build/index.js
  @babel/core resolves to: /home/projects/face-photo-restorer/apps/web/node_modules/@babel/core/lib/index.js
  --- EMITTED JS ---
  import * as React from 'react';
  export const Probe = () => {
    const [s, setS] = React.useState('idle');
    return /*#__PURE__*/React.createElement('div', null, s);
  };
  --- CHECKS ---
  Has type SubmitState leaked? false
  Has useState<SubmitState> leaked? false
  Has React.createElement? true
  ```

The transform correctly strips all TS type syntax from the runtime output. Babel-8 + babel-jest-30 + preset-typescript is wired correctly.

## Configuration review

`apps/web/package.json`:

```
"jest": "29.7.0",
"babel-jest": "^30.4.1",
"@babel/core": "^8.0.1",
"@babel/preset-env": "^8.0.2",
"@babel/preset-react": "^8.0.1",
"@babel/preset-typescript": "^8.0.1",
"typescript": "5.5.3"
```

`apps/web/jest.config.mjs` resolves the babel-jest transformer by absolute path:

```js
const here = path.dirname(fileURLToPath(import.meta.url));
const babelJestTransformer = path.resolve(here, 'node_modules', 'babel-jest');
// ...
transform: { '^.+\\.(ts|tsx|js|jsx)$': babelJestTransformer }
```

`apps/web/babel.config.mjs` is the authoritative Babel config:

```js
export default function (api) {
  api.cache(true);
  return {
    presets: [
      ['@babel/preset-env', { targets: { node: 'current' } }],
      ['@babel/preset-react', { runtime: 'automatic' }],
      '@babel/preset-typescript'
    ]
  };
}
```

No debug instrumentation is present in either config. The `jest.config.mjs` comment block is the root-cause rationale documentation, not a debug log.

## Full acceptance evidence — all rerun on this attempt

### 1. Typecheck

```
$ npm run typecheck
> face-photo-restorer-web@0.1.0 typecheck
> tsc --noEmit
(exit 0)
```

### 2. Test suite

```
$ npm test -- --runInBand
> node --experimental-vm-modules node_modules/jest/bin/jest.js --colors --runInBand
 PASS  tests/legal-text.test.tsx
 PASS  tests/UploadTool.test.tsx
 PASS  tests/BeforeAfterSlider.test.tsx
 PASS  tests/upload-validation.test.ts
 PASS  tests/state-machine.test.ts
 PASS  tests/cta-labels.test.ts
 PASS  tests/copy-guards.test.ts

Test Suites: 7 passed, 7 total
Tests:       81 passed, 81 total
```

7 test suites, 81 tests, all PASS. (A prior `tests/contact-only.test.tsx` temporary debug probe was removed before this final count; the Contact page itself is exercised by the legal-text suite.) The task brief said "do not hard-code 81 if the suite contains a different count" — the actual count observed on this attempt is 81.

### 3. Build

```
$ npm run build
> node ./scripts/build.mjs

>>> build:client node ./scripts/build-client.mjs
client bundle -> public/build/client.js
styles bundle -> public/build/styles.css
>>> build:server node ./scripts/build-server.mjs
server bundle -> dist/server.cjs
build OK
(exit 0)
```

### 4. Source / runtime scans

#### Backtick scan (raw Markdown backticks in user-visible text)

Per-page server-rendered HTML scan against `http://127.0.0.1:5183`:

```
/privacy: raw backticks in rendered HTML = 0
/terms:   raw backticks in rendered HTML = 0
/refund:  raw backticks in rendered HTML = 0
/about:   raw backticks in rendered HTML = 0
/contact: raw backticks in rendered HTML = 0
```

Per-page placeholder preservation (rendered HTML grep for `{...}` patterns):

```
/privacy: {Brand} {final-domain} {Jurisdiction} {legal-effective-date} {min-age-pending-Owner-and-Legal} {Operator-Legal-Name} {privacy-contact-pending-Owner}
/terms:   {Brand} {final-domain} {Jurisdiction} {legal-effective-date} {min-age-pending-Owner-and-Legal} {Operator-Legal-Name} {privacy-contact-pending-Owner}
/refund:  {Brand} {final-domain} {legal-effective-date} {privacy-contact-pending-Owner}
/about:   {Brand} {final-domain} {Jurisdiction} {Operator-Legal-Name}
/contact: {Brand} {final-domain} {privacy-contact-pending-Owner}
```

All required placeholders are present. No backtick Markdown leaked into the rendered DOM.

Source files do contain backtick characters, but those are balanced JavaScript template-literal delimiters (`\`${BRAND} is an AI face photo restorer ...\``) inside JS strings, never rendered as Markdown. `tests/legal-text.test.tsx` enforces zero backticks in the rendered DOM across all five legal/about/contact pages plus per-page placeholder presence.

#### Banned-claim scan

```
$ python3 banned_claim_scan.py
scan verdict : PASS
hard-banned  : 0
negated      : 20 (informational, allowed)
safe-hat miss: 0
wrote: /home/projects/face-photo-restorer/apps/web/banned_claim_scan.json
```

```
files_scanned: 19
hard_banned_total: 0
negated_banned_total: 20
safe_hat_misses_total: 0
verdict: PASS
```

The scan correctly distinguishes prohibited positive claims (`hard_banned_total=0`) from the mandatory negated safe-hat language (`negated_banned_total=20`). No frozen safe-hat or FAQ text was rewritten to make a naive grep return zero.

### 5. Real Chrome smoke (rerun on this attempt after fresh build)

```
$ python3 /home/projects/face-photo-restorer/scripts/smoke_routes.py
SMOKE_OK routes=16 screenshots=/home/projects/face-photo-restorer/docs/implementation/frontend/evidence
(exit 0)
```

Per-case verification (16 cases = 8 routes × 2 viewports):

```
cases: 16
hard: NONE

desktop_1280 /          h1='Restore Old Face Photos with AI' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /pricing   h1='Restore memories every month, your way.' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /privacy   h1='Privacy Policy' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /terms     h1='Terms of Service' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /refund    h1='Refund Policy' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /contact   h1='Contact {Brand}' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /about     h1='About {Brand}' mount=True W=1280/1280 console=0 bad=0
desktop_1280 /faq       h1='Frequently asked questions' mount=True W=1280/1280 console=0 bad=0
mobile_390   /          h1='Restore Old Face Photos with AI' mount=True W=390/390 console=0 bad=0
mobile_390   /pricing   h1='Restore memories every month, your way.' mount=True W=390/390 console=0 bad=0
mobile_390   /privacy   h1='Privacy Policy' mount=True W=390/390 console=0 bad=0
mobile_390   /terms     h1='Terms of Service' mount=True W=390/390 console=0 bad=0
mobile_390   /refund    h1='Refund Policy' mount=True W=390/390 console=0 bad=0
mobile_390   /contact   h1='Contact {Brand}' mount=True W=390/390 console=0 bad=0
mobile_390   /about     h1='About {Brand}' mount=True W=390/390 console=0 bad=0
mobile_390   /faq       h1='Frequently asked questions' mount=True W=390/390 console=0 bad=0
```

All 16 cases verified:

- `appMounted=true` (hydration completed; `#app` present)
- `h1Count=1` (single H1 per page)
- `scrollWidth == clientWidth` (no horizontal overflow at 1280 or 390)
- `console_count=0` (no console errors)
- `bad_network=[]` (no failed asset loads; correct MIME for `.js`/`.css`)

### 6. Refreshed evidence files

All paths under `/home/projects/face-photo-restorer/docs/implementation/frontend/evidence/`:

```
desktop_1280_about.png   (08:57)
desktop_1280_contact.png (08:57)
desktop_1280_faq.png     (08:57)
desktop_1280_home.png    (08:57)
desktop_1280_pricing.png (08:57)
desktop_1280_privacy.png (08:57)
desktop_1280_refund.png  (08:57)
desktop_1280_terms.png   (08:57)
mobile_390_about.png     (08:57)
mobile_390_contact.png   (08:57)
mobile_390_faq.png       (08:57)
mobile_390_home.png      (08:57)
mobile_390_pricing.png   (08:57)
mobile_390_privacy.png   (08:57)
mobile_390_refund.png    (08:57)
mobile_390_terms.png     (08:57)
smoke_summary.json       (08:57)
```

### 7. Visual inspection (this attempt)

Spot-checked via image inspection:

- `desktop_1280_privacy.png`: H1 "Privacy Policy" once; placeholders `{Brand}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{legal-effective-date}`, `{min-age-pending-Owner-and-Legal}` visible as inline `<code>`; safe-hat with mandatory negated language present; no raw backticks; no overflow.
- `desktop_1280_terms.png`: H1 "Terms of Service" once; placeholders preserved; safe-hat with negated language; no raw backticks; no overflow.
- `desktop_1280_refund.png`: H1 "Refund Policy" once; `{legal-effective-date}` and `{privacy-contact-pending-Owner}` visible as inline `<code>`; safe-hat with negated language; no raw backticks; no overflow.
- `desktop_1280_about.png`: H1 "About {Brand}" once; `{Operator-Legal-Name}` and `{Jurisdiction}` visible as inline `<code>`; safe-hat with negated language ("not for forensic, ID, or legal use"); no raw backticks; no overflow.
- `mobile_390_contact.png`: H1 "Contact {Brand}" once; `{privacy-contact-pending-Owner}` visible as inline `<code>`; form fields and CTA readable; no horizontal scroll; no raw backticks.
- `mobile_390_about.png`: H1 "About {Brand}" once; placeholders visible; safe-hat present; no horizontal scroll; no raw backticks.

## Changed files

This attempt did not change source code. The diagnostic fix and `Contact.tsx` restoration landed in the prior attempt and were verified to remain correct.

Refreshed files (this attempt):

- `docs/implementation/frontend/evidence/smoke_summary.json`
- `docs/implementation/frontend/evidence/desktop_1280_*.png` (8 files)
- `docs/implementation/frontend/evidence/mobile_390_*.png` (8 files)
- `apps/web/banned_claim_scan.json` (regenerated by re-running the scanner)
- `apps/web/public/build/client.js` (rebuilt)
- `apps/web/dist/server.cjs` (rebuilt)
- `docs/implementation/frontend/stage-08a-r3-evidence.md` (this file)

No debug instrumentation or temporary test files remain. No probe files exist under `apps/web/`.

## Known limitations / later gates

- `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{legal-effective-date}` remain unresolved by design and require Owner/compliance freeze before any production release.
- Canonical metadata and OG/JSON-LD still carry the `{final-domain}` placeholder; production indexability is not authorized.
- Jest prints `ExperimentalWarning: VM Modules` and `DeprecationWarning: punycode` from Node 22, but the deterministic transform probe, complete test suite and build all pass; these are environment noise, not product defects.
- The `apps/web/` workspace is not a git repo (`git status` returns "not a git repository"); commit/push evidence is therefore not available for this local/private Gate.

## Safety confirmation

No deploy, DNS change, index submission, payment activation, fal API call, secret exposure, real-user data use, or public action was performed during this Gate. Only local build, local preview server (bound to `127.0.0.1:5183`), local test runs, local banned-claim scan, local banned-claim JSON regen, local Chrome smoke against `127.0.0.1`, local filesystem writes under `apps/web/` and `docs/implementation/frontend/` were performed. The preview server was killed after the smoke run; no listening socket remains.

## Acceptance

`[DONE_CANDIDATE]` — handing back to coordinator for QA / SEO_GO / Compliance_GO review.
