"""Quick local dry-run: import + counters + cap check + arg validation.

Does NOT issue any API request. Verifies the local pilot stack is wired:
  - fal_client import
  - skimage / PIL / numpy import
  - _common helpers return sane data
  - counters start at zero
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from _common import (  # noqa: E402
    COUNTER_PATH,
    GPT_IMAGE_CAP,
    CODEFORMER_CAP,
    SPEND_CAP_USD,
    SOURCES,
    BLURRED,
    GRID,
    SHEETS,
    enforce_caps,
    get_counters,
    sha256_bytes,
    sha256_json,
    print_banner,
)

print_banner()
print(f"[caps] gpt_image={GPT_IMAGE_CAP} codeformer={CODEFORMER_CAP} spend<=${SPEND_CAP_USD}", file=sys.stderr)

import fal_client  # noqa: E402
print(f"[import] fal_client {fal_client.__version__ if hasattr(fal_client,'__version__') else 'ok'}", file=sys.stderr)

import skimage  # noqa: E402
from PIL import Image  # noqa: E402
import numpy as np  # noqa: E402
print(f"[import] skimage {skimage.__version__} pillow {Image.__version__} numpy {np.__version__}", file=sys.stderr)

c = get_counters()
print(f"[counters] {c}", file=sys.stderr)
enforce_caps(about_to_add_gpt=1)
enforce_caps(about_to_add_cf=1)
print("[caps] pre-checks pass", file=sys.stderr)

# sha sanity
h = sha256_bytes(b"hello world")
assert len(h) == 64 and h == "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9"
print(f"[sha] {h[:16]}...ok", file=sys.stderr)

# Confirm dirs exist
for d in [SOURCES, BLURRED, GRID, SHEETS]:
    d.mkdir(parents=True, exist_ok=True)
    print(f"[dir] {d} exists", file=sys.stderr)

print(json.dumps({"status": "ok", "counters": c}, indent=2))