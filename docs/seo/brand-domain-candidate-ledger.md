# FPR-02 — Brand & Domain Candidate Ledger

- project_slug: `face-photo-restorer`
- stage: `02-seo-ia`
- owner: 苏引 / `suyy-arch`
- status: HYPOTHESES ONLY — no purchase, no DNS, no registrar action.
- last_updated: 2026-08-16

> Scope reminder (per `docs/control/source-implementation-brief.md` §1.1, §7.1, §7.2 and `docs/control/project-control.md`):
>
> - The brand must NOT be locked to `face`. It needs to cover the broader
>   photo-restoration category so the product matrix can grow.
> - The homepage Title stays narrow (`face photo restorer`) even though the
>   brand can be broad.
> - Domain purchasing, RDAP, DNS lookups, and registrar work are NOT
>   authorized in this stage. Real WHOIS / RDAP / Wayback / registrar-price
>   / spam-history / social-handle checks must happen BEFORE any purchase.
> - Do not select a domain merely because it is available.

This ledger is the planning artifact for the brand and domain direction.
It records naming criteria, candidate families (hypotheses), the conflict /
history checks that MUST be performed before any candidate is upgraded from
"hypothesis" to "recommended", and the decisions that remain pending the
owner's explicit confirmation.

---

## 1. Brand naming criteria (frozen inputs)

| # | Criterion | Source |
|---|---|---|
| 1 | Not locked to the word `face`; must leave room for a wider photo-restoration product matrix | source-implementation-brief §1.1, §7.1 |
| 2 | Easy to read, easy to spell, easy to remember in US English | source-implementation-brief §7.1 |
| 3 | Avoid confusion with known photo brands, models, or competitors | source-implementation-brief §7.1 |
| 4 | Avoid misleading terms such as `official`, `Google`, `Adobe` | source-implementation-brief §7.1 |
| 5 | Domain may be broad; homepage Title may stay narrow | source-implementation-brief §7.1 |
| 6 | Must allow a clean `.com` (preferred), `.ai`, `.app`, or equivalent primary domain | SEO IA standard |
| 7 | Must allow brand-consistent handles on at least one major social platform (X/Twitter, GitHub org, LinkedIn page) | SEO/launch ops standard |

These are criteria only, NOT a finalized brand name.

---

## 2. Brand candidate families (hypotheses only)

Each family below is a HYPOTHESIS direction. None of these names have been
verified for trademark, RDAP, WHOIS history, Wayback content, social handle
availability, or registrar pricing. They are listed to constrain the
search space — not to recommend a purchase.

### 2.1 Family A — "Restoration as craft"

```text
Hypothesis:   A neutral, craft-leaning brand that can host multiple restoration tools.
Examples:     {Brand} = "Restoria", "Restory", "Reluma", "Resora"
Domain sketch:{brand}.com   {brand}.app   {brand}.ai
```

Pros: broad, easy to read, allows face / whole-photo / scratch / colorize
tools later.
Cons: `Restory` may collide with existing storytelling/photo-book products;
`Reluma`/`Resora` need trademark and Wayback history checks.

### 2.2 Family B — "Memory / family"

```text
Hypothesis:   Family / memory oriented brand; emotional pull for legacy photos.
Examples:     {Brand} = "Heirloom Lab", "Keepsake Studio", "Memory Mend", "FamilyFrame"
Domain sketch:{brand}.com   {brand}.app   {brand}.co
```

Pros: emotional match for the family-photo use case.
Cons: "memory" is a crowded marketing word; some names may already be in
use by genealogy / memory-book services; Wayback / trademark checks
required.

### 2.3 Family C — "Lab / studio"

```text
Hypothesis:   A neutral "lab" or "studio" suffix to make room for multiple tools.
Examples:     {Brand} = "PhotoMend Lab", "Restore Studio", "ImageMend", "OldPic Lab"
Domain sketch:{brand}.com   {brand}.app   {brand}.studio
```

Pros: extensible to colorization, upscaling, scratch repair as future tools.
Cons: `.studio` is less common; primary `.com` may already be taken.

### 2.4 Family D — "Clear / sharp"

```text
Hypothesis:   Outcome-oriented brand (clarity / sharpness) without locking to "face".
Examples:     {Brand} = "Claripic", "Sharprestore", "Clearframe", "Resharp"
Domain sketch:{brand}.com   {brand}.app   {brand}.ai
```

Pros: directly communicates the user outcome.
Cons: outcome-words are common in the AI photo-tool space; collision risk
with sharpening-only tools is high.

### 2.5 Family E — Compound / invented

```text
Hypothesis:   Invented, pronounceable, short tokens.
Examples:     {Brand} = "Vernelia", "Lumend", "Pixora", "Klaros"
Domain sketch:{brand}.com   {brand}.app   {brand}.ai
```

Pros: low collision probability; supports broad product matrix.
Cons: requires brand-equity work; pronunciation / spelling test needed.

---

## 3. Domain selection criteria (pre-purchase checklist)

Before ANY candidate is upgraded from "hypothesis" to "recommended" and
BEFORE any registrar action, the following checks MUST be performed by
the responsible human (owner) — the agent does not perform real-time
WHOIS / RDAP / Wayback / social-handle lookups in this stage and does not
have authorization to do so.

