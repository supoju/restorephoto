"""BA0 fixed-seed CodeFormer fidelity check common helpers.

Owner-authorized scope (per control/owner-decisions/owner-fixed-seed-codeformer-check-2026-08-20.md):
- exactly 6 additional CodeFormer calls
  (inputs = 2, fidelity = {0.3, 0.5, 0.8}, upscale_factor = 2, face_upscale = true)
- additional spend cap USD 0.10
- additional call cap 6
- explicit request seed = 20260820 for every call, verify response seed == 20260820
- correct request fields only: image_url, fidelity, upscale_factor, face_upscale, seed
- new outputs only; never modify prior pilot artifacts (codeformer-grid,
  corrected-grid, original counters, original CSVs, original reports).
- separate counter file at docs/benchmark/_pilot_fixed_seed_counters.json
- separate grid at assets/private-pilot/fixed-seed-grid/
- separate contact sheet at assets/private-pilot/contact-sheets/fixed-seed-fidelity-contact-sheet.png

This module NEVER prints, hashes, copies or persists FAL_KEY.
The key is held only in os.environ for the duration of one process.
"""

from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

# ---- stdlib shadow protection (mirror _corrected_common.py) -----------------
_REAL_INSPECT_CANDIDATES = [
    "/root/.local/share/uv/python/cpython-3.11.15-linux-x86_64-gnu/lib/python3.11/inspect.py",
    "/usr/lib/python3.11/inspect.py",
    "/usr/lib/python3.12/inspect.py",
]
for _cand in _REAL_INSPECT_CANDIDATES:
    if Path(_cand).exists():
        _spec = importlib.util.spec_from_file_location("inspect", _cand)
        if _spec and _spec.loader:
            _real_inspect = importlib.util.module_from_spec(_spec)
            _spec.loader.exec_module(_real_inspect)
            sys.modules["inspect"] = _real_inspect
            break

# ---- paths (resolved against workspace) --------------------------------------

WORKSPACE = Path("/home/projects/face-photo-restorer").resolve()
ASSETS = WORKSPACE / "assets" / "private-pilot"
DOCS = WORKSPACE / "docs" / "benchmark"

# Separate counters file (so prior pilot counters remain immutable).
COUNTER_PATH = DOCS / "_pilot_fixed_seed_counters.json"

# Separate asset directories (never touch prior codeformer-grid or corrected-grid).
GRID = ASSETS / "fixed-seed-grid"
SHEETS = ASSETS / "contact-sheets"
CONTACT_SHEET = SHEETS / "fixed-seed-fidelity-contact-sheet.png"

# Separate deliverables under docs/benchmark/.
RESULTS_CSV = DOCS / "private-pilot-fixed-seed-results.csv"
METRICS_JSON = DOCS / "private-pilot-fixed-seed-metrics.json"
REPORT_MD = DOCS / "private-pilot-fixed-seed-report.md"

# Inputs: the same two private synthetic degraded inputs authorized by the
# corrected-grid owner decision; reused for the fixed-seed addendum.
BLURRED = ASSETS / "blurred-inputs"
SOURCES = ASSETS / "sources"

# ---- owner-mandated hard caps (fixed-seed addendum) --------------------------
CODEFORMER_CAP = 6
SPEND_CAP_USD = 0.10
# Projected cost per call (matches corrected-grid assumption: 4K-equivalent
# $0.0021/MP, but we cap at 2K output because upscale_factor = 2 over typical
# 1024^2 input => 2048^2 = 4.19 MP, so $0.0088 per call worst case).
PROJECTED_COST_PER_CALL_USD = 0.0088

# ---- seed contract (the whole point of this addendum) ------------------------
SEED = 20260820

# ---- contract enforcement ---------------------------------------------------

# Required correct fields per live fal schema
# (https://fal.ai/models/fal-ai/codeformer/api).
CORRECT_FIELDS = {"image_url", "fidelity", "upscale_factor", "face_upscale", "seed"}
# Forbidden aliases that must NEVER be sent.
FORBIDDEN_FIELDS = {
    "fidelity_weight",
    "upscale",
    "face_upsample",
    "background_enhance",
    "codeformer_fidelity_weight",
}
ALLOWED_INPUTS = {"src01__blur_strong.png", "src02__downsample_jpeg.png"}
ALLOWED_FIDELITY = (0.3, 0.5, 0.8)

