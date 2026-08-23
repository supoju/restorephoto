"""BA0 run_fixed_seed_check.py — fixed-seed CodeFormer fidelity check.

Owner-authorized scope (per
control/owner-decisions/owner-fixed-seed-codeformer-check-2026-08-20.md):

- Exactly 6 additional CodeFormer calls.
- Inputs (only 2): src01__blur_strong.png, src02__downsample_jpeg.png.
- Grid: 2 inputs × fidelity ∈ {0.3, 0.5, 0.8} × upscale_factor=2 ×
  face_upscale=true = 6 calls.
- Hard request seed: SEED = 20260820 for every call.
  Verify each response.seed == SEED. Any mismatch → BLOCKED (no winner).
- Required correct request fields (verified live from
  https://fal.ai/models/fal-ai/codeformer/api):
    image_url, fidelity, upscale_factor, face_upscale, seed.
  Forbidden aliases (must NEVER be sent):
    fidelity_weight, upscale, face_upsample, background_enhance,
    codeformer_fidelity_weight.
- Hard caps (separate from corrected-grid run):
    codeformer_calls ≤ 6, spend_projected_usd ≤ USD 0.10.
- Preserve all prior pilot artifacts unchanged.

This module NEVER prints, hashes, copies or persists FAL_KEY.
"""

from __future__ import annotations

import base64
import io
import json
import re
import sys
import time
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import _preload  # noqa: F401, E402
from _fixed_seed_common import (  # noqa: E402
    ALLOWED_FIDELITY,
    ALLOWED_INPUTS,
    BLURRED,
    CORRECT_FIELDS,
    FORBIDDEN_FIELDS,
    GRID,
    PROJECTED_COST_PER_CALL_USD,
    RESULTS_CSV,
    SEED,
    SOURCES,
    append_csv,
    enforce_caps,
    get_counters,
    increment,
    load_fal_key,
    pixel_hash,
    print_banner,
    sha256_bytes,
    sha256_file,
)

UPSCALE_FACTOR = 2
FACE_UPSCALE = True

SCHEMA_URL = "https://fal.ai/models/fal-ai/codeformer/api"


def _select_inputs() -> list[Path]:
    """Select the two owner-authorized private synthetic inputs only."""
    selected = [p for p in sorted(BLURRED.glob("*.png"))
                if p.name in ALLOWED_INPUTS]
    if len(selected) != 2:
        raise SystemExit(
            f"[BLOCKED] expected exactly 2 owner-authorized inputs, "
            f"found {len(selected)}: {[p.name for p in selected]}"
        )
    return selected


