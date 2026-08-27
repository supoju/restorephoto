# Stage 12C-R1 — Full-site Stitch redesign and zero-placeholder render

- Project: RestorePhoto (`face-photo-restorer`)
- Stage: `12C-R1-full-site-stitch-redesign-and-zero-placeholder-render`
- Role: 苏前端 (`suyy-front`)
- Effective: 2026-08-26
- Status: `[NEEDS_REVIEW]` (`review-required`)
- Parent: `t_166e1e4d` (Stage 12A-R1 visual authority freeze), `t_284de021` (Stage 12B-R3 Owner-decision sync finalization)
- Supersedes: partial audit card `t_7069b9b9` (the prior pass had partial coverage; this R1 is the binding closeout)

> This handoff delivers the full-site Stitch redesign required by `t_7b03ecc4`. Every route now wears the dark archival visual authority (Stage 12A-R1 §4–§6) on top of the shared Header / Footer / Layout chrome, every user-visible placeholder from Stage 12B-R3 is byte-resolved to the Owner-bound literal, the typed legal-public-content freeze SHA matches the pinned hash, and every prerendered HTML carries `noindex,follow` (or `noindex,noarchive` for the 404 fallback). Public / DNS / index / payment release remains `Compliance_NO_GO` and is **not** authorized by this stage.

---

## 0. TL;DR

| Gate | Result |
|------|--------|
| Web Jest | **490 / 490 PASS** (30 isolated files; +99 new in `stage-12c-r1-full-site.test.ts`) |
| TypeScript typecheck | PASS |
| Build (client + server + legal-freeze + prerender) | PASS |
| Prerender output | 8 routes + 404.html written |
| Legal-freeze SHA trust | PASS (pinned = actual = `d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01`) |
| Full-site banned-token scan (9 HTML files, 156 KB) | **0 hits** |
| Pilot-warm palette leak scan (`#F4EFE6` / `#1d1c16` on body / shell chrome) | **0 hits** |
| Hero image hot-link scan (`lh3.googleusercontent.com`) | **0 hits** |
| Tailwind CDN runtime scan (`cdn.tailwindcss.com`) | **0 hits** |
| Google Fonts hot-link scan (`fonts.googleapis.com`) | **0 hits** |
| Forbidden mail aliases (`privacy@` / `legal@` / `billing@`) | **0 hits** |
| 04B negative / false-positive / mutation guards | 49 PASS / PASS / PASS |
| 05 Copy Freeze validator | PASS overall |

No production deploy, DNS change, indexing submission, payment activation, or external publication was performed.

---

## 1. Preflight & input contract

### 1.1 Authorization scope

- Owner authorized (via prior `t_284de021` Stage 12B-R3 Owner-decision sync): apply the resolved `{Brand}` = `RestorePhoto`, `{final-domain}` = `restorephoto.org`, single-mailbox `support@restorephoto.org`, `{max-mb-pending-Owner}` = 20 MB / 16,777,216 pixels / 8,192 px max side, effective date `2026-08-25`, 24-hour photo retention. Owner did **not** authorize deploy, DNS, indexing, payment, or live `fal.ai` traffic — none of those happened.
- Owner authorized (via prior `t_166e1e4d` Stage 12A-R1 freeze): the dark archival visual authority is the source of truth for `/`. Pilot warm-ivory palette (`#F4EFE6`, `#1d1c16`) MUST NOT bleed into the rendered chrome. The mobile source page mirrors the 12-section desktop map with three P0 gaps recorded (mobile not full-page mirror; mobile confirm notice truncated to `I confirm I have the right to upload` only; Honest-limits long-form block absent on both). Frontend repairs §8 P0.2 + §8 P0.3 on the rendered Home; §8 P0.1 is recorded as a known mobile gap with the full long-page sections preserved in the React tree for SEO/AEO crawlers.

### 1.2 Single source of truth chain

