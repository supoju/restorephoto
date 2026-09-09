#!/usr/bin/env python3
"""Build the legal-public-content freeze JSON from the three Markdown drafts.

Inputs (binding authorities, all paths relative to repo root):
  - docs/compliance/legal/privacy-draft.md  (public body: §1..§14; §0 excluded)
  - docs/compliance/legal/terms-draft.md    (public body: §1..§16; §0 excluded)
  - docs/compliance/legal/refund-draft.md   (public body: §1..§12; §0 excluded)

Output:
  - docs/copy/legal-public-content-freeze.json

The JSON encodes every public section in order. For each section it captures:
  - id                 : slug of the heading text
  - level              : heading depth (2 or 3)
  - number             : section number as written (e.g. "4.1")
  - title              : heading text exactly as written (no trim)
  - blocks             : ordered list of typed blocks:
        - {"type": "paragraph", "text": "..."}
        - {"type": "blockquote", "text": "..."}
        - {"type": "list", "ordered": bool, "items": ["..."]}
        - {"type": "table", "header": ["col1", "col2", ...], "rows": [[...], ...]}
        - {"type": "code", "text": "..."}   (fenced blocks; we expect none in the
                                             three drafts but the model supports it)
  - effective_date_visible : True if the section contains the
        `Effective date:` / `Last updated:` lines that compliance §8.0 mandates
        stay visible somewhere in the public body — handled at the §0 exclusion
        logic, not here.

§0 (Document control) is excluded from the public body per Compliance Contract
§8.0 rule 7 — but the public body MUST still carry an effective-date placeholder
per Compliance Contract §8.0 rule 7 last sentence. The drafts satisfy this by
their first paragraph carrying `pending-Owner-Release-Gate` markers. We surface
the placeholder presence as a top-level field `effective_date_placeholder` in
the JSON so the validator can assert it stays literal.

The script also records:
  - source_path + source_sha256 per draft
  - source_byte_count per draft
  - inputs_combined_sha256 (sha256 of the three draft bytes concatenated in a
    fixed order — privacy + terms + refund — with no separator; this is the
    stable identity of the entire input set)
  - builder_identity (a fixed string of the form "build_legal_public_freeze.py
    v1 deterministic"; this replaces the prior generated_at_utc=now() so that
    two consecutive runs on the same input bytes produce byte-identical JSON)
  - schema_version (this file: 1)

Determinism (binding for R2):
  - Input bytes (the three drafts) -> canonical bytes (the JSON).
  - Two consecutive runs on unchanged sources must produce byte-identical
    JSON and identical SHA-256.
  - No wall-clock, no process-id, no PYTHONHASHSEED-dependent ordering.
  - The `builder_identity` field is a static literal so the JSON shape is
    stable across machines and runs.
"""
from __future__ import annotations

import datetime as _dt
import hashlib
import json
import pathlib
import re
import sys
from typing import List, Dict, Any


ROOT = pathlib.Path(__file__).resolve().parents[3]
# R9 consumer copy supersedes the historical engineering-facing legal drafts.
# Keep historical documents intact; all build paths read this reviewed candidate.
LEGAL_DIR = ROOT / "docs" / "copy" / "r9-legal"
OUT_PATH = ROOT / "docs" / "copy" / "legal-public-content-freeze.json"

SCHEMA_VERSION = 1