# ---- secret handling --------------------------------------------------------

ENV_FILE = "/root/.hermes/.env"
FAL_KEY_ENV = "FAL_KEY"


def load_fal_key() -> str:
    """Load FAL_KEY from /root/.hermes/.env without printing/persisting it."""
    if FAL_KEY_ENV in os.environ and os.environ[FAL_KEY_ENV]:
        return os.environ[FAL_KEY_ENV]
    p = Path(ENV_FILE)
    if not p.exists():
        raise SystemExit(f"[BLOCKED] FAL_KEY env file missing: {ENV_FILE}")
    try:
        text = p.read_text()
    except OSError as e:
        raise SystemExit(f"[BLOCKED] cannot read {ENV_FILE}: {e}")
    found = None
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith(f"{FAL_KEY_ENV}="):
            found = line.split("=", 1)[1].strip().strip('"').strip("'")
            break
    if not found:
        raise SystemExit(f"[BLOCKED] FAL_KEY not present in {ENV_FILE}")
    os.environ[FAL_KEY_ENV] = found
    return found


# ---- counters (separate file from prior pilots) ------------------------------


def _read_counters() -> dict[str, Any]:
    if not COUNTER_PATH.exists():
        return {
            "codeformer_calls": 0,
            "spend_observed_usd": 0.0,
            "spend_projected_usd": 0.0,
            "updated_at_utc": "",
        }
    return json.loads(COUNTER_PATH.read_text())


def _write_counters(c: dict[str, Any]) -> None:
    c["updated_at_utc"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    COUNTER_PATH.parent.mkdir(parents=True, exist_ok=True)
    COUNTER_PATH.write_text(json.dumps(c, indent=2, sort_keys=True))


def get_counters() -> dict[str, Any]:
    return _read_counters()


def increment(*, codeformer: int = 0, spend_projected_usd: float = 0.0) -> dict[str, Any]:
    c = _read_counters()
    c["codeformer_calls"] += codeformer
    c["spend_projected_usd"] = round(c["spend_projected_usd"] + spend_projected_usd, 6)
    _write_counters(c)
    return c


def enforce_caps(*, about_to_add_cf: int = 0,
                 about_to_add_spend: float = 0.0) -> dict[str, Any]:
    c = _read_counters()
    if c["codeformer_calls"] + about_to_add_cf > CODEFORMER_CAP:
        raise SystemExit(
            f"[BLOCKED] fixed-seed CodeFormer cap would be exceeded "
            f"(current={c['codeformer_calls']}, about_to_add={about_to_add_cf}, cap={CODEFORMER_CAP})"
        )
    if c["spend_projected_usd"] + about_to_add_spend > SPEND_CAP_USD:
        raise SystemExit(
            f"[BLOCKED] fixed-seed projected spend cap exceeded "
            f"(projected={c['spend_projected_usd']}, about_to_add={about_to_add_spend}, cap={SPEND_CAP_USD})"
        )
    return c


# ---- hashing helpers --------------------------------------------------------


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def pixel_hash(path: Path) -> str:
    """Hash the DECODED pixel bytes (PIL decoded), not PNG bytes."""
    from PIL import Image
    img = Image.open(path).convert("RGB")
    return hashlib.sha256(img.tobytes()).hexdigest()


# ---- CSV append helpers ------------------------------------------------------


def append_csv(path: Path, row: dict[str, Any], fieldnames: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    is_new = not path.exists()
    with open(path, "a", newline="") as f:
        w = csv.DictWriter(
            f,
            fieldnames=fieldnames,
            quoting=csv.QUOTE_MINIMAL,
            extrasaction="ignore",
        )
        if is_new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in fieldnames})


# ---- banner ------------------------------------------------------------------

BANNER = (
    "[BA0 FIXED-SEED PRIVATE CHECK] owner_override_not_licensed=true / "
    "NOT_PUBLIC_RELEASE_CLEARED / fixed-seed caps: codeformer<=6 spend<=USD 0.10 "
    "seed=20260820"
)


def print_banner() -> None:
    print(BANNER, file=sys.stderr)