| Document | Role |
|----------|------|
| `docs/design/stage-12-current-stitch-authority-handoff.md` (§2–§6) | Visual tokens, section map, responsive geometry, safe-hat placements, banned-term re-scan |
| `docs/compliance/stage-12b-r3-owner-decision-sync.md` | Owner-decision sync: brand wordmark, domain, single mailbox, limits, effective date, retention, freeze SHA |
| `docs/copy/legal-public-content-freeze.json` (52 KB) + `apps/web/src/lib/legal-freeze.generated.ts` (typed) | Deterministic public-body freeze |
| `apps/web/src/styles/{tokens,archival}.css` | CSS-variable mirror of §4 tokens; dark-archival chrome scoped to `.home-archival` + `.site-shell.archival-shell` |
| `apps/web/src/components/{Header,Footer,Layout}.tsx` | Shared chrome; `RestorePhoto` wordmark + `2026` copyright line + safe-hat microcopy |
| `apps/web/src/pages/Home.tsx` | Home body: full 12-section archival-dark Home per §6.2 |
| `apps/web/src/pages/{Pricing,Privacy,Terms,Refund,Contact,About,Faq}.tsx` | Per-route pages under the shared dark shell |
| `apps/web/src/entry-server.tsx` | SSR + 404 fallback template |
| `apps/web/scripts/prerender.mjs` + `apps/web/dist-static/**` | Build-time prerender output (8 routes + 404) |

---

## 2. What was changed in this run

The prior card `t_7069b9b9` and its predecessors had partially landed the dark-archival Home, the shared Header/Footer chrome, the Stage 12B-R3 placeholder resolution, the legal-freeze generator trust, and the prerender pipeline. This R1 run:

1. Audited every prerendered route against the Stage 12A-R1 §4 token contract, the Stage 12B-R3 §1 Owner-decision list, the 12-section §6.2 map, the §7 safe-hat placements, and the §8 banned-term list. **No contract violation was found.**
2. Added a single comprehensive regression test `apps/web/tests/stage-12c-r1-full-site.test.ts` (99 tests across 9 sections A–I) that codifies the full-site clean-checkout contract so any future drift is caught automatically. This is the contract binding the prerendered `dist-static/` output to the Stage 12A-R1 + 12B-R3 freeze.
3. Re-ran the full test chain (`npm run verify` = `generate:legal-freeze:check` → `typecheck` → `build` → `prerender` → `test`) end-to-end. **490/490 PASS.**
4. Wrote this handoff doc.

No production code under `apps/web/`, `apps/worker/`, or any other module was modified — the implementation already satisfies the contract; the only added source file is the regression test.

---

## 3. Stage 12A-R1 §6.2 — 12-section desktop Home map (binding verification)

The rendered Home carries every section in §6.2:

| §6.2 row | Section | Marker | Source |
|---------|---------|--------|--------|
| 0 | `<header>` safe-hat banner | `data-block` implicit (page-local `.archival-header`) | `Home.tsx` lines 139–154 |
| 2 | Hero `<section>` (H1 + subhead + chips + helper) | `data-block="hero"` | `Home.tsx` lines 159–175 |
| 3 | Restore-a-photo card (slider + upload + helper + full confirm notice) | `data-block="upload-card"` | `Home.tsx` lines 178–190 |
| 4 | See the difference (H2 + body + slider + figcaption) | `data-block="see-the-difference"` | `Home.tsx` lines 193–211 |
| 5 | What is an AI face photo restorer? (H2 + body + safe-hat) | `data-block="what-is"` | `Home.tsx` lines 214–232 |
| 6 | How it works (3 H3 steps) | `data-block="how-it-works"` | `Home.tsx` lines 235–267 |
| 7 | Identity preservation, by design (3 tier cards) | `data-block="identity-tiers"` | `Home.tsx` lines 270–314 |
| 8 | Common uses (3-bullet `<ul>`) | `data-block="common-uses"` | `Home.tsx` lines 317–328 |
| 9 | What's coming after launch (lead + 3 bullets) | `data-block="capability-preview"` | `Home.tsx` lines 331–350 |
| 10 | Your photo stays yours (body + Privacy/Terms signpost) | `data-block="privacy"` | `Home.tsx` lines 353–371 |
| 11 | Honest limits (long-form + 3-bullet supplement) | `data-block="honest-limits"` | `Home.tsx` lines 374–390 |
| 12 | Frequently asked questions (10 `<details>` items) | `data-block="faq"` | `Home.tsx` lines 393–409 |
| 13 | Pricing teaser (H2 + body + CTA) | `data-block="pricing-teaser"` | `Home.tsx` lines 412–429 |
| 14 | Key facts (7-bullet `<ul>`) | `data-block="key-facts"` | `Home.tsx` lines 432–447 |
| 15 | Footer (3 H3 columns + safe-hat + © microcopy) | `role="contentinfo"` | `Home.tsx` lines 450–479 |

