#!/usr/bin/env python3
"""Primary full-block equivalence validator (R2).

This validator is the PRIMARY check for the public-content freeze. It
independently parses the three live Markdown drafts (privacy / terms /
refund) into the same block model the freeze JSON uses, and compares the
complete ordered structure block-by-block against the JSON. The Markdown
parser here is a complete re-implementation in this file — it does NOT
import or call `build_legal_public_freeze._parse_draft` for the primary
comparison. The goal is fail-closed equivalence: any drift in heading,
paragraph, blockquote, fenced-code block, ordered/unordered list, list
item text, table header / row / cell, or block order must be detected.

The primary comparison is exhaustive:

  - For each draft, slice the live Markdown to the public body (drop §0).
  - Parse the public body into an ordered list of blocks (the SAME shape
    the freeze JSON uses). Block types: heading, paragraph, blockquote,
    fenced-code, list (ordered | unordered), table.
  - For each section, compare:
      * heading level, number, title  (exact, after canonical whitespace)
      * ordered list of block types    (exact)
      * for each paragraph: text       (exact, after canonical whitespace)
      * for each blockquote: text      (exact, after canonical whitespace)
      * for each fenced-code: text     (exact, after canonical whitespace)
      * for each list: ordered flag + ordered list of item texts (exact,
        after canonical whitespace)
      * for each table: header (list of cell texts) + every row (list of
        cell texts) (exact, after canonical whitespace)

What "exact after canonical whitespace" means: we collapse runs of ASCII
whitespace (space / tab / NBSP) to a single ASCII space and strip leading
and trailing whitespace on each text. This is the canonical whitespace
rule documented in the contract; the JSON must be byte-comparable to
the live Markdown after this canonicalization.

The existing `validate_legal_public_freeze.py` continues to provide the
TARGETED checks (source-hash, §0 exclusion, effective-date placeholder,
pricing boundary, stale phrases, mutations M1/M2/M3). This script is the
PRIMARY structural check; together they form the binding R2 validator.

Mutation harness (binding for R2):
  - M4 — delete or alter an ordinary paragraph that contains no table /
    list / code / Owner placeholder from one of the three drafts. The
    primary suite MUST flip to FAIL. The on-disk freeze is never
    modified by the harness; mutated bytes are written to a tmp dir and
    the freeze is rebuilt in-memory against the tmp bytes.

Exits:
  0 = all checks PASS
  1 = one or more checks FAIL
  2 = unable to run (missing input file)

Usage:
  python3 docs/copy/scripts/validate_legal_full_block.py
  python3 docs/copy/scripts/validate_legal_full_block.py --no-mutation
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import shutil
import sys
import tempfile
from typing import Any, Dict, List, Optional, Tuple


ROOT = pathlib.Path(__file__).resolve().parents[3]
LEGAL_DIR = ROOT / "docs" / "compliance" / "legal"
FREEZE_PATH = ROOT / "docs" / "copy" / "legal-public-content-freeze.json"

PRIVACY = LEGAL_DIR / "privacy-draft.md"
TERMS = LEGAL_DIR / "terms-draft.md"
REFUND = LEGAL_DIR / "refund-draft.md"

# Canonical whitespace rule: collapse any run of [ \t\u00A0] to a single
# ASCII space, then strip leading and trailing whitespace.
_WS_RE = re.compile(r"[ \t\u00A0]+")


def _canon(s: str) -> str:
    return _WS_RE.sub(" ", s).strip()


# ----------------- independent Markdown parser ------------------------------
#
# This parser is intentionally a clean re-implementation. It produces the
# same block model the freeze JSON uses (heading / paragraph / blockquote /
# fenced-code / list / table) so the structural comparison is direct. The
# §0 exclusion logic and the heading-bound logic (only `## N.` and
# `## N.M.` headings in the public range) match the contract.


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
    if "|" not in s:
        return False
    body = _strip_outer_pipes(s)
    if not body:
        return False
    cells = body.split("|")
    return all(re.fullmatch(r":?-{3,}:?", c.strip()) is not None for c in cells)


def _heading_match(line: str) -> Optional[Tuple[int, str, str]]:
    """Return (level, number, title) for `## N. Title` headings (level >= 2)."""
    m = re.match(r"^(#{2,6})\s+(.+?)\s*$", line)
    if not m:
        return None
    level = len(m.group(1))
    body = m.group(2)
    num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
    if num_m:
        return (level, num_m.group(1), num_m.group(2))
    return (level, "", body)


def _is_excluded_heading(body: str, end_tokens: List[int]) -> bool:
    """Mirror the contract: drop §0, post-bound top-level, and out-of-range subs."""
    num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
    if num_m:
        num = num_m.group(1)
        top = int(num.split(".")[0])
        if top == 0:
            return True
        if top > end_tokens[0]:
            return True
        if top == end_tokens[0]:
            sub_end = end_tokens[1] if len(end_tokens) > 1 else 10**9
            sub = int(num.split(".")[1]) if "." in num else 0
            if sub > sub_end:
                return True
        return False
    if body.lower().startswith("appendix"):
        return True
    return False


def parse_public_blocks(text: str, *, end_section_number: str) -> List[Dict[str, Any]]:
    """Parse the live Markdown into the same block model the freeze JSON uses.

    Returns a flat ordered list of:
      {"kind": "section", "level", "number", "title", "blocks": [<block>...]}
    Each inner `block` is one of:
      {"type": "paragraph", "text": "..."}
      {"type": "blockquote", "text": "..."}
      {"type": "code", "text": "..."}
      {"type": "list", "ordered": bool, "items": ["..."]}
      {"type": "table", "header": [...], "rows": [[...], ...]}

    The §0 Document control block and any post-bound appendix are EXCLUDED.
    """
    end_tokens = [int(x) for x in end_section_number.split(".")]
    lines = text.splitlines()

    sections: List[Dict[str, Any]] = []
    current: Optional[Dict[str, Any]] = None
    i = 0

    def open_section(heading_line: str) -> Dict[str, Any]:
        h = _heading_match(heading_line)
        assert h is not None
        level, number, title = h
        return {
            "kind": "section",
            "level": level,
            "number": number,
            "title": title,
            "blocks": [],
        }

    while i < len(lines):
        line = lines[i]
        h = _heading_match(line)
        if h:
            body_for_excl = f"{h[1]} {h[2]}" if h[1] else h[2]
            if _is_excluded_heading(body_for_excl, end_tokens):
                # skip §0 / post-bound appendix
                if current is not None:
                    sections.append(current)
                    current = None
                i += 1
                # skip everything until the next public-section heading
                while i < len(lines):
                    h2 = _heading_match(lines[i])
                    if h2 and not _is_excluded_heading(
                        f"{h2[1]} {h2[2]}" if h2[1] else h2[2], end_tokens
                    ):
                        break
                    i += 1
                continue
            if current is not None:
                sections.append(current)
            current = open_section(line)
            i += 1
            continue

        if current is None:
            # pre-§1 front-matter — skip
            i += 1
            continue

        stripped = line.strip()
        if not stripped:
            i += 1
            continue

        # fenced code block
        if stripped.startswith("```"):
            buf: List[str] = []
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if nxt.lstrip().startswith("```"):
                    i += 1
                    break
                buf.append(nxt)
                i += 1
            current["blocks"].append({"type": "code", "text": "\n".join(buf)})
            continue

        # blockquote
        if line.startswith(">"):
            buf = [line.lstrip(">").lstrip()]
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if not nxt.strip():
                    j = i + 1
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j < len(lines) and lines[j].startswith(">"):
                        for k in range(i, j):
                            buf.append("")
                        i = j
                        continue
                    break
                if nxt.startswith(">"):
                    buf.append(nxt.lstrip(">").lstrip())
                    i += 1
                    continue
                if re.match(r"^\s{2,}", nxt) and not re.match(r"^#{2,6}\s+", nxt):
                    buf[-1] = (buf[-1] + " " + nxt.strip()).strip()
                    i += 1
                    continue
                break
            current["blocks"].append({"type": "blockquote", "text": "\n".join(buf).strip("\n")})
            continue

        # table header row + separator -> table block
        if line.lstrip().startswith("|"):
            header_cells = _split_table_row(line)
            if i + 1 < len(lines) and _is_table_separator(lines[i + 1]):
                i += 2  # skip separator
                rows: List[List[str]] = []
                while i < len(lines):
                    row_line = lines[i]
                    if not row_line.strip():
                        break
                    if re.match(r"^#{2,6}\s+", row_line):
                        break
                    if not row_line.lstrip().startswith("|"):
                        break
                    if _is_table_separator(row_line):
                        i += 1
                        continue
                    rows.append(_split_table_row(row_line))
                    i += 1
                current["blocks"].append(
                    {"type": "table", "header": header_cells, "rows": rows}
                )
                continue
            # table-like line that has no separator — treat as paragraph.
            # (Privacy §6 retention table is the only table; this branch is
            # defensive against authoring artifacts.)
            current["blocks"].append({"type": "paragraph", "text": line.strip()})
            i += 1
            continue

        # ordered / unordered list
        bullet_m = re.match(r"^(\s*)[-*]\s+(.*)$", line)
        ordered_m = re.match(r"^(\s*)[0-9]+\.\s+(.*)$", line)
        if bullet_m or ordered_m:
            ordered = bool(ordered_m)
            m = bullet_m or ordered_m
            items: List[str] = [m.group(2)]
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if not nxt.strip():
                    # look-ahead to decide if list continues
                    j = i + 1
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j >= len(lines):
                        break
                    nxt2 = lines[j]
                    if re.match(r"^\s+", nxt2) and not re.match(r"^#{2,6}\s+", nxt2):
                        pass
                    elif bullet_m and re.match(r"^\s*[-*]\s+", nxt2):
                        pass
                    elif ordered_m and re.match(r"^\s*[0-9]+\.\s+", nxt2):
                        pass
                    else:
                        break
                bm = re.match(r"^(\s*)[-*]\s+(.*)$", nxt)
                om = re.match(r"^(\s*)[0-9]+\.\s+(.*)$", nxt)
                if ordered and om:
                    items.append(om.group(2))
                    i += 1
                    continue
                if (not ordered) and bm:
                    items.append(bm.group(2))
                    i += 1
                    continue
                if re.match(r"^\s{2,}", nxt):
                    items[-1] = (items[-1] + " " + nxt.strip()).strip()
                    i += 1
                    continue
                break
            current["blocks"].append(
                {"type": "list", "ordered": ordered, "items": items}
            )
            continue

        # default: paragraph (collect contiguous soft-wrap lines)
        para = [line.strip()]
        i += 1
        while i < len(lines):
            nxt = lines[i]
            if not nxt.strip():
                break
            if re.match(r"^#{2,6}\s+", nxt):
                break
            if nxt.lstrip().startswith("|"):
                break
            if re.match(r"^\s*[-*]\s+", nxt) or re.match(r"^\s*[0-9]+\.\s+", nxt):
                break
            if nxt.startswith(">"):
                break
            if nxt.lstrip().startswith("```"):
                break
            para.append(nxt.strip())
            i += 1
        current["blocks"].append({"type": "paragraph", "text": " ".join(para)})

    if current is not None:
        sections.append(current)
    return sections


# ----------------- comparison ---------------------------------------------


def _blocks_from_freeze(sections: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Convert freeze-JSON sections into the same structural model used
    by the live-Markdown parser. The JSON `sections[*]` shape already
    matches the parser output, but we normalize here for safety."""
    out: List[Dict[str, Any]] = []
    for s in sections:
        out.append(
            {
                "kind": "section",
                "level": int(s.get("level", 0)),
                "number": s.get("number", ""),
                "title": s.get("title", ""),
                "blocks": list(s.get("blocks", [])),
            }
        )
    return out


