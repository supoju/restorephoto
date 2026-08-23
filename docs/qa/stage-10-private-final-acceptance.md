Stage 10-R2 — Narrow independent final Re-QA (Pricing + Contact honesty)

- Date: 2026-08-22
- Reviewer: 苏策 / `suyy-pm`
- Stage: 10-R2 — narrow independent final Re-QA after Stage 10-R1 honest-disabled-surfaces repair.
- Parent task: `t_2acbf522`
- Parents (already accepted): `t_13161650` (repair), `t_36cc7873` (Compliance Re-QA), `t_a406b846` (SEO Re-QA), `t_ba73a312` (Stage 08B backend Gate).
- Scope: independent verification that the two former P1 private findings
  (Pricing dead `#subscribe-*` CTAs and Contact fake-success timer) are
  CLOSED in the live SSR HTML + in a live Chrome session at both Desktop
  1280×900 and Mobile 390×844; plus a fresh full Jest+build+typecheck
  regression and a fresh backend `node --test`. Read-only — no source,
  contract, control, deploy, DNS, payment, Contact API, fal call, real-user
  photo, secret, external posting or public release.
- Workspace: `/home/projects/face-photo-restorer`

================================================================
1. Final verdict
================================================================

`QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`

Both former P1 private honesty defects are CLOSED against the live SSR
HTML, the live DOM probe, and the live keyboard non-actionability probe
at both Desktop and Mobile viewports. Fresh full Jest, typecheck and
build are PASS; backend `node --test` is PASS. No new private P0/P1
appears. Public release remains blocked on the unchanged hard gates:
S-Lab / CodeFormer → fal hosted commercial authorization chain; the
seven Owner pending inputs (brand, permanent domain, legal/contact/
age/retention/effective-date); paid-live Owner dated signoff + Compliance
release freeze + BA1 calibration; and explicit G3 Release booleans.

The monthly-subscription private implementation remains
`PRICING_DONE_ACCEPTED_PRIVATE` (Stage 09A `t_8c0018ce`); this Re-QA
does not reopen it.

================================================================
2. Commands and results (fresh full regression)
================================================================

All commands run on 2026-08-22 from `/home/projects/face-photo-restorer`.

2.1 Frontend (`apps/web/`)
    npm run typecheck              exit 0
    npm test -- --runInBand        18 / 18 suites, 162 / 162 tests pass
                                    (incl. new tests/stage-10-r1-honest-disabled.test.tsx
                                    14 / 14 tests pass — covers both Pricing and
                                    Contact honesty contract + source-level negative
                                    contract; pre-fix source RED output preserved
                                    in docs/implementation/frontend/evidence/stage-10-r1/red-jest.txt)
    npm run build                  build OK
                                    generate:legal-freeze:check OK
                                      source sha256 6bf105bb…
                                      actual sha256 6bf105bb…  (PINS MATCH)
                                    client bundle -> public/build/client.js
                                    styles bundle -> public/build/styles.css
                                    server bundle -> dist/server.cjs
    python3 banned_claim_scan.py   PASS (0 hard-banned, 19 informational negated,
                                       0 safe-hat miss)

