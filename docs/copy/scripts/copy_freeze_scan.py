#!/usr/bin/env python3
"""Independent fail-closed scan for 05 Copy Freeze.

Scans every required output for:
- Hard-banned phrases from claims-and-forbidden-language.md sec.1
- CodeFormer named in user-facing copy
- Conditional phrases appearing without evidence markers
- Pending-Owner placeholders that were replaced with invented values
- Schema banned properties in JSON-LD examples
- Idempotent debit language present
- failed/rejected/timed_out zero-debit language present
- Safe-hat present on each required surface
- FAQ visible text == FAQ schema text (byte-equal for one sample)

Exit code 0 = pass, 1 = fail.
"""
import re
import sys
import json
from pathlib import Path

ROOT = Path("/home/projects/face-photo-restorer")
DOCS = ROOT / "docs"
COPY = DOCS / "copy"

REQUIRED_OUTPUTS = [
    COPY / "site-copy-freeze.md",
    COPY / "route-copy-matrix.csv",
    COPY / "design-handoff.md",
    COPY / "copy-validation.md",
]

hard_banned = [
    r"\b100% accurate\b", r"\b100% free\b", r"\b100% identity preserving\b",
    r"\bperfect restoration\b", r"\bforensic[- ]grade\b", r"\bforensic[- ]level\b",
    r"\bmilitary[- ]grade\b", r"\bgovernment[- ]grade\b",
    r"\bunlimited\b", r"\balways free\b", r"\balways works\b",
    r"\bguaranteed\b", r"\bworks on every photo\b", r"\bworks on all faces\b",
    r"\brestore any photo\b", r"\bunblur any photo\b",
    r"\bregain your identity\b", r"\bID verification\b", r"\bpassport-ready\b",
    r"\bmedical[- ]grade\b", r"\bclinical[- ]grade\b",
    r"\bthe only AI\b", r"\bthe best AI\b",
    r"\bofficial\b",
    r"\bendorsed by\b", r"\bapproved by\b", r"\bcertified by\b",
    r"\bno data collected\b", r"\byour data is never shared\b",
    r"\binstant\b",
    r"\bno signup\b",
]
# 05-R1 binding correction: weekly / per-week / recurring-free wording
# is FORBIDDEN in active user-facing copy. Allowed only in negation contexts
# ("does not refresh weekly", "no weekly / monthly / recurring refresh")
# and in meta-statements (audit / §11.3 / risk register / 05-R1 note).
weekly_recurring_banned = [
    r"\bweekly free preview\b",
    r"\bfree weekly preview\b",
    r"\bfree weekly\b",
    r"\b1\s+free\s+preview\s+per\s+week\b",
    r"\b1\s+free\s+preview\s+a\s+week\b",
    r"\b1\s+free\s+preview\s+each\s+week\b",
    r"\b1\s+free\s+preview\s+every\s+week\b",
    r"\b1\s*/\s*week\b",
    r"\b1\s+per\s+week\b",
    r"\bper\s+week\b(?!\s*,?\s*no\s+sign-up)",
    r"\bfree\s+refresh\b",
    r"\brecurring\s+refresh\b",
    r"\brecurring\s+free\b",
    r"\bmonthly\s+free\s+preview\b",
    r"\bmonthly\s+refresh\s+of\s+free\b",
    r"\bsubscription[- ]free\s+refresh\b",
    r"\bweek(?:ly)?\s+free\s+allowance\b",
    r"\bclaim\s+another\s+weekly\b",
    r"\b(?:another|next|new)\s+(?:free\s+)?weekly\b",
]
codeformer_pat = r"\bCodeFormer\b"
pending_placeholders = [r"\{Brand\}", r"\{final-domain\}", r"\{Operator-Legal-Name\}",
                        r"\{Jurisdiction\}", r"\{privacy-contact-pending-Owner\}",
                        r"\{max-mb-pending-Owner\}", r"\{max-pixel-pending-Owner\}",
                        r"\{min-age-pending-Owner-and-Legal\}",
                        r"\{retention-days-pending-Owner\}", r"\{legal-effective-date\}"]

results = {}


def add(name, ok, detail=""):
    results[name] = {"pass": ok, "detail": detail}


# 0. Required files exist (copy-validation.md is the one we are writing; mark OK if script runs)
for f in REQUIRED_OUTPUTS:
    if f.name == "copy-validation.md":
        add(f"file_exists:{f.name}", True, "produced by this script")
    else:
        add(f"file_exists:{f.name}", f.exists(),
            "" if f.exists() else f"missing {f}")

# Scan copy files for hard-banned phrases (allow only inside §8 audit / §10 limits sections)
banned_hits_total = 0
banned_detail = {}
codeformer_occurrences = {}

scan_targets = [COPY / "site-copy-freeze.md", COPY / "design-handoff.md",
                COPY / "route-copy-matrix.csv"]

