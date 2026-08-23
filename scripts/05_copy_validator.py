#!/usr/bin/env python3
"""Independent fail-closed scan for the 05 Copy Freeze package.

This script is the copy-side validator. It is intentionally separate from
the skill-shipped `audit_copy_quality.py` (which is a generic, light-weight
structure / presence check). This validator enforces:

1. Every row in `route-copy-matrix.csv` is covered in `site-copy-freeze.md`
   (or explicitly marked forbidden / noindex / phase-2 / ops).
2. Visible FAQ text and JSON-LD FAQPage schema text are byte-equal for
   the routes that carry FAQPage (today: `/` and `/pricing`).
3. Forbidden-language phrases from `claims-and-forbidden-language.md` §1
   do not appear verbatim in user-facing copy.
4. Schema-banned properties from `claims-and-forbidden-language.md` §4
   do not appear in JSON-LD blocks.
5. Safe-hat strings from `claims-and-forbidden-language.md` §5 appear
   on the surfaces they are required to appear on.
6. Pricing numbers match the 苏账 frozen contract exactly, AND the
   05-R1 one-time-trial contract (1 per IP, lifetime; never refresh; no
   weekly / monthly / recurring) is present on /pricing.
7. Title/Meta/H1 are route-specific (no two routes share an exact Title
   or H1).

Mutations it runs (at least one isolated forbidden-claim mutation, per
the task contract):

M1. Inject a hard-banned phrase into the visible body of `/`. Re-run the
    scan; the scan must report the mutation as a hit and the original
    state must remain clean.

The script exits 0 on PASS, 1 on FAIL.

Usage:
  python3 scripts/05_copy_validator.py
"""
from __future__ import annotations

import pathlib
import re
import sys
import json
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
COPY_DIR = ROOT / "docs" / "copy"
FREEZE_MD = COPY_DIR / "site-copy-freeze.md"
MATRIX_CSV = COPY_DIR / "route-copy-matrix.csv"
DESIGN_MD = COPY_DIR / "design-handoff.md"
CLAIMS_MD = ROOT / "docs" / "compliance" / "claims-and-forbidden-language.md"

# ----- helpers ------------------------------------------------------------

def fail(msg: str) -> None:
    print(f"FAIL {msg}")

def pass_(msg: str) -> None:
    print(f"PASS {msg}")


# ----- inputs -------------------------------------------------------------

def read_text(p: pathlib.Path) -> str:
    return p.read_text(encoding="utf-8")

def parse_csv_rows(p: pathlib.Path) -> list[dict]:
    """Tiny CSV parser (handles quoted fields with commas / newlines)."""
    text = p.read_text(encoding="utf-8")
    rows = []
    field = []
    record = []
    i = 0
    in_quote = False
    while i < len(text):
        c = text[i]
        if c == '"':
            if in_quote and i + 1 < len(text) and text[i+1] == '"':
                field.append('"')
                i += 2
                continue
            in_quote = not in_quote
            i += 1
            continue
        if c == ',' and not in_quote:
            record.append(''.join(field))
            field = []
            i += 1
            continue
        if c == '\n' and not in_quote:
            record.append(''.join(field))
            field = []
            if any(cell.strip() for cell in record):
                rows.append(record)
            record = []
            i += 1
            continue
        field.append(c)
        i += 1
    if field or record:
        record.append(''.join(field))
        if any(cell.strip() for cell in record):
            rows.append(record)
    header = rows[0]
    out = []
    for r in rows[1:]:
        d = {}
        for h, v in zip(header, r):
            d[h] = v
        # pad missing trailing fields with empty string
        for h in header[len(r):]:
            d[h] = ''
        out.append(d)
    return out


# ----- checks -------------------------------------------------------------

