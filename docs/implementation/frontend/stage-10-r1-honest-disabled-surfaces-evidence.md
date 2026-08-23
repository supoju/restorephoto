Stage 10-R1 — Repair dishonest private-preview CTAs before QA acceptance

Status: DONE
Stage: 10-R1 (frontend repair)
Skills: frontend-site-automation, test-driven-development
Workspace: /home/projects/face-photo-restorer
Assignee: suyy-front
Body task: t_13161650

================================================================
1. Why QA did not pass
================================================================

Stage 10 task t_851b5df4 exhausted its iteration budget and did not
write its report. Its own evidence found two user-facing behaviors
that the coordinator classified as P1 private (not P2):

  1. six paid-plan CTA links pointed to non-existent
     `/pricing#subscribe-*` anchors while payment was disabled
  2. the Contact form performed no network call but reached
     "Thanks — we received your message." after a timer

A private preview must not present dead conversion links or false
delivery success. The fix is to make both surfaces honest: paid
CTAs are non-interactive disabled controls with a visible notice,
and the Contact form is rendered for review but not connected with
no reachable submitted state.

================================================================
2. RED -> GREEN repair (TDD)
================================================================

Failing tests were written BEFORE any production edit, against the
pre-fix source. The full RED output (8 of 14 failing) is at
`docs/implementation/frontend/evidence/stage-10-r1/red-jest.txt`.

The new focused test file is:

  apps/web/tests/stage-10-r1-honest-disabled.test.tsx

It covers three groups:

  Pricing disabled-checkout honesty (7 tests):
    - rendered Pricing contains no #subscribe- hash href
    - six paid tier CTAs are buttons (not <a>) and
      disabled / aria-disabled
    - visible paid-checkout-disabled notice is present on the
      pricing page
    - Free One-Time Trial card still says Built-in and is
      non-interactive
    - plan names and prices are preserved verbatim
    - no honest-disable drift: no <button> inside any <a> on
      /pricing

  Contact disconnected-form honesty (5 tests):
    - visible disconnected-form notice says no message will be sent
    - Contact never renders "Thanks — we received your message."
    - Contact form fields are visible but disabled so submission
      is not reachable
    - Contact form is wrapped in a <fieldset disabled> or all
      controls disabled
    - Contact has no reachable submitted-state code path
    - Contact page text still surfaces topic + deletion context
      for review

  Contact + Pricing source-level honesty (2 tests):
    - Contact source no longer contains a timer-based fake
      success path (no setTimeout, no SUBMIT_STATE.SUBMITTED,
      no "Thanks — we received your message" string)
    - Pricing source has no remaining #subscribe- href strings

================================================================
3. Implementation (smallest frontend-only diff)
================================================================

