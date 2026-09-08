# Stage 12F-C2 — Zero-exemption consumer legal copy repair

Assignee: `suyy-ui`
Workspace: `/home/projects/face-photo-restorer`
Skill: `site-copywriting-student`
Parent: accepted Stage 12F-G1.

This is a narrow correction to the current uncommitted C candidate. Do not restart a broad rewrite.

## Non-negotiable rule

There are **no validator-pinned exceptions in public copy**. A legacy validator failure is acceptable and must be handed to frontend for TDD repair. It is forbidden to retain a banned token merely to make an obsolete test green.

## Allowed files

- `docs/compliance/legal/privacy-draft.md`
- `docs/compliance/legal/terms-draft.md`
- `docs/compliance/legal/refund-draft.md`
- generated `docs/copy/legal-public-content-freeze.json`
- `docs/copy/stage-12f-consumer-legal-copy-repair.md`

No React/TS/tests/generator edits.

## Exact cleanup

From every block that becomes public (title/date/sections/table cells/lists/footer), remove or rewrite all occurrences and variants of:
- `sczhou`, `S-Lab`, `CodeFormer` upstream-project/license narration;
- `DONE_ACCEPTED_PRIVATE`, `BA1`, Owner/Gate/Stage/status or review-workflow language;
- `generation_succeeded`, `job_id`, `blocked_at_output`, raw job-state/table identifiers, `S-06`, `S-16`, `DF-*`;
- repository filenames/paths and `.md`/`.csv` references;
- `[DRAFT...]`, `Refund draft`, `Terms draft`, `Privacy draft`, lawyer-review reminders;
- `Test Mode`, deployment/readiness narration, `token: 2026-08-25`;
- any internal cross-reference that points to project documents rather than another section of the same published policy.

Do not add an exemption/allowlist to the scan.

Required plain-language replacements:
- `generation_succeeded` → “a restored result is successfully created and saved”;
- `blocked_at_output` and other failure-state names → “a request that fails, times out, is cancelled, or is blocked for safety”;
- `zero-debit` → “does not use a credit and is not charged”;
- internal trial cadence tokens → “The free preview can be used once per network address and does not reset. A failed or blocked request does not use it.”;
- payment workflow diary → stable conditional policy: “If paid features are offered, the price and billing terms are shown before purchase.”
- public date → exactly natural `Effective August 25, 2026`; machine-form `2026-08-25` may exist only in excluded section-0 metadata, never as “token:” in visible prose.

Preserve factual consumer protections, deletion/contact paths, retention periods and provider disclosures that are useful to visitors. `fal.ai`, OpenAI, Cloudflare and Stripe may be named when needed for privacy/payment transparency, but do not narrate internal model repositories or license ledgers.

## Required checks

1. Regenerate `docs/copy/legal-public-content-freeze.json` with the existing builder.
2. Run a strict no-exemption scan over title/date/all public sections/blocks/tables/lists/footer. Any banned hit is FAIL.
3. Run legacy validators only to inventory obsolete assertions. Do not reinsert tokens to pass them.
4. Handoff must list each legacy assertion now expected to fail and the plain-language semantics that replaced it.

Finish `[DONE] ZERO_EXEMPTION_COPY_CANDIDATE` only with zero public hits. Otherwise `[BLOCKED]`.