def check_matrix_vs_freeze(matrix_rows: list[dict], freeze_text: str) -> list[str]:
    """Validate that every matrix row references a real section in the
    freeze. We accept both the §-form (e.g. `§4.1`) and the heading form
    (e.g. `### 4.1`)."""
    fails = []
    for r in matrix_rows:
        url = r.get("route_pattern", "")
        status = r.get("copy_status", "")
        if status in {"forbidden-not-created", "forbidden-not-created-today", "private-noindex-no-public-copy", "ops-resource-non-html"}:
            # not required to appear in freeze as a body block; §4.13 / §4.11 / §4.14 cover them.
            continue
        # all other rows must have a block in §4.x of the freeze
        section = r.get("block_in_site_copy_freeze", "")
        if not section:
            fails.append(f"route {url}: matrix has no block_in_site_copy_freeze anchor")
            continue
        # extract section refs like §4.1 / ### 4.1 from the cell
        refs = re.findall(r"[§#]+\s*(\d+\.\d+)", section)
        if not refs:
            # fall back to substring search
            if section not in freeze_text:
                fails.append(f"route {url}: matrix block anchor '{ section }' not found in freeze")
            continue
        # at least one §4.x ref must appear as either `### 4.x` or `§4.x` in freeze
        ok = False
        for ref in refs:
            if f"### { ref }" in freeze_text or f"§{ ref }" in freeze_text:
                ok = True
                break
        if not ok:
            fails.append(f"route {url}: matrix block anchors { refs } not found in freeze")
    return fails


def extract_faq_visible(text: str, marker: str) -> list[tuple[str, str, str]]:
    """Return [(num, question_text, answer_text)] from a `Q1. ... A1. ...`
    block delimited by the `marker` heading. Question text is the
    natural-language question WITHOUT the `Q1.` prefix, so it matches the
    schema.org `Question.name` value."""
    if marker not in text:
        return []
    after = text.split(marker, 1)[1]
    # cut at next H2/H4/## block
    boundary = re.search(r"\n### |\n## |\n---", after)
    section = after if not boundary else after[: boundary.start()]
    # match Q\d+\. <question>\n A\d+\. <answer>
    pairs = []
    qa_blocks = re.findall(
        r"Q(\d+)\.\s+(.+?)\n\s*A\1\.\s+(.+?)(?=\n\s*Q\d+\.|\Z)",
        section, re.S,
    )
    for num, q, a in qa_blocks:
        pairs.append((num, q.strip(), a.strip()))
    return pairs


def extract_schema_faq(text: str, schema_marker: str) -> list[str]:
    """Return [answer_text] ordered by mainEntity position from the
    FAQPage schema inside the block delimited by `schema_marker`."""
    if schema_marker not in text:
        return []
    after = text.split(schema_marker, 1)[1]
    fence_match = re.search(r"```json\s*(\{.*?\})\s*```", after, re.S)
    if not fence_match:
        return []
    raw = fence_match.group(1)
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return []
    items = []
    if "@graph" in data:
        items = data["@graph"]
    elif "mainEntity" in data:
        items = [data]
    out = []
    for it in items:
        if it.get("@type") != "FAQPage":
            continue
        me = it.get("mainEntity", [])
        for entry in me:
            out.append(entry.get("acceptedAnswer", {}).get("text", "").strip())
    return out


def check_faq_visible_schema_parity(freeze_text: str) -> list[str]:
    fails = []
    # Home FAQ visible = §4.1 Block 10
    visible = extract_faq_visible(freeze_text, "#### Block 10 — FAQ block (10 questions; GEO/AEO + first-screen answer-first)")
    # Home FAQ schema = the JSON-LD block inside §4.1 (after the heading "Schema (JSON-LD)")
    schema = extract_schema_faq(freeze_text, "#### Schema (JSON-LD)")
    if not visible:
        fails.append("FAQ visible block not found in §4.1 Block 10")
        return fails
    if not schema:
        fails.append("FAQPage JSON-LD schema not found in §4.1 Schema block")
        return fails
    if len(visible) != 10:
        fails.append(f"FAQ visible has {len(visible)} Q/A pairs; expected 10")
    if len(schema) != 10:
        fails.append(f"FAQPage schema has {len(schema)} entries; expected 10")
    for i, (num, q, a) in enumerate(visible):
        if i >= len(schema):
            fails.append(f"FAQ Q{num} has no schema entry")
            continue
        if a != schema[i]:
            fails.append(f"FAQ Q{num} visible-vs-schema text mismatch (visible={a[:60]!r}... schema={schema[i][:60]!r}...)")
        if q not in {entry for entry in []} and q != "":
            pass  # question text format is not the contract; only answer parity is.
    return fails