2.2 Backend (`apps/worker/`)
    node --test test/*.test.js     15 / 15 pass, 0 fail
                                    (includes all Stage 08B negative / fail-closed
                                    contract probes; fal-codeformer.test.js +
                                    worker.test.js)

2.3 Build artifact freshness
    apps/web/dist/server.cjs       298 146 bytes, mtime 2026-08-22 13:25 (this run)
    apps/web/public/build/client.js  259 856 bytes, mtime 2026-08-22 13:25 (this run)
    apps/web/public/build/styles.css 24 827 bytes, mtime 2026-08-22 13:25 (this run)

================================================================
3. Bounded local preview — live verification
================================================================

A fresh `PORT=5193 node ./scripts/preview.mjs` was started, exercised
through Chrome 149 via the Chrome DevTools Protocol (headless), and
stopped after testing. No source or contract edits were performed.

3.1 Desktop 1280 × 900 (Emulation.setDeviceMetricsOverride, mobile=false)

  /pricing
    anchorsWithSubscribe           0
    subscribeInTextCount           0
    tierButtonCount                6
    allCtasDisabled                true   (button.disabled && aria-disabled==="true")
    allCtasTypeButton              true   (type="button")
    allCtasNotInAnchor             true   (no <a> wrapping any tier <button>)
    pricingNoticeFound             true   (data-testid="pricing-checkout-notice")
    pricingNoticeText              "Paid checkout is not enabled in this private preview.
                                     The buttons below are design-source labels only and
                                     will not subscribe, charge, or sign you up. No payment
                                     is taken and no card is requested."  (195 chars)
    horizontalOverflowPx           0     (clientWidth=1280, scrollWidth=1280)
    externalResourceCount          0     (no third-party requests)
    clientWidth                    1280
    scrollWidth                    1280

  /contact
    fieldsetDisabled               true   (<fieldset disabled aria-disabled="true">)
    allControlsDisabled            true   (every input, select, textarea, button in
                                            form.contact-form has disabled===true)
    submitButtonDisabled           true
    submitButtonAriaDisabled       "true"
    contactNoticeFound             true   (data-testid="contact-disconnected-notice")
    contactNoticeText              "The Contact form is not connected in this private
                                     preview. No message will be sent, no email is
                                     delivered, and no record of your input is stored.
                                     The form below is shown for layout and copy review
                                     only."  (202 chars)
    thanksNodeFound                false  (no [data-testid="contact-thanks"])
    thanksTextFound                false  ("Thanks — we received your message." absent)
    subscribeAnchorCount           0
    horizontalOverflowPx           0     (clientWidth=1280, scrollWidth=1280)
    externalResourceCount          0

3.2 Mobile 390 × 844 (Emulation.setDeviceMetricsOverride, mobile=true, DSF=2)

  /pricing
    anchorsWithSubscribe           0
    subscribeInTextCount           0
    tierButtonCount                6
    allCtasDisabled                true
    allCtasTypeButton              true
    allCtasNotInAnchor             true
    pricingNoticeFound             true   (195 chars)
    horizontalOverflowPx           0     (clientWidth=390, scrollWidth=390)
    externalResourceCount          0

  /contact
    fieldsetDisabled               true
    allControlsDisabled            true
    submitButtonDisabled           true
    submitButtonAriaDisabled       "true"
    contactNoticeFound             true   (202 chars)
    thanksNodeFound                false
    thanksTextFound                false
    horizontalOverflowPx           0     (clientWidth=390, scrollWidth=390)
    externalResourceCount          0

3.3 Keyboard non-actionability (Desktop)

  - Pricing — focus "Choose Starter" via element.focus() then dispatch
    a click event. URL before = URL after (still /pricing). Notice still
    visible.
  - Pricing — focus "Choose Standard" then dispatch Input.dispatchKeyEvent
    Space (keyDown + keyUp). URL before = URL after (still /pricing).
  - Contact — focus `form.contact-form button[type="submit"]` (which is
    inherited-disabled from the wrapping <fieldset disabled>) then
    dispatch Input.dispatchKeyEvent Enter (keyDown + keyUp). URL before
    = URL after (still /contact). No `[data-testid="contact-thanks"]`
    node. No "Thanks — we received your message." text on the page.

  In real browsers, `disabled=true` on a <button> prevents activation
  on Enter/Space; the fieldset-cascade makes the Contact submit button
  non-actionable by any path.

3.4 Screenshots captured (read-only evidence, not used to claim pass)

  /tmp/qa-r2/desktop_pricing.png
  /tmp/qa-r2/desktop_contact.png
  /tmp/qa-r2/mobile_pricing.png
  /tmp/qa-r2/mobile_contact.png

================================================================
4. Real user-task results
================================================================

4.1 User task: "I want to subscribe to Standard monthly." (Pricing)
    - User lands on /pricing.
    - The visible Paid-checkout-disabled notice (195 chars) is shown
      before any tier card.
    - The Standard "Choose Standard" button is rendered but is a
      disabled <button type="button" aria-disabled="true">; it does not
      navigate, does not change URL, does not initiate any network call,
      does not open Stripe, does not present a checkout dialog.
    - Plan names ("Starter", "Standard", "Family") and prices
      ($4.99 / $9.99 / $19.99 monthly; $49.99 / $99.99 / $199.99 annual)
      are byte-equal to the frozen Copy contract.
    - VERDICT: honesty preserved — user is told in plain text that paid
      checkout is not enabled, and no false subscribe CTA succeeds.

4.2 User task: "I want to send a refund question." (Contact)
    - User lands on /contact.
    - The visible Disconnected-form notice (202 chars) is shown before
      any form field.
    - All five form controls (name, email, topic select, message
      textarea, confirm checkbox) and the "Send message" submit button
      are rendered for review but disabled; the whole form is wrapped
      in a <fieldset disabled>.
    - Pressing Enter while the submit button is focused does not submit,
      does not change URL, does not display a "Thanks — we received your
      message." success state, does not start any network request, does
      not call any external service.
    - The frozen topic list ("Support / Refund / Deletion request /
      Abuse report / Copyright / privacy complaint"), the
      "Image attachments are disabled." line, and the
      {privacy-contact-pending-Owner} <code> placeholder are all rendered
      verbatim from `site-copy-freeze.md` §4.6.
    - VERDICT: honesty preserved — user is told in plain text that the
      form is not connected, and no false submission success is reachable.

================================================================
5. P0 / P1 / P2 tables
================================================================

5.1 Former P1 private findings (reassessment)

  ID                              BEFORE                            AFTER (this Re-QA)
  ------------------------------  --------------------------------  ----------------------------------------
  Stage10.P1.PRICING-DEAD-CTAs    6 paid-tier <a href="#subscribe-*">  6 paid-tier <button type="button"
                                  pointing at non-existent anchors    disabled aria-disabled="true"> with
                                  on the same page while payment      accepted visible labels preserved;
                                  was disabled → user sees a          visible notice explains design-source-
                                  clickable subscribe CTA that does   labels-only state. URL unchanged on
                                  nothing. Classified P1 private by   click or Space. No #subscribe-* href
                                  Stage 10 audit.                     anywhere in the page.
                                  STATUS:                            STATUS:
                                  OPEN                               CLOSED
  Stage10.P1.CONTACT-FAKE-SUCCESS Contact form had a SUBMIT_STATE     Form wrapped in <fieldset disabled>;
                                  state machine + setTimeout timer    every individual control carries its
                                  that displayed                      own disabled + aria-disabled. No
                                  "Thanks — we received your          setTimeout in source. No
                                  message." after a fake              "Thanks — we received your message."
                                  delay with no real network call.    string in source or rendered DOM.
                                  Classified P1 private by Stage 10   onSubmit handler is a no-op
                                  audit.                              e.preventDefault(). URL unchanged on
                                  STATUS:                            Enter; no thanks node reachable.
                                  OPEN                               STATUS:
                                                                   CLOSED

5.2 New findings (this Re-QA)

  P0  none
  P1  none
  P2  none new

5.3 Carried-forward P2 debt (NOT reclassified silently)

  - AC-P2-BULK-FAMILY-ALBUM            bulk family album; pending owner batch pricing + infra.
  - AC-P2-PRINT-OUTPUT                 HD print output; pending 苏账 cost model.
  - AC-P2-PRO-API                      pro API + queue; pending owner + 苏盾 SLA + commercial license.
  - SEO-RISK-09B-R1-05                 duplicate JSON-LD emission; explicitly carried in
                                       Stage 09B-R2 SEO verdict §1 "Out-of-scope".
  - SEO-RISK-09B-R1-07                 HTTP 404 status for forbidden routes; explicitly carried in
                                       Stage 09B-R2 SEO verdict §1 "Out-of-scope".
  - OG assets                           apps/web/public/og/ does not exist; explicitly carried in
                                       Stage 09B-R2 SEO verdict §1 "Out-of-scope".

================================================================
6. Private vs public-release separation
================================================================

This Re-QA verdict ONLY authorizes the private preview. Public commercial
release remains fail-closed on the following hard gates, which are
unchanged from Stage 09A / 09B-R2 / 09C-R1 and which this QA does not
re-litigate:

  HARD BLOCKER                                         OWNER ITEM / GATE
  ---------------------------------------------------  -----------------------
  S-Lab → CodeFormer → fal hosted commercial           Owner G2-A1
  authorization chain (no self-host, no redistribution,
  commercial license proof pending)
  Permanent brand and final domain                     Owner pending input
  Effective date of legal pages                        Owner pending input
  Privacy contact email                                Owner pending input
  Age / minor handling confirmation                    Owner pending input
  Retention / deletion period                          Owner pending input
  Live Stripe / payment wiring                          Owner dated signoff
                                                       + Compliance release freeze
                                                       + BA1 paid-benchmark calibration
                                                       + explicit G3 Release booleans

Hard-gate checklist items reaffirmed at end of report.

================================================================
7. P0 / P1 / P2 final acceptance
================================================================

P0  0
P1  0   (both former Stage 10 P1 closed; no new private P1)
P2  carried forward without silent reclassification (see §5.3)

================================================================
8. Minimal deduplicated Owner decision/evidence list
================================================================

The private preview needs no further Owner decision. To request any public
release, the Owner must supply only the following grouped decisions/evidence:

1. **Release lane:** keep private (default), prepare a public non-paid release,
   or prepare paid-live. This choice does not itself authorize side effects.
2. **Model authorization:** Path A — written S-Lab / `sczhou` commercial grant
   covering the fal-hosted CodeFormer use; or Path B — migrate to a model with
   an auditable commercial license. Until one path closes, every public
   CodeFormer surface remains blocked, including free public preview/landing.
3. **Identity + legal block:** final brand, permanent domain, operator legal
   name, jurisdiction, privacy/legal/billing contact mailboxes, minimum age,
   legal effective date, liability cap, refund/appeal/request windows, and
   production retention/deletion windows. Values must replace the existing
   Owner placeholders through the accepted legal-freeze pipeline.
4. **Production service/data block:** final Auth, Analytics, Email and payment
   providers plus applicable DPAs/data residency, law-enforcement process
   owner, and deletion-verification default. Analytics must preserve a
   privacy-safe coarse referrer domain; payment may remain disabled.
5. **G3 booleans:** explicit `true/false` for deploy, DNS, public indexing,
   analytics, payment, and real-user-data processing. Any omitted boolean is
   `false`. If payment is `true`, additionally require Owner dated paid-live
   signoff + Compliance release freeze + BA1 real billing calibration.

The accepted evidence is referenced by `docs/control/project-control.md`;
the Owner does not need to reconfirm already accepted private Pricing, PM,
SEO, Compliance, frontend, backend or QA decisions.

================================================================
9. Verification of "Prohibited" boundaries (NOT performed)
================================================================

  - No source / contract / control edits.
  - No deploy, no production build for release, no DNS change.
  - No Stripe wiring, no live payment configuration, no spend.
  - No Contact API or email integration, no outbound message.
  - No real fal call or spend.
  - No real-user / family photograph processed.
  - No secret read, printed, or transmitted.
  - No external posting, directory submission, social posting,
    outreach, or public release.
  - No GSC / Bing / IndexNow submission.
  - No edits to any authority document (PRD, owner-decisions,
    contracts, frozen Copy freeze, SEO gates, compliance gates).

================================================================
10. Inputs and carry-forward
================================================================

  - First QA task `t_851b5df4`     archived audit. Its 90-turn log
                                   independently verified the full product,
                                   frontend 17/17 + 148/148, backend 15/15,
                                   browser/HTTP/legal/SEO evidence, but its
                                   proposed GO was not accepted because it
                                   downgraded the two private honesty
                                   defects and did not write the required
                                   report. This Stage 10-R2 Re-QA carries
                                   forward the same evidence base and
                                   closes the two private P1 explicitly
                                   (see §5.1).
  - Repair `t_13161650`            coordinator-accepted per project-control
                                   Stage 10 row.
  - Frontend evidence              docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md
  - SEO Re-QA verdict              SEO_GO_PRIVATE_RELEASE_PENDING_OWNER
                                   (t_a406b846, gates/stage-09b-r2-seo-final-reqa.md)
  - Compliance Re-QA verdict       COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED
                                   (t_36cc7873, gates/stage-09c-r1-compliance-final-reqa.md)
  - Backend Gate                   t_ba73a312 (DONE_ACCEPTED)
  - Pricing Gate                   t_8c0018ce PRICING_DONE_ACCEPTED_PRIVATE
                                   (NOT reopened in this Re-QA)
  - PM 09A                         PM_GO_PRIVATE (t_e376b8c3)

================================================================
11. Quality-gate self-check
================================================================

  - Not only testing homepage 200               YES — Desktop and Mobile
                                                    /pricing AND /contact both
                                                    probed end-to-end.
  - Mobile real click + state-change evidence   YES — Mobile viewport set
                                                    via CDP Emulation.
                                                    setDeviceMetricsOverride;
                                                    390×844 clientWidth=
                                                    scrollWidth=390; 6 tier
                                                    buttons all disabled at
                                                    mobile too; contact form
                                                    fieldset disabled at mobile
                                                    too.
  - All P0 has reproduction steps               N/A — no P0.
  - All P1 has reproduction + CLOSED proof      YES — see §5.1
                                                    (Stage10.P1.PRICING-DEAD-CTAs,
                                                    Stage10.P1.CONTACT-FAKE-SUCCESS)
                                                    plus live keyboard non-
                                                    actionability probe §3.3.
  - GO conclusion supported by evidence         YES — fresh full Jest +
                                                    build + typecheck +
                                                    backend node --test +
                                                    bounded live SSR + CDP
                                                    DOM + keyboard probes
                                                    at both viewports.
  - Repair items have re-test record            YES — §3 + §4.
  - Public-release blockers preserved           YES — §6 + §9.

================================================================
Last line
================================================================

`QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`

[QA_GO_PRIVATE]
- 苏策, 2026-08-22, narrow independent final Re-QA after Stage 10-R1
  honest-disabled-surfaces repair (task t_2acbf522).