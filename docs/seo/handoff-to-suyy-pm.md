# FPR-02 → 苏策（suyy-pm）交接

- project_slug: `face-photo-restorer`
- from: 苏引 / `suyy-arch`
- to: 苏策 / `suyy-pm`
- stage: `02-seo-ia` → `03-prd`
- status: `DONE` (this stage)
- last_updated: 2026-08-16

This document carries ONLY what 苏策 needs to start the PRD + model red-team
contract without re-deriving SEO/IA decisions. All SEO artifacts live in
`docs/seo/` and are referenced rather than duplicated.

> Frozen CSV contract sizes:
> - `docs/seo/keyword-page-map.csv` -> **22 data rows / 23 including header** (1 row per keyword; secondary, near-synonym, scenario shell, compare shell, guide shell, AEO question, and brand placeholder queries).
> - `docs/seo/route-contract.csv` -> 27 data rows / 28 including header (1 row per URL pattern; ops resources included as 200-not-in-sitemap contract).

---

## 1. What 苏引 froze (SEO / IA)

### 1.1 Site entity

```text
{Brand} is an identity-preserving AI face photo restorer that helps people
repair blurry, faded, and damaged faces in old family photos.
```

### 1.2 Page matrix (canonical, full detail in `seo-ia-strategy.md` §3 and `route-contract.csv`)

Phase-1 indexable pages (P0):

```text
/             -> homepage + core tool; primary keyword "face photo restorer"
/pricing      -> pricing
/privacy      -> privacy policy
/terms        -> terms of service
/refund       -> refund policy
/contact      -> contact + deletion-request channel
/about        -> about the brand / product
/faq          -> indexable ONLY if content differs from /'s in-page FAQ
```

Always noindex (private / ops):

```text
/account      -> user account; noindex; auth required
/history      -> private job history; noindex; auth required
/api/*        -> backend API; noindex; auth + signed URLs
/robots.txt, /sitemap.xml, /llms.txt -> ops; 200; NOT indexable HTML; NOT listed inside sitemap.xml
```

Phase-2 page shells (NOT built in phase 1; indexability is gated):

```text
/old-photo-restorer
/group-photo-face-restoration
/black-and-white-photo-restoration
/compare/gfpgan-vs-codeformer
/guides/does-ai-photo-restoration-change-faces
/guides/how-to-restore-an-old-family-photo
```

Forbidden routes (do not create):

```text
/ai-face-photo-restoration
/restore-old-face-photos
/restore-blurry-face-photo                  (until preconditions in §3 pass)
/identity-preserving-photo-restoration
/face-restorer
/face-photo-restore
/restore-old-photos
```

The full machine-readable contract is in `docs/seo/route-contract.csv`.
The keyword-to-page mapping (including all evidence tiers and risk flags)
is in `docs/seo/keyword-page-map.csv`.

### 1.3 Cannibalization rules (P0)

- One Do intent = one strong indexable page. `/` is the only Do page in
  phase 1.
- `restore old face photos`, `restore blurry face photo`, `AI face photo
  restoration`, `face photo restore`, `restore face photo` are SECONDARY
  on `/`, NOT separate pages (overlap with the exact query is 5–6/10 in
  DDG Top-10; see `serp-ledger.csv` rows 11–50).
- Programmatic near-synonym pages are forbidden in phase 1.

### 1.4 SEO/GEO/AEO contract for `/` (P0 baseline, awaiting brand name)

```text
Title:        Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}
Meta desc:    Restore blurry, faded, or damaged faces in old family photos with
              identity-preserving AI. Preview the result online and compare
              before and after.
H1:           Restore Old Face Photos with AI
Canonical:    https://{final-domain}/
```

Schema on `/`: Organization, WebSite, WebPage, SoftwareApplication (or
WebApplication), FAQPage (only visible FAQ), BreadcrumbList (root).

---

## 2. What 苏引 explicitly did NOT decide

These items belong to other roles and were NOT resolved in this stage.
They are listed here so 苏策 knows what NOT to assume is decided.

- Brand name (owner)
- Final domain (owner)
- Final inference model / API (苏策)
- Pricing numbers, credits, refund logic (苏账)
- Privacy / Terms / Refund copy (苏盾, with 苏账 for refund)
- Frontend copy (苏笔)
- Visual style / OG image (苏设计)
- Production stack details (后端 + 苏运维)

---

## 3. Preconditions 苏策 must clear before opening any phase-2 indexable page

These preconditions are written into `seo-ia-strategy.md` §5.2 and
`route-contract.csv`. 苏策 MUST enforce them; if any precondition is
unsatisfied, the page must remain `noindex` (or not built) and must not be
linked from header/footer/copy.

### 3.1 `/old-photo-restorer`

- Whole-photo scratch / crease / fade / colorize / print capability shipped.
- Dedicated samples and FAQ distinct from `/`.
- Canonical must NOT point to `/`.

### 3.2 `/group-photo-face-restoration`

- Per-face selection.
- Missing-face state surfaced to user.
- Multi-person consistency benchmark.
- Dedicated samples and FAQ distinct from `/`.

### 3.3 `/black-and-white-photo-restoration`

- Explicit B&W-keep option AND natural-colorize option.
- Dedicated samples showing both styles.
- Dedicated FAQ distinct from `/`.

