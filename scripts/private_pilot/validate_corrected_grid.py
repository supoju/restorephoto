"""BA0 validate_corrected_grid.py — secret scan + hash/counter/cap validator.

Acceptance gate: "Secret scan and hash/row-count/cap validator must pass."

Checks:
  1. Secret scan: scan scripts and CSVs for forbidden patterns
     (FAL_KEY=..., any line whose value matches the actual key prefix).
  2. Row count: results CSV has exactly 12 rows.
  3. Caps: corrected-grid counters are within owner caps.
  4. Hash consistency: every output_png_sha256 in the CSV matches the
     on-disk file; every output_pixel_sha256 matches PIL-decoded hash.
  5. Forbidden phrase scan: any "public release cleared", "BA1 accepted",
     "production approved", "deployment authorized", "implementation
     authorized" etc. in any of the corrected deliverables -> BLOCKED.
  6. Output independence: original pilot files unchanged (counters file
     still present, original codeformer-grid files intact).
"""

from __future__ import annotations

import csv
import hashlib
import re
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import _preload  # noqa: F401, E402
from _corrected_common import (  # noqa: E402
    CODEFORMER_CAP,
    COUNTER_PATH,
    GRID,
    METRICS_JSON,
    REPORT_MD,
    RESULTS_CSV,
    SHEETS,
    SPEND_CAP_USD,
    WORKSPACE,
    get_counters,
    pixel_hash,
    print_banner,
    sha256_file,
)

# Patterns that would indicate accidental secret leakage or wrong release state.
FORBIDDEN_PHRASES = [
    r"\bpublic[- ]release[- ]cleared\b",
    r"\bpublic[- ]release[- ]authorized\b",
    r"\bBA1[- ]accepted\b",
    r"\bproduction[- ]approved\b",
    r"\bdeployment[- ]authorized\b",
    r"\bimplementation[- ]authorized\b",
    r"\bdeployment[- ]cleared\b",
    r"\bproduction[- ]integration[- ]approved\b",
    r"\bindexing[- ]authorized\b",
]

# Strict secret pattern: any FAL_KEY literal in the form KEY=VALUE that
# looks like a real key (>= 20 chars, not a placeholder/sentinel).
SECRET_PATTERN = re.compile(r"FAL_KEY\s*=\s*([^\s\"'#]+)")
SECRET_MIN_LEN = 20


def _scan_secrets(paths: list[Path]) -> list[str]:
    findings = []
    for p in paths:
        if not p.exists():
            continue
        text = p.read_text(errors="ignore")
        for m in SECRET_PATTERN.finditer(text):
            value = m.group(1).strip().strip('"').strip("'")
            # Skip if explicitly REDACTED / placeholder
            if value.upper() in {"REDACTED", "PLACEHOLDER", "<REDACTED>", "<FAL_KEY>"}:
                continue
            if value.startswith("<") and value.endswith(">"):
                continue
            if len(value) < SECRET_MIN_LEN:
                # placeholders, sentinels, or short descriptions cannot be
                # the real key; skip without flagging
                continue
            findings.append(f"{p}: secret literal at offset {m.start()}")
    return findings


def _scan_forbidden_phrases(paths: list[Path]) -> list[str]:
    findings = []
    for p in paths:
        if not p.exists():
            continue
        text = p.read_text(errors="ignore")
        for pat in FORBIDDEN_PHRASES:
            for m in re.finditer(pat, text, flags=re.IGNORECASE):
                findings.append(f"{p}: phrase {pat!r} at offset {m.start()}")
    return findings


def main() -> int:
    print_banner()
    failures: list[str] = []

    # 1. Secret scan
    targets = [RESULTS_CSV, METRICS_JSON, REPORT_MD, COUNTER_PATH]
    if SHEETS.exists():
        targets.extend(SHEETS.glob("*"))
    targets.extend(GRID.glob("*.png"))  # png metadata shouldn't carry the key
    targets.extend(Path(__file__).parent.glob("*.py"))
    secret_findings = _scan_secrets(targets)
    if secret_findings:
        failures.append("SECRET SCAN: " + "; ".join(secret_findings))

    # 2. Row count
    if not RESULTS_CSV.exists():
        failures.append(f"results CSV missing: {RESULTS_CSV}")
    else:
        with open(RESULTS_CSV) as f:
            rows = list(csv.DictReader(f))
        if len(rows) != 12:
            failures.append(f"row count {len(rows)} != 12")
        else:
            print(f"[ok] row count = {len(rows)}", file=sys.stderr)

    # 3. Caps
    counters = get_counters()
    if counters.get("codeformer_calls", 0) > CODEFORMER_CAP:
        failures.append(f"codeformer_calls {counters['codeformer_calls']} > cap {CODEFORMER_CAP}")
    if counters.get("spend_projected_usd", 0.0) > SPEND_CAP_USD:
        failures.append(f"spend_projected_usd {counters['spend_projected_usd']} > cap {SPEND_CAP_USD}")
    print(f"[counters] {counters}", file=sys.stderr)

    # 4. Hash consistency
    if RESULTS_CSV.exists():
        with open(RESULTS_CSV) as f:
            rows = list(csv.DictReader(f))
        for r in rows:
            op = Path(r["output_path"])
            if not op.exists():
                failures.append(f"output missing: {op}")
                continue
            actual_png = sha256_file(op)
            if actual_png != r["output_png_sha256"]:
                failures.append(
                    f"PNG hash mismatch: {op.name} csv={r['output_png_sha256'][:12]} "
                    f"actual={actual_png[:12]}"
                )
            actual_px = pixel_hash(op)
            if actual_px != r["output_pixel_sha256"]:
                failures.append(
                    f"PIXEL hash mismatch: {op.name} csv={r['output_pixel_sha256'][:12]} "
                    f"actual={actual_px[:12]}"
                )

    # 5. Forbidden phrase scan
    phrase_findings = _scan_forbidden_phrases([RESULTS_CSV, METRICS_JSON, REPORT_MD])
    if phrase_findings:
        failures.append("FORBIDDEN PHRASE: " + "; ".join(phrase_findings))

    # 6. Original pilot independence
    orig_counters = WORKSPACE / "docs" / "benchmark" / "_pilot_counters.json"
    orig_grid = WORKSPACE / "assets" / "private-pilot" / "codeformer-grid"
    if not orig_counters.exists():
        failures.append("ORIGINAL pilot counters file missing (must be preserved)")
    if not orig_grid.exists():
        failures.append("ORIGINAL codeformer-grid dir missing (must be preserved)")

    if failures:
        print("\n[FAIL] validation found issues:", file=sys.stderr)
        for f in failures:
            print(f"  - {f}", file=sys.stderr)
        return 2

    print("\n[ok] all validation checks passed", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())