"""Inspect fal_client API surface (no network, no API calls)."""
import sys, importlib.util
from pathlib import Path

_real_inspect = "/root/.local/share/uv/python/cpython-3.11.15-linux-x86_64-gnu/lib/python3.11/inspect.py"
if Path(_real_inspect).exists():
    spec = importlib.util.spec_from_file_location("inspect", _real_inspect)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    sys.modules["inspect"] = mod

import fal_client
import inspect as _i

print("fal_client module:", fal_client.__file__)
print("version:", getattr(fal_client, "__version__", "n/a"))
print("dir:", sorted([n for n in dir(fal_client) if not n.startswith("_")]))
print()
print("subscribe signature:")
print(_i.signature(fal_client.subscribe))
print()
# Look at client.py for any schema-related helpers
cli_path = Path(fal_client.__file__).parent
print("client path:", cli_path)
print()
# Show public top-level helpers
for name in sorted(dir(fal_client)):
    if name.startswith("_"):
        continue
    obj = getattr(fal_client, name)
    if callable(obj) and not isinstance(obj, type):
        try:
            print(f"  {name}: {_i.signature(obj)}")
        except (TypeError, ValueError):
            print(f"  {name}: (no sig)")