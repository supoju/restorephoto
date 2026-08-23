# Stage 08A-R1 — Focused frontend continuation

## Identity
- Assignee: `suyy-front`
- Skills: `frontend-site-automation`, `test-driven-development`
- Supersedes active execution of blocked audit task: `t_ffcfe840`
- Accepted parent: Stage 07 Gate `t_d096a634`
- Write boundary: `apps/web/` and `docs/implementation/frontend/` only

## Start from current filesystem
Do not restart scaffolding or replace the accepted tests/toolchain. Continue from the current partial implementation.

Observed coordinator baseline on 2026-08-22:
- `npm test -- --runInBand`: 52/55 passed; only 3 `UploadTool` tests failed.
- Core libraries and `BeforeAfterSlider` are GREEN.
- Full pages, final responsive CSS, build, and browser evidence are not complete.

## Required remaining work
1. Finish `UploadTool` without weakening or deleting acceptance tests:
   - idle primary CTA must be a real button named `Try your one-time free preview`;
   - supported-format wording must have a single unambiguous user-visible match per validation error;
   - retain the safe-hat and one-time-never-refreshes language.
2. Implement the complete accepted route set: `/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`, `/about`, plus `/faq` noindex stub.
3. Implement shared layout/header/footer, metadata, canonical and required JSON-LD from frozen copy.
4. Preserve the accepted near-black responsive design, desktop 56:44 Hero, mobile vertical Hero, deterministic Hero assets, and real accessible slider.
5. Use same-origin backend boundaries only. Never expose `FAL_KEY`, call fal directly, fake provider availability, activate payment, deploy, or use real-user data.
6. Run and record non-zero evidence:
   - `npm run typecheck`
   - `npm test -- --runInBand`
   - `npm run build`
7. Start the local preview and execute real Chrome smoke for all required routes at desktop 1280 and mobile 390x844. Capture screenshots plus console/network/overflow findings under `docs/implementation/frontend/`.
8. Run a frozen-copy and banned-claim scan. Do not invent brand/domain/operator values; unresolved placeholders must remain explicit and release-blocking rather than becoming fake facts.
9. Write `docs/implementation/frontend/stage-08a-r1-evidence.md` with exact commands, counts, evidence paths, known limitations, and confirmation that no prohibited action occurred.

## Acceptance
Return `[DONE_CANDIDATE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]` with exact changed files and actual command outputs. A green unit suite without full route build and real browser evidence is not completion. Do not edit Kanban/control status files.