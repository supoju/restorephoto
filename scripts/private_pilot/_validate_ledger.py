"""BA0 final ledger / secret-scan / hash validator.

Owner-authorized scope:
  - read all artefacts produced by the pilot
  - verify NO FAL_KEY literal / OpenAI key / Stripe key / API token is
    present in any pilot file or in the project tree under
    scripts/private_pilot/ or docs/benchmark/
  - verify that all asset SHA-256s in CSVs match the bytes on disk
  - rerun a deterministic local hash validator and produce a summary
"""

from __future__ import annotations

import csv
import hashlib
import json
import re
import sys
from pathlib import Path

WORKSPACE = Path("/home/projects/face-photo-restorer").resolve()
ASSETS = WORKSPACE / "assets" / "private-pilot"
DOCS = WORKSPACE / "docs" / "benchmark"

PROVENANCE_CSV = DOCS / "private-pilot-provenance.csv"
RESULTS_CSV = DOCS / "private-pilot-results.csv"
METRICS_JSON = DOCS / "private-pilot-metrics.json"
REPORT_MD = DOCS / "private-pilot-report.md"
COUNTERS = DOCS / "_pilot_counters.json"

SOURCES = ASSETS / "sources"
BLURRED = ASSETS / "blurred-inputs"
GRID = ASSETS / "codeformer-grid"
SHEETS = ASSETS / "contact-sheets"

# Patterns that should NEVER appear in pilot files
SECRET_PATTERNS = [
    re.compile(r"FAL_KEY[\"']?\s*[:=]\s*[\"']?[A-Za-z0-9_-]{16,}"),
    re.compile(r"sk-[A-Za-z0-9_-]{20,}"),
    re.compile(r"sk-ant-[A-Za-z0-9_-]{20,}"),
    re.compile(r"sk_live_[A-Za-z0-9]{16,}"),
    re.compile(r"sk_test_[A-Za-z0-9]{16,}"),
    re.compile(r"pk_live_[A-Za-z0-9]{16,}"),
    re.compile(r"AIzaSy[A-Za-z0-9_-]{20,}"),
]

ROOT_PATTERNS_TO_SCAN = [
    WORKSPACE / "scripts" / "private_pilot",
    WORKSPACE / "docs" / "benchmark",
]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def scan_for_secrets() -> list[tuple[Path, int, str]]:
    findings: list[tuple[Path, int, str]] = []
    for root in ROOT_PATTERNS_TO_SCAN:
        if not root.exists():
            continue
        for p in root.rglob("*"):
            if not p.is_file():
                continue
            try:
                text = p.read_text(errors="ignore")
            except OSError:
                continue
            for i, line in enumerate(text.splitlines(), 1):
                for pat in SECRET_PATTERNS:
                    if pat.search(line):
                        findings.append((p, i, line.strip()[:80]))
    return findings


def verify_csv_hashes(csv_path: Path, hash_field: str, asset_dirs: list[Path]) -> list[dict]:
    bad: list[dict] = []
    if not csv_path.exists():
        return bad
    with open(csv_path) as f:
        for row in csv.DictReader(f):
            expected = row.get(hash_field, "")
            out_path = row.get("output_path", "")
            if not out_path or not expected:
                continue
            p = Path(out_path)
            if not p.exists():
                bad.append({"path": out_path, "expected_sha": expected, "reason": "missing"})
                continue
            actual = sha256_file(p)
            if actual != expected:
                bad.append({"path": out_path, "expected_sha": expected, "actual_sha": actual, "reason": "mismatch"})
    return bad


def main() -> int:
    print("=== BA0 final ledger validation ===")
    print(f"workspace: {WORKSPACE}")

    # 1. Secret scan
    secrets = scan_for_secrets()
    if secrets:
        print(f"\n[BLOCKED] {len(secrets)} secret pattern(s) found:")
        for p, i, line in secrets[:10]:
            print(f"  {p}:{i}: {line}")
        return 1
    print("[ok] secret scan: 0 matches across scripts/private_pilot + docs/benchmark")

    # 2. Hash verification: provenance
    bad_provenance = verify_csv_hashes(PROVENANCE_CSV, "output_sha256", [SOURCES, BLURRED, GRID])
    bad_results = verify_csv_hashes(RESULTS_CSV, "output_sha256", [GRID])

    if bad_provenance or bad_results:
        print(f"\n[FAIL] provenance hash mismatches: {len(bad_provenance)}; results hash mismatches: {len(bad_results)}")
        for b in (bad_provenance + bad_results)[:5]:
            print(f"  {b}")
        return 2
    print("[ok] hash ledger: provenance + results CSVs match bytes on disk")

    # 3. Counter consistency
    c = json.loads(COUNTERS.read_text())
    print(
        f"[ok] counters: gpt_image={c['gpt_image_calls']}/4 codeformer={c['codeformer_calls']}/30 "
        f"projected_usd={c['spend_projected_usd']:.3f}"
    )
    if c["gpt_image_calls"] > 4 or c["codeformer_calls"] > 30:
        print("[BLOCKED] counter exceeds owner cap")
        return 3

    # 4. Asset inventory
    counts = {
        "sources": len(list(SOURCES.glob("*.png"))),
        "blurred": len(list(BLURRED.glob("*.png"))),
        "grid": len(list(GRID.glob("*.png"))),
        "contact_sheets": len(list(SHEETS.glob("*.png"))),
    }
    print(f"[ok] assets: {counts}")

    # 5. Public-release guard
    report_text = REPORT_MD.read_text() if REPORT_MD.exists() else ""
    forbidden_phrases = [
        "public release cleared",
        "license cleared",
        "commercial launch approved",
        "BA1 accepted",
    ]
    bad_phrases = [p for p in forbidden_phrases if p.lower() in report_text.lower()]
    if bad_phrases:
        print(f"[BLOCKED] report contains forbidden public-release phrases: {bad_phrases}")
        return 4
    print("[ok] report: no public-release-clear phrasing")

    print("\n=== ALL CHECKS PASSED ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())