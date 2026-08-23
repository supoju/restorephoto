"""Pre-bootstrap: inject the real stdlib inspect into sys.modules
BEFORE any other import. This is needed because the Hermes CLI wrapper
adds /tmp at sys.path[0]; /tmp/inspect.py is a stub that breaks fal_client.

This script is idempotent: if the real inspect is already in sys.modules,
we do nothing.
"""

import sys
import importlib.util
from pathlib import Path

_REAL_INSPECT_CANDIDATES = [
    "/root/.local/share/uv/python/cpython-3.11.15-linux-x86_64-gnu/lib/python3.11/inspect.py",
    "/usr/lib/python3.11/inspect.py",
    "/usr/lib/python3.12/inspect.py",
]

already_real = "inspect" in sys.modules and hasattr(sys.modules["inspect"], "signature")
if not already_real:
    for cand in _REAL_INSPECT_CANDIDATES:
        if Path(cand).exists():
            spec = importlib.util.spec_from_file_location("_real_inspect_bootstrap", cand)
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            sys.modules["inspect"] = mod
            break

# Verify
import inspect as _i  # noqa: E402
assert hasattr(_i, "signature"), "real inspect not loaded"
assert hasattr(_i, "iscoroutinefunction"), "real inspect missing iscoroutinefunction"