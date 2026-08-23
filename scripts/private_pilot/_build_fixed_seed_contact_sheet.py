"""BA0 contact-sheet builder for the fixed-seed fidelity check.

Acceptance gate: "Produce a compact readable contact sheet containing
source reference, degraded input and all three fixed-seed fidelity
outputs for each input; no blank panels."

Layout per input row (5 columns wide):
  [SOURCE_REF] [DEGRADED_INPUT] [f=0.3 up=2 seed=20260820] [f=0.5 up=2 seed=20260820] [f=0.8 up=2 seed=20260820]

Two inputs => two rows. Each thumbnail is centered on a black background
and labelled with the column header above and a row label below.

Output: assets/private-pilot/contact-sheets/fixed-seed-fidelity-contact-sheet.png
"""

from __future__ import annotations

import csv
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import _preload  # noqa: F401, E402
from _fixed_seed_common import (  # noqa: E402
    BLURRED,
    CONTACT_SHEET,
    GRID,
    RESULTS_CSV,
    SOURCES,
    SHEETS,
    print_banner,
)

THUMB = 288
PAD = 12
LABEL_H = 36
TITLE_H = 56
ROW_H = THUMB + LABEL_H + PAD

FIDELITY_VALUES = [0.3, 0.5, 0.8]
UPSCALE_FACTOR = 2


def _load_thumb(path: Path) -> Image.Image:
    img = Image.open(path).convert("RGB")
    img.thumbnail((THUMB, THUMB), Image.LANCZOS)
    canvas = Image.new("RGB", (THUMB, THUMB), (16, 16, 16))
    x = (THUMB - img.size[0]) // 2
    y = (THUMB - img.size[1]) // 2
    canvas.paste(img, (x, y))
    return canvas


def _font(size: int) -> ImageFont.ImageFont:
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

    if not RESULTS_CSV.exists():
        raise SystemExit(f"[BLOCKED] results CSV missing: {RESULTS_CSV}")
    with open(RESULTS_CSV) as f:
        rows = list(csv.DictReader(f))

    # Build per-input map: {input_name: {fidelity: output_path}}
    by_input: dict[str, dict[float, Path]] = {}
    for r in rows:
        in_name = Path(r["input_path"]).name
        f_val = float(r["params_fidelity"])
        by_input.setdefault(in_name, {})[f_val] = Path(r["output_path"])

    inputs = sorted(by_input.keys())
    if len(inputs) != 2:
        print(f"[warn] expected 2 inputs, found {len(inputs)}", file=sys.stderr)

    n_cols = 5  # source_ref + degraded_input + 3 fidelity outputs
    img_w = PAD + n_cols * (THUMB + PAD)
    img_h = TITLE_H + len(inputs) * ROW_H + PAD

    sheet = Image.new("RGB", (img_w, img_h), (24, 24, 24))
    draw = ImageDraw.Draw(sheet)
    title_font = _font(20)
    col_font = _font(14)
    row_font = _font(13)

    draw.text((PAD, 14),
              "BA0 Fixed-Seed CodeFormer Fidelity Check  —  seed=20260820  —  owner_override_not_licensed=true / NOT_PUBLIC_RELEASE_CLEARED",
              fill=(220, 220, 220), font=title_font)

    # Column headers
    headers = ["SOURCE_REF", "DEGRADED_INPUT"]
    for f in FIDELITY_VALUES:
        headers.append(f"f={f} up=2 seed=20260820")
    for col, h in enumerate(headers):
        x = PAD + col * (THUMB + PAD)
        _label(draw, x, TITLE_H, THUMB, h, col_font)

    for row_idx, in_name in enumerate(inputs):
        in_path = BLURRED / in_name
        source_id = in_path.stem.split("__", 1)[0]
        source_path = SOURCES / f"{source_id}.png"
        y_base = TITLE_H + LABEL_H + row_idx * ROW_H

        # Col 0: source reference
        if source_path.exists():
            thumb = _load_thumb(source_path)
            sheet.paste(thumb, (PAD, y_base))
            draw.text((PAD, y_base + THUMB + 4), source_path.name,
                      fill=(200, 200, 200), font=row_font)
        else:
            # No blank panels; mark the missing source explicitly.
            placeholder = Image.new("RGB", (THUMB, THUMB), (60, 0, 0))
            sheet.paste(placeholder, (PAD, y_base))
            draw.text((PAD, y_base + THUMB + 4), f"MISSING {source_path.name}",
                      fill=(255, 200, 200), font=row_font)

        # Col 1: degraded input
        thumb = _load_thumb(in_path)
        x_in = PAD + 1 * (THUMB + PAD)
        sheet.paste(thumb, (x_in, y_base))
        draw.text((x_in, y_base + THUMB + 4), in_name,
                  fill=(200, 200, 200), font=row_font)

        # Col 2..4: fixed-seed outputs at f=0.3, 0.5, 0.8
        for col_off, f in enumerate(FIDELITY_VALUES, start=2):
            out = by_input[in_name].get(f)
            x = PAD + col_off * (THUMB + PAD)
            if out and out.exists():
                thumb = _load_thumb(out)
                sheet.paste(thumb, (x, y_base))
                # Use the input stem + fidelity tag as a short label.
                row = next((rr for rr in rows if Path(rr["output_path"]) == out), None)
                tag = ""
                if row:
                    tag = f"seed={row.get('response_seed', '')}"
                draw.text((x, y_base + THUMB + 4), tag,
                          fill=(200, 200, 200), font=row_font)
            else:
                placeholder = Image.new("RGB", (THUMB, THUMB), (60, 0, 0))
                sheet.paste(placeholder, (x, y_base))
                draw.text((x, y_base + THUMB + 4),
                          f"MISSING f={f}",
                          fill=(255, 200, 200), font=row_font)

    sheet.save(CONTACT_SHEET, format="PNG", optimize=True)
    print(f"[ok] wrote {CONTACT_SHEET} ({sheet.size[0]}x{sheet.size[1]})",
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())