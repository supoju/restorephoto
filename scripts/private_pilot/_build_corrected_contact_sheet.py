"""BA0 contact-sheet builder for the corrected grid.

Acceptance gate: "Produce a clear contact sheet with both inputs and all six
variants for each input; no large blank regions."

Layout per input row (8 columns wide):
  [INPUT] [f=0.3 up=1] [f=0.3 up=2] [f=0.5 up=1] [f=0.5 up=2] [f=0.8 up=1] [f=0.8 up=2]

So per input we render 7 panels side-by-side at a fixed thumbnail size.
Two inputs => two rows. We center each thumbnail on a black background and
place labels above each column.

Output: assets/private-pilot/contact-sheets/corrected-grid-contact-sheet.png
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import _preload  # noqa: F401, E402
from _corrected_common import (  # noqa: E402
    BLURRED,
    GRID,
    RESULTS_CSV,
    SHEETS,
    print_banner,
)
import csv

THUMB = 320
PAD = 12
LABEL_H = 36
TITLE_H = 44
ROW_H = THUMB + LABEL_H + PAD

FIDELITY_VALUES = [0.3, 0.5, 0.8]
UPSCALE_FACTORS = [1, 2]


def _load_thumb(path: Path) -> Image.Image:
    img = Image.open(path).convert("RGB")
    img.thumbnail((THUMB, THUMB), Image.LANCZOS)
    canvas = Image.new("RGB", (THUMB, THUMB), (16, 16, 16))
    x = (THUMB - img.size[0]) // 2
    y = (THUMB - img.size[1]) // 2
    canvas.paste(img, (x, y))
    return canvas


def _font(size: int) -> ImageFont.ImageFont:
    # Try DejaVu Sans (common Linux font); fall back to default bitmap.
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def _label(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, text: str,
           font: ImageFont.ImageFont) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((x + (w - tw) // 2, y + (LABEL_H - th) // 2),
              text, fill=(220, 220, 220), font=font)


def main() -> int:
    print_banner()
    SHEETS.mkdir(parents=True, exist_ok=True)

    # Load results to get correct ordering
    if not RESULTS_CSV.exists():
        raise SystemExit(f"[BLOCKED] results CSV missing: {RESULTS_CSV}")
    with open(RESULTS_CSV) as f:
        rows = list(csv.DictReader(f))

    # group by input filename
    by_input: dict[str, dict[tuple[float, float], Path]] = {}
    for r in rows:
        in_name = Path(r["input_path"]).name
        key = (float(r["params_fidelity"]), float(r["params_upscale_factor"]))
        by_input.setdefault(in_name, {})[key] = Path(r["output_path"])

    inputs = sorted(by_input.keys())
    if len(inputs) != 2:
        print(f"[warn] expected 2 inputs, found {len(inputs)}", file=sys.stderr)

    n_cols = 7  # input + 6 variants
    img_w = PAD + n_cols * (THUMB + PAD)
    img_h = TITLE_H + len(inputs) * ROW_H + PAD

    sheet = Image.new("RGB", (img_w, img_h), (24, 24, 24))
    draw = ImageDraw.Draw(sheet)
    title_font = _font(22)
    col_font = _font(14)
    row_font = _font(14)

    draw.text((PAD, 12),
              "BA0 Corrected CodeFormer Grid (pixel-sensitivity OK) — owner_override_not_licensed=true / NOT_PUBLIC_RELEASE_CLEARED",
              fill=(220, 220, 220), font=title_font)

    # Column headers
    headers = ["INPUT"]
    for f in FIDELITY_VALUES:
        for up in UPSCALE_FACTORS:
            headers.append(f"f={f} up={up}")
    for col, h in enumerate(headers):
        x = PAD + col * (THUMB + PAD)
        _label(draw, x, TITLE_H, THUMB, h, col_font)

    for row_idx, in_name in enumerate(inputs):
        in_path = BLURRED / in_name
        y_base = TITLE_H + LABEL_H + row_idx * ROW_H
        # Input thumbnail
        thumb = _load_thumb(in_path)
        sheet.paste(thumb, (PAD, y_base))
        draw.text((PAD, y_base + THUMB + 4), in_name,
                  fill=(200, 200, 200), font=row_font)
        for col, (f, up) in enumerate([(ff, uu) for ff in FIDELITY_VALUES for uu in UPSCALE_FACTORS], start=1):
            out = by_input[in_name].get((f, up))
            if out and out.exists():
                thumb = _load_thumb(out)
                x = PAD + col * (THUMB + PAD)
                sheet.paste(thumb, (x, y_base))
                seed = ""
                # pull seed from filename? we have it in the CSV
                # we already used CSV; pull from the row that produced this output
                r = next((rr for rr in rows if Path(rr["output_path"]) == out), None)
                if r:
                    seed = r.get("response_seed", "") or ""
                label = f"seed={seed[:6]}" if seed else ""
                draw.text((x, y_base + THUMB + 4), label,
                          fill=(200, 200, 200), font=row_font)

    out_path = SHEETS / "corrected-grid-contact-sheet.png"
    sheet.save(out_path, format="PNG", optimize=True)
    print(f"[ok] wrote {out_path} ({sheet.size[0]}x{sheet.size[1]})", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())