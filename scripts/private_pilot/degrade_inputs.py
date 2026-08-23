"""
BA0 degrade_inputs.py — deterministic local degradation of synthetic sources.

Owner-authorized scope:
  - apply blur / downsample+jpeg-compression / low-contrast+noise to each
    source PNG so each blurred input has a known clean reference.
  - fixed seeds, reproducible, all local (no API calls).
  - inputs saved to assets/private-pilot/blurred-inputs/
  - provenance rows appended to docs/benchmark/private-pilot-provenance.csv
"""

from __future__ import annotations

import csv
import io
import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
# CRITICAL: preload real stdlib inspect before _common imports anything
import _preload  # noqa: F401, E402
from _common import (  # noqa: E402
    BLURRED,
    PROVENANCE_CSV,
    SOURCES,
    append_csv,
    print_banner,
    sha256_bytes,
    sha256_file,
)

DEGRADATIONS = [
    {
        "deg_id": "blur_strong",
        "kind": "blur",
        "description": "Gaussian blur radius 4.0 (strong, simulates motion/out-of-focus)",
        "params": {"radius": 4.0},
    },
    {
        "deg_id": "downsample_jpeg",
        "kind": "downsample_jpeg",
        "description": "downsample to 256x256 then re-encode JPEG q=30 (compression + low-res)",
        "params": {"target_dim": 256, "jpeg_quality": 30},
    },
    {
        "deg_id": "low_contrast_noise",
        "kind": "low_contrast_noise",
        "description": "contrast=0.45 + Gaussian noise sigma=18 (faded + grainy)",
        "params": {"contrast": 0.45, "noise_sigma": 18.0},
    },
]

# Fixed seed ensures bit-exact reproducibility of noise
NOISE_SEED = 20260820


def _deg_blur(img: Image.Image, params: dict) -> Image.Image:
    return img.filter(ImageFilter.GaussianBlur(radius=params["radius"]))


def _deg_downsample_jpeg(img: Image.Image, params: dict) -> Image.Image:
    target = params["target_dim"]
    w, h = img.size
    scale = target / max(w, h)
    new_w, new_h = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    small = img.resize((new_w, new_h), Image.LANCZOS)
    buf = io.BytesIO()
    small.save(buf, format="JPEG", quality=params["jpeg_quality"])
    buf.seek(0)
    return Image.open(buf).copy()


def _deg_low_contrast_noise(img: Image.Image, params: dict) -> Image.Image:
    arr = np.asarray(img).astype(np.float32)
    # Contrast: pivot around mean; 1.0 = no change; 0.45 = dim.
    mean = arr.mean()
    arr = (arr - mean) * params["contrast"] + mean
    # Deterministic Gaussian noise
    rng = np.random.default_rng(NOISE_SEED)
    noise = rng.normal(0.0, params["noise_sigma"], size=arr.shape)
    arr = np.clip(arr + noise, 0.0, 255.0).astype(np.uint8)
    return Image.fromarray(arr, mode=img.mode)


_KIND_DISPATCH = {
    "blur": _deg_blur,
    "downsample_jpeg": _deg_downsample_jpeg,
    "low_contrast_noise": _deg_low_contrast_noise,
}


def main() -> int:
    print_banner()
    if not SOURCES.exists():
        print(f"[BLOCKED] sources dir missing: {SOURCES}", file=sys.stderr)
        return 2
    sources = sorted([p for p in SOURCES.glob("*.png")])
    if not sources:
        print("[BLOCKED] no source PNGs found; run generate_sources.py first.", file=sys.stderr)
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
    BLURRED.mkdir(parents=True, exist_ok=True)

    for src_path in sources:
        source_id = src_path.stem
        src_hash = sha256_file(src_path)
        src_img = Image.open(src_path).convert("RGB")
        for deg in DEGRADATIONS:
            deg_id = deg["deg_id"]
            kind = deg["kind"]
            fn = _KIND_DISPATCH[kind]
            t0 = time.time()
            out_img = fn(src_img, deg["params"])
            buf = io.BytesIO()
            out_img.save(buf, format="PNG")
            data = buf.getvalue()
            out_path = BLURRED / f"{source_id}__{deg_id}.png"
            out_path.write_bytes(data)
            sha = sha256_bytes(data)
            row = {
                "source_id": f"{source_id}__{deg_id}",
                "request_model": "local-degradation",
                "request_prompt_sha256": json.dumps(
                    {
                        "kind": kind,
                        "params": deg["params"],
                        "source_sha256": src_hash,
                        "noise_seed": NOISE_SEED,
                    },
                    sort_keys=True,
                ),
                "request_image_size": f"{out_img.size[0]}x{out_img.size[1]}",
                "request_num_images": 1,
                "response_request_id": "",
                "response_seed": NOISE_SEED,
                "response_image_index": 0,
                "output_path": str(out_path),
                "output_sha256": sha,
                "output_size_bytes": len(data),
                "latency_seconds": round(time.time() - t0, 4),
                "spend_projected_usd": 0.0,
                "owner_override_not_licensed": "true",
                "not_public_release_cleared": "true",
                "ts_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            append_csv(PROVENANCE_CSV, row, provenance_fields)
            print(f"[ok] {source_id} + {deg_id} -> {out_path.name} sha={sha[:12]}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())