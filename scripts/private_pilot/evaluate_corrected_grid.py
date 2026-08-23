"""BA0 evaluate_corrected_grid.py — pixel-sensitivity evaluation.

Contract acceptance_gate: "Prove parameter sensitivity using decoded pixel
hashes/differences, not PNG byte hashes alone. If all corrected variants
remain pixel-identical, report BLOCKED rather than recommending a winner."

Outputs metrics.json with:
  - per-row decoded pixel hash and PNG hash
  - decoded pixel L1 / L-inf diff between variants within each input
  - objective comparisons only vs synthetic source reference
  - pixel-sensitivity verdict (BLOCKED if all variants within an input are
    pixel-identical)
"""

from __future__ import annotations

import csv
import io
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
from typing import Any

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import _preload  # noqa: F401, E402
from _corrected_common import (  # noqa: E402
    BLURRED,
    GRID,
    METRICS_JSON,
    RESULTS_CSV,
    SOURCES,
    WORKSPACE,
    pixel_hash,
    print_banner,
    sha256_file,
)


def _load_rows() -> list[dict[str, Any]]:
    if not RESULTS_CSV.exists():
        raise SystemExit(f"[BLOCKED] results CSV missing: {RESULTS_CSV}")
    with open(RESULTS_CSV) as f:
        return list(csv.DictReader(f))


def _load_image_bytes(path: Path) -> tuple[int, int, bytes]:
    img = Image.open(path).convert("RGB")
    return img.size[0], img.size[1], img.tobytes()


def _compare(a: tuple[int, int, bytes], b: tuple[int, int, bytes]) -> dict[str, Any]:
    wa, ha, ba = a
    wb, hb, bb = b
    if (wa, ha) != (wb, hb):
        return {
            "shape_match": False,
            "a_shape": [ha, wa],
            "b_shape": [hb, wb],
            "l1_diff": None,
            "linf_diff": None,
            "mse": None,
            "psnr_db": None,
        }
    n = len(ba)
    assert n == len(bb)
    diff_sum = 0
    diff_max = 0
    diff_sq_sum = 0
    # operate on int16 to avoid overflow
    for x, y in zip(ba, bb):
        d = (x if x < 128 else x - 256) - (y if y < 128 else y - 256)
        ad = d if d >= 0 else -d
        diff_sum += ad
        if ad > diff_max:
            diff_max = ad
        diff_sq_sum += ad * ad
    l1 = diff_sum / n
    mse = diff_sq_sum / n
    if mse <= 0:
        psnr = float("inf")
    else:
        psnr = 20.0 * math.log10(255.0) - 10.0 * math.log10(mse)
    return {
        "shape_match": True,
        "l1_diff": float(l1),
        "linf_diff": int(diff_max),
        "mse": float(mse),
        "psnr_db": float(psnr),
    }


def main() -> int:
    print_banner()
    rows = _load_rows()
    if not rows:
        raise SystemExit("[BLOCKED] empty results CSV")
    if len(rows) != 12:
        print(f"[warn] expected 12 rows, found {len(rows)}", file=sys.stderr)

    # group by input_path
    by_input: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in rows:
        by_input[r["input_path"]].append(r)

    metrics: dict[str, Any] = {
        "stage": "BA0-corrected-grid",
        "owner_override_not_licensed": True,
        "not_public_release_cleared": True,
        "results_count": len(rows),
        "inputs": [],
        "sensitivity_verdict": "OK",
        "sensitivity_rationale": "",
        "row_count": len(rows),
        "unique_input_count": len(by_input),
        "per_input_pixel_hash_set_count": {},
    }

    overall_pixel_diffs_non_zero = 0

    for in_path_str, group in sorted(by_input.items()):
        in_path = Path(in_path_str)
        source_path = SOURCES / f"{in_path.stem.split('__', 1)[0]}.png"
        input_img = _load_image_bytes(in_path)
        source_img = _load_image_bytes(source_path) if source_path.exists() else None
        variants = []
        for r in group:
            out_path = Path(r["output_path"])
            if not out_path.exists():
                continue
            arr = _load_image_bytes(out_path)
            ref_comp = _compare(arr, source_img) if source_img is not None else None
            variants.append({
                "params_fidelity": float(r["params_fidelity"]),
                "params_upscale_factor": float(r["params_upscale_factor"]),
                "output_path": r["output_path"],
                "output_pixel_sha256": r["output_pixel_sha256"],
                "output_png_sha256": r["output_png_sha256"],
                "dimensions": r["response_image_dimensions"],
                "size_bytes": int(r["output_size_bytes"]),
                "latency_seconds": float(r["latency_seconds"]),
                "response_seed": r["response_seed"],
                "decoded_pixel_hash": pixel_hash(out_path),
                "ref_psnr_db": ref_comp["psnr_db"] if ref_comp else None,
                "ref_l1": ref_comp["l1_diff"] if ref_comp else None,
            })

        # cross-variant pixel-diff matrix
        n = len(variants)
        matrix = []
        for i in range(n):
            row = []
            for j in range(n):
                arr_i = _load_image_bytes(Path(variants[i]["output_path"]))
                arr_j = _load_image_bytes(Path(variants[j]["output_path"]))
                row.append(_compare(arr_i, arr_j))
            matrix.append(row)

        # pixel hash set (deduplicated)
        phashes = {v["decoded_pixel_hash"] for v in variants}
        pnghashes = {v["output_png_sha256"] for v in variants}
        metrics["per_input_pixel_hash_set_count"][in_path.name] = len(phashes)
        if len(phashes) > 1:
            overall_pixel_diffs_non_zero += 1

        metrics["inputs"].append({
            "input_path": in_path_str,
            "input_pixel_sha256": pixel_hash(in_path),
            "input_dimensions": f"{input_img[1]}x{input_img[0]}",
            "source_ref_path": str(source_path),
            "source_ref_sha256": sha256_file(source_path) if source_path.exists() else "",
            "source_ref_dimensions": (
                f"{source_img[1]}x{source_img[0]}"
                if source_img is not None else ""
            ),
            "variant_count": n,
            "unique_decoded_pixel_hashes": len(phashes),
            "unique_png_hashes": len(pnghashes),
            "variants": variants,
            "pixel_diff_matrix": matrix,
        })

    if overall_pixel_diffs_non_zero == 0:
        metrics["sensitivity_verdict"] = "BLOCKED"
        metrics["sensitivity_rationale"] = (
            "All corrected variants across both inputs are pixel-identical "
            "(only PNG byte hashes differ). Per acceptance gate, report "
            "BLOCKED rather than recommending a winner."
        )
    elif overall_pixel_diffs_non_zero < len(by_input):
        metrics["sensitivity_verdict"] = "PARTIAL"
        metrics["sensitivity_rationale"] = (
            f"Pixel-sensitivity detected for {overall_pixel_diffs_non_zero}/"
            f"{len(by_input)} inputs. Recommendations need to be input-"
            f"specific and call out which inputs are flat."
        )
    else:
        metrics["sensitivity_verdict"] = "OK"
        metrics["sensitivity_rationale"] = (
            f"Pixel-sensitivity detected for all {len(by_input)} inputs."
        )

    METRICS_JSON.parent.mkdir(parents=True, exist_ok=True)
    METRICS_JSON.write_text(json.dumps(metrics, indent=2, sort_keys=True))
    print(f"[ok] wrote {METRICS_JSON}", file=sys.stderr)
    print(f"[verdict] {metrics['sensitivity_verdict']} — {metrics['sensitivity_rationale']}",
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())