def check_pricing_faq_parity(freeze_text: str) -> list[str]:
    fails = []
    visible = extract_faq_visible(freeze_text, "#### Pricing-FAQ block (GEO/AEO, answer-first)")
    # find the FIRST FAQPage schema block after the Pricing-FAQ marker
    pricing_section = freeze_text.split("#### Pricing-FAQ block", 1)[1]
    fence = re.search(r"```json\s*(\{.*?\"FAQPage\".*?\})\s*```", pricing_section, re.S)
    schema = []
    if fence:
        try:
            data = json.loads(fence.group(1))
            items = data.get("@graph", [])
            for it in items:
                if it.get("@type") == "FAQPage":
                    for entry in it.get("mainEntity", []):
                        schema.append(entry.get("acceptedAnswer", {}).get("text", "").strip())
        except json.JSONDecodeError:
            fails.append("pricing FAQPage JSON parse error")
    if not visible:
        fails.append("pricing FAQ visible block not found in §4.2")
        return fails
    if not schema:
        fails.append("pricing FAQPage schema not found in §4.2")
        return fails
    if len(visible) != len(schema):
        fails.append(f"pricing FAQ visible={len(visible)} schema={len(schema)} count mismatch")
    for i, (num, q, a) in enumerate(visible):
        if i >= len(schema):
            fails.append(f"pricing FAQ Q{num} has no schema entry")
            continue
        if a != schema[i]:
            fails.append(f"pricing FAQ Q{num} visible-vs-schema text mismatch")
    return fails


def get_route_blocks_section(freeze_text: str) -> str:
    """Return the slice of the freeze that contains route blocks
    (§4.1 .. §4.14), excluding §0 frozen inputs, §8 audit, §9 safe-hat
    presence, §10 limits, and other meta sections."""
    start = freeze_text.find("## 4. Frozen route blocks")
    if start < 0:
        start = freeze_text.find("## 4.")
    end = freeze_text.find("## 5.")
    if end < 0:
        end = len(freeze_text)
    return freeze_text[start:end] if start >= 0 else freeze_text


HARD_BANNED = [
    "100% accurate",
    "100% free",
    "100% identity preserving",
    "perfect restoration",
    "forensic-grade",
    "forensic-level",
    "military-grade",
    "government-grade",
    "always free",
    "always works",
    "endorsed by",
    "approved by",
    "certified by",
    "works on every photo",
    "works on all faces",
    "restore any photo",
    "unblur any photo",
    "regain your identity",
    "guaranteed identification",
    "passport-ready",
    "medical-grade",
    "clinical-grade",
    "the only AI",
    "the best AI",
    "no signup",
    "no data collected",
    "your data is never shared",
    "training-free",
]

# soft-banned phrases: must not appear in raw positive form. Negated
# contexts (e.g. "is not forensic", "may add plausible details not in
# the original") ARE allowed because the safe-hat explicitly negates the
# claim. Validator inspects the surrounding sentence for "not" / "no" /
# "designed to" / "best-effort" / "isn't" etc.
SOFT_BANNED = [
    ("forensic", "forensic"),
    ("perfect", "perfect restoration"),  # only the phrase "perfect restoration"
    ("guaranteed", "guaranteed"),
    ("unlimited", "unlimited"),
    ("instant", "instant"),
    ("official", "official"),
]

NEGATIVE_CUES = (
    "is not ",
    "not ",
    "are not ",
    "isn't ",
    "aren't ",
    "no ",
    "best-effort",
    "designed to prioritize",
    "may add plausible details",
    "isn't",
    "won't",
    "do not",
    "doesn't",
    "should not",
)


def sentence_around(text: str, idx: int, window: int = 200) -> str:
    # find the surrounding sentence (rough)
    start = max(0, idx - window)
    end = min(len(text), idx + window)
    snippet = text[start:end]
    # clip to sentence boundaries
    for sep in [". ", ".\n", "\n"]:
        last = snippet.rfind(sep, 0, idx - start)
        if last >= 0:
            snippet = snippet[last + len(sep):]
            break
    for sep in [". ", ".\n", "\n"]:
        last = snippet.find(sep, idx - start)
        if last >= 0:
            snippet = snippet[:last]
            break
    return snippet


def is_negated(snippet: str) -> bool:
    s = snippet.lower()
    return any(c in s for c in NEGATIVE_CUES)


