#!/usr/bin/env python3
"""
Generate the project-owned favicon.ico for RestorePhoto (Stage 12C-R2 P1-4).

Deterministic, dependency-light, and generated from the Stage 12A-R1 archival
tokens so the browser tab matches the site chrome:

  background  #131313  (--archival-surface)
  plate       #0A0A0A  (--archival-header-mobile-bg)
  glyph       #FF6B4A  (--archival-accent-coral, the single accent)

The mark is a framed portrait — head + shoulders inside a photo frame — which
is what the product actually restores. A diagonal-slash-in-a-square was
rejected because at favicon scale it reads as a "broken image / no entry"
placeholder glyph rather than a deliberate brand mark.

No third-party asset, no font dependency, no network fetch. Sizes 16/32/48
are packed into a single multi-image ICO.

Run:  python3 apps/web/scripts/generate-favicon.py
"""

from __future__ import annotations

import pathlib
import struct
import zlib

OUT = pathlib.Path(__file__).resolve().parents[1] / "public" / "favicon.ico"
SIZES = (16, 32, 48)

RGBA = tuple[int, int, int, int]

BG: RGBA = (0x13, 0x13, 0x13, 0xFF)     # #131313 archival surface
CORAL: RGBA = (0xFF, 0x6B, 0x4A, 0xFF)  # #FF6B4A single accent
INK: RGBA = (0x0A, 0x0A, 0x0A, 0xFF)    # #0A0A0A recessed plate


def _filled_disc(px: list[list[RGBA]], cx: float, cy: float, r: float, color: RGBA) -> None:
    size = len(px)
    r2 = r * r
    for y in range(size):
        for x in range(size):
            if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r2:
                px[y][x] = color


def render(size: int) -> list[list[RGBA]]:
    """Draw the mark at `size` px. Pure integer math, no AA, fully deterministic."""
    px: list[list[RGBA]] = [[BG for _ in range(size)] for _ in range(size)]

    # Photo frame: inset + border thickness scale with the icon so the 16px
    # variant keeps a visible plate inside a visible border.
    inset = max(1, round(size * 0.10))
    thick = max(1, round(size * 0.09))
    lo, hi = inset, size - inset - 1

    # Recessed plate inside the frame.
    for y in range(lo + thick, hi - thick + 1):
        for x in range(lo + thick, hi - thick + 1):
            px[y][x] = INK

    # Coral frame border.
    for i in range(lo, hi + 1):
        for t in range(thick):
            for (y, x) in ((lo + t, i), (hi - t, i), (i, lo + t), (i, hi - t)):
                if 0 <= y < size and 0 <= x < size:
                    px[y][x] = CORAL

    # Portrait inside the plate: head disc + shoulder dome, clipped to the
    # plate so the glyph never bleeds over the frame.
    plate_lo = lo + thick
    plate_hi = hi - thick
    span = plate_hi - plate_lo + 1
    cx = (plate_lo + plate_hi + 1) / 2.0
    head_r = max(1.0, span * 0.20)
    head_cy = plate_lo + span * 0.33
    shoulder_r = max(1.5, span * 0.40)
    shoulder_cy = plate_lo + span * 1.02

    plate: list[list[RGBA]] = [[INK for _ in range(size)] for _ in range(size)]
    _filled_disc(plate, cx, head_cy, head_r, CORAL)
    _filled_disc(plate, cx, shoulder_cy, shoulder_r, CORAL)
    for y in range(plate_lo, plate_hi + 1):
        for x in range(plate_lo, plate_hi + 1):
            if plate[y][x] == CORAL:
                px[y][x] = CORAL
    return px


def png_bytes(px: list[list[RGBA]]) -> bytes:
    """Encode RGBA rows as a PNG (ICO accepts embedded PNG for >= Vista)."""
    size = len(px)
    raw = b"".join(
        b"\x00" + b"".join(bytes(px[y][x]) for x in range(size)) for y in range(size)
    )

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # 8-bit RGBA
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def build_ico(images: list[tuple[int, bytes]]) -> bytes:
    count = len(images)
    header = struct.pack("<HHH", 0, 1, count)  # reserved, type=1 (icon), count
    offset = 6 + 16 * count
    entries = b""
    payload = b""
    for size, data in images:
        entries += struct.pack(
            "<BBBBHHII",
            0 if size >= 256 else size,  # width  (0 == 256)
            0 if size >= 256 else size,  # height
            0,                            # palette colors
            0,                            # reserved
            1,                            # color planes
            32,                           # bits per pixel
            len(data),
            offset,
        )
        payload += data
        offset += len(data)
    return header + entries + payload


def main() -> None:
    images = [(s, png_bytes(render(s))) for s in SIZES]
    ico = build_ico(images)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(ico)
    print(f"wrote {OUT} ({len(ico)} bytes, sizes={list(SIZES)})")


if __name__ == "__main__":
    main()