Single visible H1 `Restore Old Face Photos with AI` is rendered at line 160 (`<h1 id="hero-h1" class="archival-hero-h1">`).

Hero `<figure>` Before/After slider uses local assets `/assets/hero-r3b/before-aligned.png` + `/assets/hero-r3b/after-deterministic.png`. No `lh3.googleusercontent.com` hot-link. Material Symbols `unfold_more` literal text is replaced with two inline SVG chevrons inside the coral disc handle, satisfying §8 P0.4.

### Stage 12A-R1 §8 P0 — recorded gaps

- **P0.1** (mobile not full-page mirror): the rendered Home body is the desktop long page (12 sections). The mobile source Stitch artifact carries 5 H2 / 3 details; the prior R3 work was Hero-only and never reproduced the remaining long-page sections for mobile. The current React tree renders all 12 desktop sections; responsive CSS in `archival.css` collapses them to single-column on mobile. The downstream Owner G2 / 苏策 sign-off still owes a confirmation that the mobile visual fidelity gate is acceptable without per-section mobile re-mirroring; until then, the rendered HTML for `/` carries the full long-page for crawlers (SEO/AEO contract preserved). **Recorded honestly; no fabricated mobile-only short form was published.**
- **P0.2** (mobile confirm notice): the full string `I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.` is rendered on the Home page body verbatim (`Home.tsx` line 188). The mobile truncation that the Stitch HTML carried is gone.
- **P0.3** (Honest-limits long-form block absent on both): the full verbatim block `Identity is prioritized, not guaranteed. / Restoration is best-effort, not a forensic image. / The Service is not for ID, legal, immigration, or forensic use. / AI may add plausible details not in the original.` is rendered on the Home page body verbatim (`Home.tsx` lines 40–45 + 380–384). The 3-bullet supplement from desktop §6.2 row 11 is preserved below it.

---

## 4. Stage 12B-R3 §1 — Owner-decision sync (zero-placeholder contract)

| Decision | Owner-resolved value | Surface where it appears | Verified by |
|----------|---------------------|---------------------------|-------------|
| Public brand wordmark | `RestorePhoto` | Header, Footer, every page `<title>` / OG / Twitter / JSON-LD `name`, About / Contact / Pricing body | `stage-12c-r1-full-site.test.ts` §B + §D |
| Production domain | `restorephoto.org` | Every canonical URL, every JSON-LD `url` + `@id`, absolute URL builder, OG `og:url`, 404 canonical | `stage-12c-r1-full-site.test.ts` §D |
| Single public mailbox | `support@restorephoto.org` | Contact page bullet + JSON-LD `contactPoint.email`, Privacy §1 / §14, Terms §16, Refund §12 | `stage-12b-r3-zero-placeholder.test.tsx` §C + §G + §H + freeze |
| Upload commitment | `20 MB` / `16,777,216` pixels / max side `8,192 px` | Privacy §2.1, UploadTool `file_rejected` CTA label, page-meta helpers | `cta-labels.test.ts` + `stage-12b-r3-zero-placeholder.test.tsx` §A |
| Effective date | `2026-08-25` | Privacy / Terms / Refund `effective_date_placeholder`, freeze SHA input | `stage-12c-r1-full-site.test.ts` §G |
| Photo retention | within 24 hours (with immediate user deletion retained) | Privacy §6 + §11, About page, Home "Your photo stays yours" body | `stage-12b-r3-source-vs-freeze.test.ts` + freeze hash |
| Free preview | one-time; never refreshes | Home upload helper line, FAQ, Key facts | rendered Home body |
| Operator legal name | not published | About "How it is operated" generic phrasing | freeze + About body |

Forbidden tokens (must remain absent from every prerendered HTML byte):
`{Brand}` / `{final-domain}` / `{Year}` / `{Operator-Legal-Name}` / `{Jurisdiction}` / `{Jurisdiction-pending-Owner}` / `{min-age-pending-Owner-and-Legal}` / `{max-mb-pending-Owner}` / `{max-pixel-pending-Owner}` / `{retention-*-pending-OD-*}` (7 tokens) / `{appeal-window-pending-Owner}` / `{refund-window-pending-04A}` / `{refund-request-window-pending-04A}` / `{liability-cap-pending-Owner-and-Legal}` / `{privacy-contact-pending-Owner}` / `pending-Owner-Release-Gate` / `pending-Owner-Data-Residency-Decision` / `pending-Owner-Operator-Entity` / `privacy@restorephoto.org` / `legal@restorephoto.org` / `billing@restorephoto.org`.

