# FPR R5-QA-FB — independent no-charge production QA

- Target: `https://restorephoto.org`
- Date: 2026-09-06
- Scope: read-only public-route and unauthenticated API inspection only. No login, upload, Checkout creation, refund creation, contact submission, or credentials.
- Result: **NO-GO for public paid launch**. The site is reachable and fail-closed for unauthenticated payment/OAuth paths, but public legal/payment copy contains launch-blocking contradictions and draft markers.

## Evidence collected

### Public routing, indexing, footer

- `GET /`, `/pricing/`, `/privacy/`, `/terms/`, `/refund/`, `/contact/`, and `/cookies/` returned 200 after the expected trailing-slash normalization.
- Every inspected HTML route had both `<meta name="robots" content="noindex,follow">` and `X-Robots-Tag: noindex,follow`.
- Footer links on home, Cookie, Pricing, and Privacy resolve to Home, Pricing, About, Contact, Privacy, Terms, Refund, and Cookies. Cookie is no longer a 404.
- `GET /robots.txt` and `GET /sitemap.xml` returned 200. The robots policy disallows the legal/payment/API routes and sitemap is intentionally empty while indexing is held.

### Browser/accessibility/visual checks

- Browser DOM inspection on `/privacy/`: exactly one H1; landmarked header/main/footer; legal TOC has an accessible label; no JavaScript console errors/messages after public-page navigation.
- Desktop Privacy screenshot (1440×1000): content and legal tables are readable at the inspected first viewport; no visible clipping in that viewport.
- Mobile screenshots (390×844): Home and Pricing display a horizontal scrollbar in the first viewport. This is a reproducible horizontal-overflow defect. Home also exposes a very large blank header band before the first disclosure/hero.
- DOM target measurement on Privacy at desktop found inline legal-TOC/footer anchors at only 15–16 px high. This does not meet a 24×24px minimum target-size heuristic without relying on surrounding spacing.

### Read-only API probes

- `GET /api/healthz` → 200 `{"ok":true}`.
- `GET /api/readyz` → 200 `{"ok":true}`.
- Unauthenticated `GET /api/auth/google/begin` → 401 `AUTH_REQUIRED`, reason `session_required`; no redirect to Google occurred.
- Unsigned `POST /api/billing/webhook` with `{}` → 400 `WEBHOOK_SIGNATURE_INVALID`.
- Unauthenticated `POST /api/billing/checkout` and `POST /api/billing/refund` → 401 `AUTH_REQUIRED` before payment/refund handling; no Checkout or refund was created.

## P0 — launch blockers

1. **Public paid runtime conflicts with Terms/Privacy/Refund legal disclosures.**
   - Live Pricing shows four purchasable offers and enabled `Continue with ...` Checkout buttons. Production API configuration declares `payment_enabled`, Stripe live mode, and webhook live mode true.
   - Public Terms says charge semantics “will apply once the paid path is live”; Privacy says credit/payment records are “Not collected today (paid path is not live)”; the policies instead describe a future/non-live service.
   - Required action: owner/legal must replace every non-live/future-tense payment statement with a verified live-policy version (or disable payment/CTAs and restore a coherent no-payment posture), then re-freeze all four public legal surfaces.

2. **Public Terms and Refund pages still publish draft/go-live blockers.**
   - `/terms/` visibly contains `[DRAFT — REQUIRES OWNER + LAWYER REVIEW BEFORE GO-LIVE]`.
   - `/refund/` visibly contains `[DRAFT — REQUIRES 04A ACCEPTED + OWNER + LAWYER REVIEW BEFORE GO-LIVE]`.
   - Required action: obtain and record owner/counsel acceptance, remove draft labels only after the approved text has been deployed, and rerun byte-level legal freeze verification.

3. **Operator/legal identity remains materially incomplete for a live paid service.**
   - Public Terms states that the operator legal-entity name is not published; Privacy similarly identifies only “the operator of the Service.”
   - Required action: owner/counsel must confirm the legally required contracting entity, address/jurisdiction, tax/invoice presentation, and complaint contact for every sales geography before accepting paid orders.

## P1 — material defects / follow-up

1. **Mobile horizontal overflow:** 390×844 screenshots of `/` and `/pricing/` show a horizontal scrollbar in the initial viewport. Fix responsive width/overflow, then recheck both portrait and desktop.
2. **Small link targets:** Privacy TOC/footer link boxes measure 15–16px high in desktop DOM. Increase target hit areas to at least 24×24px (prefer 44×44px for touch) without breaking legal layout.
3. **Public legal implementation references internal artifacts** (for example `stage-12b-r3-owner-decision-sync.md`, `compliance-contract.md`, `data-flow-inventory.csv`, and draft filenames) rather than self-contained user-facing wording. This is confusing and can disclose internal implementation/process. Replace with consumer-readable references before public indexing/marketing.
4. **Contract/payment availability needs a production proof:** API readiness and unauthenticated guards passed, but this no-charge QA intentionally did not create a session or Checkout. Owner must supply a controlled, reconciled payment activation evidence pack (catalog/price IDs, tax, webhook, receipt/invoice, cancellation/refund workflow) before public release.

## P2 — polish

1. The mobile Home first viewport has a disproportionately large blank header area before the hero/disclosure; reduce it for faster comprehension.

## Passed controls

- Cookie route is present and footer-linked.
- Legal, contact, pricing, and Cookie routes are accessible and noindexed.
- Health/readiness endpoints are healthy.
- OAuth is session-gated; unsigned webhooks are rejected; unauthenticated checkout/refund requests are rejected before side effects.
- No console errors were observed during the inspected public route navigations.

## Handoff

- **Owner + counsel:** resolve P0 items and provide signed/recorded acceptance plus paid-operation evidence.
- **Frontend:** fix P1 mobile overflow, touch targets, and internal-artifact references; regenerate/deploy legal freeze only after legal approval.
- **Release manager:** keep public paid release blocked. A private/noindex operational hold may continue only if no paid transaction is made available to users.
