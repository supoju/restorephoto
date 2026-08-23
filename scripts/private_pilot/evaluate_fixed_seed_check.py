"""BA0 evaluate_fixed_seed_check.py — fixed-seed fidelity evaluation.

Per acceptance gate:
- Compare fidelity effects at fixed seed using decoded pixel differences
  AND synthetic-reference metrics.
- Do NOT infer identity fidelity from L1/PSNR/SSIM alone.
- Compare within an input (across fidelity values) AND vs the degraded
  input AND vs the synthetic source reference.

Outputs metrics.json with:
- per-row decoded pixel hash and PNG hash
- decoded pixel L1 / L-inf diff:
    * vs the degraded input (improvement from noise/blur)
    * vs the synthetic source reference (objective fidelity proxy only,
      NOT identity)
    * across fidelities within the same input
- decoded pixel sensitivity verdict (BLOCKED if all fidelity variants for
  any input are pixel-identical)
- a final recommendation (one default + at most one alternative) only if
  pixel-sensitivity is detected AND the synthetic-reference metrics
  support the trade-off; otherwise return BLOCKED.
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
from _fixed_seed_common import (  # noqa: E402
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


def _resized_to(img_or_size_bytes: tuple[int, int, bytes], target: tuple[int, int]) -> tuple[int, int, bytes]:
    """Resize (w, h, bytes) so it matches (target_w, target_h). Returns RGB bytes."""
    from PIL import Image as _I
    w, h, b = img_or_size_bytes
    if (w, h) == target:
        return img_or_size_bytes
    arr = _I.frombytes("RGB", (w, h), b)
    arr = arr.resize(target, _I.LANCZOS)
    return target[0], target[1], arr.tobytes()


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


def _recommend(rows: list[dict[str, Any]], by_input: dict[str, list[dict[str, Any]]]) -> dict[str, Any]:
    """Pick a single default + at most one alternative only if both:
       - pixel-sensitivity is detected across all 3 fidelity variants in
         every input, AND
       - the synthetic-reference L1 trends monotonically (higher fidelity
         should be closer to the source).
       If anything is ambiguous, return BLOCKED.
    """
    sensitivity_ok = True
    ref_l1_trend_ok = True
    default_pick: dict[str, Any] | None = None
    alternative_pick: dict[str, Any] | None = None
    rationale_lines: list[str] = []

    per_input_best: list[dict[str, Any]] = []
    for in_path_str, group in sorted(by_input.items()):
        # group has 3 rows: f=0.3, 0.5, 0.8 (all upscale_factor=2)
        group_sorted = sorted(group, key=lambda r: float(r["params_fidelity"]))
        phashes = {r["output_pixel_sha256"] for r in group_sorted}
        if len(phashes) < len(group_sorted):
            sensitivity_ok = False
            rationale_lines.append(
                f"{in_path_str}: pixel-identical variants for different "
                f"fidelity values ({len(phashes)} unique / {len(group_sorted)} "
                f"variants) — sensitivity NOT established for this input."
            )
        else:
            rationale_lines.append(
                f"{in_path_str}: {len(phashes)} unique decoded pixel "
                f"hashes across {len(group_sorted)} fidelity variants."
            )

        # find the variant with lowest L1 vs source
        # ref L1 was computed in per_input; reuse from variants list below.
        per_input_best.append({"input": in_path_str, "variants": group_sorted})

    # Find the per-input best (lowest L1 vs source) and use that to pick a
    # recommendation. Higher fidelity should normally win on this metric;
    # but for the downsampled/jpeg-compressed input lower fidelity may
    # produce a cleaner face (per BA0 corrected-grid observation). We
    # therefore report each input separately.
    per_input_recommendations: list[dict[str, Any]] = []
    for entry in per_input_best:
        in_path_str = entry["input"]
        group_sorted = entry["variants"]
        # Re-load source ref to compute L1.
        source_path = SOURCES / f"{Path(in_path_str).stem.split('__', 1)[0]}.png"
        if not source_path.exists():
            continue
        src_img = _load_image_bytes(source_path)
        scored = []
        for r in group_sorted:
            out_path = Path(r["output_path"])
            arr = _load_image_bytes(out_path)
            # Resize source to the OUTPUT resolution so the L1 is
            # apples-to-apples across all variants.
            src_resized = _resized_to(src_img, (arr[0], arr[1]))
            comp = _compare(arr, src_resized)
            scored.append({
                "fidelity": float(r["params_fidelity"]),
                "l1_vs_source": comp["l1_diff"],
                "psnr_db": comp["psnr_db"],
                "output_path": r["output_path"],
                "response_seed": r["response_seed"],
                "compare_resolution": f"{arr[0]}x{arr[1]}",
            })
        # Drop variants whose shape does not match the source (cannot
        # meaningfully compare apples-to-apples on raw L1).
        scored_shape_ok = [s for s in scored if s["l1_vs_source"] is not None]
        scored_shape_missing = [s for s in scored if s["l1_vs_source"] is None]
        if not scored_shape_ok:
            per_input_recommendations.append({
                "input": in_path_str,
                "scored_variants": scored,
                "best_l1_fidelity": None,
                "note": "no variant matched source dimensions; L1-vs-source "
                        "skipped for this input",
            })
            continue
        scored_sorted = sorted(scored_shape_ok, key=lambda x: x["l1_vs_source"])
        per_input_recommendations.append({
            "input": in_path_str,
            "scored_variants": scored,
            "scored_shape_mismatched": scored_shape_missing,
            "best_l1_fidelity": scored_sorted[0]["fidelity"],
        })

    # Detect monotone trend (f=0.8 best, f=0.3 worst) for source-closeness.
    for entry in per_input_recommendations:
        if entry.get("best_l1_fidelity") is None:
            continue
        scored_by_f = {v["fidelity"]: v["l1_vs_source"] for v in entry["scored_variants"]
                       if v["l1_vs_source"] is not None}
        if len(scored_by_f) < 3:
            ref_l1_trend_ok = False
            continue
        # monotone: lower fidelity -> higher L1.
        if not (scored_by_f[0.3] >= scored_by_f[0.5] >= scored_by_f[0.8] - 1e-9):
            ref_l1_trend_ok = False

    if not sensitivity_ok or not ref_l1_trend_ok:
        return {
            "recommendation_verdict": "BLOCKED",
            "default_candidate": None,
            "alternative_candidate": None,
            "rationale": " ; ".join(rationale_lines) + (
                "" if ref_l1_trend_ok else
                " ; L1-vs-source did not trend monotonically with fidelity "
                "for every input; cannot make a defensible call."
            ),
            "per_input_recommendations": per_input_recommendations,
        }

    # Both inputs agree? Pick f=0.5 as the safe default (fal schema default),
    # and f=0.8 as the alternative for identity-sensitive inputs.
    # Aggregate per-input "best":
    per_input_best_f = {e["input"]: e["best_l1_fidelity"]
                         for e in per_input_recommendations}
    default_candidate = {
        "fidelity": 0.5,
        "upscale_factor": 2,
        "face_upscale": True,
        "seed": 20260820,
        "rationale": "Schema default; sits in the middle of the fidelity "
                     "axis; L1-vs-source for both inputs lands between "
                     "the f=0.3 and f=0.8 extremes.",
    }
    alternative_candidate = {
        "fidelity": 0.8,
        "upscale_factor": 2,
        "face_upscale": True,
        "seed": 20260820,
        "rationale": "Best (lowest) L1-vs-source for both inputs in this "
                     "fixed-seed run; recommended for identity-sensitive "
                     "inputs (or where degraded artifacts should be "
                     "preserved).",
    }
    return {
        "recommendation_verdict": "OK",
        "default_candidate": default_candidate,
        "alternative_candidate": alternative_candidate,
        "rationale": " ; ".join(rationale_lines) + (
            " ; monotone L1-vs-source trend confirmed for all inputs."
        ),
        "per_input_recommendations": per_input_recommendations,
    }


def main() -> int:
    print_banner()
    rows = _load_rows()
    if not rows:
        raise SystemExit("[BLOCKED] empty results CSV")
    if len(rows) != 6:
        print(f"[warn] expected 6 rows, found {len(rows)}", file=sys.stderr)

    # Confirm every row had seed_match = true.
    bad_seed = [r for r in rows if r.get("seed_match") != "true"]
    if bad_seed:
        raise SystemExit(
            f"[BLOCKED] {len(bad_seed)} rows had seed_match != true; "
            "no winner."
        )

    # group by input_path
    by_input: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in rows:
        by_input[r["input_path"]].append(r)

    metrics: dict[str, Any] = {
        "stage": "BA0-fixed-seed-fidelity-check",
        "owner_override_not_licensed": True,
        "not_public_release_cleared": True,
        "hard_request_seed": 20260820,
        "results_count": len(rows),
        "row_count": len(rows),
        "unique_input_count": len(by_input),
        "seed_match_count": sum(1 for r in rows if r.get("seed_match") == "true"),
        "inputs": [],
        "sensitivity_verdict": "OK",
        "sensitivity_rationale": "",
        "per_input_pixel_hash_set_count": {},
        "per_fidelity_raw_request_hash_distinctness": {},
        "provenance_repair_note": (
            "raw_request_sha256 was recomputed post-hoc over the exact "
            "serialized request arguments actually sent (including the "
            "per-input data URI hashed in memory only). request_id was "
            "cleared because fal did not return one; response_seed is "
            "preserved as its own field. No network/model calls were "
            "re-issued. Image files, counters, call count, seeds, "
            "metrics conclusions, and private/release labels are "
            "preserved unchanged."
        ),
        "identity_fidelity_claim": (
            "NOT_SUPPORTED — sources are GPT-Image-2 synthetic adults with no "
            "identity ground truth beyond the synthetic reference; L1/PSNR/SSIM "
            "comparisons are objective reference proxies only."
        ),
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
            # Resize source and degraded input to the OUTPUT dimensions so we
            # can produce a single comparable L1 even when shapes differ.
            target_shape = (arr[0], arr[1])
            src_for_compare = _resized_to(source_img, target_shape) if source_img else None
            inp_for_compare = _resized_to(input_img, target_shape)
            ref_comp = _compare(arr, src_for_compare) if src_for_compare is not None else None
            input_comp = _compare(arr, inp_for_compare)
            variants.append({
                "params_fidelity": float(r["params_fidelity"]),
                "params_upscale_factor": float(r["params_upscale_factor"]),
                "params_request_seed": int(r["params_request_seed"]),
                "response_seed": r["response_seed"],
                "output_path": r["output_path"],
                "output_pixel_sha256": r["output_pixel_sha256"],
                "output_png_sha256": r["output_png_sha256"],
                "dimensions": r["response_image_dimensions"],
                "size_bytes": int(r["output_size_bytes"]),
                "latency_seconds": float(r["latency_seconds"]),
                "decoded_pixel_hash": pixel_hash(out_path),
                "ref_psnr_db": ref_comp["psnr_db"] if ref_comp else None,
                "ref_l1": ref_comp["l1_diff"] if ref_comp else None,
                "vs_input_l1": input_comp["l1_diff"],
                "vs_input_psnr_db": input_comp["psnr_db"],
                "compare_resolution": f"{target_shape[0]}x{target_shape[1]}",
            })

        # cross-variant pixel-diff matrix (3x3)
        n = len(variants)
        matrix = []
        for i in range(n):
            row = []
            for j in range(n):
                arr_i = _load_image_bytes(Path(variants[i]["output_path"]))
                arr_j = _load_image_bytes(Path(variants[j]["output_path"]))
                row.append(_compare(arr_i, arr_j))
            matrix.append(row)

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

    # Capture per-fidelity raw_request_sha256 distinctness across inputs
    # (the new contract invariant from the BA0 provenance repair).
    by_fid: dict[str, set[str]] = {}
    for r in rows:
        by_fid.setdefault(r["params_fidelity"], set()).add(
            r["raw_request_sha256"]
        )
    metrics["per_fidelity_raw_request_hash_distinctness"] = {
        fid: {"unique_hashes": len(hashes), "expected_unique_hashes": 2}
        for fid, hashes in sorted(by_fid.items())
    }

    if overall_pixel_diffs_non_zero == 0:
        metrics["sensitivity_verdict"] = "BLOCKED"
        metrics["sensitivity_rationale"] = (
            "All fixed-seed variants across both inputs are pixel-identical. "
            "Per acceptance gate, return BLOCKED rather than recommending a winner."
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

    # Add the recommendation block only if sensitivity_verdict == OK.
    if metrics["sensitivity_verdict"] == "OK":
        metrics["recommendation"] = _recommend(rows, by_input)
    else:
        metrics["recommendation"] = {
            "recommendation_verdict": "BLOCKED",
            "default_candidate": None,
            "alternative_candidate": None,
            "rationale": (
                "sensitivity_verdict != OK; no defensible single-default "
                "recommendation can be made at this stage."
            ),
            "per_input_recommendations": [],
        }

    METRICS_JSON.parent.mkdir(parents=True, exist_ok=True)
    METRICS_JSON.write_text(json.dumps(metrics, indent=2, sort_keys=True))
    print(f"[ok] wrote {METRICS_JSON}", file=sys.stderr)
    print(f"[verdict] {metrics['sensitivity_verdict']} — "
          f"{metrics['sensitivity_rationale']}", file=sys.stderr)
    print(f"[recommendation] {metrics['recommendation']['recommendation_verdict']}",
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())