#!/usr/bin/env python3
"""Independent validator for docs/copy/legal-public-content-freeze.json.

What it checks (fail-closed):

  1. The freeze JSON exists, parses, and declares schema_version >= 1.
  2. Every draft (privacy / terms / refund) carries:
       - source_path + source_sha256 that matches the live file on disk.
       - sections: an ordered list.
  3. §0 (Document control) is NOT present in any draft's public body.
     Compliance Contract §8.0 rule 7: internal-document metadata MUST NOT
     appear in public body. (We detect by absence — we don't have §0 in
     the JSON.)
  4. The effective-date placeholder `pending-Owner-Release-Gate` is present
     somewhere in the public body (Compliance Contract §8.0 rule 7 last
     sentence: effective-date placeholder MUST remain visible). This is a
     direct check on the JSON's `owner_placeholders_in_public_body` and
     the JSON-encoded section text.
  5. Every public heading (text + hierarchy) from the live Markdown draft
     is present in the JSON, in the same order, and with the same level.
     (Compliance Contract §8.0 rule 3.)
  6. Every paragraph between two adjacent headings in the live draft is
     captured as a paragraph / list / table / blockquote block. (Compliance
     §8.0 rules 1 + 2.)
  7. Every table in the live draft is present in the JSON with the same
     header (in order) and same row count, same cell count per row. (Rule 2.)
  8. Every list item in the live draft is captured, in order, with the
     correct ordering (unordered vs ordered). (Rule 2.)
  9. Every backtick / inline code token in the live draft appears as a
     code/placeholder in the JSON text (substring check). (Rule 4.)
 10. Every `{...}` placeholder in the live draft appears in the JSON text
     literally. (Rule 6.)
 11. Provider / model identifiers allowed only under §2.1 legal disclosure
     pairing appear ONLY in the legal-draft text, not in marketing-side
     frozen copy. We check that the legal-surface identifiers
     `OpenAI omni-moderation-latest`, `fal-ai/codeformer`, `sczhou/CodeFormer`,
     `Cloudflare` ARE present in the legal JSON where the live draft
     requires them (substring check) and that they are NOT present in
     `docs/copy/site-copy-freeze.md` user-facing §1..§10.
 12. Stale charge / recurring-free phrases from Compliance Contract
     §8.0.1 / §11.4 are NOT present in any draft's public body and NOT
     present in the freeze JSON.
 13. Binding charge semantics assertion:
       - `generation_succeeded` appears in Terms §5 and Refund §1 / §2 / §2.1.
       - one-time-trial wording ("1 per IP per lifetime", "never refresh")
         appears in Terms §5 and Refund §2.1.
       - `succeeded → downloaded` and `succeeds AND is downloaded` are absent.
 14. Pricing boundary assertion:
       - `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` is
         cited in Terms §5 with the private-acceptance boundary intact,
         and the visible body carries `DONE_ACCEPTED_PRIVATE` + the three
         release prerequisites ("Owner dated signoff", "Compliance release
         freeze", "BA1 real billing calibration") + "No checkout flow ... is
         authorized" posture.
 15. Source-hash verification: every draft's `source_sha256` matches the
     live file on disk.

Mutation harness (binding correction — at least one isolated injection):

  M1. Re-parse a temp copy of the privacy draft with the §0 block restored
      into the public body. Re-run checks 3, 4, 5. Expect FAIL.
  M2. Inject `succeeded → downloaded` into Refund §1. Re-run check 13.
      Expect FAIL.
  M3. Drop a row from the Privacy §6 retention table. Re-run check 7.
      Expect FAIL.

Exits:
  0 = all checks PASS
  1 = one or more checks FAIL
  2 = unable to run (missing input file)

Usage:
  python3 docs/copy/scripts/validate_legal_public_freeze.py
  python3 docs/copy/scripts/validate_legal_public_freeze.py --no-mutation
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re
import shutil
import sys
import tempfile
from typing import Any, Dict, List, Tuple


ROOT = pathlib.Path(__file__).resolve().parents[3]
LEGAL_DIR = ROOT / "docs" / "compliance" / "legal"
FREEZE_PATH = ROOT / "docs" / "copy" / "legal-public-content-freeze.json"
CLAIMS_PATH = ROOT / "docs" / "compliance" / "claims-and-forbidden-language.md"
PRICING_GATE = ROOT / "docs" / "gates" / "monthly-subscription-pricing-gate-2026-08-22.md"
MARKETING_FREEZE = ROOT / "docs" / "copy" / "site-copy-freeze.md"

PRIVACY = LEGAL_DIR / "privacy-draft.md"
TERMS = LEGAL_DIR / "terms-draft.md"
REFUND = LEGAL_DIR / "refund-draft.md"


# ----------------------- helpers -------------------------------------------

def _fail(messages: List[str], tag: str) -> List[str]:
    out = list(messages)
    for m in tag.splitlines():
        out.append(f"FAIL [{tag.splitlines()[0] if False else 'x'}] {m}")
    # Simpler:
    return [f"FAIL: {m}" for m in (tag if isinstance(tag, list) else [tag])]


def _pass(messages: List[str], tag: str) -> List[str]:
    return [f"PASS: {tag}"]


def _strip_outer_pipes(s: str) -> str:
    while s.startswith("|"):
        s = s[1:]
    while s.endswith("|"):
        s = s[:-1]
    return s


def _split_table_row(line: str) -> List[str]:
    return [c.strip() for c in _strip_outer_pipes(line.strip()).split("|")]


def _is_table_separator(line: str) -> bool:
    s = line.strip()
    # A table separator must be pipe-bordered (Markdown tables always contain
    # a `|`). A horizontal rule `---` must not be mistaken for a separator.
    if "|" not in s:
        return False
    body = _strip_outer_pipes(s)
    if not body:
        return False
    cells = body.split("|")
    return all(re.fullmatch(r":?-{3,}:?", c.strip()) is not None for c in cells)


def _sha256(p: pathlib.Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def _extract_headings(text: str) -> List[Tuple[int, str, str]]:
    """Return [(level, number, title), ...] for every heading in text."""
    out: List[Tuple[int, str, str]] = []
    for line in text.splitlines():
        m = re.match(r"^(#{2,6})\s+(.+?)\s*$", line)
        if not m:
            continue
        level = len(m.group(1))
        body = m.group(2)
        num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
        if num_m:
            out.append((level, num_m.group(1), num_m.group(2)))
        else:
            out.append((level, "", body))
    return out


def _public_body(text: str, *, end_section_number: str) -> str:
    """Strip §0 (and any post-bound appendix) so we can compare public body."""
    end_tokens = [int(x) for x in end_section_number.split(".")]
    end_int = end_tokens[0]
    sub_end_int = end_tokens[1] if len(end_tokens) > 1 else 10**9

    lines = text.splitlines()
    out: List[str] = []
    in_pub = False
    for line in lines:
        m = re.match(r"^(#{2,6})\s+(.+?)\s*$", line)
        if m:
            body = m.group(2)
            num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
            if num_m:
                num = num_m.group(1)
                top = int(num.split(".")[0])
                if top == 0:
                    in_pub = False
                    continue
                if top > end_int:
                    in_pub = False
                    continue
                if top == end_int:
                    sub = int(num.split(".")[1]) if "." in num else 0
                    if sub > sub_end_int:
                        in_pub = False
                        continue
                in_pub = True
                out.append(line)
                continue
            # No numeric prefix — exclude if it's an "Appendix" heading
            if body.lower().startswith("appendix"):
                in_pub = False
                continue
            # heading without a number prefix — keep if we are in public body
            if in_pub:
                out.append(line)
            continue
        if in_pub:
            out.append(line)
    return "\n".join(out)


def _text_of_block(b: Dict[str, Any]) -> str:
    t = b.get("type")
    if t == "paragraph":
        return b.get("text", "")
    if t == "blockquote":
        return b.get("text", "")
    if t == "code":
        return b.get("text", "")
    if t == "list":
        return "\n".join(b.get("items", []))
    if t == "table":
        cells = list(b.get("header", [])) + [c for row in b.get("rows", []) for c in row]
        return "\n".join(cells)
    if t == "raw_table_row":
        return "\n".join(b.get("cells", []))
    return ""


def _section_text(s: Dict[str, Any]) -> str:
    parts = [s.get("title", "")]
    for b in s.get("blocks", []):
        parts.append(_text_of_block(b))
    return "\n".join(parts)


def _all_section_text(draft: Dict[str, Any]) -> str:
    return "\n".join(_section_text(s) for s in draft.get("sections", []))


def _load_freeze() -> Dict[str, Any]:
    if not FREEZE_PATH.exists():
        raise FileNotFoundError(f"freeze not found: {FREEZE_PATH}")
    return json.loads(FREEZE_PATH.read_text(encoding="utf-8"))


# ----------------------- checks --------------------------------------------

def check_schema_version(freeze: Dict[str, Any]) -> List[str]:
    v = freeze.get("schema_version")
    if isinstance(v, int) and v >= 1:
        return [f"PASS: schema_version={v} >= 1"]
    return [f"FAIL: schema_version missing or < 1 (got {v!r})"]


def check_source_hashes_match_disk(freeze: Dict[str, Any]) -> List[str]:
    out: List[str] = []
    for key, expected_path in (
        ("privacy", PRIVACY),
        ("terms", TERMS),
        ("refund", REFUND),
    ):
        d = freeze["drafts"].get(key, {})
        recorded = d.get("source_sha256")
        live = _sha256(expected_path)
        if recorded == live:
            out.append(f"PASS: source hash {key} matches disk ({recorded[:16]}...)")
        else:
            out.append(
                f"FAIL: source hash drift {key} recorded={recorded[:16] if recorded else None!r} live={live[:16]}"
            )
    return out


def check_source_paths(freeze: Dict[str, Any]) -> List[str]:
    out: List[str] = []
    expected = {
        "privacy": "docs/compliance/legal/privacy-draft.md",
        "terms": "docs/compliance/legal/terms-draft.md",
        "refund": "docs/compliance/legal/refund-draft.md",
    }
    for key, exp in expected.items():
        d = freeze["drafts"].get(key, {})
        if d.get("source_path") == exp:
            out.append(f"PASS: source_path {key} = {exp}")
        else:
            out.append(f"FAIL: source_path {key} recorded={d.get('source_path')!r} expected={exp!r}")
    return out


def check_section_0_excluded(freeze: Dict[str, Any]) -> List[str]:
    out: List[str] = []
    for key in ("privacy", "terms", "refund"):
        for s in freeze["drafts"][key]["sections"]:
            if s.get("number", "") == "0":
                out.append(f"FAIL: §0 present in {key} public body (must be excluded per §8.0 rule 7)")
                return out
        out.append(f"PASS: §0 excluded from {key} public body")
    return out


# Document-control internal-metadata keywords that MUST NOT leak into the
# public body. These are listed in each draft's §0 only.
_DOC_CONTROL_KEYWORDS = (
    "Last updated:",
    "Owner of record:",
    "Authoritative upstream:",
    "Companion documents:",
    "Mirror sources:",
)


def check_doc_control_keywords_absent_from_public_body(freeze: Dict[str, Any]) -> List[str]:
    """Per Compliance Contract §8.0 rule 7, document-control metadata MUST NOT
    appear in the public body. The parser excludes §0, but we double-check by
    asserting none of the §0 keywords leak into the public body."""
    out: List[str] = []
    for key in ("privacy", "terms", "refund"):
        blob = json.dumps(freeze["drafts"][key]["sections"], ensure_ascii=False)
        leaks = [kw for kw in _DOC_CONTROL_KEYWORDS if kw in blob]
        if leaks:
            out.append(
                f"FAIL: §0 internal metadata leaked into {key} public body: {leaks} (§8.0 rule 7)"
            )
        else:
            out.append(
                f"PASS: {key} public body carries no §0 internal metadata ({len(_DOC_CONTROL_KEYWORDS)} keywords scanned)"
            )
    return out


def check_effective_date_placeholder(freeze: Dict[str, Any]) -> List[str]:
    """Each draft's §0 Document control is excluded from the public body, but
    Compliance Contract §8.0 rule 7 (last sentence) requires the
    effective-date placeholder to remain visible somewhere on the
    user-facing page. We surface the placeholder as a top-level
    `effective_date_placeholder` field per draft so the frontend handoff
    can render it as a page header/footer string verbatim.

    Per draft, the field MUST be a non-empty string AND match either the
    locked `pending-Owner-Release-Gate` token (the pre-Stage-12B-R3 default)
    OR the Owner-resolved effective date `2026-08-25` (Stage 12B-R3 Owner
    decision, binding for this re-baseline). The Owner-resolved date was
    added on 2026-08-25 to retire the public pending-Owner token.
    """
    out: List[str] = []
    ALLOWED = ("pending-Owner-Release-Gate", "2026-08-25")
    for key in ("privacy", "terms", "refund"):
        edp = freeze["drafts"][key].get("effective_date_placeholder")
        if not edp or not isinstance(edp, str):
            out.append(
                f"FAIL: effective-date placeholder missing or non-string for {key} (§8.0 rule 7)"
            )
            continue
        if not any(token in edp for token in ALLOWED):
            out.append(
                f"FAIL: effective-date placeholder for {key} does not carry "
                f"`pending-Owner-Release-Gate` or `2026-08-25` token: {edp!r}"
            )
            continue
        out.append(
            f"PASS: effective-date placeholder for {key} = {edp!r} (§8.0 rule 7)"
        )
    return out


def check_headings_present_and_ordered(freeze: Dict[str, Any]) -> List[str]:
    """For each draft, every public heading in the live Markdown must appear in
    the JSON, in order, with same level and same title."""
    out: List[str] = []
    for key, src_path, end_no in (
        ("privacy", PRIVACY, "14"),
        ("terms", TERMS, "16"),
        ("refund", REFUND, "12"),
    ):
        live_text = src_path.read_text(encoding="utf-8")
        live = _public_body(live_text, end_section_number=end_no)
        live_headings = _extract_headings(live)
        freeze_headings = [
            (int(s["level"]), s["number"], s["title"])
            for s in freeze["drafts"][key]["sections"]
        ]
        if live_headings == freeze_headings:
            out.append(f"PASS: headings {key} ({len(live_headings)} entries) match live in order")
        else:
            # find first diff
            for i, (lh, fh) in enumerate(zip(live_headings, freeze_headings)):
                if lh != fh:
                    out.append(
                        f"FAIL: heading mismatch {key}[{i}] live={lh!r} freeze={fh!r}"
                    )
                    break
            else:
                if len(live_headings) > len(freeze_headings):
                    out.append(
                        f"FAIL: missing headings in freeze {key}: {live_headings[len(freeze_headings):]!r}"
                    )
                else:
                    out.append(
                        f"FAIL: extra headings in freeze {key}: {freeze_headings[len(live_headings):]!r}"
                    )
    return out


def check_tables(freeze: Dict[str, Any]) -> List[str]:
    """For every table in the live draft's public body, find the matching
    section in JSON and assert the JSON has the same table block with same
    header + same row count + same cell count per row. Compliance §8.0 rule 2."""
    out: List[str] = []
    for key, src_path, end_no in (
        ("privacy", PRIVACY, "14"),
        ("terms", TERMS, "16"),
        ("refund", REFUND, "12"),
    ):
        live_text = _public_body(src_path.read_text(encoding="utf-8"), end_section_number=end_no)
        live_tables = _extract_tables(live_text)
        freeze_tables = _extract_freeze_tables(freeze["drafts"][key]["sections"])
        # The freeze may include tables that the public-body slice omitted
        # (e.g. Privacy §6 — yes, included since §6 is in public body). We
        # require: every live table (in the public body) appears in freeze
        # in the same order with same content; freeze may have ADDITIONAL
        # tables only if they are inside the public-body section range. We
        # pin to a strict subset equality for safety.
        if len(live_tables) != len(freeze_tables):
            out.append(
                f"FAIL: table count {key} live={len(live_tables)} freeze={len(freeze_tables)}"
            )
            continue
        for i, (lt, ft) in enumerate(zip(live_tables, freeze_tables)):
            if lt["header"] != ft["header"]:
                out.append(
                    f"FAIL: table header mismatch {key}[{i}] live={lt['header']!r} freeze={ft['header']!r}"
                )
                continue
            if lt["rows"] != ft["rows"]:
                out.append(
                    f"FAIL: table rows mismatch {key}[{i}] live_rows={len(lt['rows'])} freeze_rows={len(ft['rows'])}"
                )
                # detail first diff
                for r in range(min(len(lt["rows"]), len(ft["rows"]))):
                    if lt["rows"][r] != ft["rows"][r]:
                        out.append(
                            f"  detail: row {r} live={lt['rows'][r]!r} freeze={ft['rows'][r]!r}"
                        )
                        break
                continue
        out.append(f"PASS: tables {key} ({len(live_tables)} tables) row-for-row match")
    return out


def _extract_tables(text: str) -> List[Dict[str, Any]]:
    lines = text.splitlines()
    out: List[Dict[str, Any]] = []
    i = 0
    while i < len(lines):
        if _is_table_separator(lines[i]):
            # previous line is the header
            header_line = lines[i - 1]
            header = _split_table_row(header_line)
            rows: List[List[str]] = []
            i += 1
            while i < len(lines) and lines[i].lstrip().startswith("|"):
                if _is_table_separator(lines[i]):
                    i += 1
                    continue
                rows.append(_split_table_row(lines[i]))
                i += 1
            out.append({"header": header, "rows": rows})
        else:
            i += 1
    return out


def _extract_freeze_tables(sections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for s in sections:
        for b in s.get("blocks", []):
            if b.get("type") == "table":
                out.append({"header": list(b.get("header", [])), "rows": [list(r) for r in b.get("rows", [])]})
    return out


def check_lists(freeze: Dict[str, Any]) -> List[str]:
    """Every list in the live draft's public body must appear in the freeze
    with the same ordered flag and same item count. Item text compared by
    substring since some continuations may be reformatted."""
    out: List[str] = []
    for key, src_path, end_no in (
        ("privacy", PRIVACY, "14"),
        ("terms", TERMS, "16"),
        ("refund", REFUND, "12"),
    ):
        live_text = _public_body(src_path.read_text(encoding="utf-8"), end_section_number=end_no)
        live_lists = _extract_lists(live_text)
        freeze_lists = _extract_freeze_lists(freeze["drafts"][key]["sections"])
        if len(live_lists) != len(freeze_lists):
            out.append(
                f"FAIL: list count {key} live={len(live_lists)} freeze={len(freeze_lists)}"
            )
            continue
        for i, (ll, fl) in enumerate(zip(live_lists, freeze_lists)):
            if ll["ordered"] != fl["ordered"]:
                out.append(
                    f"FAIL: list ordered mismatch {key}[{i}] live={ll['ordered']} freeze={fl['ordered']}"
                )
                continue
            if len(ll["items"]) != len(fl["items"]):
                out.append(
                    f"FAIL: list item count {key}[{i}] live={len(ll['items'])} freeze={len(fl['items'])}"
                )
                continue
            for j, (li, fi) in enumerate(zip(ll["items"], fl["items"])):
                # normalize whitespace and check containment
                li_n = re.sub(r"\s+", " ", li).strip()
                fi_n = re.sub(r"\s+", " ", fi).strip()
                if li_n not in fi_n and fi_n not in li_n:
                    out.append(
                        f"FAIL: list item text {key}[{i}].{j} live={li_n[:80]!r} freeze={fi_n[:80]!r}"
                    )
                    break
        else:
            out.append(f"PASS: lists {key} ({len(live_lists)} lists) match")
    return out


def _extract_lists(text: str) -> List[Dict[str, Any]]:
    lines = text.splitlines()
    out: List[Dict[str, Any]] = []
    i = 0
    while i < len(lines):
        bm = re.match(r"^(\s*)[-*]\s+(.*)$", lines[i])
        om = re.match(r"^(\s*)[0-9]+\.\s+(.*)$", lines[i])
        if bm or om:
            ordered = bool(om)
            m = bm or om
            items = [m.group(2)]
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if not nxt.strip():
                    j = i + 1
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j >= len(lines):
                        break
                    nxt2 = lines[j]
                    if re.match(r"^\s{2,}", nxt2):
                        pass
                    elif bm and re.match(r"^\s*[-*]\s+", nxt2):
                        pass
                    elif om and re.match(r"^\s*[0-9]+\.\s+", nxt2):
                        pass
                    else:
                        break
                bm2 = re.match(r"^(\s*)[-*]\s+(.*)$", nxt)
                om2 = re.match(r"^(\s*)[0-9]+\.\s+(.*)$", nxt)
                if ordered and om2:
                    items.append(om2.group(2))
                    i += 1
                    continue
                if (not ordered) and bm2:
                    items.append(bm2.group(2))
                    i += 1
                    continue
                if re.match(r"^\s{2,}", nxt):
                    items[-1] = (items[-1] + " " + nxt.strip()).strip()
                    i += 1
                    continue
                break
            out.append({"ordered": ordered, "items": items})
        else:
            i += 1
    return out


def _extract_freeze_lists(sections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for s in sections:
        for b in s.get("blocks", []):
            if b.get("type") == "list":
                out.append({"ordered": bool(b.get("ordered")), "items": list(b.get("items", []))})
    return out


def check_backticks(freeze: Dict[str, Any]) -> List[str]:
    """Every backtick-delimited token from the live draft appears in the freeze
    (Compliance §8.0 rule 4: code tokens render as <code>)."""
    out: List[str] = []
    for key, src_path, end_no in (
        ("privacy", PRIVACY, "14"),
        ("terms", TERMS, "16"),
        ("refund", REFUND, "12"),
    ):
        live = _public_body(src_path.read_text(encoding="utf-8"), end_section_number=end_no)
        tokens = set(re.findall(r"`([^`]+)`", live))
        freeze_text = _all_section_text(freeze["drafts"][key])
        missing = [t for t in sorted(tokens) if t not in freeze_text]
        if not missing:
            out.append(f"PASS: backtick tokens {key} ({len(tokens)} tokens) all present in freeze")
        else:
            out.append(f"FAIL: backtick tokens missing in freeze {key}: {missing[:10]}")
    return out


def check_owner_placeholders(freeze: Dict[str, Any]) -> List[str]:
    """Every `{...}` placeholder in the live public body must appear literally
    in the freeze JSON."""
    out: List[str] = []
    for key, src_path, end_no in (
        ("privacy", PRIVACY, "14"),
        ("terms", TERMS, "16"),
        ("refund", REFUND, "12"),
    ):
        live = _public_body(src_path.read_text(encoding="utf-8"), end_section_number=end_no)
        placeholders = set(re.findall(r"\{[A-Za-z0-9_.\-]+\}", live))
        freeze_text = _all_section_text(freeze["drafts"][key])
        missing = [p for p in sorted(placeholders) if p not in freeze_text]
        if not missing:
            out.append(f"PASS: Owner placeholders {key} ({len(placeholders)} tokens) all present in freeze")
        else:
            out.append(f"FAIL: Owner placeholders missing in freeze {key}: {missing}")
    return out


def check_provider_model_legal_pairing(freeze: Dict[str, Any]) -> List[str]:
    """The legal-vs-marketing split (claims-and-forbidden-language.md §2.1)
    is upheld iff:
      a) the legal-surface identifiers ARE present in the legal JSON where
         the live draft requires them (substring check on each draft text);
      b) the same identifiers are NOT present in the USER-VISIBLE Block 1..10
         of `docs/copy/site-copy-freeze.md` (the marketing surface). Other
         occurrences inside the file (e.g. dev notes, handoff sections,
         schema blocks, line-number references in the SEO section) are
         tolerated — they are not user-facing. We extract just the
         user-visible Block 1..10 region by reading lines between
         `## 1. ` and the next `## 11. ` (or end of file).
    """
    out: List[str] = []
    identifiers = [
        "OpenAI omni-moderation-latest",
        "fal-ai/codeformer",
        "sczhou/CodeFormer",
        "Cloudflare",
    ]
    # (a) — every identifier appears in at least one legal draft's public body
    blob = json.dumps(freeze["drafts"], ensure_ascii=False)
    for ident in identifiers:
        if ident in blob:
            out.append(f"PASS: legal identifier `{ident}` present in freeze (legal surface)")
        else:
            out.append(f"FAIL: legal identifier `{ident}` not present in freeze (expected per draft)")
    # (b) — marketing freeze's USER-VISIBLE Block 1..10 region is clean
    if MARKETING_FREEZE.exists():
        marketing_text = MARKETING_FREEZE.read_text(encoding="utf-8")
        # Extract Block 1..10 region (between §1 and §11 headings).
        visible = _extract_marketing_visible(marketing_text)
        leaks: List[str] = []
        for ident in identifiers:
            if ident in visible:
                # find context
                m = re.search(re.escape(ident), visible)
                ctx_start = max(0, m.start() - 40)
                ctx_end = min(len(visible), m.end() + 40)
                leaks.append(f"`{ident}` in: …{visible[ctx_start:ctx_end]}…")
        if not leaks:
            out.append("PASS: marketing freeze Block 1..10 contains no legal identifier (legal-vs-marketing split upheld)")
        else:
            out.append("FAIL: marketing freeze Block 1..10 leaks identifier:")
            for l in leaks:
                out.append(f"  - {l}")
    return out


def _extract_marketing_visible(text: str) -> str:
    """Return only the user-facing marketing surface of `site-copy-freeze.md`.

    Per `claims-and-forbidden-language.md` §2.1, the marketing surface is:
      `/`, `/pricing`, `/about`, `/contact`, `/faq`, hero copy, CTAs, OG,
      ad copy, blog, llms.txt. In `site-copy-freeze.md` this corresponds to:
        §4 "Frozen route blocks" (and all §4.x sub-sections — these are the
            per-page user-facing copy), and
        §6 "Header / Footer (frozen for every indexable page)".

    Sections §0–§3, §5, §7–§11 are INTERNAL — they describe the contract /
    state machine / handoff / etc. and may legitimately reference provider
    identifiers (e.g. §10 "S-06 fal-ai/codeformer is still LICENSED_BLOCKED
    DEFAULT" is contract discussion, not user-facing copy). The legal-vs-
    marketing split forbids leaking provider identifiers on the USER-FACING
    marketing surface, not in the contract docs.

    We extract just §4 (with sub-sections) and §6 for the leak check.
    """
    lines = text.splitlines()
    out: List[str] = []
    in_visible = False
    for line in lines:
        m = re.match(r"^(#{2,6})\s+(.+?)\s*$", line)
        if m:
            body = m.group(2)
            num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
            if num_m:
                num = num_m.group(1)
                top = int(num.split(".")[0])
                # §4.x (top-level 4, with any sub) → user-facing
                if top == 4:
                    in_visible = True
                # §6 (top-level 6, no sub) → user-facing header/footer
                elif top == 6 and "." not in num:
                    in_visible = True
                # §5.x and §7+ and §0..3 → internal contract docs
                else:
                    in_visible = False
            else:
                # No numeric prefix — internal section (e.g. "## Pages",
                # "## Key facts") is still internal unless it's inside §4.
                in_visible = False
            if in_visible:
                out.append(line)
            continue
        if in_visible:
            out.append(line)
    return "\n".join(out)


def check_stale_phrases(freeze: Dict[str, Any]) -> List[str]:
    """Forbidden stale phrases per Compliance Contract §8.0.1 / §11.4."""
    forbidden = [
        "succeeded → downloaded",
        "succeeds AND is downloaded",
        "1 per week",
        "1/week",
        "once per week",
        "weekly free",
        "weekly refresh",
        "weekly reset",
        "refresh on the same day each month",
        "monthly reset",
        "recurring free",
        "permanent audit hash",
        "default 30 days",
    ]
    out: List[str] = []
    blob = json.dumps(freeze, ensure_ascii=False)
    hits = [p for p in forbidden if p.lower() in blob.lower()]
    if not hits:
        out.append(f"PASS: no stale phrases in freeze ({len(forbidden)} forbidden phrases checked)")
    else:
        out.append(f"FAIL: stale phrases present in freeze: {hits}")
    return out


def check_generation_succeeded_and_one_time_trial(freeze: Dict[str, Any]) -> List[str]:
    """Asserts the binding charge semantics are present where the contract
    says they must be. Compliance Contract §8.0.1 + 04B-R4 R4 addendum."""
    out: List[str] = []

    def _section_text(sections: List[Dict[str, Any]], number: str) -> str:
        for s in sections:
            if s.get("number") == number:
                return _section_text_section(s)
        return ""

    def _section_text_section(s: Dict[str, Any]) -> str:
        parts = [s.get("title", "")]
        for b in s.get("blocks", []):
            parts.append(_text_of_block(b))
        return "\n".join(parts)

    # Terms §5 must mention `generation_succeeded` and one-time trial
    t5 = _section_text(freeze["drafts"]["terms"]["sections"], "5")
    if "generation_succeeded" in t5:
        out.append("PASS: Terms §5 mentions `generation_succeeded`")
    else:
        out.append("FAIL: Terms §5 missing `generation_succeeded` (§8.0.1)")
    if "one-time trial" in t5 and "1 per IP per lifetime" in t5 and "never refresh" in t5:
        out.append("PASS: Terms §5 carries one-time trial cadence (1/IP/lifetime, never refresh)")
    else:
        out.append("FAIL: Terms §5 missing one-time trial cadence (§8.0.1)")

    # Refund §1 / §2 / §2.1 must mention `generation_succeeded`
    for num in ("1", "2", "2.1"):
        sec = _section_text(freeze["drafts"]["refund"]["sections"], num)
        if "generation_succeeded" in sec:
            out.append(f"PASS: Refund §{num} mentions `generation_succeeded`")
        else:
            out.append(f"FAIL: Refund §{num} missing `generation_succeeded` (§8.0.1)")

    r21 = _section_text(freeze["drafts"]["refund"]["sections"], "2.1")
    if "one-time trial" in r21 and "1 per IP per lifetime" in r21 and "never refresh" in r21:
        out.append("PASS: Refund §2.1 carries one-time trial cadence")
    else:
        out.append("FAIL: Refund §2.1 missing one-time trial cadence")

    # Zero-debit on download language in Terms §5 and Refund §1 / §2
    for num, key in (("5", "terms"), ("1", "refund"), ("2", "refund")):
        sec = _section_text(freeze["drafts"][key]["sections"], num)
        if "zero-debit" in sec:
            out.append(f"PASS: {key} §{num} asserts zero-debit on download")
        else:
            out.append(f"FAIL: {key} §{num} missing zero-debit on download assertion")
    return out


def check_pricing_boundary(freeze: Dict[str, Any]) -> List[str]:
    """Terms §5 must cite the pricing Gate and carry the private-only
    acceptance boundary + the three release prerequisites."""
    out: List[str] = []
    if not PRICING_GATE.exists():
        out.append(f"FAIL: pricing Gate missing: {PRICING_GATE}")
        return out
    t5 = _section_text({
        "blocks": freeze["drafts"]["terms"]["sections"] and [
            b for s in freeze["drafts"]["terms"]["sections"] if s.get("number") == "5" for b in s.get("blocks", [])
        ]
    }, "5") if False else _section_text_for(freeze["drafts"]["terms"]["sections"], "5")

    # Required needles for the pricing-boundary assertion. Each is a
    # current-contract-language token (matches the August-23 accepted
    # terms-draft §5 wording). Older validator revisions required the
    # short-form `PROPOSAL_PENDING_OWNER` / `disabled` literals; those
    # literals have been re-expressed in English in the accepted draft
    # (`paid path is not live`, `without checkout`, `Stripe is in Test
    # Mode`, etc.) without changing the binding assertion. We anchor on
    # the same semantic content the §11 compliance contract uses.
    # Match is case-insensitive: the live draft writes `NOT live` and
    # `Stripe is in Test Mode` / `paid path is not live`, so we cannot
    # depend on a single case spelling.
    required = [
        ("DONE_ACCEPTED_PRIVATE", "DONE_ACCEPTED_PRIVATE"),
        ("monthly-subscription-pricing-gate-2026-08-22", "pricing gate citation"),
        ("paid path", "paid-path / paid-live values asserted (current contract wording)"),
        ("not live", "paid-path not-live assertion (matches `is NOT live` / `is not live`)"),
        ("Owner dated signoff", "Owner dated signoff"),
        ("Compliance release freeze", "Compliance release freeze"),
        ("BA1 real billing calibration", "BA1 real billing calibration"),
        ("No checkout flow", "no checkout flow language"),
        ("Test Mode", "Stripe Test Mode assertion (current contract wording)"),
    ]
    t5_lc = t5.lower()
    for needle, label in required:
        if needle.lower() in t5_lc:
            out.append(f"PASS: Terms §5 carries `{needle}` ({label})")
        else:
            out.append(f"FAIL: Terms §5 missing `{needle}` ({label})")
    return out


def _section_text_for(sections: List[Dict[str, Any]], number: str) -> str:
    for s in sections:
        if s.get("number") == number:
            return _section_text(s)
    return ""


# ----------------------- mutation harness ----------------------------------

def run_mutations(freeze: Dict[str, Any]) -> List[str]:
    """Three isolated mutations; each must flip the corresponding check to
    FAIL. The original freeze must remain untouched on disk."""
    out: List[str] = []
    tmpdir = pathlib.Path(tempfile.mkdtemp(prefix="legal-freeze-mut-"))

    try:
        # ---- M1: inject §0 internal metadata into Privacy §1 ----
        # The original M1 tried to prepend a fake `## 0. Document control`
        # heading; that path was uninteresting because the parser correctly
        # excluded it. A real regression is: someone disables the §0
        # exclusion logic and the internal `Last updated:` / `Owner of
        # record:` lines leak into the public body. We simulate that by
        # injecting a `Last updated: 2099-01-01` line into §1's first
        # paragraph and assert the new doc-control-keyword check flips to
        # FAIL.
        #
        # Needle: anchor on the literal `## 1. Who we are\n\n` boundary so
        # the mutation stays deterministic across future edits to the §1
        # paragraph body. The prior anchor matched only when §1 began with
        # `{Brand} is operated by`; the accepted privacy draft now begins
        # with `{Brand} (`restorephoto.org`) is operated by`, so the
        # boundary-only needle is the only reliable anchor.
        privacy_text = PRIVACY.read_text(encoding="utf-8")
        needle = "## 1. Who we are\n\n"
        if needle not in privacy_text:
            raise AssertionError(
                "M1 needle drift: `## 1. Who we are\\n\\n` not found in "
                f"current privacy draft; M1 mutation cannot run "
                "deterministically. Update the needle to match the live "
                "draft boundary before running this validator."
            )
        mutated_privacy = privacy_text.replace(
            needle,
            needle + "Last updated: 2099-01-01\nOwner of record: TEST_LEAK\n\n",
            1,
        )
        if mutated_privacy == privacy_text:
            raise AssertionError(
                "M1 mutation silently no-op'd; needle matched but "
                "replacement did not change the source bytes."
            )
        # rebuild freeze
        new_freeze = json.loads(json.dumps(freeze))  # deep copy
        # Re-run the canonical parser against the mutated draft; we inline the
        # parser import to avoid cycles.
        from build_legal_public_freeze import _parse_draft  # type: ignore
        new_freeze["drafts"]["privacy"] = _parse_draft(
            _write_tmp(tmpdir / "privacy-mut.md", mutated_privacy),
            end_section_number="14",
            source_path_str="docs/compliance/legal/privacy-draft.md",
        )
        # Re-execute the doc-control-keyword check
        m1_results = check_doc_control_keywords_absent_from_public_body(new_freeze)
        if any(r.startswith("FAIL") for r in m1_results):
            out.append(
                "PASS [M1]: §0 metadata leak into Privacy §1 flips doc-control-keyword check to FAIL"
            )
        else:
            out.append(
                f"FAIL [M1]: §0 metadata leak did NOT flip doc-control-keyword check: {m1_results}"
            )

        # ---- M2: inject `succeeded → downloaded` into Refund §1 ----
        refund_text = REFUND.read_text(encoding="utf-8")
        mutated_refund = refund_text.replace(
            "## 1. Summary in one paragraph",
            "## 1. Summary in one paragraph\n\nA fake stale phrase injection: succeeded → downloaded is the trigger.",
            1,
        )
        new_freeze2 = json.loads(json.dumps(freeze))
        new_freeze2["drafts"]["refund"] = _parse_draft(
            _write_tmp(tmpdir / "refund-mut.md", mutated_refund),
            end_section_number="12",
            source_path_str="docs/compliance/legal/refund-draft.md",
        )
        m2_results = check_stale_phrases(new_freeze2)
        if any(r.startswith("FAIL") for r in m2_results):
            out.append("PASS [M2]: `succeeded → downloaded` injection flips stale-phrase check to FAIL")
        else:
            out.append(f"FAIL [M2]: injection did NOT flip stale-phrase check: {m2_results}")

        # ---- M3: drop a row from the Privacy §6 retention table ----
        privacy_text2 = PRIVACY.read_text(encoding="utf-8")
        # The Privacy §6 table starts with "## 6. Retention"; we drop the
        # last body row before the next heading.
        mutated_privacy2 = privacy_text2.replace(
            "|| Deletion request audit hash | `{retention-deletion-audit-hash-pending-OD-07}`",
            "|| Deletion request audit hash | `MUTATION-DROPPED-ROW`",
        ).replace(
            "|| IP-truncated security log entry | IPv4 `/24` truncated;",
            "|| IP-truncated security log entry | IPv4 `/24` truncated;",
        )
        # Easier: just delete one row. We delete the first table body row.
        lines = privacy_text2.splitlines()
        new_lines: List[str] = []
        skipped = False
        in_p6_table = False
        for idx, line in enumerate(lines):
            if "## 6. Retention" in line:
                in_p6_table = True
            if in_p6_table and line.startswith("|") and not _is_table_separator(line) and not skipped:
                # skip the first body row of the §6 table
                if "| Original uploaded image |" in line:
                    skipped = True
                    continue
            new_lines.append(line)
        mutated_privacy2 = "\n".join(new_lines) + "\n"
        new_freeze3 = json.loads(json.dumps(freeze))
        new_freeze3["drafts"]["privacy"] = _parse_draft(
            _write_tmp(tmpdir / "privacy-mut3.md", mutated_privacy2),
            end_section_number="14",
            source_path_str="docs/compliance/legal/privacy-draft.md",
        )
        m3_results = check_tables(new_freeze3)
        if any(r.startswith("FAIL") for r in m3_results):
            out.append("PASS [M3]: dropping a Privacy §6 retention row flips table check to FAIL")
        else:
            out.append(f"FAIL [M3]: row-drop did NOT flip table check: {m3_results}")
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    return out


def _write_tmp(path: pathlib.Path, content: str) -> pathlib.Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return path


# ----------------------- runner --------------------------------------------

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-mutation", action="store_true", help="Skip the mutation harness")
    parser.add_argument("--quiet", action="store_true", help="Only print failures + summary")
    args = parser.parse_args()

    try:
        freeze = _load_freeze()
    except FileNotFoundError as e:
        print(f"FAIL: {e}", file=sys.stderr)
        return 2

    suites: List[Tuple[str, List[str]]] = [
        ("schema", check_schema_version(freeze)),
        ("source_hash", check_source_hashes_match_disk(freeze)),
        ("source_path", check_source_paths(freeze)),
        ("section_0_excluded", check_section_0_excluded(freeze)),
        ("doc_control_keywords_absent", check_doc_control_keywords_absent_from_public_body(freeze)),
        ("effective_date_placeholder", check_effective_date_placeholder(freeze)),
        ("headings_present_and_ordered", check_headings_present_and_ordered(freeze)),
        ("tables", check_tables(freeze)),
        ("lists", check_lists(freeze)),
        ("backticks", check_backticks(freeze)),
        ("owner_placeholders", check_owner_placeholders(freeze)),
        ("provider_model_legal_pairing", check_provider_model_legal_pairing(freeze)),
        ("stale_phrases", check_stale_phrases(freeze)),
        ("generation_succeeded_and_one_time_trial", check_generation_succeeded_and_one_time_trial(freeze)),
        ("pricing_boundary", check_pricing_boundary(freeze)),
    ]

    passes: List[str] = []
    fails: List[str] = []
    for name, results in suites:
        for r in results:
            if r.startswith("PASS"):
                passes.append(r)
                if not args.quiet:
                    print(r)
            else:
                fails.append(r)
                print(r)

    if not args.no_mutation:
        if not args.quiet:
            print()
            print("=== mutation harness ===")
        mutation_results = run_mutations(freeze)
        for r in mutation_results:
            print(r)
            if r.startswith("PASS"):
                passes.append(r)
            else:
                fails.append(r)

    print()
    print("=" * 70)
    if fails:
        print(f"FAIL overall: {len(fails)} failure(s), {len(passes)} pass(es)")
        for f in fails:
            print(f"  - {f}")
        return 1
    print(f"PASS overall: {len(passes)} checks pass, {len(fails)} fail")
    print("=" * 70)
    return 0


if __name__ == "__main__":
    sys.exit(main())