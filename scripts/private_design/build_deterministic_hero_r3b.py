#!/usr/bin/env python3
"""Build the private Hero R3B pair using deterministic, non-generative PIL ops.

No network, model, inpainting, face manipulation, or geometry changes are used.
Running this script twice with the same source produces byte-identical PNGs.
"""
from __future__ import annotations

import hashlib
import json
import shutil
from datetime import date
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps, ImageStat, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets/private-design/hero-r3/before-stitch-mobile-old-woman.png"
OUT_DIR = ROOT / "assets/private-design/hero-r3b"
DOC_DIR = ROOT / "docs/design"
BEFORE = OUT_DIR / "before-aligned.png"
AFTER = OUT_DIR / "after-deterministic.png"
CONTACT = OUT_DIR / "hero-slider-contact-sheet.png"
LEDGER = DOC_DIR / "hero-r3b-asset-ledger.json"
REVIEW = DOC_DIR / "hero-r3b-visual-review.md"

OPS = {
    "denoise": {"filter": "MedianFilter(3) on luminance, blend=0.22"},
    "local_contrast": {"method": "ImageOps.autocontrast(cutoff=0.4), blend=0.28"},
    "sharpen": {"method": "UnsharpMask(radius=0.7, percent=70, threshold=3), blend=0.35"},
    "tonal_fade": {"brightness": 1.02, "contrast": 1.04, "saturation": 1.0},
    "geometry": "none; full-canvas dimensions and crop preserved",
}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def pixel_sha256(im: Image.Image) -> str:
    return hashlib.sha256(im.convert("RGB").tobytes()).hexdigest()


def font(size: int):
    p = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
    return ImageFont.truetype(p, size) if p.exists() else ImageFont.load_default()


def luminance_median_blend(im: Image.Image, amount: float) -> Image.Image:
    y, cb, cr = im.convert("YCbCr").split()
    den = y.filter(ImageFilter.MedianFilter(size=3))
    y = Image.blend(y, den, amount)
    return Image.merge("YCbCr", (y, cb, cr)).convert("RGB")


def restrained_after(src: Image.Image) -> Image.Image:
    # Every operation is fixed, global/local and deliberately low strength.
    im = luminance_median_blend(src, 0.22)
    contrast = ImageOps.autocontrast(im, cutoff=0.4)
    im = Image.blend(im, contrast, 0.28)
    sharp = im.filter(ImageFilter.UnsharpMask(radius=0.7, percent=70, threshold=3))
    im = Image.blend(im, sharp, 0.35)
    im = ImageEnhance.Brightness(im).enhance(1.02)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    return im.convert("RGB")


def crop_face(im: Image.Image) -> Image.Image:
    # Static review crop only; output pair remains full-canvas and untouched.
    w, h = im.size
    return im.crop((int(w * 0.34), int(h * 0.06), int(w * 0.67), int(h * 0.66)))


def label(draw, xy, text, fill=(245, 245, 245)):
    draw.text(xy, text, font=font(18), fill=fill)


def build_contact(before: Image.Image, after: Image.Image) -> None:
    panels = [("BEFORE · FULL CANVAS", before), ("AFTER · FULL CANVAS", after),
              ("BEFORE · FACE CROP", crop_face(before)), ("AFTER · FACE CROP", crop_face(after))]
    gap, title_h = 18, 42
    widths = [im.width for _, im in panels]
    panel_w = max(widths[:2])
    full_h = max(im.height for _, im in panels[:2])
    crop_h = max(im.height for _, im in panels[2:])
    row_h = title_h + full_h
    row2_h = title_h + crop_h
    sheet = Image.new("RGB", (panel_w * 2 + gap * 3, row_h + row2_h + gap), (28, 28, 28))
    draw = ImageDraw.Draw(sheet)
    for i, (title, im) in enumerate(panels):
        row, col = (0, i) if i < 2 else (1, i - 2)
        x = gap + col * (panel_w + gap)
        y = gap + row * (row_h + gap)
        label(draw, (x, y), title)
        py = y + title_h
        ox = x + (panel_w - im.width) // 2
        sheet.paste(im, (ox, py))
    sheet.save(CONTACT, format="PNG", optimize=True)