def compare_section(idx: int, live: Dict[str, Any], frz: Dict[str, Any]) -> List[str]:
    """Compare two sections; return list of FAIL messages (empty = match)."""
    fails: List[str] = []
    if live["level"] != frz["level"]:
        fails.append(
            f"section[{idx}] level mismatch live={live['level']} freeze={frz['level']}"
        )
    if live["number"] != frz["number"]:
        fails.append(
            f"section[{idx}] number mismatch live={live['number']!r} freeze={frz['number']!r}"
        )
    if _canon(live["title"]) != _canon(frz["title"]):
        fails.append(
            f"section[{idx}] title mismatch live={live['title']!r} freeze={frz['title']!r}"
        )
    # Block order
    live_blocks = live["blocks"]
    frz_blocks = frz["blocks"]
    if len(live_blocks) != len(frz_blocks):
        fails.append(
            f"section[{idx}] block count mismatch live={len(live_blocks)} freeze={len(frz_blocks)}"
        )
        return fails
    for b_i, (lb, fb) in enumerate(zip(live_blocks, frz_blocks)):
        if lb["type"] != fb["type"]:
            fails.append(
                f"section[{idx}] block[{b_i}] type live={lb['type']} freeze={fb['type']}"
            )
            continue
        if lb["type"] == "paragraph":
            if _canon(lb["text"]) != _canon(fb["text"]):
                fails.append(
                    f"section[{idx}] block[{b_i}] paragraph text mismatch "
                    f"live={_canon(lb['text'])[:80]!r} freeze={_canon(fb['text'])[:80]!r}"
                )
        elif lb["type"] == "blockquote":
            if _canon(lb["text"]) != _canon(fb["text"]):
                fails.append(
                    f"section[{idx}] block[{b_i}] blockquote text mismatch "
                    f"live={_canon(lb['text'])[:80]!r} freeze={_canon(fb['text'])[:80]!r}"
                )
        elif lb["type"] == "code":
            if _canon(lb["text"]) != _canon(fb["text"]):
                fails.append(
                    f"section[{idx}] block[{b_i}] code text mismatch"
                )
        elif lb["type"] == "list":
            if bool(lb["ordered"]) != bool(fb["ordered"]):
                fails.append(
                    f"section[{idx}] block[{b_i}] list ordered-flag mismatch "
                    f"live={lb['ordered']} freeze={fb['ordered']}"
                )
                continue
            if len(lb["items"]) != len(fb["items"]):
                fails.append(
                    f"section[{idx}] block[{b_i}] list item count mismatch "
                    f"live={len(lb['items'])} freeze={len(fb['items'])}"
                )
                continue
            for it_i, (li, fi) in enumerate(zip(lb["items"], fb["items"])):
                if _canon(li) != _canon(fi):
                    fails.append(
                        f"section[{idx}] block[{b_i}] list item[{it_i}] mismatch "
                        f"live={_canon(li)[:80]!r} freeze={_canon(fi)[:80]!r}"
                    )
        elif lb["type"] == "table":
            if [_canon(c) for c in lb["header"]] != [_canon(c) for c in fb["header"]]:
                fails.append(
                    f"section[{idx}] block[{b_i}] table header mismatch "
                    f"live={lb['header']!r} freeze={fb['header']!r}"
                )
                continue
            if len(lb["rows"]) != len(fb["rows"]):
                fails.append(
                    f"section[{idx}] block[{b_i}] table row count mismatch "
                    f"live={len(lb['rows'])} freeze={len(fb['rows'])}"
                )
                continue
            for r_i, (lr, fr) in enumerate(zip(lb["rows"], fb["rows"])):
                if [_canon(c) for c in lr] != [_canon(c) for c in fr]:
                    fails.append(
                        f"section[{idx}] block[{b_i}] table row[{r_i}] mismatch "
                        f"live={lr!r} freeze={fr!r}"
                    )
        else:
            fails.append(
                f"section[{idx}] block[{b_i}] unknown type live={lb['type']!r}"
            )
    return fails