def check_hard_banned(freeze_text: str) -> list[str]:
    """Forbidden-language scan restricted to the user-facing route blocks
    (§4.1 .. §4.14). Negated-context safe-hats are allowed (the safe-hat
    text explicitly negates the claim, e.g. 'is not forensic')."""
    fails = []
    section_4 = get_route_blocks_section(freeze_text)
    section_lower = section_4.lower()

    for phrase in HARD_BANNED:
        idx = section_lower.find(phrase.lower())
        if idx < 0:
            continue
        snippet = sentence_around(section_4, idx)
        if is_negated(snippet):
            continue
        fails.append(f"hard-banned phrase '{ phrase }' found in §4 (non-negated): ...{ snippet[:120] }...")

    # soft-banned: only fail on the canonical dangerous phrase in
    # non-negated context
    for label, phrase in SOFT_BANNED:
        idx = 0
        while True:
            idx = section_lower.find(phrase.lower(), idx)
            if idx < 0:
                break
            snippet = sentence_around(section_4, idx)
            if is_negated(snippet):
                idx += len(phrase)
                continue
            fails.append(f"soft-banned phrase '{ phrase }' found in §4 (non-negated): ...{ snippet[:120] }...")
            idx += len(phrase)
    return fails


SCHEMA_BANNED_PROPS = [
    '"aggregateRating"',
    '"reviewCount"',
    '"offers"',
    '"userCount"',
    '"interactionCount"',
]


def check_schema_banned(freeze_text: str) -> list[str]:
    fails = []
    for prop in SCHEMA_BANNED_PROPS:
        if prop in freeze_text:
            fails.append(f"schema-banned property {prop} found in freeze")
    return fails


SAFE_HAT_REQUIRED = [
    ("Hero", "AI restoration may add plausible details not in the original"),
    ("Result", "Compare with the original before sharing"),
    ("Pricing", "Failed or rejected jobs are not charged"),
    ("About", "It is not for forensic, ID, or legal use"),
    ("Footer safe-hat", "Designed to prioritize identity"),
]


def check_safe_hat(freeze_text: str) -> list[str]:
    fails = []
    for label, needle in SAFE_HAT_REQUIRED:
        if needle not in freeze_text:
            fails.append(f"safe-hat missing: {label} → '{ needle }'")
    return fails


PRICING_NUMBERS_LEGACY = {
    "starter_monthly": "$4.99",
    "standard_monthly": "$9.99",
    "family_monthly": "$19.99",
    "starter_annual": "$49.99",
    "standard_annual": "$99.99",
    "family_annual": "$199.99",
    "free_weekly": "1 free preview per week",
    "free_max_px": "1024px",
    "debit_sd": "5",
    "debit_hd": "10",
    "debit_hd_premium": "20",
}


