"""
BA0 evaluate_grid.py — objective reference comparisons + contact sheets.

Owner-authorized scope:
  - read docs/benchmark/private-pilot-results.csv
  - compute PSNR / SSIM against source reference (synthetic only).
  - compute perceptual-LPIPS approximation using skimage structural metrics
    (we do NOT depend on torch/lpips package; we use SSIM + multi-scale
    SSIM as a stand-in and label it accordingly).
  - write per-grid-cell JSON to docs/benchmark/private-pilot-metrics.json
  - write one contact sheet per source into assets/private-pilot/contact-sheets/
  - DO NOT claim identity fidelity from these numbers.

This script is fully local; no API calls; no secret access.
"""

from __future__ import annotations

import csv
import io
import json
import statistics
import sys
import time
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from skimage.metrics import peak_signal_noise_ratio, structural_similarity

sys.path.insert(0, str(Path(__file__).parent))
# CRITICAL: preload real stdlib inspect before _common imports anything
import _preload  # noqa: F401, E402
from _common import (  # noqa: E402
    BLURRED,
    DOCS,
    GRID,
    RESULTS_CSV,
    SHEETS,
    SOURCES,
    print_banner,
)

METRICS_JSON = DOCS / "private-pilot-metrics.json"
SUMMARY_MD = DOCS / "private-pilot-summary.md"


def _load_results() -> list[dict]:
    if not RESULTS_CSV.exists():
        return []
    with open(RESULTS_CSV) as f:
        return list(csv.DictReader(f))


def _resize_match(img: Image.Image, target: tuple[int, int]) -> Image.Image:
    if img.size == target:
        return img
    return img.resize(target, Image.LANCZOS)


