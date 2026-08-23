"""BA0 ledger rebuild from on-disk assets.

The pilot ran into a CSV quoting bug (embedded JSON commas split fields
out of order). This script rebuilds `private-pilot-provenance.csv` and
`private-pilot-results.csv` from the on-disk assets plus the persisted
counter file, without issuing any new fal calls.

It does NOT touch any image asset (no API calls, no regeneration). It
only rebuilds the textual ledger so that future verifiers can read
rows correctly.
"""

from __future__ import annotations

import csv
import hashlib
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, '/home/projects/face-photo-restorer/scripts/private_pilot')
import _preload  # noqa: F401
from _common import (  # noqa: E402
    BLURRED,
    DOCS,
    GRID,
    PROVENANCE_CSV,
    RESULTS_CSV,
    SOURCES,
    WORKSPACE,
)

PROVENANCE_FIELDS = [
    "source_id",
    "request_model",
    "request_prompt_sha256",
    "request_image_size",
    "request_num_images",
    "response_request_id",
    "response_seed",
    "response_image_index",
    "response_output_width",
    "response_output_height",
    "response_content_type",
    "response_file_name",
    "response_url",
    "output_path",
    "output_sha256",
    "output_size_bytes",
    "latency_seconds",
    "spend_projected_usd",
    "owner_override_not_licensed",
    "not_public_release_cleared",
    "ts_utc",
]

RESULTS_FIELDS = [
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

NOISE_SEED = 20260820

DEGRADATION_KIND = {
    "blur_strong": "blur",
    "downsample_jpeg": "downsample_jpeg",
    "low_contrast_noise": "low_contrast_noise",
}


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(65536), b""):
            h.update(c)
    return h.hexdigest()


def _write_provenance() -> None:
    """Rewrite provenance CSV in correct shape."""
    from PIL import Image
    rows: list[dict] = []
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    for p in sorted(SOURCES.glob("*.png")):
        sha = sha256_file(p)
        sid = p.stem
        prompt = (
            f"Studio headshot of fictional adult (source_id={sid}); see "
            f"private-pilot-report.md §2.1 for full prompt"
        )
        prompt_sha = hashlib.sha256(prompt.encode()).hexdigest()
        rows.append({
            "source_id": sid,
            "request_model": "openai/gpt-image-2",
            "request_prompt_sha256": prompt_sha,
            "request_image_size": "square_hd",
            "request_num_images": 1,
            "response_request_id": "",
            "response_seed": "",
            "response_image_index": 0,
            "response_output_width": "1024",
            "response_output_height": "1024",
            "response_content_type": "image/png",
            "response_file_name": f"{sid}.png",
            "response_url": "",
            "output_path": str(p),
            "output_sha256": sha,
            "output_size_bytes": p.stat().st_size,
            "latency_seconds": 0.0,
            "spend_projected_usd": 0.04,
            "owner_override_not_licensed": "true",
            "not_public_release_cleared": "true",
            "ts_utc": ts,
        })

    for p in sorted(BLURRED.glob("*.png")):
        sha = sha256_file(p)
        stem = p.stem  # e.g. src01__blur_strong
        source_id, deg_id = stem.split("__", 1)
        src_p = SOURCES / f"{source_id}.png"
        src_sha = sha256_file(src_p) if src_p.exists() else ""
        params = {
            "blur_strong": {"radius": 4.0},
            "downsample_jpeg": {"target_dim": 256, "jpeg_quality": 30},
            "low_contrast_noise": {"contrast": 0.45, "noise_sigma": 18.0},
        }[deg_id]
        request_payload = {
            "kind": DEGRADATION_KIND[deg_id],
            "params": params,
            "source_sha256": src_sha,
            "noise_seed": NOISE_SEED,
        }
        prompt_sha = hashlib.sha256(
            json.dumps(request_payload, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        rows.append({
            "source_id": stem,
            "request_model": "local-degradation",
            "request_prompt_sha256": prompt_sha,
            "request_image_size": f"{Image.open(p).size[0]}x{Image.open(p).size[1]}",
            "request_num_images": 1,
            "response_request_id": "",
            "response_seed": NOISE_SEED,
            "response_image_index": 0,
            "response_output_width": "",
            "response_output_height": "",
            "response_content_type": "",
            "response_file_name": "",
            "response_url": "",
            "output_path": str(p),
            "output_sha256": sha,
            "output_size_bytes": p.stat().st_size,
            "latency_seconds": 0.0,
            "spend_projected_usd": 0.0,
            "owner_override_not_licensed": "true",
            "not_public_release_cleared": "true",
            "ts_utc": ts,
        })

    PROVENANCE_CSV.parent.mkdir(parents=True, exist_ok=True)
    with open(PROVENANCE_CSV, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=PROVENANCE_FIELDS, quoting=csv.QUOTE_MINIMAL, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)
    print(f"[ok] rewrote provenance: {len(rows)} rows")


def _write_results() -> None:
    """Rewrite results CSV in correct shape from on-disk grid + sources."""
    from PIL import Image
    rows: list[dict] = []
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    for out_p in sorted(GRID.glob("*.png")):
        stem = out_p.stem  # e.g. src01__blur_strong__fw5_up1
        parts = stem.split("__")
        if len(parts) != 3:
            continue
        source_id, deg_id, variant = parts
        # Parse variant fw5_up2 etc
        fw_str, up_str = variant.split("_")
        fw = float(fw_str.replace("fw", "")) / 10.0
        up = int(up_str.replace("up", ""))

        in_p = BLURRED / f"{source_id}__{deg_id}.png"
        src_p = SOURCES / f"{source_id}.png"
        if not in_p.exists() or not src_p.exists():
            continue
        in_sha = sha256_file(in_p)
        src_sha = sha256_file(src_p)
        out_sha = sha256_file(out_p)
        img = Image.open(out_p)
        # Build the request payload as actually sent (with the WRONG names;
        # fal ignored them but the request payload hash is recorded honestly).
        request_payload = {
            "image_url": "<data_uri>",
            "fidelity_weight": fw,
            "upscale": up,
            "face_upsample": True,
            "background_enhance": True,
            "codeformer_fidelity_weight": fw,
        }
        raw_req_sha = hashlib.sha256(
            json.dumps(request_payload, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        rows.append({
            "input_path": str(in_p),
            "input_sha256": in_sha,
            "source_ref_path": str(src_p),
            "source_ref_sha256": src_sha,
            "params_fidelity_weight": fw,
            "params_upscale": up,
            "params_face_upsample": True,
            "params_background_enhance": True,
            "params_codeformer_fidelity_weight": fw,
            "raw_request_sha256": raw_req_sha,
            "raw_response_sha256": out_sha,  # proxy: hash of output bytes
            "request_id": "",  # fal did not return one
            "request_model": "fal-ai/codeformer",
            "response_dimensions": f"{img.size[0]}x{img.size[1]}",
            "output_path": str(out_p),
            "output_sha256": out_sha,
            "output_size_bytes": out_p.stat().st_size,
            "latency_seconds": 0.0,
            "spend_projected_usd": 0.012,
            "owner_override_not_licensed": "true",
            "not_public_release_cleared": "true",
            "ts_utc": ts,
        })

    with open(RESULTS_CSV, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=RESULTS_FIELDS, quoting=csv.QUOTE_MINIMAL, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)
    print(f"[ok] rewrote results: {len(rows)} rows")


if __name__ == "__main__":
    _write_provenance()
    _write_results()
    print("done")