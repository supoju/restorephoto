#!/usr/bin/env python3
"""
Stage 12F-P1 — face-centre ROI per-channel standard deviation helper.

Owner-authorized scope:
  - Decode a single image (PNG / JPEG / etc.) via PIL.
  - Crop a fixed rectangular ROI.
  - Compute the mean per-channel standard deviation across R, G, B
    channels of the ROI pixels (i.e. stddev across all ROI pixels
    independently for each of R, G, B, then averaged).
  - Emit {"channel_stddev": <float>} as a JSON line on stdout.

Why this helper exists separately: the face-ROI Laplacian variance
captures sharpness; the face-ROI channel stddev captures colour
saturation / contrast. Together they characterise the visible gap
between an approved restored "after" and a simulated-degradation
"before". The standard deviation drops when saturation and contrast
are reduced, which is exactly the "faded print" reading the
casual visitor sees on the slider.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", required=True, help="path to image file")
    parser.add_argument("--x0", required=True, type=int)
    parser.add_argument("--y0", required=True, type=int)
    parser.add_argument("--x1", required=True, type=int)
    parser.add_argument("--y1", required=True, type=int)
    parser.add_argument(
        "--json",
        action="store_true",
        help="emit JSON-only output (default).",
    )
    parser.add_argument(
        "--human",
        action="store_true",
        help="emit human-readable summary (overrides --json).",
    )
    args = parser.parse_args(argv)

    p = Path(args.image)
    if not p.exists():
        print(
            json.dumps({"error": f"image not found: {p}"}),
            file=sys.stderr,
        )
        return 2

    img = Image.open(p).convert("RGB")
    arr = np.asarray(img, dtype=np.float32)
    cropped = arr[args.y0:args.y1, args.x0:args.x1]
    if cropped.size == 0:
        print(json.dumps({"error": "ROI is empty"}), file=sys.stderr)
        return 2
    # per-channel stddev across all ROI pixels
    r_std = float(cropped[..., 0].std())
    g_std = float(cropped[..., 1].std())
    b_std = float(cropped[..., 2].std())
    mean_std = (r_std + g_std + b_std) / 3.0
    if args.human:
        print(
            f"image={p} size={img.size} roi=({args.x0},{args.y0},"
            f"{args.x1},{args.y1}) R={r_std:.3f} G={g_std:.3f} "
            f"B={b_std:.3f} mean={mean_std:.6f}"
        )
    else:
        print(
            json.dumps(
                {
                    "channel_stddev": mean_std,
                    "r_stddev": r_std,
                    "g_stddev": g_std,
                    "b_stddev": b_std,
                }
            )
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
