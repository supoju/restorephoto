# Stage 10-R2 — Narrow independent Re-QA after Pricing/Contact honesty repair

Assignee: `suyy-pm`  
Skills: `student-site-qa-acceptance`  
Workspace: `/home/projects/face-photo-restorer`

## Inputs

- First QA task `t_851b5df4`: archived audit. Its 90-turn log independently verified the full product, frontend 17/17 + 148/148, backend 15/15, browser/HTTP/legal/SEO evidence, but its proposed GO was not accepted because it downgraded two private honesty defects and did not write the required report.
- Frontend repair `t_13161650`: coordinator independently accepted after:
  - 18/18 suites, 162/162 tests;
  - backend 15/15;
  - build/hash, 57/57, 4/4, Copy, marketing scans PASS;
  - browser accessibility and live DOM checks on `/pricing` and `/contact`;
  - zero external resource requests in both pages;
  - no overflow at coordinator desktop browser width.
- Repair evidence: `docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md`.

## Narrow Re-QA scope

Do not repeat broad research and do not edit source or authority documents.

1. Independently inspect the final Pricing and Contact source and focused tests.
2. Re-run:

```bash
cd /home/projects/face-photo-restorer/apps/web
npm run typecheck
npm test -- --runInBand
npm run build
cd /home/projects/face-photo-restorer/apps/worker
npm test -- --runInBand 2>/dev/null || node --test test/*.js
```

3. Start one bounded local preview and stop it after testing. At Desktop 1280×900 and Mobile 390×844 verify:
   - Pricing visible private-preview notice;
   - exactly six paid CTA buttons; all disabled, keyboard non-actionable, same accepted labels;
   - zero `#subscribe-*` anchors;
   - Contact visible disconnected/no-send notice;
   - fieldset and all controls disabled;
   - no `Thanks — we received your message.` or reachable success state;
   - no unexpected external requests or console errors;
   - document `scrollWidth <= clientWidth` on both routes at both viewports.
4. Confirm no regression to legal freeze, marketing scanner or fixed SEO copy by running the already-targeted validators if any relevant test fails; otherwise the accepted coordinator full regression in `t_13161650` plus fresh full Jest/build is sufficient.
5. Reassess exactly the two former P1 private findings as CLOSED or STILL OPEN. Carry forward existing P2 debt without reclassifying it silently.
6. Write `docs/qa/stage-10-private-final-acceptance.md`. It may concisely reference the full first-run audit log and accepted upstream reports, but must include:
   - commands/results;
   - real user-task results;
   - P0/P1/P2 tables;
   - private vs public-release separation;
   - minimal deduplicated Owner decision/evidence list;
   - exact final verdict.
7. Final verdict exactly one of:
   - `QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER` if both P1 are CLOSED and no new private P0/P1 appears;
   - `QA_NO_GO_PRIVATE` otherwise.

## Hard public-release blockers to preserve

- S-Lab / CodeFormer → fal hosted commercial authorization chain;
- unresolved Owner brand/domain/legal/contact/age/retention/effective-date inputs;
- paid-live Owner dated signoff + Compliance release freeze + BA1 calibration;
- explicit G3 Release booleans.

The monthly-subscription private implementation is already `PRICING_DONE_ACCEPTED_PRIVATE`; do not reopen it.

## Prohibited

No source/contract/control edits, deploy, DNS, indexing, payment, Stripe, Contact API/email, real fal call/spend, real-user photo, secrets, external posting or public release.
