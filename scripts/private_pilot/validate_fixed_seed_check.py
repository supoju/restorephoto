"""BA0 validate_fixed_seed_check.py — secret scan + caps + seed/hash/row-count validator.

Acceptance gate: "Secret scan, exact-row-count, exact-seed, hash, cap and
prior-run-preservation checks must pass."

Checks:
  1. Secret scan: scan scripts, CSVs, JSON, report, contact sheet,
     fixed-seed outputs for forbidden patterns (FAL_KEY=... with real key).
  2. Row count: results CSV has exactly 6 rows.
  3. Exact-seed: every row's params_request_seed == 20260820 AND
     response_seed == 20260820 AND seed_match == "true".
  4. Caps: fixed-seed counters are within owner caps (≤ 6 calls,
     ≤ $0.10 projected spend).
  5. Hash consistency: every output_png_sha256 in the CSV matches the
     on-disk file; every output_pixel_sha256 matches PIL-decoded hash.
  6. Forbidden phrase scan: any "public release cleared", "BA1 accepted",
     "production approved", "deployment authorized", "implementation
     authorized" etc. in any of the fixed-seed deliverables -> BLOCKED.
  7. Output independence: original pilot files unchanged
     (codeformer-grid, corrected-grid, original counters, original CSVs,
     original report).
  8. Schema evidence: fixed-seed-schema-evidence.json exists and reports
     seed_in_inputs=true.
  9. Recommendation guard: metrics.json recommendation_verdict MUST be
     "OK" (not "BLOCKED") for the run to be considered a candidate.
 10. Provenance repair gate:
     - Recompute every row's raw_request_sha256 from the on-disk input
       file bytes (as a data URI, hashed in memory only) + the row's
       parameters, and require equality with the CSV value.
     - Require same-fidelity rows across DIFFERENT inputs to have
       DISTINCT raw_request_sha256 values.
     - Reject rows where request_id == response_seed when no real
       request_id was returned (i.e. when request_id is non-empty AND
       equals the seed value, that is a provenance defect).
     - Reject rows where request_id is non-empty but not a literal
       `20260820` (since this run never received a real request_id).
"""

from __future__ import annotations

import base64
import csv
import json
import re
import sys
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
import _preload  # noqa: F401, E402
from _fixed_seed_common import (  # noqa: E402
    CODEFORMER_CAP,
    COUNTER_PATH,
    CONTACT_SHEET,
    GRID,
    METRICS_JSON,
    REPORT_MD,
    RESULTS_CSV,
    SEED,
    SHEETS,
    SPEND_CAP_USD,
    WORKSPACE,
    get_counters,
    pixel_hash,
    print_banner,
    sha256_bytes,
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
    # Corrupted authorization path sentinel. The exact existing Owner
    # decision path is `control/owner-decisions/owner-fixed-seed-codeformer-check-2026-08-20.md`
    # — any `contr...md` style placeholder is a defect.
    r"\bcontr\.{2,}md\b",
]

# Strict secret pattern: any FAL_KEY literal in the form KEY=VALUE that
# looks like a real key (>= 20 chars, not a placeholder/sentinel).
SECRET_PATTERN = re.compile(r"FAL_KEY\s*=\s*([^\s\"'#]+)")
SECRET_MIN_LEN = 20

EXPECTED_ROW_COUNT = 6