def _sha256(p: pathlib.Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def _strip_outer_pipes(s: str) -> str:
    """Strip any number of leading and trailing pipes (handles authoring
    artifacts like `|| a | b ||` where the table is bordered with two pipes)."""
    while s.startswith("|"):
        s = s[1:]
    while s.endswith("|"):
        s = s[:-1]
    return s


def _split_table_row(line: str) -> List[str]:
    # GFM table row: | a | b | c |. The leading and trailing pipes may be
    # doubled in some authoring tools (|| a | b | c ||). We strip all outer
    # pipes, then split.
    return [c.strip() for c in _strip_outer_pipes(line.strip()).split("|")]


def _is_table_separator(line: str) -> bool:
    s = line.strip()
    # A table separator must be pipe-bordered (Markdown table rows always
    # contain at least one `|`). A horizontal rule `---` does NOT contain a
    # pipe and must not be mistaken for a separator.
    if "|" not in s:
        return False
    body = _strip_outer_pipes(s)
    if not body:
        return False
    cells = body.split("|")
    return all(re.fullmatch(r":?-{3,}:?", c.strip()) is not None for c in cells)


def _normalize_heading(raw: str) -> Dict[str, str]:
    # Match: "## 4.1 Data you give us" or "## 14. Contact"
    m = re.match(r"^(#{2,6})\s+(.+?)\s*$", raw)
    if not m:
        raise ValueError(f"not a heading: {raw!r}")
    level = len(m.group(1))
    body = m.group(2)
    # split off "N. " or "N.M " numeric prefix
    num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
    if num_m:
        return {"level": str(level), "number": num_m.group(1), "title": num_m.group(2)}
    return {"level": str(level), "number": "", "title": body}


def _slug(text: str) -> str:
    s = text.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def _parse_draft(
    path: pathlib.Path,
    *,
    end_section_number: str,
    source_path_str: str | None = None,
) -> Dict[str, Any]:
    """Parse one legal draft into ordered sections.

    §0 is excluded from the returned public body per Compliance Contract §8.0
    rule 7, but the effective-date placeholder MUST remain visible somewhere
    on the user-facing page per the rule's last sentence. To satisfy that
    without re-emitting §0, we extract the `Effective date: ...` line from §0
    into a top-level `effective_date_placeholder` field. The frontend handoff
    requires the page to render this string verbatim in the page footer/header
    so the placeholder stays visible to the user.

    Heading bound logic:
      - `## N. Title` with N == 0 → excluded (§0 internal metadata)
      - `## N. Title` with N > end_int → excluded (post-bound appendix)
      - `## N.M. Title` with N == end_int and M > sub_end_int → excluded
      - `## Appendix X` (no number prefix, body starts with "Appendix")
        → excluded (post-bound appendix)
    """
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()

    end_tokens = [int(x) for x in end_section_number.split(".")]
    end_int = end_tokens[0]  # top-level number
    sub_end_int = end_tokens[1] if len(end_tokens) > 1 else 10**9

    sections: List[Dict[str, Any]] = []
    current: Dict[str, Any] | None = None
    effective_date_placeholder: str | None = None
    i = 0

    def _extract_effective_date(scan_lines: List[str]) -> str | None:
        """Find `Effective date: \\`<token>\\`` inside §0 and return the token.

        The line format is `- Effective date: \\`pending-Owner-Release-Gate\\``
        in the §0 Document control block. We surface the inner token, not the
        full line, so the frontend renders the placeholder cleanly. The
        Refund draft appends `(after 04A accepted + BA1 + ...)` after the
        backtick, so we tolerate trailing prose after the closing backtick
        as long as the backticks appear on the same line.
        """
        for ln in scan_lines:
            m = re.match(r"^\s*-\s*Effective date:\s*`([^`]+)`", ln)
            if m:
                return m.group(1).strip()
        return None

    def open_section(heading_line: str) -> Dict[str, Any]:
        h = _normalize_heading(heading_line)
        return {
            "id": _slug(h["title"]) or f"section-{h['number']}",
            "level": h["level"],
            "number": h["number"],
            "title": h["title"],
            "blocks": [],
        }

    def _should_exclude_heading(heading_body: str) -> bool:
        """Return True if a `## X` heading with body=`heading_body` should be
        excluded from the public body."""
        body = heading_body
        num_m = re.match(r"^([0-9]+(?:\.[0-9]+)*)\.?\s+(.*)$", body)
        if num_m:
            num = num_m.group(1)
            top = int(num.split(".")[0])
            if top == 0:
                return True
            if top > end_int:
                return True
            if top == end_int:
                sub = int(num.split(".")[1]) if "." in num else 0
                if sub > sub_end_int:
                    return True
            return False
        # No numeric prefix — exclude if it starts with "Appendix"
        if body.lower().startswith("appendix"):
            return True
        return False

    while i < len(lines):
        line = lines[i]
        h = re.match(r"^(#{2,6})\s+(.+?)\s*$", line)
        if h:
            heading_body = h.group(2)
            if _should_exclude_heading(heading_body):
                if current is not None:
                    sections.append(current)
                    current = None
                # Capture §0 / appendix lines so we can extract the
                # effective-date placeholder before skipping them.
                scan: List[str] = []
                i += 1
                while i < len(lines):
                    nxt = lines[i]
                    inner_h = re.match(r"^(#{2,6})\s+(.+?)\s*$", nxt)
                    if inner_h and _should_exclude_heading(inner_h.group(2)):
                        # next excluded heading — keep scanning the same block
                        scan.append(nxt)
                        i += 1
                        continue
                    if inner_h:
                        # public section — stop scanning
                        break
                    scan.append(nxt)
                    i += 1
                if effective_date_placeholder is None:
                    effective_date_placeholder = _extract_effective_date(scan)
                continue
            # New public section — flush previous
            if current is not None:
                sections.append(current)
            current = open_section(line)
            i += 1
            continue

        if current is None:
            # lines before §1 (front-matter, preamble blockquote) — skip
            i += 1
            continue

        stripped = line.strip()

        if not stripped:
            # blank line — ignore; it is a separator, not content
            i += 1
            continue

        if _is_table_separator(line):
            # The header row is the previous line, the separator is this line,
            # and following non-blank, non-heading, non-list, non-blockquote
            # lines that start with `|` are body rows.
            header = current["blocks"].pop()  # remove the placeholder header row
            if header.get("type") != "raw_table_row":
                raise ValueError(
                    f"unexpected token before table separator: {header!r}"
                )
            cols = header["cells"]
            rows: List[List[str]] = []
            i += 1
            while i < len(lines):
                row_line = lines[i]
                if not row_line.strip():
                    break
                if re.match(r"^#{2,6}\s+", row_line):
                    break
                if not row_line.lstrip().startswith("|"):
                    break
                cells = _split_table_row(row_line)
                rows.append(cells)
                i += 1
            current["blocks"].append(
                {
                    "type": "table",
                    "header": cols,
                    "rows": rows,
                }
            )
            continue

        if line.lstrip().startswith("|"):
            # a table header row — store as placeholder, the separator decides
            # whether it really is one.
            current["blocks"].append({"type": "raw_table_row", "cells": _split_table_row(line)})
            i += 1
            continue

        # bullet list (- or *) or ordered list (N. )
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
                    # a blank line may end a list, but only if the next
                    # non-blank line is NOT a continuation. To be safe, look
                    # ahead one line.
                    j = i + 1
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j >= len(lines):
                        break
                    nxt2 = lines[j]
                    if re.match(r"^\s+", nxt2) and not re.match(r"^#{2,6}\s+", nxt2):
                        # indented continuation paragraph inside the list item
                        pass
                    elif bullet_m and re.match(r"^\s*[-*]\s+", nxt2):
                        # next bullet — continue
                        pass
                    elif ordered_m and re.match(r"^\s*[0-9]+\.\s+", nxt2):
                        # next ordered — continue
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
                    # continuation line — append to last item
                    items[-1] = (items[-1] + " " + nxt.strip()).strip()
                    i += 1
                    continue
                break
            current["blocks"].append(
                {"type": "list", "ordered": ordered, "items": items}
            )
            continue

        if line.startswith(">"):
            # collect contiguous blockquote lines
            buf: List[str] = [line.lstrip(">").lstrip()]
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if not nxt.strip():
                    # check next non-blank line — if still `>` it's the same blockquote
                    j = i + 1
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j < len(lines) and lines[j].startswith(">"):
                        # consume blank lines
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
                    # continuation paragraph
                    buf[-1] = (buf[-1] + " " + nxt.strip()).strip()
                    i += 1
                    continue
                break
            current["blocks"].append({"type": "blockquote", "text": "\n".join(buf).strip("\n")})
            continue

        if line.lstrip().startswith("```"):
            # fenced code block
            buf = []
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

        # default: paragraph; collect contiguous non-blank, non-list, non-heading lines
        para_lines = [line.strip()]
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
            # paragraph continuation (soft-wrap)
            para_lines.append(nxt.strip())
            i += 1
        current["blocks"].append({"type": "paragraph", "text": " ".join(para_lines)})

    if current is not None:
        sections.append(current)

    src = source_path_str if source_path_str is not None else str(path.relative_to(ROOT))
    return {
        "source_path": src,
        "source_sha256": _sha256(path),
        "sections": sections,
        "effective_date_placeholder": effective_date_placeholder,
    }


def _has_effective_date_placeholder(sections: List[Dict[str, Any]]) -> bool:
    """The draft must carry the effective-date placeholder literally.

    The drafts that have §0 carry `pending-Owner-Release-Gate` there; we
    require the SAME placeholder string to remain visible in the public body
    (it appears inline in §1 or §14 or §16). We assert by substring grep.
    """
    blob = json.dumps(sections, ensure_ascii=False)
    return "pending-Owner-Release-Gate" in blob


def _owner_placeholders_present(sections: List[Dict[str, Any]]) -> List[str]:
    """Return the sorted list of `{...}` placeholders found in the public body."""
    blob = json.dumps(sections, ensure_ascii=False)
    return sorted(set(re.findall(r"\{[A-Za-z0-9_.\-]+\}", blob)))


def _extract_placeholders(s: str) -> List[str]:
    return re.findall(r"\{[A-Za-z0-9_.\-]+\}", s)


def main() -> int:
    drafts = [
        ("privacy", LEGAL_DIR / "privacy-draft.md", "14"),
        ("terms", LEGAL_DIR / "terms-draft.md", "16"),
        ("refund", LEGAL_DIR / "refund-draft.md", "12"),
    ]
    out: Dict[str, Any] = {
        "schema_version": SCHEMA_VERSION,
        "builder_identity": "build_legal_public_freeze.py v1 deterministic",
        "note": (
            "Public-body freeze for Privacy / Terms / Refund. §0 (Document "
            "control) is excluded per Compliance Contract §8.0 rule 7. The "
            "effective-date placeholder MUST remain visible in the public "
            "body per the same rule's last sentence. This freeze is the "
            "binding public-render contract for the user-facing legal pages "
            "until the next compliance re-baseline."
        ),
        "drafts": {},
    }

    for key, path, end_no in drafts:
        parsed = _parse_draft(path, end_section_number=end_no)
        # Append input-derived stable metadata to each draft entry.
        # `source_byte_count` is deterministic for unchanged sources.
        # `inputs_combined_sha256` per draft is still the per-draft hash;
        # the top-level `inputs_combined_sha256` below aggregates all three.
        parsed["source_byte_count"] = path.stat().st_size
        out["drafts"][key] = parsed

    # Top-level placeholders roll-up
    placeholders = set()
    for key in ("privacy", "terms", "refund"):
        placeholders.update(_extract_placeholders(json.dumps(out["drafts"][key]["sections"], ensure_ascii=False)))
    out["owner_placeholders_in_public_body"] = sorted(placeholders)

    # Roll-up effective-date placeholders (one per draft, surfaced from §0)
    out["effective_date_placeholders"] = {
        key: out["drafts"][key].get("effective_date_placeholder")
        for key in ("privacy", "terms", "refund")
    }

    # Stable combined identity of the entire input set (the three drafts
    # concatenated in a fixed order: privacy + terms + refund, no separator).
    # This replaces the prior generated_at_utc=now() field; identical inputs
    # yield identical bytes on every run.
    combined = (
        (LEGAL_DIR / "privacy-draft.md").read_bytes()
        + (LEGAL_DIR / "terms-draft.md").read_bytes()
        + (LEGAL_DIR / "refund-draft.md").read_bytes()
    )
    out["inputs_combined_sha256"] = hashlib.sha256(combined).hexdigest()

    out_path = OUT_PATH
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"WROTE {out_path.relative_to(ROOT)}")
    print(f"  privacy sections: {len(out['drafts']['privacy']['sections'])}")
    print(f"  terms   sections: {len(out['drafts']['terms']['sections'])}")
    print(f"  refund  sections: {len(out['drafts']['refund']['sections'])}")
    print(f"  owner_placeholders_in_public_body: {len(out['owner_placeholders_in_public_body'])}")
    print(f"  effective_date_placeholders: {out['effective_date_placeholders']}")
    print(f"  inputs_combined_sha256: {out['inputs_combined_sha256']}")
    print(f"  builder_identity: {out['builder_identity']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())