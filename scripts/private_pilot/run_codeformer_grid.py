"""
BA0 run_codeformer_grid.py — bounded CodeFormer parameter grid (fal-ai/codeformer).

Owner-authorized scope:
  - up to 30 CodeFormer calls
  - spend <= USD 1.00 (projection-aware)
  - compact parameter grid centered on fidelity (fidelity_weight) and
    upscale behavior (upscale).
  - each request: model ID, input hash, params, output hash, dimensions,
    latency, request id, projected cost.
  - results appended to docs/benchmark/private-pilot-results.csv
  - provenance appended to docs/benchmark/private-pilot-provenance.csv
"""

from __future__ import annotations

import base64
import io
import json
import sys
import time
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
# CRITICAL: preload real stdlib inspect before _common imports anything
import _preload  # noqa: F401, E402
from _common import (  # noqa: E402
    BLURRED,
    GRID,
    PROVENANCE_CSV,
    RESULTS_CSV,
    SOURCES,
    append_csv,
    enforce_caps,
    get_counters,
    increment,
    load_fal_key,
    print_banner,
    sha256_bytes,
    sha256_file,
)

# Compact grid: 3 fidelity weights x 2 upscale settings = 6 variants per input.
# With 4 sources x 3 degradations = 12 inputs x 6 = 72 combos, far over cap.
# So we cap by sampling: pick top-5 inputs spread across degradations and
# run a reduced 6-variant grid (top-5 = 5 inputs). 5 x 6 = 30 calls = EXACT cap.

FIDELITY_WEIGHTS = [0.5, 0.7, 0.9]
UPSCALE_LEVELS = [1, 2]

# We must keep total <= 30. Choose 5 inputs (drop 7) x 6 variants = 30 calls.
# Heuristic: take 2 representative inputs per degradation kind (first 2 sources)
# plus the first input of the third degradation = 2*3 - 1 = 5.
def _select_inputs() -> list[Path]:
    all_inputs = sorted(BLURRED.glob("*.png"))
    if not all_inputs:
        return []
    # Group by degradation suffix
    by_deg: dict[str, list[Path]] = {}
    for p in all_inputs:
        suffix = p.stem.split("__", 1)[1]
        by_deg.setdefault(suffix, []).append(p)
    selected: list[Path] = []
    for deg_id in ["blur_strong", "downsample_jpeg", "low_contrast_noise"]:
        group = by_deg.get(deg_id, [])
        # take 2 from blur/downsample, 1 from noise (to hit exactly 5)
        if deg_id in ("blur_strong", "downsample_jpeg"):
            selected.extend(group[:2])
        else:
            selected.extend(group[:1])
    # final sanity: drop the lowest-priority entry if we overshot
    return selected[:5]


def _image_to_data_uri(path: Path) -> str:
    """Embed an image as data URI for fal codeformer input."""
    data = path.read_bytes()
    b64 = base64.b64encode(data).decode()
    return f"data:image/png;base64,{b64}"


def _request_codeformer(image_data_uri: str, *, fidelity_weight: float, upscale: int, face_upsample: bool, background_enhance: bool, codeformer_fidelity_weight_for_unnamed: float) -> dict[str, Any]:
    """Issue one CodeFormer call via fal-client subscribe()."""
    import fal_client
    arguments = {
        "image_url": image_data_uri,
        "fidelity_weight": fidelity_weight,
        "upscale": upscale,
        "face_upsample": face_upsample,
        "background_enhance": background_enhance,
        # NOTE: fal-ai/codeformer inverts the meaning of fidelity_weight.
        # We document the call params as we sent them; evaluation compares
        # against the source not against an assumed direction. Identity
        # fidelity cannot be claimed from PSNR/SSIM alone.
        "codeformer_fidelity_weight": codeformer_fidelity_weight_for_unnamed,
    }
    t0 = time.time()
    result = fal_client.subscribe(
        "fal-ai/codeformer",
        arguments=arguments,
        with_logs=False,
    )
    result = dict(result) if isinstance(result, dict) else {"data": result}
    result["__latency_seconds"] = round(time.time() - t0, 4)
    result["__arguments"] = arguments
    return result


