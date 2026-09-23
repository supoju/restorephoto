"""Deterministic public derivatives of two real synthetic-before/CodeFormer-after pairs."""
from pathlib import Path
from PIL import Image
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / 'docs/design/growth-demo-20260923'
PUBLIC = ROOT / 'apps/web/public/assets/examples'
records = []
for kind in ('family', 'wedding'):
    source = PRIVATE / kind
    target = PUBLIC / f'{kind}-20260923'
    target.mkdir(parents=True, exist_ok=True)
    receipt = json.loads((source / 'receipt.json').read_text())
    assert receipt['status'] == 'COMPLETED'
    assert hashlib.sha256((source / 'input.jpg').read_bytes()).hexdigest() == receipt['input_sha256']
    assert hashlib.sha256((source / 'fal-output.png').read_bytes()).hexdigest() == receipt['output_sha256']
    for side, filename in (('before', 'input.jpg'), ('after', 'fal-output.png')):
        image = Image.open(source / filename).convert('RGB')
        for width, height in ((960, 540), (480, 270)):
            path = target / f'{side}-{width}.webp'
            image.resize((width, height), Image.Resampling.LANCZOS).save(path, 'WEBP', quality=85, method=6)
            with Image.open(path) as verified:
                assert verified.size == (width, height) and verified.format == 'WEBP'
            records.append({'path': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                            'dimensions': [width, height], 'bytes': path.stat().st_size})
    assert (target / 'before-960.webp').read_bytes() != (target / 'after-960.webp').read_bytes()
(PRIVATE / 'published-assets.json').write_text(json.dumps(records, indent=2) + '\n')
print('verified derivatives:', len(records))
