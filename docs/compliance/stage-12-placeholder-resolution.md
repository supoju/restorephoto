# Stage 12 — Placeholder Resolution Against Runtime & Legal Boundaries

- Stage: `12B-placeholder-resolution`
- Role: 苏盾 (`suyy-devops`, Compliance)
- Date: 2026-08-25
- Parent task: `t_3d0678a2`
- Verdict: `PLACEHOLDER_RESOLUTION_READY` (downstream `t_7069b9b9` 12C redesign may proceed)
- Hard constraint: NO edit to frozen legal copy or code; NO deploy/DNS/index/payment/real-user data.

This document audits every user-visible placeholder that appears on the
RestorePhoto pages, page metadata, JSON-LD, the public legal-content freeze
and the Stitch design-source handoff. Each placeholder is matched against
runtime facts that the project can already evidence today and against the
binding public-render freeze. It then classifies the placeholder as either
`safe-to-resolve-now` (already fact-grounded; downstream 12C may remove the
literal token) or `requires-Owner-decision` (real Owner + counsel input
needed; downstream MUST keep it verbatim).

> Per `compliance-contract.md` §8.0 rule 6, every Owner-pending placeholder in
> the public legal body MUST render as a literal `<code>` element in the
> runtime page; substituting a concrete value for any Owner-pending
> placeholder is a `Compliance_NO_GO` defect. The classification below is the
> down-stream contract for which tokens may be unwrapped without changing
> that rule, and which MUST remain frozen.

---

## 1. Inventory (every user-visible placeholder)

