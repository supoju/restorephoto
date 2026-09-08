# FPR G2-FE-R1 payment-release hygiene repair evidence

## Scope and authority

- Task: `t_661a2b81`.
- Pricing authority: `docs/pricing/stage-1-pricing-and-entitlement-contract.md` §1.1–§1.4.
- Legal authority: `docs/compliance/legal/*.md` → `docs/copy/legal-public-content-freeze.json` → `apps/web/src/lib/legal-freeze.generated.ts`.
- This is a test/evidence-only candidate. It does not authorize live checkout, live charges, production payment availability, deployment, or any Stripe operation.

## Diagnosis

The initial focused legal-render run failed exactly two assertions in `apps/web/tests/legal-verbatim.test.tsx`:

1. The test prohibited legal-page provenance and licence-traceability identifiers even though the accepted freeze explicitly permits them on legal pages; the separate marketing-surface hygiene test remains the appropriate place to prohibit such tokens.
2. The Refund assertion expected superseded wording, `once per network address`, while the current typed source/freeze says `1 per IP per lifetime` and `never refreshes`.

The source, JSON freeze, generated TypeScript artifact, and legal validator agree. Therefore no legal source, generator, generated artifact, or `Pricing.tsx` change was warranted.

The subsequent full-web run exposed two additional stale test contracts that conflicted with the same accepted authority:

- `seo-r3-regression.test.tsx` still expected the retired Family/800-credit pricing grid. It now asserts the frozen Stage 1 Standard Monthly 250-credit ceiling and excluded annual/family tiers.
- `stage-12f-d-public-hygiene.test.tsx` treated all legal transparency and Test Mode wording as marketing-process residue. It now preserves the Test-mode-only disclosure and checks that it is negated/no-live-checkout rather than deleting legal evidence.

## Candidate changes

- `apps/web/tests/legal-verbatim.test.tsx`
  - Aligns legal-page assertions with the accepted provenance boundary.
  - Aligns Refund cadence assertions with the current typed freeze.
- `apps/web/tests/stage-1-four-offer.test.tsx`
  - Adds a DOM-level exact-set assertion for the four paid offer slugs: `pack_small`, `pack_family`, `sub_starter_monthly`, `sub_standard_monthly`.
  - Asserts legacy/annual offer cards are absent. The free one-time trial remains permitted.
- `apps/web/tests/seo-r3-regression.test.tsx`
  - Reconciles retired R3 pricing expectations with the Stage 1 frozen catalog without changing visitor-facing source.
- `apps/web/tests/stage-12f-d-public-hygiene.test.tsx`
  - Separates marketing hygiene from legal-test-mode disclosure and rejects positive `checkout is live` wording.

## Executed verification

All commands were run from the indicated working directory and exited 0 unless stated otherwise.

| Command | Result |
|---|---|
| `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/legal-verbatim.test.tsx` | Initial RED: 2 failed / 14 passed; final GREEN: 16 / 16 passed. |
| `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/stage-1-four-offer.test.tsx` | 28 / 28 passed. |
| `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/seo-r3-regression.test.tsx` | Initial RED: 2 failed / 5 passed; final GREEN: 7 / 7 passed. |
| `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/stage-12f-d-public-hygiene.test.tsx` | Initial RED: 2 failed / 17 passed; final GREEN: 19 / 19 passed. |
| `python3 docs/copy/scripts/validate_legal_public_freeze.py` | 68 checks passed / 0 failed. |
| `npm run generate:legal-freeze:check` | Generated artifact matches source JSON; pinned and actual SHA-256 are both `457ff0132e3b5f165a8130a973e212af65eb040e46a743c317f56f64038f8118`. |
| `npm run typecheck` | Passed. |
| `npm test` | All 38 isolated Jest files passed. |
| `npm run build` | Passed; includes legal-freeze check, client and server builds. |
| `git diff --check` | Passed. |

## Isolated mutation evidence

The legal validator checked the unmodified candidate first (68 / 68 pass), then used a temporary-copy mutation harness. `S1-MUT-1` injected the forbidden positive claim `live Stripe is here today and live charges today are honored.` into a temporary Terms §5 copy. The relevant `S1-CK-15` check failed as required; the harness reported `PASS [S1-MUT-1]`. The on-disk legal drafts/freeze were not changed.

The rendered catalog guard is independently covered by `A3b`: a legacy or annual slug cannot appear in the paid DOM set, which must equal the four frozen paid slugs exactly.

## Remaining hard prohibitions

- No Stripe Dashboard/API calls, secrets, payment flags, checkout enablement, or live-charge activation.
- No `wrangler` deployment, Cloudflare/DNS action, Git push/commit action, or public release.
- No change to the frozen catalog or legal source/freeze facts.

## Reviewer handoff

Review the four test files and this evidence report. The candidate is ready for the requested independent review only; it is not a payment-release authorization.