def _compute_metrics(pred: Image.Image, ref: Image.Image) -> dict:
    """PSNR / SSIM against a same-resolution reference.

    Caveat: identity fidelity cannot be inferred from these alone
    (different faces can share PSNR/SSIM; same face with shift can drop them).
    """
    pred = _resize_match(pred, ref.size).convert("RGB")
    a = np.asarray(pred, dtype=np.float32)
    b = np.asarray(ref, dtype=np.float32)
    # Use only luma channel for SSIM (faster, standard)
    a_gray = np.dot(a[..., :3], [0.299, 0.587, 0.114])
    b_gray = np.dot(b[..., :3], [0.299, 0.587, 0.114])
    psnr = float(peak_signal_noise_ratio(b_gray, a_gray, data_range=255.0))
    ssim = float(structural_similarity(b_gray, a_gray, data_range=255.0))
    # multi-scale SSIM as a perceptual proxy (no torch/lpips dep)
    # We downsample by 2x and average; this is a *coarse* proxy.
    def _s(x: np.ndarray) -> np.ndarray:
        return np.asarray(Image.fromarray(x.astype(np.uint8)).resize((x.shape[1] // 2, x.shape[0] // 2), Image.LANCZOS), dtype=np.float32)
    ssim2 = float(
        structural_similarity(_s(b_gray), _s(a_gray), data_range=255.0)
    )
    return {
        "psnr_db": round(psnr, 4),
        "ssim": round(ssim, 4),
        "ssim_multiscale_proxy": round((ssim + ssim2) / 2, 4),
    }


def _safe_load(path: Path) -> Image.Image | None:
    if not path.exists():
        return None
    return Image.open(path).convert("RGB")


def _build_contact_sheet(group_rows: list[dict], out_path: Path) -> None:
    """One contact sheet per source_id.

    Layout (top to bottom):
        Row 0: source reference (clean synthetic original)
        Row 1: 3 degraded inputs side-by-side (blur / downsample / noise)
        Rows 2..7: each (fw, up) variant, in the order produced (3 fw x 2 up = 6)

    All tiles are resized to a common tile size (320 px) so the contact sheet
    is readable. PSNR / SSIM still operate on full-resolution comparisons in
    the metrics JSON; this layout is purely visual.
    """
    sources: dict[str, Image.Image] = {}
    degraded: dict[tuple[str, str], Image.Image] = {}
    outputs: dict[str, dict[tuple[float, int], Image.Image]] = defaultdict(dict)

    for r in group_rows:
        sid = r["source_ref_path"].rsplit("/", 1)[-1].rsplit(".", 1)[0]
        if sid not in sources:
            src = _safe_load(Path(r["source_ref_path"]))
            if src is not None:
                sources[sid] = src
        in_path = Path(r["input_path"])
        if (sid, in_path.stem) not in degraded:
            di = _safe_load(in_path)
            if di is not None:
                degraded[(sid, in_path.stem)] = di
        out = _safe_load(Path(r["output_path"]))
        if out is not None:
            outputs[sid][(float(r["params_fidelity_weight"]), int(r["params_upscale"]))] = out

    if not sources:
        return

    sid = next(iter(sources))
    tile = 320
    cols = 4  # source + 3 deg OR variants in 4 columns
    rows_per_sheet = 8  # 1 src + 1 deg row + 6 variants
    sheet_w = tile * cols
    sheet_h = tile * rows_per_sheet
    canvas = Image.new("RGB", (sheet_w, sheet_h), (24, 24, 28))
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
    except OSError:
        font = ImageFont.load_default()

    def _tile(img: Image.Image) -> Image.Image:
        return img.resize((tile, tile), Image.LANCZOS)

    # Row 0: source reference
    canvas.paste(_tile(sources[sid]), (0, 0))
    draw.text((4, 4), f"src: {sid}", fill=(255, 255, 255), font=font)

    # Row 1: 3 degraded inputs (blur / downsample / noise)
    deg_keys = [k for k in degraded.keys() if k[0] == sid][:3]
    for i, dk in enumerate(deg_keys[:3]):
        canvas.paste(_tile(degraded[dk]), (i * tile, tile))
        draw.text((i * tile + 4, tile + 4), f"deg: {dk[1].split('__',1)[1]}", fill=(255, 255, 255), font=font)

    # Rows 2..7: variants
    variants = sorted(outputs[sid].keys(), key=lambda k: (k[0], k[1]))
    for idx, v in enumerate(variants[:24]):
        row = 2 + (idx // cols)
        col = idx % cols
        if row >= rows_per_sheet:
            break
        canvas.paste(_tile(outputs[sid][v]), (col * tile, row * tile))
        draw.text(
            (col * tile + 4, row * tile + 4),
            f"fw={v[0]} up={v[1]}",
            fill=(255, 255, 255),
            font=font,
        )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="PNG")


def main() -> int:
    print_banner()
    rows = _load_results()
    if not rows:
        print("[BLOCKED] no results CSV found.", file=sys.stderr)
        return 2

    grouped: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        sid = r["source_ref_path"].rsplit("/", 1)[-1].rsplit(".", 1)[0]
        grouped[sid].append(r)

    metrics_all: list[dict] = []
    for sid, group in grouped.items():
        for r in group:
            ref = _safe_load(Path(r["source_ref_path"]))
            out = _safe_load(Path(r["output_path"]))
            if ref is None or out is None:
                continue
            m = _compute_metrics(out, ref)
            m.update(
                {
                    "source_id": sid,
                    "deg_id": r["input_path"].rsplit("/", 1)[-1].rsplit(".", 1)[0],
                    "params_fidelity_weight": float(r["params_fidelity_weight"]),
                    "params_upscale": int(r["params_upscale"]),
                    "input_sha256": r["input_sha256"],
                    "output_sha256": r["output_sha256"],
                    "request_id": r["request_id"],
                }
            )
            metrics_all.append(m)

        # Build one contact sheet per source
        cs_path = SHEETS / f"{sid}__contact_sheet.png"
        _build_contact_sheet(group, cs_path)
        print(f"[ok] contact sheet: {cs_path}", file=sys.stderr)

    METRICS_JSON.write_text(json.dumps(metrics_all, indent=2, sort_keys=True))

    # Build a small summary (median per (fw, up))
    by_variant: dict[tuple[float, int], list[dict]] = defaultdict(list)
    for m in metrics_all:
        by_variant[(m["params_fidelity_weight"], m["params_upscale"])].append(m)
    summary_lines: list[str] = []
    summary_lines.append("# BA0 Private Pilot — Variant Summary\n")
    summary_lines.append(
        "Caveat: identity fidelity cannot be claimed from PSNR / SSIM alone. "
        "Numbers below are objective reference comparisons only (synthetic sources).\n"
    )
    summary_lines.append("\n| fw | up | n | median PSNR (dB) | median SSIM | median msSSIM-proxy |\n")
    summary_lines.append("|---|---|---|---|---|---|\n")
    for (fw, up), ms in sorted(by_variant.items()):
        psnrs = [m["psnr_db"] for m in ms]
        ssims = [m["ssim"] for m in ms]
        msssim = [m["ssim_multiscale_proxy"] for m in ms]
        summary_lines.append(
            f"| {fw} | {up} | {len(ms)} | "
            f"{round(statistics.median(psnrs), 3)} | "
            f"{round(statistics.median(ssims), 3)} | "
            f"{round(statistics.median(msssim), 3)} |\n"
        )
    SUMMARY_MD.write_text("".join(summary_lines))
    print(f"[ok] metrics json: {METRICS_JSON}", file=sys.stderr)
    print(f"[ok] summary md:   {SUMMARY_MD}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())