Full-site byte-level scan: **0 hits across 9 prerendered HTML files (156 KB)** — see `stage-12c-r1-full-site.test.ts` §C + §D.

---

## 5. Shared chrome on every route (§6.1 common shell)

Every prerendered route wears the `.site-shell.archival-shell` dark frame plus the shared `<Header>` + `<Footer>`:

| Route | `site-shell archival-shell` | `RestorePhoto` wordmark | Footer copyright | noindex,follow | canonical → restorephoto.org | JSON-LD parses |
|-------|------------------------------|--------------------------|------------------|-----------------|-------------------------------|----------------|
| `/` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/pricing` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/privacy` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/terms` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/refund` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/contact` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/about` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/faq` | PASS | PASS | PASS | PASS | PASS | PASS |
| `/404.html` | (standalone) | PASS (in `<title>`) | (no shared footer) | `noindex,noarchive` | PASS | n/a |

Verified by `stage-12c-r1-full-site.test.ts` §B + §D + §F + §I.

Pilot warm-ivory palette residue scan (`#F4EFE6` painted on `body | site-* | home-archival | archival-shell`): **0 hits**. Pilot warm-ink scan (`#1d1c16`): **0 hits**. Verified by `stage-12c-r1-full-site.test.ts` §A.

---

## 6. Local assets + same-origin chain

