# Stage 10-R1 — Repair dishonest private-preview CTAs before QA acceptance

Assignee: `suyy-front`  
Skills: `frontend-site-automation`, `test-driven-development`  
Workspace: `/home/projects/face-photo-restorer`

## Why QA did not pass

Stage 10 task `t_851b5df4` exhausted its iteration budget and did not write its report. Its own evidence found two user-facing behaviors that the coordinator classifies as **P1 private**, not P2:

1. six paid-plan CTA links point to non-existent `/pricing#subscribe-*` anchors while payment is disabled;
2. Contact performs no network call but reaches `Thanks — we received your message.` after a timer.

A private preview must not present dead conversion links or false delivery success.

## Required RED→GREEN repair

1. Write focused failing Jest/DOM tests before production edits:
   - Pricing has no `href` containing `#subscribe-` while checkout is disabled;
   - all six paid CTA controls are non-interactive, disabled/`aria-disabled`, and keep the accepted visible CTA labels;
   - a visible private-preview notice says paid checkout is not enabled;
   - Contact has a visible notice that the form is not connected in the private preview and no message will be sent;
   - Contact submit control and form fields cannot produce a submitted/success state;
   - rendered Contact never displays `Thanks — we received your message.` in the disabled private configuration;
   - no timer or fake network-success path is reachable.
   Save RED and GREEN output under `docs/implementation/frontend/evidence/stage-10-r1/`.
2. Make the smallest frontend-only implementation:
   - keep accepted plan names, prices and CTA labels;
   - replace dead paid `<a>` CTAs with semantic disabled buttons (`type="button"`, `disabled`, `aria-disabled="true"`);
   - add one visible notice near plan CTAs: paid checkout is not enabled in this private preview;
   - preserve monthly-subscription `PRICING_DONE_ACCEPTED_PRIVATE`; do not imply paid-live acceptance;
   - Contact must explicitly say the form is not connected in this private preview and no message will be sent;
   - disable the Contact form controls as a group or render a clearly inactive preview; do not simulate success and do not claim receipt;
   - remove the reachable timer-based fake success path;
   - do not wire Stripe, email, Contact API or any external service.
3. Keep accessibility honest: disabled controls must be keyboard non-actionable, carry disabled semantics, and the notice must be visible text (not title-only).
4. Re-run:

```bash
cd /home/projects/face-photo-restorer/apps/web
npm run typecheck
npm test -- --runInBand
npm run build
python3 tests/test_banned_claim_scan.py
cd /home/projects/face-photo-restorer
python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet
python3 docs/copy/scripts/validate_legal_full_block.py
python3 docs/copy/scripts/scan_r3_consistency.py
python3 scripts/05_copy_validator.py
python3 apps/web/banned_claim_scan.py
```

5. Start a bounded local preview and verify actual SSR HTML for `/pricing` and `/contact`:
   - 200 HTML;
   - no `href` matching `#subscribe-`;
   - visible disabled-checkout notice;
   - visible disconnected-contact notice;
   - no false success text in SSR or reachable interaction;
   - no unexpected external requests or console errors.
6. Write only `docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md` plus evidence files.
7. End `[DONE]` only if all checks pass.

## Allowed edits

- `apps/web/src/pages/Pricing.tsx`
- `apps/web/src/pages/Contact.tsx`
- `apps/web/src/styles/app.css` if needed for disabled styling
- focused tests under `apps/web/tests/**`
- `docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md`
- `docs/implementation/frontend/evidence/stage-10-r1/**`

No other source, Copy, Pricing, Compliance, SEO, Gate, backend or control-file edits.

## Prohibited

No deploy, DNS, indexing, payment, Stripe, Contact API/email, real fal call/spend, real-user photo, secrets, external posting or public release.