Allowed edits only:

  apps/web/src/pages/Pricing.tsx
  apps/web/src/pages/Contact.tsx
  apps/web/src/styles/app.css
  apps/web/tests/stage-10-r1-honest-disabled.test.tsx
  docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md
  docs/implementation/frontend/evidence/stage-10-r1/*

3.1 apps/web/src/pages/Pricing.tsx
    - Added one visible notice immediately after the hero:
        data-testid="pricing-checkout-notice"
        role="note"
        "Paid checkout is not enabled in this private preview.
         The buttons below are design-source labels only and will
         not subscribe, charge, or sign you up. No payment is taken
         and no card is requested."
    - Replaced the six dead <a href="/pricing#subscribe-*"> paid
      CTAs with semantic <button type="button" disabled
      aria-disabled="true"> preserving the accepted visible labels
      verbatim:
        Choose Starter (monthly)
        Choose Standard (monthly, primary)
        Choose Family (monthly)
        Save 17% with annual (Starter annual)
        Save 17% with annual (Standard annual)
        Save 17% with annual (Family annual)
    - The Free One-Time Trial card still uses its existing
      <p className="tier-cta tier-cta-disabled" aria-disabled="true">
      Built-in
      text — non-interactive, no behavior change.
    - Plan names and prices are byte-equal to the pre-fix source.

3.2 apps/web/src/pages/Contact.tsx
    - Removed the SUBMIT_STATE state machine, the setTimeout-based
      fake-success path, the "Sending…" CTA cycle, the
      contact-thanks DOM, and the failed/error branch. The
      "Thanks — we received your message." string is no longer in
      source at all.
    - The form is now wrapped in
        <fieldset class="contact-fieldset" disabled
                  aria-disabled="true"
                  data-testid="contact-fieldset">
        <legend>Form disabled in private preview</legend>
      so real browsers (which cascade fieldset[disabled]) disable
      every descendant control as a group. As a belt-and-suspenders
      layer for runtimes that don't honor the fieldset cascade
      (jsdom), every individual <input>, <select>, <textarea>,
      and the <button type="submit"> also carry their own
      `disabled` + `aria-disabled="true"` attributes. The
      onSubmit handler is a no-op e.preventDefault().
    - Added one visible notice immediately after the hero:
        data-testid="contact-disconnected-notice"
        role="note"
        "The Contact form is not connected in this private preview.
         No message will be sent, no email is delivered, and no
         record of your input is stored. The form below is shown
         for layout and copy review only."
    - Frozen copy contract is preserved verbatim: topic list,
      deletion-request copy, "Image attachments are disabled."
      line, the {privacy-contact-pending-Owner} <code>, and the
      "Send a message" heading.

3.3 apps/web/src/styles/app.css
    - Added a small CSS block (disabled-CTA + contact-fieldset)
      immediately after .hero-cta-secondary:hover. Disabled
      hero-cta buttons get muted background, not-allowed cursor,
      no pointer events, and the hover state is suppressed.
    - .contact-fieldset gives the disabled form group a clear
      dashed outline + opacity 0.85.
    - .block-pricing-disabled / .block-contact-disabled pin the
      notice wrappers to the same 1200px page width as other
      blocks.

================================================================
4. Accessibility honesty
================================================================

- Every paid CTA is a real <button type="button"> with
  disabled + aria-disabled="true". It is keyboard non-actionable
  in browsers (Enter / Space do not activate it) and cannot
  receive focus clicks (no pointer-events).
- Every Contact form control carries disabled + aria-disabled="true"
  AND is wrapped in a <fieldset disabled> so real browsers cascade.
- The notices are visible text (<p class="page-stub-marker">),
  not title attributes, so reviewers and screen-readers always see
  the disabled state.

================================================================
5. Verification
================================================================

Every required verification command was run after the production
edit and all passed. Full per-step output is at
`docs/implementation/frontend/evidence/stage-10-r1/green-evidence.txt`.

  apps/web (npm):
    npm run typecheck                        exit 0
    npm test -- --runInBand                  18 / 18 suites, 162 / 162 tests pass
    npm run build                            build OK; legal-freeze hash matches source
    python3 tests/test_banned_claim_scan.py  PASSED 5/5

  project root:
    python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet   PASS 57/57
    python3 docs/copy/scripts/validate_legal_full_block.py              PASS 4/4
    python3 docs/copy/scripts/scan_r3_consistency.py                     PASS
    python3 scripts/05_copy_validator.py                                  PASS overall
    python3 apps/web/banned_claim_scan.py                                PASS (0 hard-banned)

  SSR HTML (bounded local preview on PORT=5195, fresh dist build):

    /pricing (HTTP 200, 15844 bytes)
      - 0 href="#subscribe-" anchors
      - 6 disabled <button type="button"> tier CTAs
      - visible "Paid checkout is not enabled" notice
      - all plan names and prices preserved
      - no external URLs except the {final-domain} canonical placeholder

    /contact (HTTP 200, 8918 bytes)
      - 0 occurrences of "Thanks" / "we received your message"
      - 7 disabled="" attributes (fieldset + 6 controls)
      - 7 aria-disabled="true" attributes
      - <fieldset disabled aria-disabled="true"> wrapping the form
      - <button type="submit" disabled aria-disabled="true">
      - visible "form is not connected" notice
      - no external URLs except the {final-domain} canonical placeholder

The raw SSR responses are preserved at:
  docs/implementation/frontend/evidence/stage-10-r1/pricing-ssr.html
  docs/implementation/frontend/evidence/stage-10-r1/contact-ssr.html

================================================================
6. Prohibited — NOT performed
================================================================

- No deploy / DNS / Cloudflare changes
- No Stripe wiring
- No Contact API / email integration
- No real fal call / spend
- No real-user photo upload
- No secrets printed or transmitted
- No external posting or public release

================================================================
7. Hand-off summary for downstream (QA / 苏策 / 苏盾)
================================================================

  Status:           DONE
  Files touched:    apps/web/src/pages/Pricing.tsx
                    apps/web/src/pages/Contact.tsx
                    apps/web/src/styles/app.css
                    apps/web/tests/stage-10-r1-honest-disabled.test.tsx
                    docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md
                    docs/implementation/frontend/evidence/stage-10-r1/{red-jest.txt,
                    green-jest.txt, pricing-ssr.html, contact-ssr.html, green-evidence.txt}

  Suggested next: 苏策 QA re-runs the bounded SSR + DOM probe
                  against /pricing and /contact using the same
                  checklists; 苏盾 verifies no real Stripe /
                  email wiring was added.

  Last line: [DONE]