| # | Token | Surface(s) where it currently renders | Source / contract |
|---|---|---|---|
| 1 | `{Brand}` | Header wordmark; Footer microcopy; every `<title>` + `<meta description>`; every page meta `title`; every FAQ `acceptedAnswer.text`; Organization / WebSite / SoftwareApplication / AboutPage / BreadcrumbList schema `name`; `About.tsx` About-page paragraph; `Contact.tsx` H1; `/contact` H1 | `apps/web/src/components/Header.tsx:23`; `apps/web/src/components/Footer.tsx:44`; `apps/web/src/lib/page-meta.ts:22` (literal `{Brand}` export); `docs/copy/site-copy-freeze.md` §2 row 1 |
| 2 | `{final-domain}` | `<link rel="canonical">`; every page-meta `canonical` URL; the `404` canonical; every Organization / WebSite / WebPage / BreadcrumbList schema `url` and `@id`; absolute-URL builder `absoluteUrl()`; `entry-server.tsx:133` `noindex` 404 fallback | `apps/web/src/lib/page-meta.ts:23`; `apps/web/src/entry-server.tsx:133`; `docs/copy/site-copy-freeze.md` §2 row 2 |
| 3 | `{Year}` | Footer microcopy (per `site-copy-freeze.md` §6 + §4.1 Block 13); runtime `Footer` currently hard-codes `year=2026` literal default | `docs/copy/site-copy-freeze.md:353` + `:1352`; `apps/web/src/components/Footer.tsx:31` (`year = 2026` default) |
| 4 | `{privacy-contact-pending-Owner}` | `/contact` page "How to reach us" email row (hard-coded literal `<code>` independent of the freeze) | `apps/web/src/pages/Contact.tsx:191`; `apps/web/src/lib/page-meta.ts:373` (ContactMeta JSON-LD `contactPoint.email`); `docs/copy/site-copy-freeze.md` §2 row 5 |
| 5 | `{Operator-Legal-Name}` | About page body paragraph | `apps/web/src/pages/About.tsx:47`; legal-freeze Privacy §1, Terms §1 |
| 6 | `{Jurisdiction}` | About page body paragraph | `apps/web/src/pages/About.tsx:47`; legal-freeze Privacy §1 |
| 7 | `{Jurisdiction-pending-Owner}` | (freeze-only, no current runtime page renders it) legal-freeze Terms §1 + §14 | `docs/copy/legal-public-content-freeze.json` Terms §1 + §14 |
| 8 | `{max-mb-pending-Owner}` | `UploadTool.tsx` rejected-file CTA label; `cta-labels.ts` `file_rejected` constant; legal-freeze Privacy §2.1 row 1 (table cell) | `apps/web/src/components/UploadTool.tsx:76`; `apps/web/src/lib/cta-labels.ts:28`; `docs/copy/site-copy-freeze.md` §144; legal-freeze Privacy §2.1 |
| 9 | `{max-pixel-pending-Owner}` | (legal-freeze only, no runtime page) Privacy §2.1 row 1 (table cell) | `docs/copy/legal-public-content-freeze.json` Privacy §2.1 |
| 10 | `{min-age-pending-Owner-and-Legal}` | (legal-freeze only) Privacy §13 + Privacy §11 child-safeguards list | `docs/copy/legal-public-content-freeze.json` Privacy §11 + §13 |
| 11 | `{retention-account-pending-OD-06}` | (legal-freeze only) Privacy §6 retention table | legal-freeze Privacy §6 |
| 12 | `{retention-analytics-pending-Owner}` | (legal-freeze only) Privacy §6 + Cookie §3 | legal-freeze Privacy §6 + Cookie §3 |
| 13 | `{retention-audit-pending-OD-07}` | (legal-freeze only) Privacy §6 / §8 | legal-freeze Privacy §6 / §8 |
| 14 | `{retention-deletion-audit-hash-pending-OD-07}` | (legal-freeze only) Privacy §6 / §9 | legal-freeze Privacy §6 / §9 |
| 15 | `{retention-deletion-body-pending-OD-07}` | (legal-freeze only) Privacy §6 / §9 | legal-freeze Privacy §6 / §9 |
| 16 | `{retention-moderation-pending-OD-07}` | (legal-freeze only) Privacy §6 | legal-freeze Privacy §6 |
| 17 | `{retention-payment-pending-OD-07}` | (legal-freeze only) Privacy §6 + §8 | legal-freeze Privacy §6 / §8 |
| 18 | `{retention-upload-pending-OD-06}` | (legal-freeze only) Privacy §2.1 + §6 | legal-freeze Privacy §2.1 / §6 |
| 19 | `{appeal-window-pending-Owner}` | (legal-freeze only) Refund §3 rejected-job row | legal-freeze Refund §3 |
| 20 | `{refund-request-window-pending-04A}` | (legal-freeze only) Refund §10 | legal-freeze Refund §10 |
| 21 | `{refund-window-pending-04A}` | (legal-freeze only) Refund §3 (refund-if-mistakenly-charged sentence) | legal-freeze Refund §3 |
| 22 | `{liability-cap-pending-Owner-and-Legal}` | (legal-freeze only) Terms §12 | legal-freeze Terms §12 |
| 23 | `pending-Owner-Release-Gate` | every legal page's `effective_date_placeholder` (Privacy / Terms / Refund / Cookie) | `docs/copy/legal-public-content-freeze.json` `effective_date_placeholders` |
| 24 | `pending-Owner-Operator-Entity` | (document-control §0 metadata; frozen at draft level only; excluded from public body by §8.0 rule 7) | `docs/compliance/legal/*.md` §0 |
| 25 | `pending-Owner-Data-Residency-Decision` | (legal-freeze only) Privacy §11 data-residency paragraph | legal-freeze Privacy §11 |
| 26 | `pending-Owner` (in legal-freeze §11 transparency-report sentence) | (legal-freeze only) Privacy §11 annual transparency report sentence | legal-freeze Privacy §11 |

Three additional Owner-pending tokens appear in non-public, internal-only
documents (e.g. `legal-text.tsx` renderer comments, the Site Copy Freeze
document-control rows, compliance-contract.md §0 metadata) and are
**not** user-visible. They are out of scope for this resolution and remain
in the internal compliance ledger.

---

## 2. Runtime & freeze facts that already exist (evidence-backed, NOT to be invented)

These are the only facts that are verifiable against committed source code,
the accepted Stage 11B legal freeze, or the 04B monthly-subscription pricing
gate. Anything not in this list is NOT safe to resolve now.

