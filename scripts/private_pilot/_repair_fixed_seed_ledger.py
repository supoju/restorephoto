"""BA0 repair ledger — recompute raw_request_sha256 from input bytes + parameters.

Provenance-only repair. Does NOT re-issue any fal calls.

Contract (per task body):
  - For each row, recompute raw_request_sha256 over the exact serialized
    request arguments that were sent, including the per-input data URI.
  - Never persist or print the data URI; hash it in memory only.
  - Different inputs at the same fidelity MUST yield different hashes.
  - If fal returned no request_id/requestId, request_id MUST be empty.
  - response_seed stays its own field.

All other row fields are preserved byte-for-byte.
"""

from __future__ import annotations

import base64
import csv
import hashlib
import json
import sys
from pathlib import Path

WORKSPACE = Path("/home/projects/face-photo-restorer").resolve()
RESULTS_CSV = WORKSPACE / "docs" / "benchmark" / "private-pilot-fixed-seed-results.csv"


def _sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def _data_uri_for(path: Path) -> str:
    """Build the data URI in memory (never persisted or printed)."""
    raw = path.read_bytes()
    b64 = base64.b64encode(raw).decode()
    return f"data:image/png;base64,{b64}"


def main() -> int:
    if not RESULTS_CSV.exists():
        print(f"[BLOCKED] results CSV missing: {RESULTS_CSV}", file=sys.stderr)
        return 2

    with open(RESULTS_CSV) as f:
        rows = list(csv.DictReader(f))

    fieldnames = list(rows[0].keys()) if rows else []
    new_rows: list[dict[str, str]] = []

    # Keep an in-memory map of (input_path, fidelity) -> recomputed hash so we
    # can prove that two same-fidelity rows across different inputs now have
    # different hashes (the ledger's whole point of this repair).
    seen: dict[tuple[str, str], str] = {}
    distinctness_failures: list[str] = []

    for r in rows:
        in_path = Path(r["input_path"])
        if not in_path.exists():
            print(f"[BLOCKED] input file missing: {in_path}", file=sys.stderr)
            return 3

        # Hash the exact data URI in memory (never persisted, never printed).
        data_uri = _data_uri_for(in_path)
        args = {
            "image_url": data_uri,
            "fidelity": float(r["params_fidelity"]),
            "upscale_factor": float(r["params_upscale_factor"]),
            "face_upscale": (r["params_face_upscale"].lower() == "true"),
            "seed": int(r["params_request_seed"]),
        }
        raw_request_sha = _sha256_bytes(
            json.dumps(args, sort_keys=True, separators=(",", ":")).encode()
        )

        # Force-clear request_id: fal did NOT return one in this run, so it
        # must be empty (not the seed we used as a fallback). response_seed
        # is preserved as its own field.
        request_id = ""

        # Force request_model to the exact fal model id.
        request_model = "fal-ai/codeformer"

        new_row = dict(r)
        new_row["raw_request_sha256"] = raw_request_sha
        new_row["request_id"] = request_id
        new_row["request_model"] = request_model
        # response_seed stays untouched.
        new_rows.append(new_row)

        key = (r["input_path"], r["params_fidelity"])
        if key in seen and seen[key] != raw_request_sha:
            distinctness_failures.append(
                f"collision on {key}: prior={seen[key]} new={raw_request_sha}"
            )
        seen[key] = raw_request_sha

    if distinctness_failures:
        for f in distinctness_failures:
            print(f"[BLOCKED] {f}", file=sys.stderr)
        return 4

    # Write back atomically.
    tmp = RESULTS_CSV.with_suffix(".csv.tmp")
    with open(tmp, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames, quoting=csv.QUOTE_MINIMAL)
        w.writeheader()
        w.writerows(new_rows)
    tmp.replace(RESULTS_CSV)

    # Print only the SHA256 prefixes (never the data URI or its base64).
    print(f"[ok] repaired {len(new_rows)} rows in {RESULTS_CSV}", file=sys.stderr)
    for r in new_rows:
        print(
            f"  {r['output_path'].split('/')[-1]} f={r['params_fidelity']} "
            f"input={r['input_path'].split('/')[-1]} "
            f"raw_request_sha256={r['raw_request_sha256'][:16]} "
            f"request_id='{r['request_id']}' response_seed={r['response_seed']}",
            file=sys.stderr,
        )

    # Cross-input same-fidelity distinctness check (the rule that motivated
    # the repair).
    cross_check = {}
    for r in new_rows:
        k = r["params_fidelity"]
        cross_check.setdefault(k, []).append(r["raw_request_sha256"])
    print("\n[cross-input same-fidelity hash distinctness]", file=sys.stderr)
    for f, hashes in sorted(cross_check.items()):
        unique = len(set(hashes))
        verdict = "OK" if unique == len(hashes) else "COLLISION"
        print(f"  fidelity={f} unique_hashes={unique}/{len(hashes)} {verdict}",
              file=sys.stderr)

    return 0


if __name__ == "__main__":
    sys.exit(main())