def _persist_codeformer_output(result: dict, *, out_path: Path) -> dict:
    """Persist the first output image to disk. Return meta.

    fal-ai/codeformer returns either:
      {"images": [{"url", ...}, ...]}            (fal multi-image default)
      {"image": "<url>", "seed": <int>}          (single-image variant)
      {"data": [{"url", ...}, ...]}              (legacy)
    We normalize all three to the same {url, b64} shape.
    """
    out_path.parent.mkdir(parents=True, exist_ok=True)
    item = None
    if isinstance(result.get("images"), list) and result["images"]:
        item = result["images"][0]
    elif isinstance(result.get("image"), (str, dict)):
        single = result["image"]
        if isinstance(single, str):
            item = {"url": single}
        elif isinstance(single, dict):
            item = single
    elif isinstance(result.get("data"), list) and result["data"]:
        item = result["data"][0]
    if item is None:
        raise SystemExit(
            f"[BLOCKED] CodeFormer response had no images: keys={list(result.keys())}"
        )
    url = item.get("url")
    b64 = item.get("b64_json") or item.get("base64")
    if url:
        with urllib.request.urlopen(url) as r:
            data = r.read()
    elif b64:
        import base64
        data = base64.b64decode(b64)
    else:
        raise SystemExit(
            f"[BLOCKED] CodeFormer payload shape unsupported: {list(item.keys())}"
        )
    out_path.write_bytes(data)
    img = Image.open(io.BytesIO(data))
    return {
        "path": str(out_path),
        "size_bytes": len(data),
        "sha256": sha256_bytes(data),
        "width": img.size[0],
        "height": img.size[1],
        "url": url or "",
    }


