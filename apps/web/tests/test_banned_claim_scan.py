#!/usr/bin/env python3
"""
Stage 09E-R1 regression tests for apps/web/banned_claim_scan.py.

Hard requirements pinned by docs/implementation/frontend/stage-09e-evidence.md
and the R3 supersession task body:

  R1.  Current Pricing.tsx "No &quot;unlimited&quot; plan;" is recognized as
       NEGATED after HTML decoding (the `&quot;` semicolon must NOT be
       treated as a clause boundary).
  R2.  The trusted generated legal artifact
       `apps/web/src/lib/legal-freeze.generated.ts` is excluded from
       default (marketing-only) scanning without requiring `--scope legal`.
  R3.  A controlled POSITIVE marketing mutation (e.g. temporarily adding
       "100% accurate" to Home.tsx) returns nonzero exit code.
  R4.  The unmutated repo returns PASS + hard_banned_total=0 +
       safe_hat_misses_total=0 + exit code 0.
  R5.  Malformed / missing input scenarios return nonzero exit code.

This is RED->GREEN: tests live next to the script and are run via
python3 tests/test_banned_claim_scan.py.

This file was relocated from /home/projects/face-photo-restorer/tests/
to /home/projects/face-photo-restorer/apps/web/tests/ as part of Stage
09E-R2 (mobile legal overflow + final evidence). The ROOT path constant
walks up `parents[2]` (was `parents[1]`) so resolution stays at the
project root. No semantic changes.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

# Walk three levels up to land on /home/projects/face-photo-restorer.
# File location: apps/web/tests/test_banned_claim_scan.py
# parents[0] = apps/web/tests/
# parents[1] = apps/web/
# parents[2] = /home/projects/face-photo-restorer/apps
# parents[3] = /home/projects/face-photo-restorer
ROOT = Path(__file__).resolve().parents[3]
SCAN = ROOT / "apps" / "web" / "banned_claim_scan.py"
WEB = ROOT / "apps" / "web"
PAGES = WEB / "src" / "pages"
HOME = PAGES / "Home.tsx"
PRICING = PAGES / "Pricing.tsx"
LEGAL_FREEZE = WEB / "src" / "lib" / "legal-freeze.generated.ts"


def run_scan() -> tuple[int, dict]:
    env = os.environ.copy()
    # ensure deterministic cwd-independent runs
    res = subprocess.run(
        [sys.executable, str(SCAN)],
        capture_output=True,
        text=True,
        cwd=str(ROOT),
        env=env,
        timeout=120,
    )
    summary_path = WEB / "banned_claim_scan.json"
    data = json.loads(summary_path.read_text()) if summary_path.exists() else {}
    return res.returncode, data


def find_in_legal_freeze(token: str) -> bool:
    return token in LEGAL_FREEZE.read_text(encoding="utf-8")


# ---------------------------------------------------------------------------
# R1 — HTML entity semicolon must not be a clause boundary
# ---------------------------------------------------------------------------

def test_r1_pricing_unlimited_is_recognized_as_negated():
    """Pricing.tsx renders `No &quot;unlimited&quot; plan;` — the scanner
    must HTML-decode before phrase classification so the leading `No`
    counts as a negation token."""
    _, data = run_scan()
    hard = data.get("hard_banned_hits", [])
    offenders = [h for h in hard if h.get("file") == "src/pages/Pricing.tsx"
                 and "unlimited" in h.get("phrase", "")]
    assert not offenders, (
        f"Pricing.tsx 'unlimited' must be classified as NEGATED after HTML "
        f"decode; got hard hits: {offenders}"
    )


# ---------------------------------------------------------------------------
# R2 — legal-freeze.generated.ts excluded from default marketing scan
# ---------------------------------------------------------------------------

def test_r2_legal_freeze_generated_is_excluded_from_marketing_scan():
    """The trusted generated legal-freeze artifact contains the verbatim
    frozen text from the legal draft, which naturally references words
    like `forensic` and `medical` (negated safe-hat clauses). It must
    be excluded from the default (marketing-only) scan."""
    # The artifact DOES contain `forensic` and `medical` (negated safe-hat).
    assert find_in_legal_freeze("forensic"), "fixture sanity: legal-freeze must contain 'forensic'"
    assert find_in_legal_freeze("medical"), "fixture sanity: legal-freeze must contain 'medical'"
    _, data = run_scan()
    files_scanned = data.get("per_file", {}).keys()
    assert "src/lib/legal-freeze.generated.ts" not in files_scanned, (
        "legal-freeze.generated.ts must be excluded from default marketing scan; "
        f"per-file keys: {sorted(files_scanned)}"
    )


# ---------------------------------------------------------------------------
# R3 — controlled POSITIVE marketing mutation returns nonzero
# ---------------------------------------------------------------------------

def test_r3_controlled_positive_mutation_returns_nonzero():
    """Temporarily inject `100% accurate` into Home.tsx, run the scanner,
    and confirm exit code != 0 and a hard hit is reported. The mutation
    is restored before this test returns (using try/finally)."""
    if not HOME.exists():
        raise AssertionError("fixture sanity: Home.tsx not found")
    original = HOME.read_text(encoding="utf-8")
    if "100% accurate" in original:
        # Already mutated — restore first.
        HOME.write_text(original.replace(" 100% accurate ", " "), encoding="utf-8")
    try:
        mutated = original + "\n{/* RED-test mutation */}\nconst __red = '100% accurate';\n"
        HOME.write_text(mutated, encoding="utf-8")
        rc, data = run_scan()
        hard = data.get("hard_banned_total", 0)
        assert rc != 0, (
            f"expected nonzero exit when 100% accurate is present in Home.tsx, "
            f"got rc={rc}, data={data}"
        )
        assert hard >= 1, f"expected >=1 hard banned, got {hard}"
    finally:
        HOME.write_text(original, encoding="utf-8")


# ---------------------------------------------------------------------------
# R4 — unmutated repo passes
# ---------------------------------------------------------------------------

def test_r4_unmutated_repo_returns_pass_and_exit_zero():
    rc, data = run_scan()
    assert rc == 0, f"unmutated repo must exit 0, got rc={rc}, summary={data}"
    assert data.get("hard_banned_total", -1) == 0, (
        f"unmutated repo must have hard_banned_total=0, got {data.get('hard_banned_total')}"
    )
    assert data.get("safe_hat_misses_total", -1) == 0, (
        f"unmutated repo must have safe_hat_misses_total=0, got "
        f"{data.get('safe_hat_misses_total')}"
    )
    assert data.get("verdict") == "PASS", f"verdict must be PASS, got {data.get('verdict')}"


# ---------------------------------------------------------------------------
# R5 — malformed / missing input returns nonzero
# ---------------------------------------------------------------------------

def test_r5_malformed_marketing_input_returns_nonzero():
    """If a marketing file in SCAN_GLOBS contains non-UTF-8 / unreadable
    content, the scanner must exit nonzero (fail-closed)."""
    backup = HOME.read_bytes()
    try:
        # Write content that is NOT valid UTF-8 — this triggers
        # UnicodeDecodeError in scan_file() and SystemExit in main().
        HOME.write_bytes(b"\xff\xfe\xfd\x80\x81 malformed UTF-8 \xc3\x28")
        rc, data = run_scan()
        assert rc != 0, (
            f"unreadable marketing input (Home.tsx with bad UTF-8) must "
            f"yield nonzero exit, got rc={rc}, summary={data}"
        )
    finally:
        HOME.write_bytes(backup)


# ---------------------------------------------------------------------------

def main():
    tests = [
        test_r1_pricing_unlimited_is_recognized_as_negated,
        test_r2_legal_freeze_generated_is_excluded_from_marketing_scan,
        test_r3_controlled_positive_mutation_returns_nonzero,
        test_r4_unmutated_repo_returns_pass_and_exit_zero,
        test_r5_malformed_marketing_input_returns_nonzero,
    ]
    failed = []
    for t in tests:
        try:
            t()
            print(f"  PASS  {t.__name__}")
        except AssertionError as e:
            failed.append((t.__name__, str(e)))
            print(f"  FAIL  {t.__name__}: {e}")
        except Exception as e:  # pragma: no cover
            failed.append((t.__name__, f"{type(e).__name__}: {e}"))
            print(f"  ERROR {t.__name__}: {type(e).__name__}: {e}")
    print()
    if failed:
        print(f"FAILED: {len(failed)}/{len(tests)}")
        for name, msg in failed:
            print(f"  - {name}: {msg}")
        sys.exit(1)
    print(f"PASSED: {len(tests)}/{len(tests)}")
    sys.exit(0)


if __name__ == "__main__":
    main()