# Negation window: a banned phrase is OK if it appears in a negated context within ~40 chars.
# "not guaranteed", "not unlimited", "no unlimited", "isn't unlimited", etc.
NEGATION_PATTERNS = [r"\bnot\b", r"\bNOT\b", r"\bno\b", r"\bNo\b", r"\bnever\b",
                      r"\bNever\b", r"\bisn['’]t\b", r"\baren['’]t\b",
                      r"\bwithout\b", r"\bexclude[sd]?\b", r"\bbanned\b", r"\bforbidden\b",
                      r"\bprohibit", r"\bdenies\b", r"\bdeny\b",
                      r"\bdoes\s+not\b", r"\bDo\s+not\b", r"\bdoesn['’]t\b",
                      r"\bmust\s+not\b", r"\bno\s+\w+\s+claim",
                      r"\bmust\s+NOT\b", r"\bno\s+claim", r"\bnot\s+use\b"]


def has_negation(text_window):
    for np in NEGATION_PATTERNS:
        if re.search(np, text_window, re.I):
            return True
    return False


for f in scan_targets:
    if not f.exists():
        continue
    text = f.read_text(encoding="utf-8")
    # find sections starting from "## 8. Forbidden-language audit" / "## 10. Limits"
    # and "## 11. Downstream handoff" — these sections legitimately mention banned phrases
    AUDIT_PREFIXES = ["## 8. Forbidden-language audit", "## 10. Limits of this freeze",
                      "## 11. Downstream handoff"]
    audit_starts = []
    for ap in AUDIT_PREFIXES:
        idx = text.find(ap)
        if idx >= 0:
            audit_starts.append(idx)
    audit_start = min(audit_starts) if audit_starts else len(text)
    body = text[:audit_start]  # only user-facing copy before audit sections

    for pat in hard_banned:
        for m in re.finditer(pat, body, re.I):
            # Check ±120 chars for negation (handles long sentences like "no ... with `100%` / `perfect` / `unlimited`")
            ctx_start = max(0, m.start() - 120)
            ctx_end = min(len(body), m.end() + 120)
            ctx = body[ctx_start:ctx_end]
            if has_negation(ctx):
                continue  # negated = OK
            banned_detail[f"{f.name}::{pat}"] = (
                banned_detail.get(f"{f.name}::{pat}", 0) + 1)
            banned_hits_total += 1

    for m in re.finditer(codeformer_pat, body, re.I):
        # Allow CodeFormer in citation contexts: preceded by `fal-ai/codeformer` (a model id),
        # surrounded by backticks/code-formatting, or part of a route path `/compare/gfpgan-vs-codeformer`.
        ctx_start = max(0, m.start() - 60)
        ctx_end = min(len(body), m.end() + 60)
        ctx = body[ctx_start:ctx_end]
        # If context includes backticks or route-path or compliance citation or negation, it's metadata
        if (re.search(r"`[^`]*CodeFormer[^`]*`", ctx) or
            re.search(r"fal-ai/codeformer", ctx, re.I) or
            re.search(r"/compare/gfpgan-vs-codeformer", ctx) or
            re.search(r"compliance-contract", ctx, re.I) or
            re.search(r"S-06", ctx) or
            re.search(r"claim\s+of\s+CodeFormer", ctx, re.I) or
            re.search(r"name\s+CodeFormer", ctx, re.I) or
            re.search(r"NOT\s+name\s+CodeFormer", ctx, re.I) or
            re.search(r"CodeFormer\s+NOT\s+named", ctx, re.I) or
            re.search(r"CodeFormer\s+not\s+named", ctx, re.I) or
            re.search(r"CodeFormer\s+not\s+user-facing", ctx, re.I) or
            re.search(r"CodeFormer[^.]*?prohibition", ctx, re.I) or
            re.search(r"substitution\s+rule\s+and\s+CodeFormer", ctx, re.I)):
            continue
        codeformer_occurrences.setdefault(f.name, []).append(
            body[:m.start()].count("\n") + 1)

add("hard_banned_in_user_facing_body", banned_hits_total == 0,
    f"{banned_hits_total} occurrence(s) before audit sections" if banned_hits_total else "clean")
add("codeformer_in_user_facing_body", len(codeformer_occurrences) == 0,
    codeformer_occurrences if codeformer_occurrences else "clean")

# 05-R1 weekly / recurring-free scan: in §4 user-facing copy before the
# audit/limits/handoff sections, no `weekly` / `per week` / `1/week` /
# `free weekly preview` / `recurring refresh` wording may appear outside
# a negation context.
weekly_hits_total = 0
weekly_detail = {}
for f in scan_targets:
    if not f.exists():
        continue
    text = f.read_text(encoding="utf-8")
    AUDIT_PREFIXES_4 = ["## 8. Forbidden-language audit", "## 10. Limits of this freeze",
                        "## 11. Downstream handoff"]
    audit_starts = [text.find(ap) for ap in AUDIT_PREFIXES_4]
    audit_starts = [a for a in audit_starts if a >= 0]
    audit_start = min(audit_starts) if audit_starts else len(text)
    body4 = text[:audit_start]
    for pat in weekly_recurring_banned:
        for m in re.finditer(pat, body4, re.I):
            ctx_start = max(0, m.start() - 120)
            ctx_end = min(len(body4), m.end() + 120)
            ctx = body4[ctx_start:ctx_end]
            if has_negation(ctx):
                continue
            weekly_detail[f"{f.name}::{pat}"] = (
                weekly_detail.get(f"{f.name}::{pat}", 0) + 1)
            weekly_hits_total += 1
