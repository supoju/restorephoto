"""BA0 run_corrected_grid.py — corrected CodeFormer 12-call grid.

Correct request fields (verified live at https://fal.ai/models/fal-ai/codeformer/api):
  - image_url (required)
  - fidelity (float; default 0.5; range 0..1; higher = more faithful)
  - upscale_factor (float; default 2; min 1)
  - face_upscale (bool; default true)

Grid (exactly 12 calls):
  inputs: src01__blur_strong.png, src02__downsample_jpeg.png
  fidelity in [0.3, 0.5, 0.8]
  upscale_factor in [1, 2]
  face_upscale: true

Hard caps:
  codeformer_calls <= 12
  spend_projected_usd <= 0.20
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
import _preload  # noqa: F401, E402
from _corrected_common import (  # noqa: E402
    ALLOWED_INPUTS,
    BLURRED,
    CORRECT_FIELDS,
    FORBIDDEN_FIELDS,
    GRID,
    PROJECTED_COST_PER_CALL_USD,
    RESULTS_CSV,
    SOURCES,
    append_csv,
    enforce_caps,
    get_counters,
    increment,
    load_fal_key,
    pixel_hash,
    print_banner,
    sha256_bytes,
    sha256_file,
)

FIDELITY_VALUES = [0.3, 0.5, 0.8]
UPSCALE_FACTORS = [1, 2]
FACE_UPSCALE = True


def _select_inputs() -> list[Path]:
    """Select the two owner-authorized private synthetic inputs only."""
    selected = [p for p in sorted(BLURRED.glob("*.png"))
                if p.name in ALLOWED_INPUTS]
    if len(selected) != 2:
        raise SystemExit(
            f"[BLOCKED] expected exactly 2 owner-authorized inputs, "
            f"found {len(selected)}: {[p.name for p in selected]}"
        )
    return selected


def _image_to_data_uri(path: Path) -> str:
    data = path.read_bytes()
    b64 = base64.b64encode(data).decode()
    return f"data:image/png;base64,{b64}"


def _validate_arguments(arguments: dict[str, Any]) -> None:
    """Hard fail if any forbidden field is sent or any correct field is missing."""
    sent = set(arguments.keys())
    forbidden = sent & FORBIDDEN_FIELDS
    if forbidden:
        raise SystemExit(
            f"[BLOCKED] request contains forbidden fields: {sorted(forbidden)}"
        )
    missing = CORRECT_FIELDS - sent
    if missing:
        raise SystemExit(
            f"[BLOCKED] request missing correct fields: {sorted(missing)}"
        )


def _request_codeformer(image_data_uri: str, *,
                        fidelity: float, upscale_factor: float,
                        face_upscale: bool) -> dict[str, Any]:
    """Issue one CodeFormer call with ONLY the correct field names."""
    import fal_client
    arguments = {
        "image_url": image_data_uri,
        "fidelity": fidelity,
        "upscale_factor": upscale_factor,
        "face_upscale": face_upscale,
    }
    _validate_arguments(arguments)
    t0 = time.time()
    result = fal_client.subscribe(
        "fal-ai/codeformer",
        arguments=arguments,
        with_logs=False,
    )
    result = dict(result) if isinstance(result, dict) else {"data": result}
    result["__latency_seconds"] = round(time.time() - t0, 4)
    result["__arguments_sent"] = arguments
    return result


def _persist_output(result: dict, *, out_path: Path) -> dict:
    """Persist the first (and only) output image to disk. Return meta.

    Per live schema, response is {"image": {url, content_type, file_name,
    file_size, width, height}, "seed": N}. We extract url -> download bytes.
    """
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img_obj = result.get("image")
    if not isinstance(img_obj, dict) or not img_obj.get("url"):
        # legacy fallback (should not happen on this endpoint)
        if isinstance(result.get("images"), list) and result["images"]:
            img_obj = result["images"][0]
    if not img_obj or not img_obj.get("url"):
        raise SystemExit(
            f"[BLOCKED] CodeFormer response had no image.url: keys={list(result.keys())}"
        )
    url = img_obj["url"]
    with urllib.request.urlopen(url) as r:
        data = r.read()
    out_path.write_bytes(data)
    img = Image.open(io.BytesIO(data))
    return {
        "path": str(out_path),
        "size_bytes": len(data),
        "png_sha256": sha256_bytes(data),
        "pixel_sha256": pixel_hash(out_path),
        "width": img.size[0],
        "height": img.size[1],
        "url": url,
        "seed": result.get("seed"),
    }


def main() -> int:
    print_banner()
    load_fal_key()
    selected = _select_inputs()
    counters_before = get_counters()
    print(f"[counters before] {counters_before}", file=sys.stderr)
    print(f"[inputs selected] {[p.name for p in selected]}", file=sys.stderr)
    print(f"[grid] fidelity={FIDELITY_VALUES} upscale_factor={UPSCALE_FACTORS} "
          f"face_upscale={FACE_UPSCALE} total_calls={len(selected)*len(FIDELITY_VALUES)*len(UPSCALE_FACTORS)}",
          file=sys.stderr)

    GRID.mkdir(parents=True, exist_ok=True)

    results_fields = [
        "input_path",
        "input_sha256",
        "input_pixel_sha256",
        "source_ref_path",
        "source_ref_sha256",
        "params_fidelity",
        "params_upscale_factor",
        "params_face_upscale",
        "raw_request_sha256",
        "raw_response_sha256",
        "request_id",
        "request_model",
        "response_seed",
        "response_image_dimensions",
        "output_path",
        "output_png_sha256",
        "output_pixel_sha256",
        "output_size_bytes",
        "latency_seconds",
        "spend_projected_usd",
        "owner_override_not_licensed",
        "not_public_release_cleared",
        "ts_utc",
    ]

    for in_path in selected:
        stem = in_path.stem  # e.g. src01__blur_strong
        source_id = stem.split("__", 1)[0]
        src_path = SOURCES / f"{source_id}.png"
        if not src_path.exists():
            print(f"[warn] missing source ref {src_path}, skipping", file=sys.stderr)
            continue
        input_sha = sha256_file(in_path)
        input_pixel_sha = pixel_hash(in_path)
        source_sha = sha256_file(src_path)
        input_data_uri = _image_to_data_uri(in_path)

        for fidelity in FIDELITY_VALUES:
            for upf in UPSCALE_FACTORS:
                # Pre-check caps (fail-closed gate)
                enforce_caps(about_to_add_cf=1,
                             about_to_add_spend=PROJECTED_COST_PER_CALL_USD)

                args = {
                    "image_url": "<data_uri>",
                    "fidelity": fidelity,
                    "upscale_factor": upf,
                    "face_upscale": FACE_UPSCALE,
                }
                raw_request_sha = sha256_bytes(
                    json.dumps(args, sort_keys=True, separators=(",", ":")).encode()
                )

                try:
                    result = _request_codeformer(
                        input_data_uri,
                        fidelity=fidelity,
                        upscale_factor=upf,
                        face_upscale=FACE_UPSCALE,
                    )
                except Exception as e:
                    print(f"[error] {in_path.name} fidelity={fidelity} "
                          f"upscale_factor={upf}: {e}", file=sys.stderr)
                    return 3

                latency = result.pop("__latency_seconds")
                arguments_sent = result.pop("__arguments_sent")
                raw_response_sha = sha256_bytes(
                    json.dumps({k: v for k, v in result.items()
                                if k not in ("__latency_seconds", "__arguments_sent")},
                               sort_keys=True, separators=(",", ":")).encode()
                )

                suffix = f"{stem}__f{int(fidelity*10)}_up{int(upf)}"
                out_path = GRID / f"{suffix}.png"
                meta = _persist_output(result, out_path=out_path)

                # request_id may be present in response
                request_id = (result.get("requestId") or result.get("request_id")
                              or meta.get("seed") or "")

                # Update counter AFTER successful persistence
                increment(codeformer=1,
                          spend_projected_usd=PROJECTED_COST_PER_CALL_USD)

                res_row = {
                    "input_path": str(in_path),
                    "input_sha256": input_sha,
                    "input_pixel_sha256": input_pixel_sha,
                    "source_ref_path": str(src_path),
                    "source_ref_sha256": source_sha,
                    "params_fidelity": fidelity,
                    "params_upscale_factor": upf,
                    "params_face_upscale": FACE_UPSCALE,
                    "raw_request_sha256": raw_request_sha,
                    "raw_response_sha256": raw_response_sha,
                    "request_id": str(request_id),
                    "request_model": "fal-ai/codeformer",
                    "response_seed": "" if meta["seed"] is None else meta["seed"],
                    "response_image_dimensions": f"{meta['width']}x{meta['height']}",
                    "output_path": meta["path"],
                    "output_png_sha256": meta["png_sha256"],
                    "output_pixel_sha256": meta["pixel_sha256"],
                    "output_size_bytes": meta["size_bytes"],
                    "latency_seconds": latency,
                    "spend_projected_usd": PROJECTED_COST_PER_CALL_USD,
                    "owner_override_not_licensed": "true",
                    "not_public_release_cleared": "true",
                    "ts_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }
                append_csv(RESULTS_CSV, res_row, results_fields)

                print(
                    f"[ok] {suffix} fidelity={fidelity} upscale_factor={upf} "
                    f"lat={latency}s seed={meta['seed']} "
                    f"out={meta['width']}x{meta['height']} "
                    f"png={meta['png_sha256'][:12]} "
                    f"pixel={meta['pixel_sha256'][:12]}",
                    file=sys.stderr,
                )

    counters_after = get_counters()
    print(f"[counters after] {counters_after}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())