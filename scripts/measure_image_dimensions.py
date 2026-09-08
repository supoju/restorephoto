#!/usr/bin/env python3
"""
Stage 12F-P1 — image dimensions measurement helper.

Owner-authorized scope:
  - Decode a single image via PIL.
  - Emit {"width": <int>, "height": <int>} as a JSON line.

Why this helper exists: the build script tests assert the
before-simulated-degraded.png preserves the approved 1536×1024
framing. Re-measuring via a separate script keeps the test honest —
the framing assertion is not satisfied just because the build
script claims to write that size.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", required=True, help="path to image file")
    parser.add_argument(
        "--json",
        action="store_true",
        help="emit JSON-only output (default).",
    )
    args = parser.parse_args(argv)

    p = Path(args.image)
    if not p.exists():
        print(
            json.dumps({"error": f"image not found: {p}"}),
            file=sys.stderr,
        )
        return 2
    img = Image.open(p)
    w, h = img.size
    print(json.dumps({"width": int(w), "height": int(h)}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
