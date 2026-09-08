#!/usr/bin/env python3
"""
Stage 12F-P1 — face-centre ROI Laplacian variance measurement helper.

Owner-authorized scope:
  - Decode a single image (PNG / JPEG / etc.) via PIL.
  - Crop a fixed rectangular ROI.
  - Convert to grayscale and compute the variance of the discrete
    Laplacian operator response (PIL.ImageFilter.Kernel, kernel:
        [[0, 1, 0],
         [1,-4, 1],
         [0, 1, 0]]
    — the standard 4-neighbour Laplacian used by OpenCV
    cv2.Laplacian(img, cv2.CV_64F).var()).
  - Print a JSON line on stdout: {"laplacian_variance": <float>}.

Determinism: pure PIL + numpy, no random source.

Why this helper exists separately: the same measurement must be
applied to BOTH the approved after asset AND the new simulated-
degradation derivative. The test runs both measurements and asserts
the after/before ratio is at least 3.0×. Splitting the metric into
its own script keeps the build script focused on the transformation
pipeline and lets the test fail with a clear error if either is
missing.
"""
from __future__ import annotations

import argparse
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# 4-neighbour Laplacian kernel — identical to cv2.Laplacian default
# (ksize=1) so the metric is interchangeable with the OpenCV
# Laplacian-of-Gaussian style measurement used in earlier handoffs.
LAPLACIAN_KERNEL = ImageFilter.Kernel(
    size=(3, 3),
    kernel=[0, 1, 0, 1, -4, 1, 0, 1, 0],
    scale=1,
    offset=0,
)


def measure_laplacian_variance(img: Image.Image, roi: tuple[int, int, int, int]) -> float:
    """Return the variance of the Laplacian response inside the ROI.

    The ROI is interpreted as pixel coordinates in the input image:
        (x0, y0, x1, y1)
    with x0 < x1 and y0 < y1.
    """
    x0, y0, x1, y1 = roi
    if x0 < 0 or y0 < 0 or x1 <= x0 or y1 <= y0:
        raise ValueError(f"invalid ROI: {roi}")
    cropped = img.crop((x0, y0, x1, y1))
    gray = cropped.convert("L")
    edges = gray.filter(LAPLACIAN_KERNEL)
    arr = np.asarray(edges, dtype=np.float64)
    return float(arr.var())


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
        help="emit JSON-only output (default true unless --human).",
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
    var = measure_laplacian_variance(
        img, (args.x0, args.y0, args.x1, args.y1)
    )
    if args.human:
        print(
            f"image={p} size={img.size} roi=({args.x0},{args.y0},"
            f"{args.x1},{args.y1}) laplacian_variance={var:.6f}"
        )
    else:
        print(json.dumps({"laplacian_variance": var}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
