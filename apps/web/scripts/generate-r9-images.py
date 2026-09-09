"""Symmetric display derivatives of the recorded input/output, not a new model run.
Run from any cwd with: uv run --with pillow python apps/web/scripts/generate-r9-images.py
"""
from pathlib import Path
from hashlib import sha256
import json
from typing import Any
from PIL import Image, __version__

root = Path(__file__).resolve().parents[3]
folder = root / 'apps/web/public/assets/hero-restore-v2'
transforms: dict[str, Any] = dict(widths=[480, 960], resample='LANCZOS', format='WEBP', quality=90, method=6, enhancement=False)
spec = [('before', 'before-chatgpt-blurry.png', '7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f'),
        ('after', 'after-fal-codeformer.png', 'cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c')]
ledger: dict[str, Any] = dict(source_ledger='docs/design/hero-restore-v2-provenance.json', model_request_id=None,
              note='Display encoding only. Historical request ID unavailable. No added blur, sharpening, crop, or one-sided enhancement.',
              encoder='Pillow ' + __version__, transforms=transforms, sources=[], derivatives=[])
for role, name, expected in spec:
    source = folder / name
    raw = source.read_bytes()
    digest = sha256(raw).hexdigest()
    assert digest == expected, f'Unapproved source: {name}'
    ledger['sources'].append(dict(role=role, path=str(source.relative_to(root)), sha256=digest, bytes=len(raw)))
    with Image.open(source) as image:
        for width in transforms['widths']:
            height = image.height * width // image.width
            dest = folder / f'r9-{role}-{width}.webp'
            image.convert('RGB').resize((width, height), Image.Resampling.LANCZOS).save(dest, 'WEBP', quality=90, method=6)
            data = dest.read_bytes()
            ledger['derivatives'].append(dict(role=role, source_sha256=digest, path=str(dest.relative_to(root)), sha256=sha256(data).hexdigest(), bytes=len(data), width=width, height=height))
(root/'docs/design/r9-image-derivatives.json').write_text(json.dumps(ledger, indent=2)+'\n')
print(json.dumps(ledger, indent=2))