| Fact | Evidence |
|---|---|
| Brand wordmark text on `/` is rendered as the literal `{Brand}` token; no committed code substitutes a brand string | `apps/web/src/components/Header.tsx:23` (`{'{Brand}'}`); `apps/web/src/components/Footer.tsx:44` (`{'{Brand}'}`); `apps/web/src/lib/page-meta.ts:22` (`const BRAND = '{Brand}'`) |
| Production domain `restorephoto.org` is already in the public legal body of the Stage 11B freeze (Privacy §1) as a literal `restorephoto.org` — the *domain* value is committed; the *brand* value is not | `docs/copy/legal-public-content-freeze.json` Privacy §1 text |
| Mailbox support route policy: `support@restorephoto.org` is the canonical support / privacy / legal / billing mailbox family; every mailbox row carries an "operational only after smoke test" disclaimer | `docs/copy/legal-public-content-freeze.json` Privacy §14; Terms §16; Refund §12; `docs/compliance/legal/privacy-draft.md:198,201`; `docs/compliance/legal/terms-draft.md:158-160`; `docs/compliance/legal/refund-draft.md:112-113` |
| Worker runtime: `MAX_UPLOAD_BYTES = 20 * 1024 * 1024` (= 20 MiB), `MAX_PIXELS = 16_777_216`, `MAX_DIMENSION = 8192` | `apps/worker/src/index.js:16-18`; `apps/worker/test/worker.test.js:3` |
| Free preview is **one-time, 1 per IP per lifetime, never refreshes on any weekly / monthly / recurring cadence**; only durable `generation_succeeded` consumes the trial | `docs/copy/site-copy-freeze.md` FAQ A6 + A4; `docs/copy/site-copy-freeze.md:121,131,133`; legal-freeze Terms §5; `docs/compliance/legal/refund-draft.md` §2.1 |
| `/contact` page `How to reach us` bullet shows a literal `<code>{privacy-contact-pending-Owner}</code>` that is independent of the freeze (hard-coded in source) | `apps/web/src/pages/Contact.tsx:191` |
| Payment is **disabled** today: `paymentEnabled = false`, Stripe in Test Mode, `live Stripe API key` NOT activated; the legal text explicitly states "paid path is not live" | `docs/compliance/compliance-contract.md:101` (S-12); `docs/compliance/legal/terms-draft.md` §5 ("Stripe is in Test Mode and is NOT live…"); Refund §1 |
| Auto-delete: the Service does NOT make an invented "auto-delete" claim; the deletion cadence is governed by `{retention-upload-pending-OD-06}` etc. and is `pending-Owner` | `docs/copy/legal-public-content-freeze.json` Privacy §6; compliance-contract.md §3.2 (DF-01..DF-17 retention rows are `pending-OD-06` / `pending-OD-07`) |
| Effective-date placeholders: Privacy / Terms / Refund / Cookie each carry `effective_date_placeholder = "pending-Owner-Release-Gate"` and `compliance-contract.md` §8.0 rule 7 last sentence keeps it visible | `docs/copy/legal-public-content-freeze.json` `effective_date_placeholders`; `docs/compliance/compliance-contract.md` §8.0 rule 7 |
| `restorephoto.org` is the production domain referenced inside the freeze Privacy §1 sentence; the **only** visible-domain placeholder the runtime page-meta layer still emits is `{final-domain}` (used in every canonical URL) | `docs/copy/legal-public-content-freeze.json` Privacy §1; `apps/web/src/lib/page-meta.ts:23,39` |
| Stitch handoff `stitch-pilot-handoff.md` §5 explicitly lists `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{retention-days-pending-Owner}`, `{legal-effective-date}` as "do NOT auto-fill" | `docs/design/stitch-pilot-handoff.md:126-130,256` |

---

## 3. Classification

Two-bucket verdict per placeholder. Downstream 12C (`t_7069b9b9`) MUST
keep every Owner-pending placeholder as a literal `<code>` element per
`compliance-contract.md` §8.0 rule 6; substituting a concrete value for any
Owner-pending token is a `Compliance_NO_GO` defect.

### 3.1 Safe to resolve now (zero / minimal Owner-only)

There is **no** placeholder in scope where runtime + freeze together
uniquely fix a concrete value that a designer or engineer can swap in
without violating `compliance-contract.md` §8.0 rule 6. The two apparent
candidates both have an Owner-or-counsel component that prevents
auto-resolution:

| Token | Why NOT safe-to-resolve-now despite evidence |
|---|---|
| `{max-mb-pending-Owner}` | The runtime is `MAX_UPLOAD_BYTES = 20 * 1024 * 1024` = 20 MiB. The privacy freeze Privacy §2.1 row 1 cell carries the token. The privacy page is a legal surface that requires Owner + lawyer sign-off before any number is published. The CTA copy `{max-mb-pending-Owner} MB` on the Upload tool is *also* user-visible. Both should be replaced together — but ONLY after Owner confirms the user-facing commitment. Defer to §4 Owner-decision list. |
| `{final-domain}` | `restorephoto.org` is the production-domain value and is already used verbatim in the Stage 11B freeze Privacy §1 sentence. However, the canonical URL layer (`page-meta.ts` `absoluteUrl()`) and the `entry-server.tsx` 404 fallback still emit `{final-domain}` literal; swapping it requires the production Domain be wired and DNS verified, AND the §11 SEO indexing hold (`public_indexing = false`) be lifted. Both are Owner gates. Defer. |