### 3.4 `/compare/gfpgan-vs-codeformer`

- Red team produced auditable model-comparison data.
- Claims consistent with measurements (no marketing copy).
- Honest scope; no fabricated benchmark numbers.

### 3.5 `/guides/does-ai-photo-restoration-change-faces`

- Red team produced real failure cases + identity-drift evidence.
- Cited limitations; not slogan copy.

### 3.6 `/guides/how-to-restore-an-old-family-photo`

- Unique HowTo content not duplicating `/`'s "How it works" block.

---

## 4. Identity preservation is a benchmark problem, NOT a marketing claim

This is repeated from the Research Gate because 苏策 will be tempted to
write stronger wording than the evidence supports.

- `does AI photo restoration change faces` is its own Know SERP
  (`serp-ledger.csv` rows 51–60).
- arXiv paper abstract explicitly calls identity preservation a
  "critical yet persistent challenge" in diffusion restoration.
- Multiple competitors use `high fidelity` / `preserve identity` /
  `natural` wording, but none have published an auditable identity
  benchmark in the captured evidence.
- NPGEN's own page simultaneously says "Recover True Identity" and
  acknowledges hallucination of pores and iris details.

Implications for PRD + red team:

1. Default mode must NOT promise identity preservation as a verified
   outcome; it is a design principle + product behavior.
2. The red team must include identity similarity, hallucination,
   multi-face consistency, missing-face state, background preservation,
   latency, and failure rate.
3. Until threshold data exists, `/`'s marketing copy must use cautious
   wording (e.g. "designed to prioritize identity preservation", "AI may
   add plausible details that were not in the original").
4. `/compare/gfpgan-vs-codeformer` and
   `/guides/does-ai-photo-restoration-change-faces` MUST NOT be indexed
   until §3.4 / §3.5 preconditions are satisfied.

---

## 5. Evidence boundaries 苏策 must respect

From `docs/research/research-evidence-report.md` and the Research Gate:

- DDG Top-10 is the only SERP captured; it is NOT Google US. Google US
  Top-10, ads, AI Overview, PAA, Featured Snippet remain UNKNOWN.
- Volume / KD / CPC for every target query are `UNKNOWN`. Do NOT estimate.
- No competitor output quality has been measured.
- The "no signup" claims of competitors may include paywalls at submit
  or download step; behavior is unverified.
- Brand, domain, final model, retention, free-preview resolution/count,
  account requirement, credits / pricing, payment provider, analytics
  provider, production stack are all OPEN.

Forbidden inferences:

- DDG ranking ≠ Google US ranking.
- "preserve identity" / "high fidelity" / "natural" wording on competitor
  pages ≠ verified identity preservation.
- Volume / KD / CPC cannot be estimated. If the API does not return a
  value, the value stays `UNKNOWN`.

---

## 6. Inputs 苏策 needs to read

Read order (each file is referenced from `docs/seo/` or its parent):

1. `docs/control/project-control.md` — owner decisions, scope, stage DAG.
2. `docs/control/source-implementation-brief.md` — full product / UX /
   pricing / privacy / SEO-copy / launch gate contract.
3. `docs/control/stage-dag.md` — pipeline position.
4. `docs/gates/research-gate-accepted.md` — what is accepted from 苏探.
5. `docs/research/research-evidence-report.md` — evidence + boundaries.
6. `docs/research/serp-ledger.csv` — DDG Top-10 per query.
7. `docs/research/competitor-capability-ledger.csv` — claim / UI / friction.
8. `docs/research/handoff-to-suyy-arch.md` — accepted facts, hypotheses,
   unknowns, IA questions.
9. `docs/seo/seo-ia-strategy.md` — this stage's full strategy.
10. `docs/seo/route-contract.csv` — machine-readable route contract.
11. `docs/seo/keyword-page-map.csv` — keyword → page mapping with risk
    flags.
12. `docs/seo/brand-domain-candidate-ledger.md` — brand / domain direction.

---

## 7. Risk assumptions (from SEO/IA perspective)

P0 risks 苏策 should also defend against in the PRD:

- Writing marketing-strength wording around "identity preserving" before
  the model red team has data.
- Writing "100% accurate / perfect / always free" claims before red-team
  + unit-economics data.
- Adding schema with fabricated aggregateRating / user counts / prices.
- Letting identity-preservation claims drift from the red-team evidence.
- Letting privacy text drift from the real data flow / retention /
  third-party processor map.

P1 risks carried forward:

- DDG ranking being treated as Google US ranking.
- Phase-2 pages being promoted before their preconditions in §3 are met.
- Programmatic SEO creeping in via "synonym" pages.

---

## 8. Suggested handoff back to 苏引 (after PRD)

When 苏策 finishes the PRD and red-team contract, the next SEO recheck
should confirm:

- The PRD's product claims are within the SEO/GEO/AEO contract.
- Any new page introduced by the PRD is reflected in
  `docs/seo/route-contract.csv` and `docs/seo/keyword-page-map.csv`
  with the correct gating.
- The identity-preservation claim wording on `/` matches what the
  red-team data supports.
- The phase-2 page preconditions in §3 are still respected (or
  explicitly upgraded by owner if they want earlier release).

The SEO recheck owner is 苏引, not the PRD owner.

[END OF DOCUMENT]
