# Stage 08A-R3 — Jest/Babel root-cause fix and final evidence

## Identity
- Assignee: `suyy-front`
- Skills: `systematic-debugging`, `test-driven-development`, `frontend-site-automation`
- Accepted authority parent: Stage 07 Gate `t_d096a634`
- Prior partial tasks are audit-only: `t_ffcfe840`, `t_ad3abebb`, `t_0f08b058`
- Write boundary: `apps/web/` and `docs/implementation/frontend/` only

## Current verified RED baseline
Coordinator independently ran `npm run typecheck` after the last worker stopped. It fails with 8 errors in `src/pages/Contact.tsx` because `useState(SUBMIT_STATE.IDLE)` and `useState(TOPICS[0])` infer overly narrow literal types. The final evidence file does not exist. The existing smoke summary predates the legal renderer changes.

The legal/about backtick cleanup and `LegalText` implementation are useful partial artifacts; preserve them unless a focused test proves a defect.

## Phase 1 — reproduce and isolate before fixing
1. Run the exact tight loops and record outputs:
   - `npm run typecheck`
   - `npm test -- --runInBand --testPathPattern=legal-text`
   - a Babel transform probe against a minimal temporary TSX snippet containing both `type SubmitState = ...` and `React.useState<SubmitState>('idle')`; inspect emitted JS for leftover type syntax.
2. Read `package.json`, `jest.config.mjs`, `babel.config.mjs`, and the installed package versions. Determine whether the root cause is config discovery, an incompatible Jest/Babel version mix, or both. Do not infer from `loadPartialConfigSync` alone.
3. Keep the RED repro artifacts/command output in the final evidence; temporary probes must stay under `apps/web/` and be removed after diagnosis.

## Root-cause fix requirements
1. Fix the transform at configuration/dependency level, not by deleting legitimate TypeScript annotations throughout production source.
2. Prefer the smallest deterministic change:
   - explicit inline Babel presets in `jest.config.mjs`, or
   - a verified CommonJS Babel config, or
   - compatible pinned Babel/Jest versions only if the first two cannot make the minimal transform probe GREEN.
3. Restore `Contact.tsx` to honest, type-safe state:
   - `type SubmitState = 'idle' | 'submitting' | 'submitted' | 'failed'`;
   - `useState<SubmitState>('idle')`;
   - topic state must accept every value in `TOPICS` without widening unrelated values.
4. Remove debugging instrumentation and temporary test files. Do not keep config debug logs.

## Full acceptance evidence
After the minimal transform probe, focused legal test and typecheck are GREEN:
1. Run `npm run typecheck` — exit 0.
2. Run `npm test -- --runInBand` — all prior 55 tests plus the legal-text suite must run; report actual count, do not hard-code 81 if the suite contains a different count.
3. Run `npm run build` — exit 0.
4. Run source/runtime scans:
   - zero raw backticks in user-visible Privacy/Terms/Refund/About/Contact text;
   - required placeholders preserved literally;
   - banned-claim scan must distinguish prohibited positive claims from mandatory negated safe-hat language. Do not rewrite frozen safe-hat or FAQ text merely to make a naive grep zero.
5. Rerun the existing real Chrome smoke on all 8 routes at 1280x900 and 390x844 after the final build; refresh `evidence/smoke_summary.json` and changed legal/about/contact screenshots.
6. Verify all 16 cases: mounted, one H1, no overflow, zero console errors, zero bad-network entries.
7. Visually inspect at least Privacy, Terms, Refund and About at desktop and 390px; placeholders must be readable and raw backticks absent.
8. Write `docs/implementation/frontend/stage-08a-r3-evidence.md` with exact outputs, root cause, changed files, scan results, screenshot paths, known limitations, and explicit confirmation of no deploy/DNS/index submission/payment/fal call/secret/real-user/public action.

## Acceptance
Return `[DONE_CANDIDATE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`. Do not create child/continuation tasks, self-promote a Gate, or edit Kanban/control files.