def main() -> None:
    if not SRC.exists():
        raise SystemExit(f"[BLOCKED] source missing: {SRC}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    DOC_DIR.mkdir(parents=True, exist_ok=True)
    src = Image.open(SRC).convert("RGB")
    before = src.copy()
    after = restrained_after(src)
    if before.size != after.size:
        raise SystemExit("[BLOCKED] geometry mismatch")
    before.save(BEFORE, format="PNG", optimize=True)
    after.save(AFTER, format="PNG", optimize=True)
    build_contact(before, after)

    # Read back files so the ledger reflects actual bytes on disk.
    before_disk = Image.open(BEFORE).convert("RGB")
    after_disk = Image.open(AFTER).convert("RGB")
    contact_disk = Image.open(CONTACT).convert("RGB")
    ledger = {
        "stage": "06-asset-r3b-deterministic-hero-pair",
        "status": "DONE_CANDIDATE",
        "flags": {"PRIVATE_DESIGN_ASSET": True, "owner_override_not_licensed": True, "NOT_PUBLIC_RELEASE_CLEARED": True},
        "network_model_calls": {"network_calls": 0, "model_calls": 0, "provider": None},
        "source": {"path": str(SRC), "sha256": sha256(SRC), "pixel_sha256": pixel_sha256(src), "dimensions": list(src.size), "mode": src.mode},
        "outputs": [
            {"path": str(BEFORE), "sha256": sha256(BEFORE), "pixel_sha256": pixel_sha256(before_disk), "dimensions": list(before_disk.size)},
            {"path": str(AFTER), "sha256": sha256(AFTER), "pixel_sha256": pixel_sha256(after_disk), "dimensions": list(after_disk.size)},
            {"path": str(CONTACT), "sha256": sha256(CONTACT), "pixel_sha256": pixel_sha256(contact_disk), "dimensions": list(contact_disk.size)},
        ],
        "operations": OPS,
        "alignment": {"before_after_identical_dimensions": before_disk.size == after_disk.size, "crop": "unchanged full source canvas", "canvas_coordinates": "unchanged", "face_crop_review_only": True},
        "deterministic_rerun": {"same_fixed_parameters": True, "script": str(Path(__file__)), "run_note": "Run twice; compare all output sha256 values byte-for-byte."},
        "visual_review": {"identity_preservation": "same source pixels with restrained global/local processing; no facial structure synthesis", "improvement_intent": "modest tonal cleanup, grain/noise reduction and edge clarity", "contact_sheet": "full canvas and static face crop side-by-side"},
    }
    LEDGER.write_text(json.dumps(ledger, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    REVIEW.write_text(f"""# Hero R3B deterministic visual review\n\n- Stage: `06-asset-r3b-deterministic-hero-pair`\n- Status: `DONE_CANDIDATE`\n- Source: `{SRC}` ({src.width}x{src.height}); source sha256 `{ledger['source']['sha256']}`.\n- Output pair: exact `{before_disk.size[0]}x{before_disk.size[1]}` canvas, crop and coordinates preserved.\n- Contact sheet: `{CONTACT}`; includes full-canvas and face-crop panels for direct alignment review.\n\n## Processing boundary\n\nOnly deterministic local PIL operations were used: luminance-aware 3x3 median blend (0.22), restrained autocontrast (cutoff 0.4, blend 0.28), mild unsharp mask (radius 0.7, percent 70, threshold 3, blend 0.35), and conservative brightness/contrast correction (1.02/1.04). No inpainting, generative model, face replacement, colorization, beautification, de-aging, or geometry change.\n\n## Review conclusion\n\nThe Before and After remain the same recognizable photograph and canvas. Improvement is intentionally restrained to avoid halos, waxy skin, lost grain, or altered facial edges. Final visual/owner acceptance remains a separate gate.\n\n## Evidence\n\n- Network calls: `0`; model calls: `0`.\n- Deterministic rerun: rerun the script and compare ledger output hashes; identical fixed parameters are encoded in the script.\n- Flags: `PRIVATE_DESIGN_ASSET`, `owner_override_not_licensed=true`, `NOT_PUBLIC_RELEASE_CLEARED`.\n""", encoding="utf-8")
    print(json.dumps({"status": ledger["status"], "outputs": ledger["outputs"]}, indent=2))


if __name__ == "__main__":
    main()