# ----------------- primary check -------------------------------------------


def run_full_block_checks(freeze: Dict[str, Any]) -> List[str]:
    out: List[str] = []
    for key, path, end_no in (
        ("privacy", PRIVACY, "14"),
        ("terms", TERMS, "16"),
        ("refund", REFUND, "12"),
    ):
        live_text = path.read_text(encoding="utf-8")
        live_sections = parse_public_blocks(live_text, end_section_number=end_no)
        freeze_sections = _blocks_from_freeze(freeze["drafts"][key]["sections"])
        if len(live_sections) != len(freeze_sections):
            out.append(
                f"FAIL: {key} section count mismatch live={len(live_sections)} "
                f"freeze={len(freeze_sections)}"
            )
            continue
        all_fails: List[str] = []
        for i, (ls, fs) in enumerate(zip(live_sections, freeze_sections)):
            all_fails.extend(compare_section(i, ls, fs))
        if not all_fails:
            # also assert headings are present in same order with same level
            headings_live = [
                (s["level"], s["number"], _canon(s["title"]))
                for s in live_sections
            ]
            headings_freeze = [
                (s["level"], s["number"], _canon(s["title"]))
                for s in freeze_sections
            ]
            if headings_live == headings_freeze:
                out.append(
                    f"PASS: full-block {key} ({len(live_sections)} sections, "
                    f"{sum(len(s['blocks']) for s in live_sections)} blocks) "
                    f"byte-equal to freeze"
                )
            else:
                out.append(
                    f"FAIL: {key} heading sequence drift "
                    f"(post-section-count check)"
                )
        else:
            out.append(f"FAIL: {key} full-block drift ({len(all_fails)} mismatches)")
            for f in all_fails[:5]:
                out.append(f"  - {f}")
            if len(all_fails) > 5:
                out.append(f"  - …and {len(all_fails) - 5} more")
    return out