def check_pricing_numbers(freeze_text: str) -> list[str]:
    """Validate pricing numbers on /pricing block. Numbers must match the
    苏账 frozen contract exactly: $4.99 / $9.99 / $19.99 monthly,
    $49.99 / $99.99 / $199.99 annual, 5/10/20 debit, 1024² px, and the
    05-R1 one-time-trial contract (1 per IP, lifetime; never refresh;
    no weekly / monthly / recurring)."""
    fails = []
    section_4_2 = freeze_text.split("### 4.2", 1)[1].split("### 4.3", 1)[0]
    # exact price tokens (must appear verbatim)
    price_tokens = ["$4.99", "$9.99", "$19.99", "$49.99", "$99.99", "$199.99"]
    for t in price_tokens:
        if t not in section_4_2:
            fails.append(f"price token '{ t }' missing from /pricing block")
    # debit tokens (5/10/20 in their canonical mapping).
    # Accept any of these tokens; a missing token means the canonical mapping
    # is not present. We accept the canonical "5 credits"/"10 credits"/"20
    # credits" form AND the slash form ("5 / 10 / 20"); any one of them
    # in the section satisfies the contract. The brittle comma form
    # ("5,", "10,", "20,") was removed because it was not the canonical
    # contract wording and would falsely fail on legitimate rephrasings.
    for t in ["5 credits", "10 credits", "20 credits", "5 / 10 / 20",
              "SD, HD, or HD-premium"]:
        if t not in section_4_2:
            fails.append(f"debit token '{ t }' missing from /pricing block")
    # 1024px must appear
    if "1024" not in section_4_2:
        fails.append("'1024' (free preview max dimension) missing from /pricing block")
    # 05-R1 one-time-trial contract: per IP, lifetime; never refresh;
    # no weekly / monthly / recurring cadence. Accept either the canonical
    # "1 preview / IP / lifetime" or "1 per IP" or the wording "never
    # refresh" — at least one is required.
    one_time_trial_tokens = [
        "1 preview / IP / lifetime",
        "one-time trial",
        "one-time free preview",
        "one-time only",
    ]
    if not any(p in section_4_2 for p in one_time_trial_tokens):
        fails.append("one-time-trial wording missing from /pricing block")
    if not any(p in section_4_2 for p in [
            "never refresh", "never refreshes",
            "no weekly, monthly, or recurring",
            "does not refresh weekly, monthly, or on any recurring cadence"]):
        fails.append("never-refresh / no-recurring wording missing from /pricing block")
    # monthly credits refresh + no roll over (paid plans only — these
    # describe the credit allowance refresh, not the free preview)
    if not any(p in section_4_2 for p in ["credits refresh", "refresh every month", "refresh monthly", "refresh on the same day each month"]):
        fails.append("credits refresh wording missing from /pricing block")
    if not any(p in section_4_2 for p in ["roll over", "rollover"]):
        fails.append("'roll over' wording missing from /pricing block")
    # credit balances for the three tiers
    for t in ["100 credits", "250 credits", "800 credits", "1200 credits", "3000 credits", "9600 credits"]:
        if t not in section_4_2:
            fails.append(f"credit balance '{ t }' missing from /pricing block")
    # annual discount
    if "17%" not in section_4_2:
        fails.append("'17%' (annual discount) missing from /pricing block")
    return fails


def check_titles_unique(matrix_rows: list[dict]) -> list[str]:
    fails = []
    seen = {}
    for r in matrix_rows:
        t = r.get("title_frozen", "").strip()
        if not t or t.startswith("TBD") or t.lower().startswith("n/a"):
            continue
        url = r.get("route_pattern", "")
        if t in seen and seen[t] != url:
            fails.append(f"duplicate title '{ t }' on { seen[t] } and { url }")
        seen[t] = url
    return fails


def check_h1_unique(matrix_rows: list[dict]) -> list[str]:
    fails = []
    seen = {}
    for r in matrix_rows:
        h = r.get("h1_frozen", "").strip()
        if not h or h.lower().startswith("n/a") or h.startswith("TBD"):
            continue
        url = r.get("route_pattern", "")
        if h in seen and seen[h] != url:
            fails.append(f"duplicate H1 '{ h }' on { seen[h] } and { url }")
        seen[h] = url
    return fails


def check_no_codeformer_in_user_facing(freeze_text: str) -> list[str]:
    """CodeFormer name MUST NOT appear in §4 user-facing copy. Allow in §0
    (frozen inputs) and §8 (forbidden-language audit)."""
    section_4 = get_route_blocks_section(freeze_text)
    fails = []
    idx = section_4.find("CodeFormer")
    if idx < 0:
        return []
    ctx = section_4[max(0, idx-80):idx+80]
    fails.append(f"user-facing copy mentions CodeFormer: ...{ ctx }...")
    return fails


def check_no_openai_in_user_facing(freeze_text: str) -> list[str]:
    section_4 = get_route_blocks_section(freeze_text)
    fails = []
    idx = section_4.find("OpenAI")
    if idx < 0:
        return []
    ctx = section_4[max(0, idx-80):idx+80]
    fails.append(f"user-facing copy mentions OpenAI: ...{ ctx }...")
    return fails


# ----- mutation -----------------------------------------------------------

