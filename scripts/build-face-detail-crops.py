"""Reproduce static face details from the approved public Before/After pairs.
No inference, enhancement, resizing, or network access. Lossless pixel crops only.
"""
from pathlib import Path
import hashlib
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'apps/web/public'
OUTPUT = PUBLIC / 'assets/examples/face-details'
PAIRS = {
    'portrait': ('assets/hero-restore-v2/r9-', (330, 60, 630, 360), 300),
    'family': ('assets/examples/family-20260923/', (300, 35, 520, 255), 220),
    'wedding': ('assets/examples/wedding-20260923/', (220, 70, 460, 310), 240),
}

def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    records = []
    for kind, (base, box, size) in PAIRS.items():
        pair_dimensions = []
        for side in ('before', 'after'):
            source = PUBLIC / f'{base}{side}-960.webp'
            with Image.open(source) as original:
                original = original.convert('RGB')
                pair_dimensions.append(original.size)
                crop = original.crop(box)
            target = OUTPUT / f'{kind}-{side}.webp'
            crop.save(target, 'WEBP', lossless=True, method=6)
            with Image.open(target) as saved:
                assert saved.size == (size, size)
                assert saved.convert('RGB').tobytes() == crop.tobytes()
            records.append({
                'example': kind, 'side': side,
                'source': str(source.relative_to(ROOT)),
                'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                'crop_box': list(box), 'dimensions': [size, size],
                'output': str(target.relative_to(ROOT)),
                'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                'bytes': target.stat().st_size,
            })
        assert pair_dimensions[0] == pair_dimensions[1]
    manifest = ROOT / 'docs/design/face-detail-crops.json'
    manifest.write_text(json.dumps({'method': 'Identical-coordinate lossless crops of the existing public pairs; no sharpening, resize, or model call.', 'records': records}, indent=2) + '\n')
    print(f'Verified {len(records)} pixel-identical face crops; {sum(x["bytes"] for x in records)} bytes total')

if __name__ == '__main__':
    main()