def main() -> int:
    print_banner()
    load_fal_key()
    selected = _select_inputs()
    counters = get_counters()
    print(f"[counters before] {counters}", file=sys.stderr)
    print(f"[inputs selected] {len(selected)}", file=sys.stderr)
    for p in selected:
        print(f"  - {p.name}", file=sys.stderr)

    if not selected:
        print("[BLOCKED] no blurred inputs found; run degrade_inputs.py first.", file=sys.stderr)
        return 2

    provenance_fields = [
        "source_id",
        "request_model",
        "request_prompt_sha256",
        "request_image_size",
        "request_num_images",
        "response_request_id",
        "response_seed",
        "response_image_index",
        "output_path",
        "output_sha256",
        "output_size_bytes",
        "latency_seconds",
        "spend_projected_usd",
        "owner_override_not_licensed",
        "not_public_release_cleared",
        "ts_utc",
    ]
    results_fields = [
        "input_path",
        "input_sha256",
        "source_ref_path",
        "source_ref_sha256",
        "params_fidelity_weight",
        "params_upscale",
        "params_face_upsample",
        "params_background_enhance",
        "params_codeformer_fidelity_weight",
        "raw_request_sha256",
        "raw_response_sha256",
        "request_id",
        "request_model",
        "response_dimensions",
        "output_path",
        "output_sha256",
        "output_size_bytes",
        "latency_seconds",
        "spend_projected_usd",
        "owner_override_not_licensed",
        "not_public_release_cleared",
        "ts_utc",
    ]

    GRID.mkdir(parents=True, exist_ok=True)

    for in_path in selected:
        # Resolve source reference
        stem = in_path.stem  # e.g. src01__blur_strong
        source_id = stem.split("__", 1)[0]
        src_path = SOURCES / f"{source_id}.png"
        if not src_path.exists():
            print(f"[warn] missing source ref {src_path}, skipping", file=sys.stderr)
            continue
        input_sha = sha256_file(in_path)
        source_sha = sha256_file(src_path)
        input_data_uri = _image_to_data_uri(in_path)

        for fw in FIDELITY_WEIGHTS:
            for up in UPSCALE_LEVELS:
                # Pre-check caps (will throw and abort if exceeded)
                enforce_caps(about_to_add_cf=1)
                # fal-ai/codeformer charges ~ $0.0021 / MP of output.
                # We project $0.012 per call as a safe upper bound for SD/HD outputs
                # of 1024-2048 px range.
                projected = 0.012
                # Track projected spend in counter pre-flight
                # (best-effort: we use enforce_caps again inside increment loop)
                args = {
                    "image_url": "<data_uri>",
                    "fidelity_weight": fw,
                    "upscale": up,
                    "face_upsample": True,
                    "background_enhance": True,
                    "codeformer_fidelity_weight": fw,
                }
                raw_request_sha = sha256_bytes(
                    json.dumps(args, sort_keys=True, separators=(",", ":")).encode()
                )
                # Issue request
                try:
                    result = _request_codeformer(
                        input_data_uri,
                        fidelity_weight=fw,
                        upscale=up,
                        face_upsample=True,
                        background_enhance=True,
                        codeformer_fidelity_weight_for_unnamed=fw,
                    )
                except Exception as e:
                    print(f"[error] {in_path.name} fw={fw} up={up}: {e}", file=sys.stderr)
                    return 3
                latency = result.pop("__latency_seconds")
                arguments = result.pop("__arguments")
                raw_response_sha = sha256_bytes(
                    json.dumps({k: v for k, v in result.items() if k != "__latency_seconds"}, sort_keys=True, separators=(",", ":")).encode()
                )

                # Persist output
                suffix = f"{stem}__fw{int(fw*10)}_up{up}"
                out_path = GRID / f"{suffix}.png"
                meta = _persist_codeformer_output(result, out_path=out_path)

                # Request id from fal response
                request_id = result.get("requestId") or result.get("request_id") or ""

                # Update counter post-success
                increment(codeformer=1, spend_projected_usd=projected)

                # Provenance row
                prov_row = {
                    "source_id": suffix,
                    "request_model": "fal-ai/codeformer",
                    "request_prompt_sha256": raw_request_sha,
                    "request_image_size": f"{meta['width']}x{meta['height']}",
                    "request_num_images": 1,
                    "response_request_id": request_id,
                    "response_seed": "",
                    "response_image_index": 0,
                    "output_path": meta["path"],
                    "output_sha256": meta["sha256"],
                    "output_size_bytes": meta["size_bytes"],
                    "latency_seconds": latency,
                    "spend_projected_usd": projected,
                    "owner_override_not_licensed": "true",
                    "not_public_release_cleared": "true",
                    "ts_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }
                append_csv(PROVENANCE_CSV, prov_row, provenance_fields)

                # Results row
                res_row = {
                    "input_path": str(in_path),
                    "input_sha256": input_sha,
                    "source_ref_path": str(src_path),
                    "source_ref_sha256": source_sha,
                    "params_fidelity_weight": fw,
                    "params_upscale": up,
                    "params_face_upsample": True,
                    "params_background_enhance": True,
                    "params_codeformer_fidelity_weight": fw,
                    "raw_request_sha256": raw_request_sha,
                    "raw_response_sha256": raw_response_sha,
                    "request_id": request_id,
                    "request_model": "fal-ai/codeformer",
                    "response_dimensions": f"{meta['width']}x{meta['height']}",
                    "output_path": meta["path"],
                    "output_sha256": meta["sha256"],
                    "output_size_bytes": meta["size_bytes"],
                    "latency_seconds": latency,
                    "spend_projected_usd": projected,
                    "owner_override_not_licensed": "true",
                    "not_public_release_cleared": "true",
                    "ts_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }
                append_csv(RESULTS_CSV, res_row, results_fields)

                print(
                    f"[ok] {suffix} fw={fw} up={up} "
                    f"lat={latency}s out={meta['width']}x{meta['height']} "
                    f"sha={meta['sha256'][:12]}",
                    file=sys.stderr,
                )

    counters_after = get_counters()
    print(f"[counters after] {counters_after}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())