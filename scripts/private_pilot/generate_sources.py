"""
BA0 generate_sources.py — bounded private synthetic source generation.

Owner-authorized scope:
  - up to 4 GPT Image 2 calls
  - synthetic fictional adult portraits only
  - no celebrities / public figures / real users / third-party family photos
  - outputs PNG into assets/private-pilot/sources/
  - provenance row written to docs/benchmark/private-pilot-provenance.csv

This script MUST be run before degrade_inputs.py and run_codeformer_grid.py.
"""

from __future__ import annotations

import os
import sys
import time
from pathlib import Path

# Ensure local helper import works regardless of cwd
sys.path.insert(0, str(Path(__file__).parent))
# CRITICAL: preload real stdlib inspect before _common imports anything
import _preload  # noqa: F401, E402
from _common import (  # noqa: E402
    BANNER,
    PROVENANCE_CSV,
    SOURCES,
    append_csv,
    enforce_caps,
    get_counters,
    increment,
    load_fal_key,
    print_banner,
    sha256_bytes,
    sha256_json,
)

# ---- source specs (4 fictional adult portraits) ------------------------------
#
# Each spec is a fictional adult. None reference real people, celebrities,
# public figures, race-specific identifiable traits, or third-party photos.
# Prompts explicitly state "fictional, never seen before, no reference to any
# real person". Ages 25-45 to keep on the safe side of adult-only.

# NOTE: At pilot startup we discovered gpt-image-2's response shape via a
# 1-call probe (probe was successful and fal-ai charged it; counter = 1).
# That call did NOT save a PNG (probe did not call _persist_output). The
# persisted counter is the source of truth: remaining gpt-image-2 cap = 3.
# We therefore run a 3-spec batch (src01..src03) which lands the counter
# exactly at 4 = owner cap. enforce_caps() will BLOCK any 4th spec attempt.

SOURCE_SPECS = [
    {
        "source_id": "src01",
        "prompt": (
            "Studio headshot of a fictional 32-year-old woman, soft window light, "
            "neutral grey background, calm expression. Photorealistic, fictional person, "
            "not based on any real individual. Square 1024x1024 portrait, no text, no logo."
        ),
    },
    {
        "source_id": "src02",
        "prompt": (
            "Studio headshot of a fictional 41-year-old man, short dark hair, "
            "subtle smile, charcoal-grey background. Photorealistic, fictional person, "
            "not based on any real individual. Square 1024x1024 portrait, no text, no logo."
        ),
    },
    {
        "source_id": "src03",
        "prompt": (
            "Studio headshot of a fictional 28-year-old woman, longer hair, "
            "soft daylight, off-white background, three-quarter view. Photorealistic, "
            "fictional person, not based on any real individual. Square 1024x1024, no text."
        ),
    },
]


def _request_gpt_image2(prompt: str, *, image_size: str = "square_hd") -> dict:
    """Issue one GPT Image 2 call via fal-client subscribe().

    fal-ai/gpt-image-2 schema accepts only the enum values
    square_hd / square / portrait_4_3 / portrait_16_9 / landscape_4_3 / landscape_16_9.
    We use square_hd (highest square variant) for private benchmark sources.
    """
    import fal_client  # imported here so test scripts can stub

    result = fal_client.subscribe(
        "openai/gpt-image-2",
        arguments={
            "prompt": prompt,
            "image_size": image_size,
            "num_images": 1,
        },
        with_logs=False,
    )
    return result


def _persist_output(result: dict, *, source_id: str) -> dict:
    """Persist fal's output (hosted URL) to disk and return meta."""
    images = result.get("images") or []
    if not images:
        raise SystemExit(f"[BLOCKED] GPT Image 2 returned no images for {source_id}")
    item = images[0]
    out_path = SOURCES / f"{source_id}.png"
    SOURCES.mkdir(parents=True, exist_ok=True)

    url = item.get("url")
    if not url:
        raise SystemExit(f"[BLOCKED] GPT Image 2 item has no url: keys={list(item.keys())}")
    import urllib.request
    with urllib.request.urlopen(url) as r:
        data = r.read()
    out_path.write_bytes(data)
    return {
        "path": str(out_path),
        "size_bytes": len(data),
        "sha256": sha256_bytes(data),
        "url": url,
        "content_type": item.get("content_type") or "image/png",
    }


def main() -> int:
    print_banner()
    load_fal_key()  # sets os.environ["FAL_KEY"] without printing
    counters_before = get_counters()
    print(f"[counters before] {counters_before}", file=sys.stderr)

    # Decide how many to actually call (cap-aware)
    remaining = 4 - counters_before["gpt_image_calls"]
    if remaining <= 0:
        print("[skip] GPT Image 2 cap already reached.", file=sys.stderr)
        return 0
    specs_to_run = SOURCE_SPECS[:remaining]

    provenance_fields = [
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

    for spec in specs_to_run:
        # hard-cap pre-check
        enforce_caps(about_to_add_gpt=1)
        prompt = spec["prompt"]
        prompt_hash = sha256_json({"prompt": prompt})
        t0 = time.time()
        try:
            result = _request_gpt_image2(prompt)
        except Exception as e:
            print(f"[error] {spec['source_id']}: {e}", file=sys.stderr)
            return 2
        latency = round(time.time() - t0, 4)
        # Record before increment to keep cap fail-closed
        meta = _persist_output(result, source_id=spec["source_id"])

        request_id = result.get("requestId") or result.get("request_id") or ""
        seed = result.get("seed")
        images = result.get("images") or []
        item0 = images[0] if images else {}

        # Cost projection: gpt-image-2 pricing is per-image; fal exposes per-call
        # billing as micro-USD. Conservative estimate $0.04 per 1024x1024 image.
        projected_usd = 0.04

        increment(
            gpt_image=1,
            spend_projected_usd=projected_usd,
        )

        row = {
            "source_id": spec["source_id"],
            "request_model": "openai/gpt-image-2",
            "request_prompt_sha256": prompt_hash,
            "request_image_size": "square_hd",
            "request_num_images": 1,
            "response_request_id": request_id,
            "response_seed": seed if seed is not None else "",
            "response_image_index": 0,
            "response_output_width": item0.get("width") or "",
            "response_output_height": item0.get("height") or "",
            "response_content_type": item0.get("content_type") or "",
            "response_file_name": item0.get("file_name") or "",
            "response_url": item0.get("url") or "",
            "output_path": meta["path"],
            "output_sha256": meta["sha256"],
            "output_size_bytes": meta["size_bytes"],
            "latency_seconds": latency,
            "spend_projected_usd": projected_usd,
            "owner_override_not_licensed": "true",
            "not_public_release_cleared": "true",
            "ts_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }
        append_csv(PROVENANCE_CSV, row, provenance_fields)
        print(
            f"[ok] {spec['source_id']} sha256={meta['sha256'][:12]}... "
            f"latency={latency}s request_id={request_id}",
            file=sys.stderr,
        )

    counters_after = get_counters()
    print(f"[counters after] {counters_after}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())