All other placeholders are decisions only Owner + counsel can make
(entity name, jurisdiction, minimum age, retention windows, liability cap,
appeal window, refund window, effective date, mailbox smoke-test status,
operator-entity identity, data-residency posture, transparency-report
posture). They MUST remain in the public body verbatim per
`compliance-contract.md` §8.0 rule 6.

### 3.2 Owner-decision list (defer; do NOT auto-fill)

The minimum Owner + counsel decisions that block downstream 12C from
removing any further placeholder. Each row names the *exact* value the
downstream layer will need, the *current* token it replaces, and the
upstream authority required.

| # | Owner decision | Token(s) to resolve | Authority required |
|---|---|---|---|
| 1 | Operator legal name (legal-entity string) | `{Operator-Legal-Name}` (About body, freeze Privacy §1 + Terms §1) | Owner + counsel |
| 2 | Jurisdiction (country/state of incorporation) | `{Jurisdiction}`, `{Jurisdiction-pending-Owner}` (About body, freeze Privacy §1 + Terms §1 + §14) | Owner + counsel |
| 3 | Minimum user age | `{min-age-pending-Owner-and-Legal}` (freeze Privacy §11 + §13) | Owner + counsel (lawyer sign-off) |
| 4 | Brand name (consumer-visible wordmark) | `{Brand}` (Header / Footer / page-meta / JSON-LD / FAQ / Contact H1) | Owner |
| 5 | Final production domain (Owner G3) | `{final-domain}` (canonical URL layer, 404 fallback, JSON-LD `url`/`@id`) | Owner (G3 — DNS + indexing flip) |
| 6 | Footer year policy — `{Year}` vs hard-coded `2026` default | `{Year}` (freeze §6 footer microcopy) | Owner (precedent choice between dynamic and pinned year) |
| 7 | Effective date (legal-page go-live) | `pending-Owner-Release-Gate` (all four legal pages) | Owner + counsel |
| 8 | Mailbox smoke-test status — each of `support@`, `privacy@`, `legal@`, `billing@` per `restorephoto.org` | `{privacy-contact-pending-Owner}` on `/contact`; the four mailbox disclaimers in Privacy §14, Terms §16, Refund §12 | Owner (post-Email-provider wiring per compliance-contract.md §3.1 S-13) |
| 9 | Upload size and pixel caps as user-facing commitment | `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}` (Upload tool CTA, freeze Privacy §2.1) | Owner (defer until lawyer has reviewed) |
| 10 | Retention windows for all DF rows | `{retention-upload-pending-OD-06}`, `{retention-account-pending-OD-06}`, `{retention-analytics-pending-Owner}`, `{retention-audit-pending-OD-07}`, `{retention-deletion-body-pending-OD-07}`, `{retention-deletion-audit-hash-pending-OD-07}`, `{retention-moderation-pending-OD-07}`, `{retention-payment-pending-OD-07}` (freeze Privacy §6 + §8 + §9) | Owner + counsel + 苏账 (tax-floor citation per DF-07) |
| 11 | Refund / dispute windows | `{refund-window-pending-04A}`, `{refund-request-window-pending-04A}`, `{appeal-window-pending-Owner}` (freeze Refund §3 + §10) | Owner + counsel + 苏账 (04A) |
| 12 | Liability cap fallback | `{liability-cap-pending-Owner-and-Legal}` (freeze Terms §12) | Owner + counsel |
| 13 | Data-residency posture (EEA / UK / CH handling) | `pending-Owner-Data-Residency-Decision` (freeze Privacy §11) | Owner + counsel |
| 14 | Annual transparency report commitment | `pending-Owner` (freeze Privacy §11 last sentence) | Owner |
| 15 | Operator-entity identity (post-incorporation) | `pending-Owner-Operator-Entity` (document-control §0 metadata; excluded from public body per §8.0 rule 7 but required for §0 + Kanban handoff) | Owner + counsel |

---

## 4. Downstream guidance for `t_7069b9b9` (FPR 12C Stitch redesign)

Per the body of `t_7069b9b9`, the redesign must read this document and
the Stitch handoff and "Remove every user-visible placeholder that has an
approved value; if Owner-only legal facts remain unresolved, stop BLOCKED
rather than inventing."

Concrete guidance, in priority order:

1. **Brand wordmark (`{Brand}`)** — Keep the literal `{Brand}` token on
   every surface. There is no Owner-frozen brand wordmark in source. The
   placeholder-freeze rule (`compliance-contract.md` §8.0 rule 6) keeps
   it as a `<code>` element. Downstream 12C MUST NOT invent a brand
   string. This is the highest-priority Owner decision (§3.2 row 4).

2. **Production domain (`{final-domain}`)** — Keep the literal token.
   `restorephoto.org` is the production-domain value but the canonical
   URL layer is held by §11 SEO indexing hold (`public_indexing =
   false`) and is NOT a downstream-12C decision. Downstream 12C MUST NOT
   substitute `restorephoto.org` into `page-meta.ts:23`. Defer to
   Owner G3 (§3.2 row 5).

3. **Footer year (`{Year}` placeholder in `site-copy-freeze.md:353`,
   currently rendered as `year=2026` hard-coded literal in
   `Footer.tsx:31`)** — Owner decision on whether to render
   dynamically-current year or pin to a fixed year. Downstream 12C
   should preserve whichever the freeze states; today the freeze uses
   `{Year}` but the runtime literal is `2026`. Pick one and document
   (§3.2 row 6).

4. **Contact page hard-coded email (`{privacy-contact-pending-Owner}`)**
   — Per Stage 11C evidence (`docs/implementation/compliance/stage-11c-legal-freeze-app-pin-sync.md:70`), this literal is
   **independent of the freeze** (the Stage 11B freeze Privacy §14 uses
   `privacy@restorephoto.org` literal with a smoke-test disclaimer).
   The Contact page kept the `{privacy-contact-pending-Owner}` literal
   deliberately because the freeze's per-mailbox "operational only
   after smoke test" disclaimer would not survive a substitute here.
   Downstream 12C MUST preserve the literal token. Resolution requires
   the §3.2 row 8 Owner decision (mailbox smoke-test status).

5. **Upload size / pixel caps (`{max-mb-pending-Owner}`,
   `{max-pixel-pending-Owner}`)** — Runtime is 20 MiB / 16,777,216
   pixels / 8192 max-dimension. The user-facing CTA label
   `Choose a JPG / PNG / WEBP under {max-mb-pending-Owner} MB` is a
   legal-facing claim. Per `claims-and-forbidden-language.md` §5 the
   number must match the runtime + the legal-surface number. The Owner
   decision (§3.2 row 9) must be made jointly with counsel and the
   Privacy-draft Privacy §2.1 cell updated in lockstep. Downstream 12C
   MUST NOT swap the placeholder for the runtime constant without that
   Owner decision being recorded AND the Privacy-draft being
   synchronised — that synchronisation is itself a `pending-OD-XX`
   change and is NOT in scope for 12C.

6. **All other legal-surface placeholders** — Keep them verbatim. The
   freeze is the binding public-render contract; per Stage 11C the
   legal-text renderer (`apps/web/src/lib/legal-text.tsx`) renders
   every `{...}` token as a literal `<code>` element. The §3.2 Owner
   decisions 1, 2, 3, 7, 10, 11, 12, 13, 14, 15 are the gates that
   later unlock removal.

7. **The one factual non-entity placeholder the redesign may safely
   re-state (NOT a placeholder removal)**: the runtime fact "free
   preview is one-time per IP, never refreshes" is already correctly
   captured in the copy-freeze (FAQ A4 + A6; Block 5 / Block 7) and in
   every meta description. The redesign may rewrite the visual
   treatment but MUST NOT add or remove claims about cadence, count, or
   scope (e.g. "1 per week", "weekly free preview",
   "auto-deletes in N days" — all banned per
   `claims-and-forbidden-language.md` §5).

8. **Clean-checkout tests for placeholder absence** — Per
   `t_7069b9b9` body the redesign must add clean-checkout tests. The
   authoritative placeholder set is `LEGAL_FREEZE.owner_placeholders_in_public_body` (19 tokens, listed in §1 rows 1, 2, 5, 6, 7, 8,
   9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22) plus
   `effective_date_placeholders` (Privacy / Terms / Refund / Cookie).
   Any clean-checkout test asserting "no `{...}` in the rendered
   HTML" will currently FAIL for those 19+3 tokens; downstream 12C
   should add **placeholder-specific** clean-checkout assertions
   (one per token, asserting the literal `<code>` token renders and
   that the page is byte-equal to the freeze via
   `validate_legal_full_block.py`), NOT a blanket "no placeholders"
   assertion. The Contact-page hard-coded
   `{privacy-contact-pending-Owner}` literal is independent of the
   freeze and should be its own test case.

