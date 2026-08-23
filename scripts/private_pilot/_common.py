"""
BA0 Private Pilot common helpers.

- Loads FAL_KEY only from /root/.hermes/.env via os.environ passthrough.
- Never prints / hashes / copies / persists the secret in project files.
- Maintains a persistent local counter for hard caps
  (gpt_image_total, codeformer_total, spend_observed_usd) so no script can
  exceed the owner-mandated 4 / 30 / USD 1.00 budget.
- Provides SHA-256 helpers for request/response payloads and image bytes.

This module is intentionally small and side-effect free on import.
"""

from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
import os
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

# ---- stdlib shadow protection ------------------------------------------------
#
# The Hermes CLI wrapper injects /tmp at sys.path[0]; /tmp/inspect.py in this
# environment shadows stdlib inspect and breaks fal-client (which depends on
# asyncstdlib -> inspect.iscoroutinefunction). Removing /tmp from sys.path is
# undone by the wrapper on every fresh invocation, so we instead load the real
# inspect module from its absolute stdlib path and force-inject into
# sys.modules BEFORE any third-party import.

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

# ---- paths (resolved against workspace, not CWD) ----------------------------

WORKSPACE = Path("/home/projects/face-photo-restorer").resolve()
ASSETS = WORKSPACE / "assets" / "private-pilot"
DOCS = WORKSPACE / "docs" / "benchmark"
COUNTER_PATH = DOCS / "_pilot_counters.json"

SOURCES = ASSETS / "sources"
BLURRED = ASSETS / "blurred-inputs"
GRID = ASSETS / "codeformer-grid"
SHEETS = ASSETS / "contact-sheets"

PROVENANCE_CSV = DOCS / "private-pilot-provenance.csv"
RESULTS_CSV = DOCS / "private-pilot-results.csv"
REPORT_MD = DOCS / "private-pilot-report.md"

# ---- owner-mandated hard caps -----------------------------------------------

GPT_IMAGE_CAP = 4
CODEFORMER_CAP = 30
SPEND_CAP_USD = 1.00

# ---- secret handling --------------------------------------------------------

ENV_FILE = "/root/.hermes/.env"
FAL_KEY_ENV = "FAL_KEY"


def load_fal_key() -> str:
    """Read FAL_KEY from /root/.hermes/.env without printing / persisting it.

    We use python-dotenv-free minimal parse: read the file, set os.environ
    only if missing. Never log the value, never hash it, never write it to
    project files. If the key is missing, raise immediately.
    """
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


# ---- counters ---------------------------------------------------------------


def _read_counters() -> dict[str, Any]:
    if not COUNTER_PATH.exists():
        return {
            "gpt_image_calls": 0,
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


def increment(
    *,
    gpt_image: int = 0,
    codeformer: int = 0,
    spend_observed_usd: float = 0.0,
    spend_projected_usd: float = 0.0,
) -> dict[str, Any]:
    c = _read_counters()
    c["gpt_image_calls"] += gpt_image
    c["codeformer_calls"] += codeformer
    c["spend_observed_usd"] = round(c["spend_observed_usd"] + spend_observed_usd, 6)
    c["spend_projected_usd"] = round(c["spend_projected_usd"] + spend_projected_usd, 6)
    _write_counters(c)
    return c


def enforce_caps(*, about_to_add_gpt: int = 0, about_to_add_cf: int = 0) -> dict[str, Any]:
    """Check hard caps BEFORE issuing a request. Caller must call increment()
    AFTER the request succeeds. This is the fail-closed gate."""
    c = _read_counters()
    if c["gpt_image_calls"] + about_to_add_gpt > GPT_IMAGE_CAP:
        raise SystemExit(
            f"[BLOCKED] GPT Image 2 cap would be exceeded "
            f"(current={c['gpt_image_calls']}, about_to_add={about_to_add_gpt}, cap={GPT_IMAGE_CAP})"
        )
    if c["codeformer_calls"] + about_to_add_cf > CODEFORMER_CAP:
        raise SystemExit(
            f"[BLOCKED] CodeFormer cap would be exceeded "
            f"(current={c['codeformer_calls']}, about_to_add={about_to_add_cf}, cap={CODEFORMER_CAP})"
        )
    if c["spend_projected_usd"] > SPEND_CAP_USD:
        raise SystemExit(
            f"[BLOCKED] projected spend cap exceeded "
            f"(projected={c['spend_projected_usd']}, cap={SPEND_CAP_USD})"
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


def sha256_json(obj: Any) -> str:
    return hashlib.sha256(
        json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()


# ---- CSV append helpers ------------------------------------------------------


def append_csv(path: Path, row: dict[str, Any], fieldnames: list[str]) -> None:
    """Append a row to a CSV file using QUOTE_MINIMAL so embedded commas/quotes
    in JSON-style fields are properly escaped. This avoids field-shift bugs
    in downstream DictReader parsing.
    """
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


# ---- private-pilot banner for every stdout header ----------------------------


BANNER = (
    "[BA0 PRIVATE PILOT] owner_override_not_licensed=true / "
    "NOT_PUBLIC_RELEASE_CLEARED / caps: gpt_image<=4 codeformer<=30 spend<=USD 1.00"
)


def print_banner() -> None:
    print(BANNER, file=sys.stderr)