def _verify_live_schema_includes_seed() -> dict[str, Any]:
    """Fetch the live fal schema page and verify that `seed` is listed as an
    input property of `CodeformerInput`. Fails closed if the schema is not
    reachable or `seed` is not present.

    The fal.ai schema page embeds the OpenAPI components JSON inside a
    Next.js payload that double-escapes quotes/backslashes. We recover the
    embedded JSON by slicing from the first `inputTypeMetadata` marker,
    then `unicode_escape`-decoding to a normal string.

    Returns a dict with at least:
        - schema_url: str
        - reached: bool
        - seed_in_inputs: bool
        - inputs_with_seed_count: int (number of seed-bearing input
          descriptors observed)
    """
    print(f"[schema] GET {SCHEMA_URL}", file=sys.stderr)
    try:
        with urllib.request.urlopen(SCHEMA_URL, timeout=30) as r:
            html = r.read().decode("utf-8", errors="replace")
    except Exception as e:
        raise SystemExit(
            f"[BLOCKED] could not reach live schema page {SCHEMA_URL}: {e}"
        )
    reached = len(html) > 1000

    marker_idx = html.find("inputTypeMetadata")
    if marker_idx < 0:
        raise SystemExit(
            "[BLOCKED] live schema page did not expose inputTypeMetadata"
        )
    raw_seg = html[marker_idx:marker_idx + 8000]
    # The marker and the JSON keys/values are double-escaped in the Next.js
    # payload (each \" and \\ becomes \\\" and \\\\). undo it.
    try:
        seg = raw_seg.encode().decode("unicode_escape")
    except UnicodeDecodeError as e:
        raise SystemExit(
            f"[BLOCKED] failed to unescape schema block: {e}"
        )

    seed_in_inputs = '"name":"seed"' in seg and '"label":"Seed"' in seg
    seed_refs = re.findall(r'"name"\s*:\s*"seed"', seg)
    if not seed_in_inputs:
        raise SystemExit(
            "[BLOCKED] live fal schema does not expose `seed` as an input "
            "property of CodeformerInput; cannot proceed with fixed-seed "
            "addendum."
        )
    print(f"[schema] OK reached={reached} seed_in_inputs={seed_in_inputs} "
          f"seed_refs={len(seed_refs)}", file=sys.stderr)
    return {
        "schema_url": SCHEMA_URL,
        "reached": reached,
        "seed_in_inputs": seed_in_inputs,
        "inputs_with_seed_count": len(seed_refs),
        "fetched_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }


def _image_to_data_uri(path: Path) -> str:
    data = path.read_bytes()
    b64 = base64.b64encode(data).decode()
    return f"data:image/png;base64,{b64}"


def _validate_arguments(arguments: dict[str, Any]) -> None:
    """Hard fail if any forbidden field is sent or any correct field is missing."""
    sent = set(arguments.keys())
    forbidden = sent & FORBIDDEN_FIELDS
    if forbidden:
        raise SystemExit(
            f"[BLOCKED] request contains forbidden fields: {sorted(forbidden)}"
        )
    missing = CORRECT_FIELDS - sent
    if missing:
        raise SystemExit(
            f"[BLOCKED] request missing correct fields: {sorted(missing)}"
        )


def _request_codeformer(image_data_uri: str, *,
                        fidelity: float) -> dict[str, Any]:
    """Issue one fixed-seed CodeFormer call with ONLY the correct field names.

    The hard `seed=SEED` is injected here; callers MUST NOT supply it.
    """
    import fal_client
    arguments = {
        "image_url": image_data_uri,
        "fidelity": fidelity,
        "upscale_factor": UPSCALE_FACTOR,
        "face_upscale": FACE_UPSCALE,
        "seed": SEED,
    }
    _validate_arguments(arguments)
    t0 = time.time()
    result = fal_client.subscribe(
        "fal-ai/codeformer",
        arguments=arguments,
        with_logs=False,
    )
    result = dict(result) if isinstance(result, dict) else {"data": result}
    result["__latency_seconds"] = round(time.time() - t0, 4)
    result["__arguments_sent"] = arguments
    return result


def _persist_output(result: dict, *, out_path: Path) -> dict:
    """Persist the first (and only) output image to disk. Return meta.

    Per live schema, response is {"image": {url, content_type, file_name,
    file_size, width, height}, "seed": N}.
    """
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img_obj = result.get("image")
    if not isinstance(img_obj, dict) or not img_obj.get("url"):
        if isinstance(result.get("images"), list) and result["images"]:
            img_obj = result["images"][0]
    if not img_obj or not img_obj.get("url"):
        raise SystemExit(
            f"[BLOCKED] CodeFormer response had no image.url: keys={list(result.keys())}"
        )
    url = img_obj["url"]
    with urllib.request.urlopen(url) as r:
        data = r.read()
    out_path.write_bytes(data)
    img = Image.open(io.BytesIO(data))
    return {
        "path": str(out_path),
        "size_bytes": len(data),
        "png_sha256": sha256_bytes(data),
        "pixel_sha256": pixel_hash(out_path),
        "width": img.size[0],
        "height": img.size[1],
        "url": url,
        "seed": result.get("seed"),
    }


def main() -> int:
    print_banner()
    load_fal_key()

    # Step 0: verify the live schema exposes `seed` BEFORE request 1.
    schema_evidence = _verify_live_schema_includes_seed()
    # Persist schema evidence so the validator can audit it after the run.
    schema_path = GRID.parent / "fixed-seed-schema-evidence.json"
    schema_path.parent.mkdir(parents=True, exist_ok=True)
    schema_path.write_text(json.dumps(schema_evidence, indent=2, sort_keys=True))

    selected = _select_inputs()
    counters_before = get_counters()
    print(f"[counters before] {counters_before}", file=sys.stderr)
    print(f"[inputs selected] {[p.name for p in selected]}", file=sys.stderr)
    print(f"[grid] fidelity={list(ALLOWED_FIDELITY)} "
          f"upscale_factor={UPSCALE_FACTOR} face_upscale={FACE_UPSCALE} "
          f"seed={SEED} total_calls={len(selected) * len(ALLOWED_FIDELITY)}",
          file=sys.stderr)

    GRID.mkdir(parents=True, exist_ok=True)

    results_fields = [
        "input_path",
        "input_sha256",
        "input_pixel_sha256",
        "source_ref_path",
        "source_ref_sha256",
        "params_fidelity",
        "params_upscale_factor",
        "params_face_upscale",
        "params_request_seed",
        "raw_request_sha256",
        "raw_response_sha256",
        "request_id",
        "request_model",
        "response_seed",
        "seed_match",
        "response_image_dimensions",
        "output_path",
        "output_png_sha256",
        "output_pixel_sha256",
        "output_size_bytes",
        "latency_seconds",
        "spend_projected_usd",
        "owner_override_not_licensed",
        "not_public_release_cleared",
        "ts_utc",
    ]

    any_seed_mismatch = False

    for in_path in selected:
        stem = in_path.stem  # e.g. src01__blur_strong
        source_id = stem.split("__", 1)[0]
        src_path = SOURCES / f"{source_id}.png"
        if not src_path.exists():
            print(f"[warn] missing source ref {src_path}, skipping",
                  file=sys.stderr)
            continue
        input_sha = sha256_file(in_path)
        input_pixel_sha = pixel_hash(in_path)
        source_sha = sha256_file(src_path)
        input_data_uri = _image_to_data_uri(in_path)

        for fidelity in ALLOWED_FIDELITY:
            # Pre-check caps (fail-closed gate)
            enforce_caps(about_to_add_cf=1,
                         about_to_add_spend=PROJECTED_COST_PER_CALL_USD)

            args = {
                "image_url": "<data_uri>",
                "fidelity": fidelity,
                "upscale_factor": UPSCALE_FACTOR,
                "face_upscale": FACE_UPSCALE,
                "seed": SEED,
            }
            raw_request_sha = sha256_bytes(
                json.dumps(args, sort_keys=True, separators=(",", ":")).encode()
            )

            try:
                result = _request_codeformer(input_data_uri, fidelity=fidelity)
            except Exception as e:
                print(f"[error] {in_path.name} fidelity={fidelity}: {e}",
                      file=sys.stderr)
                return 3

            latency = result.pop("__latency_seconds")
            arguments_sent = result.pop("__arguments_sent")
            raw_response_sha = sha256_bytes(
                json.dumps({k: v for k, v in result.items()
                            if k not in ("__latency_seconds", "__arguments_sent")},
                           sort_keys=True, separators=(",", ":")).encode()
            )

            suffix = f"{stem}__f{int(fidelity*10)}_up{UPSCALE_FACTOR}"
            out_path = GRID / f"{suffix}.png"
            meta = _persist_output(result, out_path=out_path)

            request_id = (result.get("requestId") or result.get("request_id")
                          or meta.get("seed") or "")

            # Verify response seed equals request seed exactly.
            seed_match = (meta["seed"] == SEED)
            if not seed_match:
                any_seed_mismatch = True
                print(f"[BLOCKED-SEED] {suffix} requested={SEED} "
                      f"got={meta['seed']}", file=sys.stderr)

            # Update counter AFTER successful persistence.
            increment(codeformer=1,
                      spend_projected_usd=PROJECTED_COST_PER_CALL_USD)

            res_row = {
                "input_path": str(in_path),
                "input_sha256": input_sha,
                "input_pixel_sha256": input_pixel_sha,
                "source_ref_path": str(src_path),
                "source_ref_sha256": source_sha,
                "params_fidelity": fidelity,
                "params_upscale_factor": UPSCALE_FACTOR,
                "params_face_upscale": FACE_UPSCALE,
                "params_request_seed": SEED,
                "raw_request_sha256": raw_request_sha,
                "raw_response_sha256": raw_response_sha,
                "request_id": str(request_id),
                "request_model": "fal-ai/codeformer",
                "response_seed": "" if meta["seed"] is None else meta["seed"],
                "seed_match": "true" if seed_match else "FALSE",
                "response_image_dimensions": f"{meta['width']}x{meta['height']}",
                "output_path": meta["path"],
                "output_png_sha256": meta["png_sha256"],
                "output_pixel_sha256": meta["pixel_sha256"],
                "output_size_bytes": meta["size_bytes"],
                "latency_seconds": latency,
                "spend_projected_usd": PROJECTED_COST_PER_CALL_USD,
                "owner_override_not_licensed": "true",
                "not_public_release_cleared": "true",
                "ts_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            append_csv(RESULTS_CSV, res_row, results_fields)

            print(
                f"[ok] {suffix} fidelity={fidelity} seed_request={SEED} "
                f"seed_response={meta['seed']} match={seed_match} "
                f"lat={latency}s out={meta['width']}x{meta['height']} "
                f"png={meta['png_sha256'][:12]} "
                f"pixel={meta['pixel_sha256'][:12]}",
                file=sys.stderr,
            )

    counters_after = get_counters()
    print(f"[counters after] {counters_after}", file=sys.stderr)

    if any_seed_mismatch:
        # Hard fail per acceptance gate.
        print("[BLOCKED] at least one response_seed != 20260820 — "
              "no winner", file=sys.stderr)
        return 4

    return 0


if __name__ == "__main__":
    sys.exit(main())