---

## 5. Forbidden substitutions (do NOT auto-fill even with evidence)

| Token | Why even a fact-grounded substitution is forbidden today |
|---|---|
| `{Brand}` | Brand is a marketing decision; substituting at design time commits the wordmark before Owner sign-off. Public legal pages reference `{Brand}` against `restorephoto.org` in the same sentence; mismatching the two is a contradiction. |
| `{final-domain}` | The SEO indexing hold (`public_indexing = false`) is in force per `compliance-contract.md` §11. Substituting `restorephoto.org` into canonical URLs would imply indexing posture that is not authorised. |
| `pending-Owner-Release-Gate` (effective-date placeholder) | `compliance-contract.md` §8.0 rule 7 last sentence keeps this visible in the public body. Substituting an "effective date" requires lawyer sign-off and a separate release-gate. |
| `pending-Owner-Operator-Entity` | Internal document-control metadata per §8.0 rule 7; out of scope for public body. |
| All `{retention-*-pending-OD-XX}` | The retention windows are bound to DF-01..DF-17 and require counsel + tax citation for DF-07. Substituting a number without that approval is a public commitment. |
| All `{...-pending-Owner-and-Legal}` suffixes | The `-and-Legal` suffix is the marker that this value requires lawyer review, not just Owner approval. |
| Any `pending-Owner-Data-Residency-Decision` substitution | Per `compliance-contract.md` §11, the standard contractual clauses posture for EEA/UK/CH is a separate Gate. Substituting a residency claim without that Gate is forbidden. |

---

## 6. Verdict

`PLACEHOLDER_RESOLUTION_READY` — this document is the binding classification
that downstream `t_7069b9b9` (12C redesign) must consume.

- **0 placeholders are safe to auto-resolve now.** The two apparent
  candidates (`{max-mb-pending-Owner}` → 20 MiB and `{final-domain}` →
  `restorephoto.org`) both have an Owner-or-counsel gate that downstream
  12C cannot lift on its own.
- **15 Owner-decision rows** are enumerated in §3.2; each names the
  exact Owner / counsel / 苏账 authority required to unlock a future
  placeholder-removal pass.
- **No frozen legal copy or code is modified by this Stage.** This
  document is a *resolution map*, not a code change. Downstream 12C
  is the implementation layer that consumes this map; it is gated on
  Owner sign-off and on the existing
  `compliance-contract.md` §8.0 rule 6 placeholder-rendering rule.
- **No deploy, DNS, indexing, payment activation, or real-user-data
  action is authorised by this task.** `paymentEnabled = false`,
  `public_indexing = false`, Stripe Test Mode only, no production
  fal.ai call authorized. All four flags remain unchanged.

---

## 7. Source-of-truth pointers (read these before doing anything)

1. `docs/copy/legal-public-content-freeze.json` (binding public-render
   contract; SHA-256 pinned at Stage 11B = `0a90edb3…3891`).
2. `docs/copy/site-copy-freeze.md` §2 + §4.1 + §6 (placeholder policy,
   brand-domain matrix, footer microcopy).
3. `docs/compliance/compliance-contract.md` §3.1, §4.5, §8.0 rule 6 + 7,
   §11 (placeholder rendering rule + SEO indexing hold + public-legal
   body scope).
4. `docs/compliance/claims-and-forbidden-language.md` §5 (banned phrases
   including `1 per week`, `weekly free preview`, invented auto-delete).
5. `apps/web/src/lib/page-meta.ts` (every `{Brand}` / `{final-domain}`
   literal).
6. `apps/web/src/lib/legal-freeze.generated.ts` (the committed freeze,
   byte-equal to the JSON).
7. `apps/web/src/lib/legal-text.tsx` (renderer — every `{...}` token
   becomes a `<code>` element).
8. `apps/web/src/pages/Contact.tsx:191` (hard-coded
   `{privacy-contact-pending-Owner}` independent of the freeze).
9. `apps/worker/src/index.js:16-18` (`MAX_UPLOAD_BYTES = 20 MiB`,
   `MAX_PIXELS = 16_777_216`, `MAX_DIMENSION = 8192`).
10. `docs/design/stitch-pilot-handoff.md` §5 (do-NOT-auto-fill list).
11. `docs/implementation/compliance/stage-11c-legal-freeze-app-pin-sync.md`
    (Stage 11B accepted freeze authority + Contact-page literal carve-out).
