"""Two owner-authorized synthetic CodeFormer examples; resume by persisted request ID."""
import base64
import hashlib
import json
import os
import time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/design/growth-demo-20260923'
BASE = 'https://queue.fal.run/fal-ai/codeformer'

def key():
    for line in Path('/root/.hermes/.env').read_text().splitlines():
        if line.startswith('FAL_KEY='):
            value = line.split('=', 1)[1].strip().strip('"\'')
            if value:
                return value
    raise RuntimeError('FAL_KEY not configured')

def get_json(url, api_key, payload=None):
    headers = {'Authorization': 'Key ' + api_key}
    if payload is not None:
        headers['Content-Type'] = 'application/json'
    req = Request(url, data=json.dumps(payload).encode() if payload is not None else None,
                  headers=headers, method='POST' if payload is not None else 'GET')
    try:
        with urlopen(req, timeout=40) as response:
            return json.load(response)
    except HTTPError as exc:
        raise RuntimeError(f'FAL HTTP {exc.code} on {"submit" if payload is not None else "read"}') from None

def run_one(kind, api_key):
    directory = OUT / kind
    before = directory / 'input.jpg'
    receipt_path = directory / 'receipt.json'
    if receipt_path.exists():
        receipt = json.loads(receipt_path.read_text())
    else:
        input_url = 'data:image/jpeg;base64,' + base64.b64encode(before.read_bytes()).decode('ascii')
        parameters = {'image_url': input_url, 'fidelity': 0.5, 'upscale_factor': 2,
                      'face_upscale': False, 'seed': 0}
        response = get_json(BASE, api_key, parameters)
        request_id = response.get('request_id')
        if not request_id:
            raise RuntimeError(f'{kind}: submission returned no request id')
        receipt = {'request_id': request_id, 'model': 'fal-ai/codeformer',
                   'parameters': {key: value for key, value in parameters.items() if key != 'image_url'},
                   'input_sha256': hashlib.sha256(before.read_bytes()).hexdigest(),
                   'status': 'SUBMITTED'}
        receipt_path.write_text(json.dumps(receipt, indent=2) + '\n')
        print(kind, 'submitted; request ID persisted', flush=True)
    request_id = receipt['request_id']
    deadline = time.monotonic() + 240
    while time.monotonic() < deadline:
        status = get_json(f'{BASE}/requests/{request_id}/status', api_key).get('status')
        if status == 'COMPLETED':
            break
        if status in ('FAILED', 'CANCELLED'):
            raise RuntimeError(f'{kind}: provider reported {status}')
        time.sleep(5)
    else:
        raise RuntimeError(f'{kind}: polling timed out; resume persisted request ID, do not resubmit')
    result = get_json(f'{BASE}/requests/{request_id}', api_key)
    image_url = (result.get('image') or {}).get('url') or (result.get('images') or [{}])[0].get('url')
    if not image_url or not image_url.startswith('https://'):
        raise RuntimeError(f'{kind}: no HTTPS image result')
    with urlopen(Request(image_url, headers={'User-Agent': 'RestorePhoto-QA/1.0'}), timeout=60) as response:
        image = response.read()
    from PIL import Image
    from io import BytesIO
    decoded = Image.open(BytesIO(image)); decoded.verify()
    (directory / 'fal-output.png').write_bytes(image)
    receipt.update(status='COMPLETED', output_sha256=hashlib.sha256(image).hexdigest())
    receipt_path.write_text(json.dumps(receipt, indent=2) + '\n')
    print(kind, 'completed; image bytes', len(image), flush=True)

if __name__ == '__main__':
    api_key = key()
    for kind in ('family', 'wedding'):
        run_one(kind, api_key)