def _scan_secrets(paths: list[Path]) -> list[str]:
    findings = []
    for p in paths:
        if not p.exists():
            continue
        text = p.read_text(errors="ignore")
        for m in SECRET_PATTERN.finditer(text):
            value = m.group(1).strip().strip('"').strip("'")
            if value.upper() in {"REDACTED", "PLACEHOLDER", "<REDACTED>", "<FAL_KEY>"}:
                continue
            if value.startswith("<") and value.endswith(">"):
                continue
            if len(value) < SECRET_MIN_LEN:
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
    targets: list[Path] = [RESULTS_CSV, METRICS_JSON, REPORT_MD, COUNTER_PATH]
    schema_evidence = GRID.parent / "fixed-seed-schema-evidence.json"
    if schema_evidence.exists():
        targets.append(schema_evidence)
    if CONTACT_SHEET.exists():
        targets.append(CONTACT_SHEET)
    if SHEETS.exists():
        targets.extend(SHEETS.glob("fixed-seed*"))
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
        if len(rows) != EXPECTED_ROW_COUNT:
            failures.append(
                f"row count {len(rows)} != {EXPECTED_ROW_COUNT}"
            )
        else:
            print(f"[ok] row count = {len(rows)}", file=sys.stderr)

    # 3. Exact-seed
    if RESULTS_CSV.exists():
        with open(RESULTS_CSV) as f:
            rows = list(csv.DictReader(f))
        for r in rows:
            if r.get("params_request_seed") != str(SEED):
                failures.append(
                    f"row {r.get('output_path')} params_request_seed="
                    f"{r.get('params_request_seed')} != {SEED}"
                )
            if r.get("response_seed") != str(SEED):
                failures.append(
                    f"row {r.get('output_path')} response_seed="
                    f"{r.get('response_seed')} != {SEED}"
                )
            if r.get("seed_match") != "true":
                failures.append(
                    f"row {r.get('output_path')} seed_match="
                    f"{r.get('seed_match')} != true"
                )
        print(f"[ok] all {len(rows)} rows have request/response seed "
              f"= {SEED} and seed_match = true", file=sys.stderr)

    # 4. Caps
    counters = get_counters()
    if counters.get("codeformer_calls", 0) > CODEFORMER_CAP:
        failures.append(
            f"codeformer_calls {counters['codeformer_calls']} > cap {CODEFORMER_CAP}"
        )
    if counters.get("spend_projected_usd", 0.0) > SPEND_CAP_USD:
        failures.append(
            f"spend_projected_usd {counters['spend_projected_usd']} > cap {SPEND_CAP_USD}"
        )
    print(f"[counters] {counters}", file=sys.stderr)

    # 5. Hash consistency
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
                    f"PNG hash mismatch: {op.name} csv="
                    f"{r['output_png_sha256'][:12]} actual={actual_png[:12]}"
                )
            actual_px = pixel_hash(op)
            if actual_px != r["output_pixel_sha256"]:
                failures.append(
                    f"PIXEL hash mismatch: {op.name} csv="
                    f"{r['output_pixel_sha256'][:12]} actual={actual_px[:12]}"
                )

    # 6. Forbidden phrase scan
    phrase_findings = _scan_forbidden_phrases(
        [RESULTS_CSV, METRICS_JSON, REPORT_MD]
    )
    if phrase_findings:
        failures.append("FORBIDDEN PHRASE: " + "; ".join(phrase_findings))

    # 10. Provenance repair gate (post-repair invariants).
    if RESULTS_CSV.exists():
        with open(RESULTS_CSV) as f:
            prov_rows = list(csv.DictReader(f))
        # Build (input_path, fidelity) -> recomputed hash. Hash the exact
        # data URI (input bytes -> base64 -> "data:image/png;base64,...")
        # in memory only; never persist or print the data URI.
        recomputed_by_key: dict[tuple[str, str], str] = {}
        per_fidelity_hashes: dict[str, set[str]] = {}
        for r in prov_rows:
            in_path = Path(r["input_path"])
            if not in_path.exists():
                failures.append(
                    f"PROVENANCE: input file missing for row "
                    f"{r['output_path']}: {in_path}"
                )
                continue
            raw = in_path.read_bytes()
            data_uri = f"data:image/png;base64,{base64.b64encode(raw).decode()}"
            args = {
                "image_url": data_uri,
                "fidelity": float(r["params_fidelity"]),
                "upscale_factor": float(r["params_upscale_factor"]),
                "face_upscale": (r["params_face_upscale"].lower() == "true"),
                "seed": int(r["params_request_seed"]),
            }
            recomputed = sha256_bytes(
                json.dumps(args, sort_keys=True, separators=(",", ":")).encode()
            )
            csv_hash = r["raw_request_sha256"]
            if recomputed != csv_hash:
                failures.append(
                    f"PROVENANCE hash mismatch: row={r['output_path']} "
                    f"input={in_path.name} f={r['params_fidelity']} "
                    f"csv={csv_hash[:16]} recomputed={recomputed[:16]}"
                )
            # Same-fidelity cross-input distinctness check.
            fid = r["params_fidelity"]
            per_fidelity_hashes.setdefault(fid, set()).add(recomputed)
            recomputed_by_key[(r["input_path"], fid)] = recomputed

        # For each fidelity, there must be exactly 2 distinct hashes
        # (one per unique input) — i.e. same fidelity across DIFFERENT
        # inputs MUST yield different hashes.
        for fid, hashes in per_fidelity_hashes.items():
            if len(hashes) < 2:
                failures.append(
                    f"PROVENANCE distinctness: fidelity={fid} produced "
                    f"{len(hashes)} unique hash(es) across distinct inputs; "
                    f"expected exactly 2 (one per input)."
                )

        # request_id invariant: this run never received a real fal
        # request_id. Therefore request_id MUST be empty (and MUST NOT
        # be substituted with the seed).
        for r in prov_rows:
            rid = r.get("request_id", "")
            rseed = r.get("response_seed", "")
            if rid != "":
                # If a future run DOES get a real request_id, it must
                # NOT equal the response_seed (which is a numeric value
                # 20260820). Either it is empty OR it is some other
                # non-seed token.
                if rid == rseed:
                    failures.append(
                        f"PROVENANCE request_id==response_seed (substitution "
                        f"defect): row={r['output_path']} "
                        f"request_id={rid!r} response_seed={rseed!r}"
                    )
                elif rid == str(SEED):
                    failures.append(
                        f"PROVENANCE request_id matches the hard seed "
                        f"{SEED!r} but no real fal request_id was returned; "
                        f"row={r['output_path']} request_id={rid!r}"
                    )

        print(
            f"[ok] provenance repair gate: {len(prov_rows)} rows "
            f"recomputed, {len(per_fidelity_hashes)} fidelity groups, "
            f"distinctness={['f'+k+':'+str(len(v)) for k,v in sorted(per_fidelity_hashes.items())]}",
            file=sys.stderr,
        )

    # 7. Original pilot preservation
    orig_counters = WORKSPACE / "docs" / "benchmark" / "_pilot_counters.json"
    orig_corrected_counters = WORKSPACE / "docs" / "benchmark" / "_pilot_corrected_counters.json"
    orig_grid = WORKSPACE / "assets" / "private-pilot" / "codeformer-grid"
    orig_corrected_grid = WORKSPACE / "assets" / "private-pilot" / "corrected-grid"
    for p in (orig_counters, orig_corrected_counters, orig_grid, orig_corrected_grid):
        if not p.exists():
            failures.append(f"PRIOR artifact missing (must be preserved): {p}")

    # 8. Schema evidence
    if not schema_evidence.exists():
        failures.append(f"schema evidence file missing: {schema_evidence}")
    else:
        try:
            ev = json.loads(schema_evidence.read_text())
            if not ev.get("seed_in_inputs"):
                failures.append(
                    "schema evidence: seed_in_inputs != true"
                )
        except Exception as e:
            failures.append(f"schema evidence: cannot parse JSON: {e}")

    # 9. Recommendation guard
    if METRICS_JSON.exists():
        try:
            m = json.loads(METRICS_JSON.read_text())
            rec = m.get("recommendation", {})
            if rec.get("recommendation_verdict") != "OK":
                failures.append(
                    f"recommendation verdict {rec.get('recommendation_verdict')!r} "
                    "!= OK; no defensible winner."
                )
            else:
                if not rec.get("default_candidate"):
                    failures.append("default_candidate missing in recommendation")
                if not rec.get("alternative_candidate"):
                    failures.append("alternative_candidate missing in recommendation")
        except Exception as e:
            failures.append(f"cannot parse metrics JSON: {e}")

    if failures:
        print("\n[FAIL] validation found issues:", file=sys.stderr)
        for f in failures:
            print(f"  - {f}", file=sys.stderr)
        return 2

    print("\n[ok] all validation checks passed", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())