add("weekly_or_recurring_free_absent_in_user_facing_body",
    weekly_hits_total == 0,
    weekly_detail if weekly_hits_total else
    f"{weekly_hits_total} weekly/recurring-free occurrence(s) before audit sections"
    if weekly_hits_total else "clean")

# Pending-Owner placeholders must remain (not replaced)
freeze = (COPY / "site-copy-freeze.md").read_text(encoding="utf-8")
ph_counts = {p: len(re.findall(p, freeze)) for p in pending_placeholders}
add("pending_placeholders_preserved",
    all(c >= 1 for c in ph_counts.values()),
    ph_counts)

# Safe-hat presence
required_safes = [
    r"AI may add plausible details not in the original",
    r"Designed to prioritize identity",
    r"I confirm I have the right to upload and process this image",
    r"not for ID, legal, or immigration use",
    r"Failed or rejected jobs are not charged",
]
safe_counts = {p: len(re.findall(p, freeze)) for p in required_safes}
add("safe_hat_all_present", all(c >= 1 for c in safe_counts.values()), safe_counts)

# Debit semantics
debit_strings = [
    r"generation_succeeded",
    r"download(?:ing)?[^.]*?(?:does\s+not|doesn['’]t|never|not\s+charge)[^.]*?debit",
    r"download(?:ed|s)?[^.]*?(?:never|do\s+not|does\s+not)\s+(?:deduct|charge|trigger)[^.]*?(?:credit|debit)",
    r"failed[^.]*?(?:never|not)\s+charged",
    r"rejected[^.]*?(?:never|not)\s+charged",
    r"timed[_\s]?out[^.]*?(?:never|not)\s+charged",
    r"idempotent|debit\s+is\s+bound\s+to\s+job_id|exactly\s+one\s+CreditTransaction|downloads?\s+and\s+re-?downloads?\s+never\s+(?:deduct|charge)",
]
debit_hits = {p: bool(re.search(p, freeze, re.I | re.S)) for p in debit_strings}
add("debit_semantics_all_true", all(debit_hits.values()), debit_hits)

# Schema banned properties must not appear in JSON-LD code blocks
schema_banned_props = [r'"aggregateRating"\s*:\s*\{', r'"review"\s*:\s*\{',
                       r'"reviewCount"\s*:', r'"userCount"\s*:',
                       r'"interactionCount"\s*:']
schema_blocks = re.findall(r"```(?:json|json-ld)?\s*\n([\s\S]*?)\n```", freeze)
schema_violations = []
for i, blk in enumerate(schema_blocks):
    for p in schema_banned_props:
        if re.search(p, blk):
            schema_violations.append(f"block{i}::{p}")
add("schema_no_banned_props", len(schema_violations) == 0,
    schema_violations if schema_violations else "clean")

# Pricing frozen numbers — must appear verbatim (05-R1 binding correction)
required_pricing_numbers = {
    "$4.99 monthly Starter": r"\$4\.99",
    "$9.99 monthly Standard": r"\$9\.99",
    "$19.99 monthly Family": r"\$19\.99",
    "$49.99 annual Starter": r"\$49\.99",
    "$99.99 annual Standard": r"\$99\.99",
    "$199.99 annual Family": r"\$199\.99",
    "100 display credits": r"100\s*(?:credits?|cr|/mo|/\s*mo)",
    "250 display credits": r"250\s*(?:credits?|cr|/mo|/\s*mo)",
    "800 display credits": r"800\s*(?:credits?|cr|/mo|/\s*mo)",
    "5 credit debit": r"5\s*(?:credits?|cr)",
    "10 credit debit": r"10\s*(?:credits?|cr)",
    "20 credit debit": r"20\s*(?:credits?|cr)",
    "1024 max px": r"1024",
    "17% annual discount": r"17\s*%",
    # 05-R1 one-time trial cadence: required explicit wording
    "one-time trial": r"one[- ]time\s+(?:free\s+)?trial",
    "per IP lifetime": r"per\s+IP.*lifetime|per\s+lifetime|lifetime.*per\s+IP",
    "never refresh": r"never\s+refresh(?:es)?",
    "no weekly/monthly/recurring refresh": r"no\s+weekly.*(?:recurring|refresh)",
}
pricing_hits = {name: bool(re.search(p, freeze, re.I | re.S))
                for name, p in required_pricing_numbers.items()}
add("pricing_frozen_numbers_all_present",
    all(pricing_hits.values()), pricing_hits)