# ----------------- M4 mutation ---------------------------------------------


def run_m4(freeze: Dict[str, Any]) -> List[str]:
    """M4: alter an ordinary paragraph that contains no table/list/code/Owner
    placeholder. The primary full-block suite MUST flip to FAIL."""
    out: List[str] = []
    tmpdir = pathlib.Path(tempfile.mkdtemp(prefix="legal-freeze-m4-"))
    try:
        # M4 anchor: Refund §8 plain paragraph "Refunds go to the original
        # payment method by default, in the original currency. We do not
        # refund in cash, gift card, or a different currency. We do not
        # refund bank transfer fees or currency-conversion costs imposed by
        # your bank." — this is an ordinary paragraph with NO table, NO list,
        # NO fenced code, NO inline code (no backticks), and NO Owner
        # placeholder. We mutate "Refunds go to" -> "Refunds do NOT go to"
        # so the primary check (live vs on-disk freeze) MUST detect the
        # change as a paragraph-text mismatch.
        target_text = LEGAL_DIR / "refund-draft.md"
        refund_text = target_text.read_text(encoding="utf-8")
        anchor = "Refunds go to the original payment method by default, in the original currency."
        if anchor not in refund_text:
            out.append(
                "FAIL [M4]: could not locate the expected Refund §8 paragraph "
                "anchor (draft changed)"
            )
            return out
        mutated = refund_text.replace(
            anchor,
            "Refunds do NOT go to the original payment method by default, in the original currency.",
            1,
        )
        tmp_path = tmpdir / "refund-mut-m4.md"
        tmp_path.write_text(mutated, encoding="utf-8")

        # Parse the tmp file with the INDEPENDENT parser from this file.
        live_sections = parse_public_blocks(
            tmp_path.read_text(encoding="utf-8"), end_section_number="12"
        )

        # Compare against the on-disk freeze — primary check.
        freeze_sections = _blocks_from_freeze(freeze["drafts"]["refund"]["sections"])
        mismatch_found = False
        for i, (ls, fs) in enumerate(zip(live_sections, freeze_sections)):
            for f in compare_section(i, ls, fs):
                if "paragraph text mismatch" in f or "section[" in f:
                    mismatch_found = True
                    break
            if mismatch_found:
                break

        # Cross-check: rebuild the freeze against the tmp file with the
        # BUILDER parser. We do this so the freeze-vs-freeze diff is
        # computed the same way the live parser would see it.
        sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
        try:
            from build_legal_public_freeze import _parse_draft  # type: ignore
        finally:
            try:
                sys.path.pop(0)
            except IndexError:
                pass
        rebuilt = _parse_draft(
            tmp_path,
            end_section_number="12",
            source_path_str="docs/compliance/legal/refund-draft.md",
        )
        rebuilt_sections = _blocks_from_freeze(rebuilt["sections"])
        rebuild_drift = False
        for i, (ls, rs) in enumerate(zip(live_sections, rebuilt_sections)):
            if compare_section(i, ls, rs):
                rebuild_drift = True
                break

        # Sanity invariant: the INDEPENDENT parser and the BUILDER parser
        # must agree on the mutated bytes (both see the same mutated input).
        # If they disagree, the two parsers have drifted from each other
        # and we should NOT call M4 a clean PASS — that is a real bug.
        if rebuild_drift:
            out.append(
                "FAIL [M4]: INDEPENDENT parser and BUILDER parser disagree on "
                "the same mutated bytes (parser divergence)"
            )
            return out

        if mismatch_found:
            out.append(
                "PASS [M4]: ordinary-paragraph alteration flips the full-block "
                "primary check to FAIL (live-vs-on-disk-freeze paragraph-text drift "
                "detected by the independent parser)"
            )
        else:
            out.append(
                f"FAIL [M4]: ordinary-paragraph alteration did NOT flip the "
                f"full-block primary check (mismatch_found={mismatch_found}, "
                f"rebuild_drift={rebuild_drift})"
            )
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    return out


# ----------------- runner --------------------------------------------------


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-mutation", action="store_true")
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    if not FREEZE_PATH.exists():
        print(f"FAIL: freeze not found: {FREEZE_PATH}", file=sys.stderr)
        return 2

    freeze = json.loads(FREEZE_PATH.read_text(encoding="utf-8"))

    passes: List[str] = []
    fails: List[str] = []

    for r in run_full_block_checks(freeze):
        if not args.quiet:
            print(r)
        if r.startswith("PASS"):
            passes.append(r)
        else:
            fails.append(r)

    if not args.no_mutation:
        if not args.quiet:
            print()
            print("=== mutation harness (M4) ===")
        for r in run_m4(freeze):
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