| # | Check | Required output | Why |
|---|---|---|---|
| 1 | USPTO / national trademark search for the brand and phonetic variants | report showing no live confusingly-similar marks in the relevant Nice classes (likely 9 / 42 for AI image software; 45 for some claims) | Avoid infringement and rebrand cost |
| 2 | RDAP / WHOIS for the candidate `.com` (and any backup TLD) | registration status, creation date, expiry, registrar, last update | Confirm not a recently-dropped abused domain |
| 3 | Wayback Machine historical snapshots | confirm no prior content that conflicts with brand identity (adult / spam / unrelated) | Avoid inherited spam / penalties |
| 4 | HTTP / DNS history | confirm prior use did not leave spam backlinks or penalties | Avoid SEO penalty inheritance |
| 5 | Registrar's real first-year and renewal price | recorded, including any premium-tier pricing | Avoid hidden premium pricing |
| 6 | Social-handle availability on X/Twitter, GitHub, LinkedIn, and one more | at least one primary handle available | Avoid brand fragmentation |
| 7 | Pronunciation + spelling test by at least three native US English speakers | "easy to spell, easy to say" | Avoid user-mispronunciation traffic leakage |
| 8 | Email deliverability on the candidate domain (MX records + SPF/DKIM/DMARC plan) | plan for proper authentication | Avoid deliverability damage at launch |
| 9 | Comparison against the top-10 SERP domains listed in `research-evidence-report.md` §3.1 and any names in `competitor-capability-ledger.csv` | no confusing similarity | Avoid SERP-level confusion |

After all 9 checks pass, the candidate is eligible to be RECOMMENDED. The
owner then decides whether to proceed with purchase. The agent does not
purchase and does not modify DNS.

---

## 4. Domain pattern sketches (hypotheses, not registered)

These are URL-pattern hypotheses only. The agent does NOT check availability
in real time, does NOT generate fake WHOIS responses, and does NOT register
any domain.

| Pattern | Family | Tries | Why |
|---|---|---|---|
| `{brand}.com` | all | primary | universal default; strongest trust signal |
| `{brand}.app` | A / B / C / D / E | secondary if .com taken | clean for a tool/app product |
| `{brand}.ai` | D / E | secondary if .com taken | AI-product signal, often premium-priced |
| `{brand}app.com` | all | fallback if exact brand .com taken | compound; harder to brand |
| `try{brand}.com` | all | fallback if exact brand .com taken | "try" prefix; common SaaS pattern |

`{brand}` is the placeholder for whichever candidate name passes §3 checks.
The TLD list is a starting point, not a guarantee.

---

## 5. Conflict / history checks (mandatory before any recommendation)

These checks MUST be done before any candidate is escalated to a real
recommendation. The agent does not have authorization to perform live
registrar, RDAP, Wayback, or social-handle queries during this stage and
will NOT fake results.

| Check | Source / tool (examples only) | Who must do it |
|---|---|---|
| Trademark | USPTO TESS, EUIPO eSearch, national offices | owner (or authorized paralegal) |
| Domain history | RDAP (rdap.org), WHOIS history services, Wayback Machine | owner |
| Backlink / penalty history | search-engine operators via Search Console, third-party backlink tools | owner |
| Registrar pricing | the registrar's pricing page for the specific TLD | owner |
| Social handles | X/Twitter, GitHub, LinkedIn, Instagram direct username pages | owner |

The owner MUST confirm in writing before any domain is added to cart,
checked out, or bound to DNS.

---

## 6. Decisions that remain pending owner input

| Item | Owner decision required | Blocks |
|---|---|---|
| Final brand name | owner | `/about`, OG image, llms.txt brand definition, social handles |
| Final domain (after §3 checks) | owner | all canonicals, OG url, sitemap host |
| Backup domain | owner | launch readiness |
| Backup TLD | owner | launch readiness |
| Registrar | owner | purchase flow |
| Account email / contact-email domain alignment | owner | deliverability + brand consistency |

Until those are confirmed:
- canonicals must use the production domain placeholder `{final-domain}`;
- the agent must NOT hard-code any domain into the route contract,
  llms.txt, OG urls, or schema;
- no purchase, DNS change, or registrar account creation may occur.

---

## 7. Forbidden brand / domain patterns

The following patterns are explicitly out of scope in phase 1:

```text
- Any domain that locks the brand to "face" alone (violates §1, criterion 1)
- Any domain containing "official", "google", "adobe", "meta", "openai"
  or other vendor-trademark terms that could imply affiliation
- Any domain that mimics a known competitor's brand (typosquatting,
  hyphen-swap, plural/singular swap of a competitor brand)
- Any domain with documented prior abuse, adult content, or
  SEO-spam history unless cleaned and re-verified
- Any .xyz / .top / .click TLD chosen purely because the .com is taken
  AND no brand-equity rationale exists
```

---

## 8. Audit trail

- Every candidate listed above is a HYPOTHESIS. None has been verified
  for trademark, RDAP, Wayback, social-handle, or registrar pricing.
- This document does NOT contain any real WHOIS / RDAP / Wayback /
  social-handle / registrar pricing data, and does NOT claim such data.
- Any upgrade from "hypothesis" to "recommended" must come from the
  owner (or an explicitly authorized operator) after the §3 / §5 checks
  have been performed and recorded.

[END OF DOCUMENT]