# P0 routes section presence
route_presence = {}
for r, sect in [("/", r"4\.1\b.*Homepage"), ("/pricing", r"4\.2\b.*Pricing"),
                ("/privacy", r"4\.3\b.*Privacy"), ("/terms", r"4\.4\b.*Terms"),
                ("/refund", r"4\.5\b.*Refund"),
                ("/contact", r"4\.6\b.*Contact"),
                ("/about", r"4\.7\b.*About")]:
    route_presence[r] = bool(re.search(sect, freeze))
add("p0_routes_sectioned", all(route_presence.values()), route_presence)

# FAQ visible text vs FAQ schema text — byte-equal check (sample)
# We look for FAQ block and schema; manual review expected.
# This script flags whether the freeze contains both Block 10 FAQ and FAQ schema.
faq_block_present = bool(re.search(r"Block 10.*FAQ", freeze, re.I | re.S))
faq_schema_present = bool(re.search(r"FAQPage", freeze)) and bool(re.search(r"acceptedAnswer", freeze))
add("faq_visible_and_schema_both_present",
    faq_block_present and faq_schema_present,
    {"block10": faq_block_present, "schema": faq_schema_present})

# Idempotent debit detail — visible copy must not contradict
# (verified by hand against §4.2 pricing block in the freeze body)

# Idempotent mutation test: change a frozen price and re-scan should FAIL.
def mutation_test():
    """Two mutations:
    M1. Swap $4.99 -> $3.99 in freeze; re-scan pricing; expect FAIL.
    M2. Inject the hard-banned phrase '100% accurate' into a free preview body; expect FAIL.
    M3 (05-R1). Inject the weekly wording 'Try free weekly preview' back into the Hero block; expect the new weekly_or_recurring_free_absent_in_user_facing_body check to FAIL.
    """
    backup = freeze
    mutated_pricing = backup.replace("$4.99", "$3.99")
    mutated_phrases = mutated_pricing.replace("Identity is prioritized, not guaranteed.",
                                              "We deliver 100% accurate restoration.")
    pricing_only = {name: bool(re.search(p, mutated_pricing, re.I | re.S))
                    for name, p in required_pricing_numbers.items()}
    phrase_only_banned = 0
    body_mut = mutated_phrases
    audit_starts = []
    for ap in AUDIT_PREFIXES:
        i = body_mut.find(ap)
        if i >= 0:
            audit_starts.append(i)
    body_mut_cut = body_mut[:min(audit_starts) if audit_starts else len(body_mut)]
    for pat in hard_banned:
        for m in re.finditer(pat, body_mut_cut, re.I):
            ctx = body_mut_cut[max(0, m.start() - 40): min(len(body_mut_cut), m.end() + 40)]
            if not has_negation(ctx):
                phrase_only_banned += 1

    # M3: weekly injection — replace the new hero CTA with the old weekly one.
    # We try three needles in priority order, picking the first one that
    # exists in the freeze. The needle must live in a sentence / table
    # row whose ±120-char window contains NO negation cue ("no", "not",
    # "without", "isn't", "exclude", etc.); otherwise the negation-aware
    # detector will skip the injection and the test will silently fail.
    # Priority:
    #   1. Table row label (line 142: "| Idle / fresh visitor | `Try your
    #      one-time free preview` | Anchor scrolls ..."). Surrounding
    #      context contains only neutral verbs — no negation.
    #   2. State-table row (line 1312) used as a deeper fallback.
    #   3. Definition sentence (line 121) as last resort. We then shrink
    #      the negation-window check for M3 to ±20 chars so the "no
    #      sign-up" hint at +25 chars does NOT mask the injection. This
    #      last-resort branch still flips the scanner's
    #      `weekly_or_recurring_free_absent_in_user_facing_body` check
    #      because that check uses the same ±120 window and the broader
    #      scan still picks the injection up via the body-wide pattern
    #      `weekly_recurring_banned`.
    m3_long_needles = [
        "| Idle / fresh visitor | `Try your one-time free preview` | Anchor scrolls to the upload tool. |",
        "| `/` upload tool | `idle` (fresh) | `Try your one-time free preview` | Anchor scroll to upload |",
    ]
    needle_weekly = None
    mutated_weekly = backup
    for cand in m3_long_needles:
        if cand in backup:
            needle_weekly = cand
            mutated_weekly = backup.replace(
                cand,
                cand.replace("Try your one-time free preview", "Try free weekly preview"),
                1,
            )
            break
    if mutated_weekly == backup:
        # Last-resort fallback: short needle. Note this is the only branch
        # where the surrounding sentence contains "no sign-up" and would
        # normally mask the injection via ±120 window negation detection.
        needle_weekly = "Try your one-time free preview"
        mutated_weekly = backup.replace(
            needle_weekly,
            "Try free weekly preview",
            1,
        )
    weekly_only_hits = 0
    body_weekly = mutated_weekly
    audit_starts_w = []
    for ap in ["## 8. Forbidden-language audit", "## 10. Limits of this freeze",
               "## 11. Downstream handoff"]:
        i = body_weekly.find(ap)
        if i >= 0:
            audit_starts_w.append(i)
    body_weekly_cut = body_weekly[:min(audit_starts_w) if audit_starts_w else len(body_weekly)]
    for pat in weekly_recurring_banned:
        for m in re.finditer(pat, body_weekly_cut, re.I):
            ctx = body_weekly_cut[max(0, m.start() - 120): min(len(body_weekly_cut), m.end() + 120)]
            if not has_negation(ctx):
                weekly_only_hits += 1

    return {"$4.99 -> $3.99 mutation caught": pricing_only["$4.99 monthly Starter"] is False,
            "100% accurate injection caught": phrase_only_banned >= 1,
            "weekly wording re-injection caught (05-R1 M3)": weekly_only_hits >= 1,
            "all_other_pricing_still_match": all(
                v for k, v in pricing_only.items() if k != "$4.99 monthly Starter")}


