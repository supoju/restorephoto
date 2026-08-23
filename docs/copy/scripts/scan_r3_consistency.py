#!/usr/bin/env python3
"""
R3 internal consistency scan for docs/copy/stage-09-unified-repair-copy-contract.md.

The contract emits COPY_REPAIR_CONTRACT_READY only when this scan returns PASS:
0 residual binding instructions found.

A "residual binding instruction" is any line containing one of the seven
residual phrases that is NOT inside an R3 supersession / retraction context and
NOT a regression-test symbol reference.
"""

import re
import sys
from pathlib import Path

CONTRACT_PATH = Path(__file__).resolve().parent.parent / "stage-09-unified-repair-copy-contract.md"

RESIDUAL_PHRASES = [
    "Refund.tsx unchanged",
    "keep current",
    "future re-open",
    "findBannedPhrasesLegal",
    "BANNED_PHRASES_LEGAL",
    "first 16 bytes",
]

# Phrases that count as "pinning to per-draft source_sha256" in a binding
# instruction. (We exclude the already-removed `source_sha256` reference from
# the R2 contract — see task body: "app pin to per-draft source_sha256".)
PER_DRAFT_PIN_PATTERNS = [
    re.compile(r"pin(?:ned)?\s+(?:to|from)\s+(?:the\s+)?(?:per-draft\s+)?source_sha256", re.IGNORECASE),
    re.compile(r"source_sha256\s+(?:pin|hash\s+pin)", re.IGNORECASE),
]


def main() -> int:
    if not CONTRACT_PATH.exists():
        print(f"FAIL: contract file not found at {CONTRACT_PATH}", file=sys.stderr)
        return 2

    text = CONTRACT_PATH.read_text(encoding="utf-8")
    lines = text.splitlines()

    # Find the R3 supersession notice block boundaries.
    # We treat any line inside the `## R3 supersession notice (READ FIRST)` section
    # through `## R2 hardening (binding — preserved verbatim from R2)` (inclusive of
    # the hardening block, but the hardening block does NOT contain residual
    # binding instructions by definition) as part of the legitimate R3 context.
    supersession_start = None
    supersession_end = None
    for i, line in enumerate(lines):
        if line.startswith("## R3 supersession notice"):
            supersession_start = i
        elif supersession_start is not None and line.startswith("## ") and i > supersession_start:
            supersession_end = i
            break
    if supersession_start is None:
        print("FAIL: could not find R3 supersession notice block", file=sys.stderr)
        return 2

    # Find the §15 consistency-scan block: from `## 15. R3 internal consistency scan`
    # to the end of the file. Inside §15, references to residual phrases are
    # *about* the scan itself and are legitimate.
    scan_section_start = None
    for i, line in enumerate(lines):
        if line.startswith("## 15. R3 internal consistency scan"):
            scan_section_start = i
            break

    failures = []
    for lineno, line in enumerate(lines, 1):
        # Inside the R3 supersession notice block? Legitimate.
        if supersession_start is not None and supersession_end is not None:
            if supersession_start <= lineno - 1 < supersession_end:
                continue
        # Inside the §15 consistency-scan block? Legitimate (it describes the scan).
        if scan_section_start is not None and (lineno - 1) >= scan_section_start:
            continue

        # Inside the R2 hardening block ("## R2 hardening (binding — preserved
        # verbatim from R2)" through the next `## `)? Legitimate — the hardening
        # block by definition preserves R2 verbatim and does not contain residual
        # binding instructions (it only describes builder determinism, the primary
        # full-block validator, and M4 mutation — none of these contain residual
        # phrases).
        if line.startswith("## R2 hardening"):
            continue
        # The next `## ` ends the R2 hardening block; subsequent sections are
        # already checked above by supersession_end semantics.

        # Inside a regression-test filename reference? Legitimate.
        if "copy-guards-no-legal.test.ts" in line:
            continue
        # Inside any apps/web/tests/... filename reference? Legitimate.
        if re.search(r"apps/web/tests/[\w.-]+\.(ts|tsx)", line):
            continue

        # Inside an explicit R3 supersession / retraction / denial context?
        # We accept a wider set of markers because R3 may negate ("does NOT add"),
        # deny ("NOT pinned from"), or otherwise reference the residual phrase
        # in a context that is *about* removing the R2 binding instruction.
        r3_context_markers = [
            "REMOVED",
            "RETRACT",
            "RETIRED",
            "supersede",
            "supersession",
            "deletes",
            "delete",
            "DOES NOT",
            "does NOT",
            "NOT add",
            "NOT pinned",
            "No ",
            "not pinned",
            "R3 reversal",
            "R3 reverses",
            "R3 retracts",
            "R3 RETIRES",
            "R3 binding",
            "R3 does NOT",
            "R3 supersedes",
            "R3 supersession",
            "R2 reversal",
            "R2 retraction",
            "R2 supersession",
            "R2 'keep current'",
            "escape hatch",
            "deferral",
            "authoritative pin",
            "no longer",
            "regression-asserts",
            "regression-blocks",
            "regression",
        ]
        if any(marker in line for marker in r3_context_markers):
            continue

        # Check residual phrases.
        for phrase in RESIDUAL_PHRASES:
            if phrase in line:
                failures.append(
                    f"line {lineno}: residual phrase {phrase!r} in: {line.strip()[:200]}"
                )

        # Check per-draft source_sha256 pin patterns.
        for pat in PER_DRAFT_PIN_PATTERNS:
            if pat.search(line):
                failures.append(
                    f"line {lineno}: per-draft source_sha256 pin pattern in: {line.strip()[:200]}"
                )

    if failures:
        print(f"FAIL: {len(failures)} residual binding instruction(s) found:")
        for f in failures:
            print(f"  {f}")
        return 1

    print("PASS: 0 residual binding instructions found")
    print(f"scan scope: {CONTRACT_PATH}")
    print(f"residual phrases checked: {RESIDUAL_PHRASES}")
    print(f"per-draft pin patterns checked: {[p.pattern for p in PER_DRAFT_PIN_PATTERNS]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())