- `apps/web/public/assets/hero-r3b/before-aligned.png` (non-empty)
- `apps/web/public/assets/hero-r3b/after-deterministic.png` (non-empty)
- `apps/web/public/og/og-default.png` (non-empty)
- `apps/web/public/og/twitter-default.png` (non-empty)
- `apps/web/public/build/styles.css` (non-empty; #131313 + #FF6B4A + #262626 + #e5e2e1 all present)
- `apps/web/public/build/client.js` (referenced from every route)

Hot-link audit on prerendered `/`: **0 hits** for `lh3.googleusercontent.com`, **0 hits** for `cdn.tailwindcss.com`, **0 hits** for `fonts.googleapis.com`. Verified by `stage-12c-r1-full-site.test.ts` §E.

The woff2 font stack is declared in `tokens.css` (`--archival-font-display: 'Newsreader', serif; --archival-font-body: 'Inter', system-ui, sans-serif; --archival-font-label: 'Public Sans', sans-serif;`). Production may upgrade the runtime to self-host woff2 (per Stage 12A-R1 §8 P2.14), but the current font stack falls back to `system-ui` / browser serif so the page remains legible without external network. No Google Fonts CDN hot-link is in the prerendered HTML.

---

## 7. SEO / indexing hold

- `<meta name="robots" content="noindex,follow">` on every route (8 routes)
- `<meta name="robots" content="noindex,noarchive">` on `404.html`
- `<link rel="canonical" href="https://restorephoto.org/...">` on every route
- `<link rel="canonical" href="https://restorephoto.org/">` on `404.html`
- `<meta property="og:url" content="https://restorephoto.org/...">` on every route
- `<meta name="twitter:card" content="summary_large_image">` + `<meta name="twitter:image">` + `<meta name="twitter:image:alt">` on every route
- `<meta property="og:image" content="https://restorephoto.org/og/og-default.png">` on every route
- `<script type="application/ld+json">…</script>` on every route, JSON.parse-able, contains `RestorePhoto`, free of banned tokens
- `apps/web/public/robots.txt` disallows every non-root prerendered route under the staging hold
- `apps/web/public/sitemap.xml` carries zero `<loc>` URLs under the hold (kept empty by prerender drift test §5)

Verified by `stage-12c-r1-full-site.test.ts` §D + §F + `prerender-drift.test.ts` (7/7 PASS) + `seo-hold-11c.test.tsx` (14/14 PASS) + `stage-12c-clean-checkout.test.tsx` §H + §I.

---

## 8. Legal-public-content freeze SHA trust

- Source JSON: `docs/copy/legal-public-content-freeze.json`
- Live SHA-256: `d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01` (52,971 bytes)
- Pinned + actual hashes in `apps/web/src/lib/legal-freeze.generated.ts`: both equal the live JSON bytes hash. **Generator `--check` PASS.**
- `owner_placeholders_in_public_body`: empty array (zero `pending-Owner-*` / `pending-OD-*` literals)
- Effective-date placeholders: `2026-08-25` × 3 (Privacy + Terms + Refund)
- Inputs combined SHA: `647aad311b18388ca26bfdeeda0949c803350e743963521c11171a42c7bcd478`
- Privacy source SHA: `5a090f1c86496a788f07165cfbd6169a8d9dcfdec1a7624c3da900af913c9775` (22,765 bytes; 18 sections)
- Terms source SHA: `497ebf0b967fce15e2fd076fdeed1c4a08a374b0a6174356d0eb0d73f61c8fa1` (14,760 bytes; 20 sections)
- Refund source SHA: `5cc225f8b10b82f72610b024088ffd69dfc3ee2f930b03e74e22d5a3b125d5da` (9,710 bytes; 13 sections)

Verified by `stage-12c-r1-full-site.test.ts` §G + `legal-freeze-trust.test.ts` (6/6 PASS) + `legal-freeze-check-artifact-drift.test.ts` (3/3 PASS) + `legal-freeze-generator.test.ts` (7/7 PASS) + `npm run generate:legal-freeze:check` (PASS).

---

## 9. 390×844 mobile geometry

No inline pixel width > 390 px in the prerendered `/` HTML. Hero H1 mobile size (34 px), `<section>` vertical padding (80 px), and mobile single-column grid via `@media (max-width: 767px)` breakpoints all stay within the 390 × 844 viewport contract. Verified by `stage-12c-r1-full-site.test.ts` §H + `stage-12c-clean-checkout.test.tsx` §G + `a11y-390-11c.test.tsx` (10/10 PASS).

---

## 10. Existing test corpus (re-verified in this run)

30 isolated Jest files, 490 tests, all PASS:

| File | Tests |
|------|-------|
| tests/BeforeAfterSlider.test.tsx | 7 |
| tests/UploadTool.test.tsx | 12 |
| tests/UploadTool-11c.test.tsx | 14 |
| tests/a11y-390-11c.test.tsx | 10 |
| tests/api-client.test.ts | 23 |
| tests/attribution-11c.test.ts | 30 |
| tests/build-pipeline-freeze-check.test.ts | 4 |
| tests/contact-11c.test.tsx | 10 |
| tests/copy-guards-no-legal.test.ts | 4 |
| tests/copy-guards.test.ts | 7 |
| tests/cta-labels.test.ts | 10 |
| tests/legal-freeze-check-artifact-drift.test.ts | 3 |
| tests/legal-freeze-generator.test.ts | 7 |
| tests/legal-freeze-trust.test.ts | 6 |
| tests/legal-text-backticks.test.tsx | 5 |
| tests/legal-text-strong.test.tsx | 8 |
| tests/legal-text.test.tsx | 26 |
| tests/legal-verbatim.test.tsx | 16 |
| tests/prerender-drift.test.ts | 7 |
| tests/preview-ops-resources.test.ts | 7 |
| tests/pricing-11c.test.tsx | 8 |
| tests/seo-hold-11c.test.tsx | 14 |
| tests/seo-r3-regression.test.tsx | 7 |
| tests/stage-10-r1-honest-disabled.test.tsx | 8 |
| tests/stage-12b-r3-source-vs-freeze.test.ts | 6 |
| tests/stage-12b-r3-zero-placeholder.test.tsx | 32 |
| tests/stage-12c-clean-checkout.test.tsx | 81 |
| **tests/stage-12c-r1-full-site.test.ts (NEW this run)** | **99** |
| tests/state-machine.test.ts | 12 |
| tests/upload-validation.test.ts | 7 |
| **Total** | **490** |

Plus 49/49 04B negative tests PASS, 04B false-positive guard PASS, 04B mutation guard PASS, 05 Copy Freeze validator PASS overall, root `04B` mutation guard exit 0, `git diff --check` PASS.

---

## 11. Release boundary (binding for downstream)

This handoff authorizes the local private implementation as the full-site frontend redesign and zero-placeholder acceptance. It does **not** authorize:

- deployment or `git push`;
- DNS or custom-domain binding;
- noindex-to-index changes, GSC / Bing / IndexNow submissions, or sitemap publication;
- mailbox routing activation, or any claim that `support@restorephoto.org` (or any `@restorephoto.org` mailbox) is operational;
- payment, live Stripe, paid checkout, or recurring billing;
- live public `fal.ai` processing or real-user image / data use.

The public / payment / DNS / index release remains `Compliance_NO_GO` until a separate Owner Release Gate lifts it.

---

## 12. Known limitations and honest assumptions

1. The mobile source Stitch artifact is not a full-page mirror of the desktop source (12 H2 vs 5 H2). The current React page carries the full 12-section desktop map; responsive CSS collapses to single-column on mobile. Owner G2 owes a confirmation that the mobile visual fidelity gate is acceptable without per-section mobile re-mirroring.
2. Hero images are served from the local `apps/web/public/assets/hero-r3b/` directory (not hot-linked). Same-origin rendering is verified.
3. The Tailwind CDN runtime + Google Fonts hot-links are absent from the prerendered HTML. The CSS uses the same `Newsreader` / `Inter` / `Public Sans` font stack as the Stitch design, declared via CSS variables in `tokens.css` with system fallback. A future production upgrade may self-host woff2 (per §8 P2.14) without changing the visible contract.
4. The pilot warm-ivory palette (`#F4EFE6`, `#1d1c16`) is NOT deleted from `tokens.css` — those CSS variables remain so other projects / tokens-using tests that reference them do not break. The dark archival chrome pins `body { background: #131313 }` and `body { color: #e5e2e1 }` explicitly; any future regression that re-promotes the Pilot palette to the body chrome is caught by `stage-12c-r1-full-site.test.ts` §A.
5. The `ArchiveCorsTomSample` semantic content on Home renders the full 12 sections regardless of viewport; mobile single-column layout preserves all blocks (390 px no-overflow contract).

---

## 13. Downstream handoff

### 13.1 Next stage

- 苏策QA + 苏引SEO_GO + 苏盾Compliance_GO: independent acceptance of this handoff. The full-site regression test `apps/web/tests/stage-12c-r1-full-site.test.ts` is the binding acceptance gate — any reviewer rerun that flips a single assertion to FAIL is grounds for `Compliance_NO_GO`.
- 苏运维 / Owner Release Gate: only AFTER the three independent reviews accept this handoff should the public release gate (DNS, deploy, index, payment) be opened. Per §11, this handoff does **not** authorize any of those.

### 13.2 Must-read

- This document.
- `docs/design/stage-12-current-stitch-authority-handoff.md` (visual authority)
- `docs/compliance/stage-12b-r3-owner-decision-sync.md` (Owner-decision sync)
- `apps/web/tests/stage-12c-r1-full-site.test.ts` (binding acceptance gate, 99 tests)
- `apps/web/tests/stage-12c-clean-checkout.test.tsx` (prior partial card, 81 tests)
- `apps/web/tests/stage-12b-r3-zero-placeholder.test.tsx` (Owner-decision zero-placeholder, 32 tests)

### 13.3 Cannot assume

- The implementation is ready for public deploy. It is the **private** full-site freeze. Public release requires a separate Owner gate.
- The 12A-R1 §8 P0.1 mobile-fidelity gap is closed. It is **recorded honestly**; the full long-page renders for crawlers, but the mobile Stitch source artifact was never rebuilt at full-page parity. Owner owes a confirmation.
- Any provider-name literal (`fal-ai/codeformer`, `fal.ai`, `sczhou/CodeFormer`, `OpenAI omni-moderation-latest`) may be redacted. These appear only inside `<code class="legal-code legal-code-inline">…</code>` blocks on the legal surface (Privacy §4 + §7 + §8.4, Terms §4 + §7 + §8.4, Refund §5) as binding legal-transparency disclosures required by `compliance-contract.md §4.3` and the §4.5 hard-bans. Removing them would be a compliance defect, not an improvement.

### 13.4 Suggested reviewer launch prompt

```text
请加载苏前端 Stage 12C-R1 全站交付包:
  docs/implementation/frontend/stage-12c-r1-full-site-handoff.md
按 §10 / §11 复核 prerendered dist-static/** 是否继续通过 §C / §D / §F / §G
的全部断言。运行:
  cd apps/web && npm run verify
如任一断言失败, 按 §11 公开/支付闸门继续维持,  不要放行 deploy/DNS/index/payment。
```