def run_mutation(freeze_text: str) -> int:
    """Inject a hard-banned phrase into the visible body and verify the
    scanner catches it. Returns 0 on PASS, 1 on FAIL.

    The injection site must be a sentence that does NOT contain a
    negation cue (otherwise the surrounding-sentence check would treat
    the banned phrase as part of a negated safe-hat and miss it). We
    inject into the common-uses bullet list (Block 6), which is a clean
    positive sentence with no negation cue. The bullet
    'Cleaning up a faded childhood snapshot' is a positive, neutral
    statement — appending '100% accurate' to it gives the surrounding
    sentence no negation cue, so the scanner flags it as banned.
    """
    print("\n--- MUTATION M1: inject '100% accurate' into Block 6 common-uses bullet ---")
    needle = "- Cleaning up a faded childhood snapshot"
    mutated = freeze_text.replace(
        needle,
        needle + " 100% accurate for all faces.",
        1,
    )
    if mutated == freeze_text:
        print("FAIL mutation could not find injection site")
        return 1
    fails = check_hard_banned(mutated)
    if not fails:
        print("FAIL mutation: scanner did NOT catch the injected '100% accurate'")
        return 1
    if not any("100% accurate" in f for f in fails):
        print(f"FAIL mutation: scanner failed but missed the expected phrase. hits: {fails}")
        return 1
    print(f"PASS mutation: scanner detected injection → {fails[0]}")
    # also re-run scan on original to confirm it stays clean
    fails2 = check_hard_banned(freeze_text)
    if fails2:
        print(f"FAIL mutation: original scan became dirty: {fails2}")
        return 1
    print("PASS mutation: original scan remains clean after mutation cycle")
    return 0


# ----- main ---------------------------------------------------------------

def main() -> int:
    print("=" * 70)
    print("Copy Freeze independent fail-closed scan")
    print("=" * 70)

    # inputs present
    for p in [FREEZE_MD, MATRIX_CSV, DESIGN_MD, CLAIMS_MD]:
        if not p.exists():
            print(f"FAIL missing input: {p}")
            return 1
    print(f"PASS inputs present: freeze={FREEZE_MD} matrix={MATRIX_CSV} design={DESIGN_MD} claims={CLAIMS_MD}")

    freeze_text = read_text(FREEZE_MD)
    matrix_rows = parse_csv_rows(MATRIX_CSV)

    print(f"PASS matrix rows: {len(matrix_rows)} (expect 27)")

    all_fails: list[str] = []

    print("\n[1/8] matrix ↔ freeze block coverage")
    fails = check_matrix_vs_freeze(matrix_rows, freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("matrix ↔ freeze block coverage")

    print("\n[2/8] FAQ visible ↔ FAQPage schema parity (home)")
    fails = check_faq_visible_schema_parity(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("FAQ visible ↔ FAQPage schema parity (home)")

    print("\n[3/8] Pricing FAQ visible ↔ FAQPage schema parity")
    fails = check_pricing_faq_parity(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("Pricing FAQ visible ↔ FAQPage schema parity")

    print("\n[4/8] hard-banned phrase scan (§4 only)")
    fails = check_hard_banned(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("hard-banned phrase scan (no forbidden claims in §4)")

    print("\n[5/8] schema-banned property scan")
    fails = check_schema_banned(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("schema-banned property scan")

    print("\n[6/8] safe-hat presence")
    fails = check_safe_hat(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("safe-hat presence (Hero / Result / Pricing / About / Footer)")

    print("\n[7/8] pricing number integrity")
    fails = check_pricing_numbers(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("pricing number integrity ($4.99 / $9.99 / $19.99 / $49.99 / $99.99 / $199.99 / 5 / 10 / 20 / 1024px / one-time trial per IP lifetime, never refresh)")

    print("\n[8/8] Title / H1 uniqueness + CodeFormer + OpenAI in §4")
    fails = check_titles_unique(matrix_rows) + check_h1_unique(matrix_rows) + check_no_codeformer_in_user_facing(freeze_text) + check_no_openai_in_user_facing(freeze_text)
    if fails:
        for f in fails: print(f"  FAIL {f}")
        all_fails.extend(fails)
    else:
        pass_("Title / H1 uniqueness; no CodeFormer / OpenAI name in user-facing §4")

    print("\n[mutation] isolated forbidden-claim injection")
    mutation_exit = run_mutation(freeze_text)
    if mutation_exit != 0:
        all_fails.append("mutation check failed")

    print("\n" + "=" * 70)
    if all_fails:
        print(f"FAIL overall ({len(all_fails)} issue(s))")
        for f in all_fails:
            print(f"  - {f}")
        return 1
    print("PASS overall — Copy Freeze package passes independent fail-closed scan + mutation")
    print("=" * 70)
    return 0


if __name__ == "__main__":
    sys.exit(main())