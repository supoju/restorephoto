# Stage 08A-R2 — Frontend final copy/evidence closeout

## Identity
- Assignee: `suyy-front`
- Skills: `frontend-site-automation`, `test-driven-development`
- Accepted authority parent: Stage 07 Gate `t_d096a634`
- Prior partial audit tasks: `t_ffcfe840`, `t_ad3abebb`
- Write boundary: `apps/web/` and `docs/implementation/frontend/` only

## Frozen baseline — preserve
Coordinator independently verified after the last run:
- `npm run typecheck`: exit 0
- `npm test -- --runInBand`: 55/55 PASS
- `npm run build`: exit 0; client and server bundles produced
- `docs/implementation/frontend/evidence/smoke_summary.json`: 16 route×viewport results across 8 routes at 1280x900 and 390x844; every result has one H1, app mounted, no overflow, zero console errors, zero bad network entries
- 16 screenshots already exist under `docs/implementation/frontend/evidence/`

Do not regenerate the site, replace accepted components, change prices, change route structure, or rewrite legal meaning.

## Exact remaining work
1. Remove all raw Markdown backtick characters that currently leak into user-visible Privacy, Terms, Refund, About or related route prose around placeholders and `/contact`.
2. Preserve every unresolved placeholder literally, including `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{legal-effective-date}`, and `/contact`. Do not invent values.
3. If visual code distinction is required, implement one shared safe renderer/helper that emits React `<code>` elements for placeholders/paths without changing the underlying frozen words. Do not use unsafe HTML injection.
4. Add or extend a focused test proving rendered legal/about pages contain zero raw backtick characters while required placeholders remain present.
5. Run a current-authority banned-claim scan over source and public assets. Exclude test definitions/comments from hit counts where the banned string is necessarily present as a guard fixture; user-visible/runtime content must have zero prohibited claims.
6. Rerun:
   - `npm run typecheck`
   - `npm test -- --runInBand`
   - `npm run build`
   - the existing real Chrome smoke against all 8 routes at desktop 1280 and mobile 390x844
7. Confirm all 16 smoke cases remain mounted, one-H1, no overflow, zero console errors and zero bad-network entries. Refresh screenshots only where legal-page rendering changed.
8. Write `docs/implementation/frontend/stage-08a-r2-evidence.md` with exact commands/counts, the raw-backtick scan result, required-placeholder preservation, banned-claim result, smoke evidence paths, known limitations and explicit confirmation of no deploy/DNS/index submission/payment/fal call/secret/real-user/public action.

## Acceptance
Return `[DONE_CANDIDATE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`. Do not self-promote any Gate or create continuation tasks. Do not edit Kanban/control files.