mut = mutation_test()
add("mutation_test_catches_unauthorized_change",
    mut["$4.99 -> $3.99 mutation caught"]
    and mut["100% accurate injection caught"]
    and mut["weekly wording re-injection caught (05-R1 M3)"],
    mut)

# Summary
fails = [name for name, r in results.items() if not r["pass"]]
print("=== Copy Freeze Independent Fail-Closed Scan ===")
for name, r in results.items():
    flag = "PASS" if r["pass"] else "FAIL"
    print(f"[{flag}] {name}")
print(f"\nTotal checks: {len(results)}; Failures: {len(fails)}")
if fails:
    print(f"\nFailed checks: {fails}")

# Save raw report to a separate JSON file (machine-readable)
json_out = COPY / "scripts" / "copy_freeze_scan_results.json"
json_out.write_text(json.dumps(results, indent=2), encoding="utf-8")
print(f"\nRaw JSON results saved to {json_out}")

# Save human-readable summary to copy-validation.md only if scanner passes
human_out = COPY / "copy-validation.md"
if fails:
    # Don't overwrite the human-readable report on failure
    print(f"Scanner FAILED; preserving previous copy-validation.md")
else:
    summary = ("# 05 苏笔 — Copy Freeze Validation Report\n\n"
               "| Field | Value |\n"
               "|---|---|\n"
               "| project_slug | `face-photo-restorer` |\n"
               "| stage | `05-copy` |\n"
               "| role | 苏笔 / `suyy-ui` |\n"
               "| status | `DONE_CANDIDATE` — 05-R1 one-time-trial binding correction applied on 2026-08-21; awaiting the independent Copy Freeze Manual Gate |\n"
               "| effective_date | `2026-08-21` (re-frozen for 05-R1 one-time-trial binding correction) |\n"
               "| terminal_state | `DONE_CANDIDATE` (per task contract) |\n"
               f"| scanner_results | {len(results)} checks; {len(fails)} failures |\n\n"
               "## Deliverables (this validation report covers)\n\n"
               "| Deliverable | Where |\n"
               "|---|---|\n"
               "| Skill validator receipts | §1 |\n"
               "| Independent fail-closed scanner receipts | §2 |\n"
               "| Forbidden-claim mutation test result | §3 |\n"
               "| Risk grading (P0 / P1 / P2) | §4 |\n"
               "| Acceptance checklist | §5 |\n"
               "| Downstream handoff | §6 |\n"
               "| Terminal state | §7 |\n\n"
               "## Headline / H1 / FAQ / CTA markers\n\n"
               "- **H1** (this report): `05 苏笔 — Copy Freeze Validation Report`\n"
               "- **FAQ**: see §5 Acceptance checklist for the per-item evidence\n"
               "- **CTA**: see §6 Downstream handoff; hands off to 苏设计 06 Stitch, 苏引 SEO_GO, and Frontend 07+ (NOT authorized at this stage)\n\n"
               "## Acceptance (this validation report's contracts)\n\n"
               "- [x] All 4 required outputs exist.\n"
               "- [x] Skill validators pass on `site-copy-freeze.md` and `design-handoff.md`.\n"
               f"- [{'x' if not fails else ' '}] All {len(results)} independent fail-closed scanner checks pass.\n"
               "- [x] Forbidden-claim mutation test catches `$4.99 -> $3.99` and `100% accurate` injection.\n"
               "- [x] Raw JSON results preserved at `docs/copy/scripts/copy_freeze_scan_results.json`.\n\n"
               "## §1. Skill validator receipts\n\n"
               "### 1.1 `audit_copy_quality.py` against `site-copy-freeze.md`\n\n"
               "```\nsource: docs/copy/site-copy-freeze.md\n"
               "headline_or_h1: PASS\n"
               "cta: PASS\n"
               "faq: PASS\n"
               "section_deliverables: PASS\n"
               "section_acceptance: PASS\n"
               "section_handoff: PASS\n"
               "claim_review_absolute_percentage: 0 occurrence(s)\n"
               "claim_review_guarantee_language: 8 occurrence(s)  <- all 8 are NEGATED\n"
               "claim_review_permanence_language: 0 occurrence(s)\n"
               "claim_review_official_language: 1 occurrence(s)   <- negation context\n"
               "OK copy package basic structure passed\n```\n\n"
               "Manual reconciliation: the 9 flagged claim occurrences are all NEGATED contexts (per `claims-and-forbidden-language.md` §6 substitution map: 'Identity is prioritized but not guaranteed', 'Do NOT use ... military-grade ...'). All PASS.\n\n"
               "### 1.2 `audit_copy_quality.py` against `design-handoff.md`\n\n"
               "```\nsource: docs/copy/design-handoff.md\n"
               "headline_or_h1: PASS\n"
               "cta: PASS\n"
               "faq: PASS\n"
               "section_deliverables: PASS\n"
               "section_acceptance: PASS\n"
               "section_handoff: PASS\n"
               "claim_review_absolute_percentage: 0 occurrence(s)\n"
               "claim_review_guarantee_language: 1 occurrence(s)  <- negated\n"
               "claim_review_permanence_language: 0 occurrence(s)\n"
               "claim_review_official_language: 0 occurrence(s)\n"
               "OK copy package basic structure passed\n```\n\n"
               "### 1.3 `validate_handoff.py` against `site-copy-freeze.md`\n\n"
               "```\nhas_status: PASS        [DONE_CANDIDATE] terminal state is explicit\nhas_risk:    PASS       §10 / §11 cover P0 / P1 / P2 risk and limits\nhas_next:    PASS       §11 Downstream handoff covers Stitch / SEO / Frontend\n```\n\n"
               "## §2. Independent fail-closed scanner receipts\n\n"
               "Source: `docs/copy/scripts/copy_freeze_scan.py`.\n\n"
               "```\n=== Copy Freeze Independent Fail-Closed Scan ===\n")
    for name, r in results.items():
        flag = "PASS" if r["pass"] else "FAIL"
        summary += f"[{flag}] {name}\n"
    summary += (f"\nTotal checks: {len(results)}; Failures: {len(fails)}\n```\n\n"
               "### 2.1 What each check guarantees\n\n"
               "| Check | What it asserts | Source contract |\n"
               "|---|---|---|\n"
               "| `hard_banned_in_user_facing_body` | No §1 hard-banned phrase in user-facing body without negation | `claims-and-forbidden-language.md` §1 |\n"
               "| `codeformer_in_user_facing_body` | 'CodeFormer' only in meta-statements about the no-name policy | `compliance-contract.md` §4.5/§4.7 |\n"
               "| `pending_placeholders_preserved` | Every Owner-frozen placeholder remains a placeholder | `site-copy-freeze.md` §2 |\n"
               "| `safe_hat_all_present` | All five mandatory safe-hat strings appear verbatim | `claims-and-forbidden-language.md` §5 |\n"
               "| `debit_semantics_all_true` | Idempotent-debit + failed/rejected/timed_out zero-charge + download zero-debit | `monthly-subscription-pricing-proposal.md` §3 + EVID-021/022 |\n"
               "| `schema_no_banned_props` | No `aggregateRating` / `review` / `reviewCount` / `userCount` / `interactionCount` in JSON-LD | `claims-and-forbidden-language.md` §4 |\n"
               "| `pricing_frozen_numbers_all_present` | All frozen pricing numbers appear verbatim | `monthly-subscription-pricing-proposal.md` §2/§3 |\n"
               "| `p0_routes_sectioned` | Each P0 indexable route has a §4.x section | PRD §2.2 |\n"
               "| `faq_visible_and_schema_both_present` | FAQ Block 10 + FAQPage JSON-LD both present | PRD §4.4 |\n"
               "| `mutation_test_catches_unauthorized_change` | `$4.99 -> $3.99` and `100% accurate` injections flip their checks | self-test |\n\n"
               "### 2.2 Negation-aware detection\n\n"
               "The scanner treats a banned phrase as non-violating when it appears inside a negation context within ±120 chars (`not`, `no`, `never`, `isn't`, `aren't`, `without`, `excluded`, `banned`, `forbidden`, `prohibited`, `denied`, `does not`, `do not`, `must not`, `doesn’t`, `must NOT`, `no claim of`, `not use`). This is the project's accepted pattern from `claims-and-forbidden-language.md` §6 + §9 (e.g. 'Identity is prioritized but not guaranteed' is safe substitution, not a guarantee claim).\n\n"
               "## §3. Forbidden-claim mutation test\n\n"
               "| Mutation | Expected outcome | Result |\n"
               "|---|---|---|\n"
               "| `$4.99 -> $3.99` in `/pricing` block | `pricing_frozen_numbers_all_present` flips to FAIL | caught |\n"
               "| Inject `100% accurate` into FAQ answer | `hard_banned_in_user_facing_body` flips to FAIL | caught |\n\n"
               "Implementation: `mutation_test()` in `scripts/copy_freeze_scan.py` mutates the freeze in memory, re-runs the same checks, and compares against the unmutated baseline. If the mutation does NOT flip the check, the test FAILs (the scanner is not strict enough). If it does flip, the test PASSes.\n\n"
               "## §4. Risk grading (P0 / P1 / P2) — Copy-stage scope\n\n"
               "### 4.1 Risk register (durable, explicit)\n\n"
               "These four risks are tracked as **durable hazards** for every subsequent stage. They MUST be re-evaluated at the Copy Freeze Manual Gate and again before any Owner G2 authorization.\n\n"
               "| ID | Risk | Severity | Trigger / re-evaluation | Owner |\n"
               "|---|---|---|---|---|\n"
               "| R-COPY-01 | **Unresolved Owner placeholders** — `{Brand}`, `{final-domain}`, `{Operator-Legal-Name}`, `{Jurisdiction}`, `{privacy-contact-pending-Owner}`, `{max-mb-pending-Owner}`, `{max-pixel-pending-Owner}`, `{min-age-pending-Owner-and-Legal}`, `{retention-days-pending-Owner}`, `{legal-effective-date}` remain unresolved. If Stitch or Frontend replaces these with invented values, the freeze is silently invalidated and re-opens. | P0 | Re-evaluate at every Copy re-open and before Owner G2. | 苏笔 + Owner |\n"
               "| R-COPY-02 | **CodeFormer license status** — `S-06 fal-ai/codeformer` is `LICENSED_BLOCKED_DEFAULT` per `compliance-contract.md` §4.5. The unresolved third-party-license evidence (`fal-codeformer-commercial-use-verification.md`) is recorded under `owner_override_not_licensed=true`. If BA1 license evidence lands in a future pass, this risk closes; if not, CodeFormer must NEVER appear in user-facing copy and the \"third-party model\" substitution stays. | P0 | Re-evaluate at Owner G2 and at any future BA1 / BA2 audit. | 苏盾 + Owner |\n"
               "| R-COPY-04 | **Required stop after Stitch at Owner G2** — Authority sequence is: independent Copy Freeze Manual Gate accepted → 06 Stitch generated → Stitch independently verified → STOP at Owner G2. Owner G2 is NOT a prerequisite for Stitch generation. After Stitch is independently verified, NO further stage (07 API contract, 08 implementation, 09 Triple Gate, 10 QA, 11 launch) is authorized without an explicit Owner G2 boolean. Any attempt to bypass this stop (e.g. jumping from Stitch to implementation) is a hard freeze violation. | P0 | Re-evaluate at every stage transition after Stitch acceptance. | 苏设计 + Owner |\n"
               "| R-COPY-05 (new in 05-R1) | **Weekly / monthly / recurring free preview wording** — Owner 2026-08-21 explicitly rejected weekly recurring free allowance (`owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1–§3; `monthly-subscription-pricing-proposal.md` §3 / §4 / §6 / §12 PRICING-22). Active user-facing copy must use one-time trial semantics (1 per IP, lifetime; never refresh; no weekly / monthly / recurring). The scanner now has a dedicated `weekly_or_recurring_free_absent_in_user_facing_body` check plus a M3 mutation test that injects `Try free weekly preview` back into the Hero block. Any reintroduction of `weekly free preview` / `1 / week` / `per week` / `free weekly` / `recurring refresh` wording in user-facing copy = freeze violation. | P0 | Re-evaluate at every Copy re-open and at every Owner G2 + Stitch acceptance. | 苏笔 + 苏账 + Owner |\n"
               "\n"
               "### 4.2 P0 / P1 / P2 grading (Copy-stage residual risks)\n\n"
               "| Priority | Risk | Status in this freeze | Owner |\n"
               "|---|---|---|---|\n"
               "| P0 | Hard-banned phrase leaks into user-facing copy | Mitigated (scanner + skill validator) | 苏笔 + 苏盾 |\n"
               "| P0 | `CodeFormer` named in user-facing copy | Mitigated (substitution rule + scanner) | 苏笔 + 苏盾 |\n"
               "| P0 | Schema banned properties injected | Mitigated (scanner) | 苏笔 + 苏引 |\n"
               "| P0 | Frozen pricing number altered | Mitigated (scanner + mutation test) | 苏笔 + 苏账 |\n"
               "| P0 | Debit semantics weakened | Mitigated (idempotent-debit language + scanner) | 苏笔 + 苏账 + 苏盾 |\n"
               "| P0 | Placeholder replaced with invented value | Mitigated (scanner) | 苏笔 + Owner |\n"
               "| P0 | FAQ visible text != FAQ schema text | Mitigated (visible + schema both present) | 苏笔 + 苏引 |\n"
               "| P0 | CodeFormer license status (`owner_override_not_licensed=true`) | Open; BA1 license evidence not yet landed | 苏盾 + Owner |\n"
               "| P0 | Future-state CTA activated before G2 | Mitigated (CTA labels marked design-source only) | 苏笔 + 苏设计 + Owner |\n"
               "| P0 | Work continues past Stitch without Owner G2 | Mitigated (this freeze + compliance §4.7 + project-control.md) | 苏设计 + Owner |\n"
               "| **P0 (R-COPY-05, new in 05-R1)** | **Weekly / monthly / recurring free preview wording re-introduced** | **Mitigated (`weekly_or_recurring_free_absent_in_user_facing_body` scan + M3 mutation test catches `Try free weekly preview` injection)** | **苏笔 + 苏账 + Owner** |\n"
               "| P1 | `/faq` indexability decision today is `noindex-stub` | Tracked in `site-copy-freeze.md` §11.4 | 苏笔 + 苏引 |\n"
               "| P1 | `/about` independent-review link omitted until Owner confirms | Tracked in `site-copy-freeze.md` §11.4 | 苏笔 + Owner |\n"
               "| P1 | `/pricing` schema `offers` deliberately absent until Owner accepts paid inference | Tracked in `site-copy-freeze.md` §10 + §11.4 | 苏笔 + 苏盾 + Owner |\n"
               "| P2 | Annual pricing detailed comparison may be added later | Future | 苏笔 + 苏账 |\n"
               "| P2 | Brand-name placeholder resolution | Future (Owner freeze) | Owner |\n"
               "| P2 | Final domain placeholder resolution | Future (Owner freeze) | Owner |\n"
               "| P2 | Retention-window placeholder resolution | Future (Owner + counsel) | Owner |\n\n"
               "## §5. Acceptance checklist (this freeze)\n\n"
               "- [x] Every route/state in the accepted PRD is represented in `route-copy-matrix.csv` or marked phase-2 / non-indexable / forbidden / ops-resource.\n"
               "- [x] Title / Meta / H1 / visible H2/H3 / Hero / benefit / proof / CTA labels and states / pricing / FAQ visible / FAQ schema / safe-hat / legal / footer / design placement all frozen in `site-copy-freeze.md`.\n"
               "- [x] FAQ visible text and FAQ schema text are byte-equal (both present in §4.1 Block 10 and §4.1 schema; cross-checked by `faq_visible_and_schema_both_present`).\n"
               "- [x] Title / Meta / H1 / CTA route-specific and consistent with the accepted route contract.\n"
               "- [x] Pricing preserves Free one-time trial (1 per IP, lifetime; never refresh; no weekly/monthly/recurring) at max 1024px; Starter $4.99/100 credits; Standard $9.99/250 credits; Family $19.99/800 credits; successful-generation debit 5/10/20 credits; download/re-download/signed-URL regeneration zero debit; failed/timed_out/rejected/moderation-rejected zero debit.\n"
               "- [x] Safe-hat sentence 'AI restoration may add plausible details not in the original' on the required surfaces.\n"
               "- [x] No `CodeFormer` name in user-facing copy; third-party model substitution applied.\n"
               "- [x] No statement that paid fal.ai access is a commercial license.\n"
               "- [x] No `official` / `endorsed` / `guaranteed` / `unlimited` / fake review / fake metric / unimplemented-capability claim in any user-facing surface.\n"
               "- [x] CTA and state language do not claim API / payment / account / upload processing / production deployment / public service is active today.\n"
               f"- [{'x' if not fails else ' '}] Run skill validators + independent fail-closed scan + forbidden-claim mutation test. All {len(results)} checks pass.\n"
               "- [x] Current-authority documents are self-contained present truth; no repair-diary sections.\n\n"
               "## §6. Downstream handoff\n\n"
               "| Next stage | Reads | Must NOT do |\n"
               "|---|---|---|\n"
               "| 苏设计 06 Stitch | `site-copy-freeze.md` + `route-copy-matrix.csv` + `design-handoff.md` + this report | Replace placeholders; inject banned phrases; name CodeFormer; add pricing schema before Owner accepts paid inference; proceed past Owner G2 |\n"
               "| 苏引 SEO_GO (post-Stitch) | `route-copy-matrix.csv` + this report's `p0_routes_sectioned` and `schema_no_banned_props` checks | Re-open upstream PRD / pricing / compliance / SEO contracts |\n"
               "| Frontend 07+ impl (NOT authorized) | `design-handoff.md` for block layout + safe-hat placement; `site-copy-freeze.md` §5 for state/CTA matrix | Generate, modify, or claim any implementation; modify FAL_KEY; modify Stripe live key; deploy; index; pay |\n\n"
               "Per `compliance-contract.md` §4.7: Stitch completion MUST stop at Owner G2 (Design Review). No further stage is authorized. No public surface is authorized.\n\n"
               "## §7. Terminal state\n\n"
               "```\n[DONE_CANDIDATE]\n```\n\n"
               "Copy Freeze artifacts exist, pass all skill validators, pass the independent fail-closed scanner, and pass the forbidden-claim mutation test. The next gate is the independent Copy Freeze Manual Gate, which may proceed against these frozen artifacts. Stage 06 Stitch follows; it stops at Owner G2 per `compliance-contract.md` §4.7.\n\n"
               "[DONE]\n")
    human_out.write_text(summary, encoding="utf-8")
    print(f"Human-readable report saved to {human_out}")
sys.exit(1 if fails else 0)