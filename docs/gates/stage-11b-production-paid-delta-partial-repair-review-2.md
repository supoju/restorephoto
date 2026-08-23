# Stage 11B production/paid delta — partial repair review 2

Date: 2026-08-23
Worker: `t_85f5991b`, run `#171`
Runtime: iteration budget exhausted
Verdict: `PRODUCTION_PAID_DELTA_NEEDS_REPAIR_CONTINUATION`

## Accepted partial repairs

- RestorePhoto / restorephoto.org freeze substantially applied.
- SEO hold target rewritten toward all-route `noindex,follow`, empty sitemap and no submissions.
- Stale hosted-fal blocker substantially removed.
- CSV now parses as 144 rows, 9 columns each, zero duplicate IDs.
- Analytics moved from `page_path` to coarse page grouping.
- Turnstile mutation added to registry.
- Compliance-Gate dependency added.

## Remaining evidence failures

1. Green validator exits non-zero at `check_seo_noindex_follow_hold` because the required no-GSC/no-Bing/no-IndexNow/no-sitemap-ping invariant is split across whitespace but the validator uses one exact literal.
2. `production-paid-handoff.md` still contains wrong `../docs/...` / `../scripts/...` paths from `apps/web` and `apps/worker`; target is `../../docs/...` / `../../scripts/...`.
3. The newly added Turnstile mutation has not been demonstrated RED because the baseline validator fails first.
4. Stage 07 validator was not rerun after edits.
5. Fresh independent Gate artifact does not yet exist.

## Continuation

Surgical mechanical close only: normalize whitespace-safe validation, correct all handoff paths, run baseline green, enumerate and run every mutation including Turnstile, run strict CSV and Stage 07 validation, then output exact evidence. No feature or contract expansion.
