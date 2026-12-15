"""Private, offline comparison. No HTTP listener, downloads or production clients."""
import argparse
import base64
import json
import os
import platform
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import PIL

HERE = Path(__file__).resolve().parent
LITE = HERE.parent / 'lite'
sys.path.insert(0, str(LITE))
from prepare import CACHE, ORT, WEIGHT, check_digest, inputs, require, save, sha, verified_model
from run import ORIGIN, resources, sync_playwright, validate_png
from report import generate

LIGHT = 'light-nomos-purephoto'
KINDS = ('desktop', 'emulated', 'phone')
HTML = b'<!doctype html><meta charset=utf-8><title>Private</title>'
SCRIPTS = b'<script src="/experiment.js"></script><script src="/adapter.js"></script>'


def gate(*args):
    result = subprocess.run(['node', str(HERE / 'gate.mjs'), *args], capture_output=True, timeout=120)
    if result.returncode:
        raise ValueError(result.stderr.decode(errors='replace')[:1800])
    return result.stdout


def check_io(io):
    expected = {'layout': 'NCHW', 'dtype': 'float32', 'colorOrder': 'RGB',
                'normalization': [0, 1], 'scale': 4, 'tile': [256, 256],
                'context': 16, 'padding': 'replicate', 'stitch': 'overlap-crop'}
    require(all(io.get(k) == v for k, v in expected.items()), 'unsupported reviewed tensor or tiling contract')
    for key, value in {'stride': 224, 'overlap': 32, 'cropOutput': 64}.items():
        require(io.get(key, value) == value, 'incompatible ' + key)


def methods(directory, record):
    # Ordinary interpolation has no model or ORT dependency.
    available = {}
    try:
        entries = json.loads(gate('list'))
        record['decisions'] = entries
    except Exception as exc:
        record['errors'].append('registry unavailable; all weights blocked: ' + str(exc))
        entries = []
    for entry in sorted(entries, key=lambda e: e['id'] != LIGHT):
        if not entry['enabled']:
            continue
        key = entry['id']
        try:
            require(entry['tier'] in ('light', 'hd'), 'not a whole-photo comparison tier')
            require(entry['runtime'] == ORT, 'reviewed runtime version differs from local runtime')
            check_io(entry['io'])
            if key == LIGHT:
                require(entry['file'] == WEIGHT, 'wrong light artifact')
                original, review = verified_model()
                require(review['cardDeclaredSha256'] == entry['sha256'], 'model card differs from reviewed pin')
                require(review['revision'] == entry['version'], 'light revision differs from registry')
                record['lightReview'] = review
                card = (CACHE / 'card.md').read_bytes()
                check_digest(card, review['cardSha256'])
                (directory / 'model-card.md').write_bytes(card)
                del original
            weight = gate('verify', key)
            check_digest(weight, entry['sha256'])
            files, runtime = resources()
            record['runtime'] = runtime
            entry['bytes'] = len(weight)
            available[key] = (weight, files, {'sha256': entry['sha256'], 'bytes': len(weight), 'io': entry['io']})
        except Exception as exc:
            entry['unavailable'] = str(exc)
    available['ordinary'] = (None, {}, {})
    record['methods'] = list(available)
    return available


def page_for(browser, kind, assets):
    options = {'service_workers': 'block'}
    if kind == 'emulated':
        options.update(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=3)
    elif kind == 'phone':
        options.update(no_viewport=True)
    context = browser.new_context(**options)
    try:
        def handle(route):
            request = route.request
            path = request.url.removeprefix(ORIGIN)
            if request.method != 'GET' or not request.url.startswith(ORIGIN + '/') or path not in assets:
                route.abort('blockedbyclient')
                return
            mime, data = assets[path]
            route.fulfill(status=200, body=data, content_type=mime, headers={
                'Cache-Control': 'no-store',
                'Content-Security-Policy': "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; img-src 'self' data: blob:; worker-src 'none'"})
        context.route('**/*', handle)
        page = context.new_page()
        page.goto(ORIGIN + '/')
        return context, page
    except Exception:
        context.close()
        raise


def assets_for(weight, runtime):
    files = dict(runtime)
    scripts = SCRIPTS
    if weight is not None:
        scripts = b'<script src="/ort.wasm.min.js"></script>' + scripts
        files['/model'] = ('application/octet-stream', weight)
    files['/'] = ('text/html', HTML + scripts)
    files['/experiment.js'] = ('text/javascript', (LITE / 'experiment.js').read_bytes())
    files['/adapter.js'] = ('text/javascript', (HERE / 'adapter.js').read_bytes())
    return files


def measure_pair(browser, kind, directory, record, case, method, bundle, checkpoint):
    weight, runtime, config = bundle
    files = assets_for(weight, runtime)
    source = (directory / 'inputs' / case['file']).read_bytes()
    check_digest(source, case['sha256'])
    files['/input'] = ('image/jpeg' if case['format'] == 'JPEG' else 'image/png', source)
    context = None
    try:
        for phase in ('first', 'warm'):
            row = {'case': case['id'], 'inputSha256': case['sha256'], 'candidate': method,
                   'phase': phase, 'status': 'running', 'modelBytes': len(weight) if weight else 0}
            record['attempts'].append(row)
            checkpoint()
            start = time.monotonic()
            try:
                if phase == 'first':
                    context, page = page_for(browser, kind, files)
                args = {'candidate': 'reviewedSR' if weight else 'ordinary', 'phase': phase, 'config': config}
                result = page.evaluate('args => experiment.measure(args)', args)
                data = base64.b64decode(result.pop('png'), validate=True)
                row.update(result)
                validate_png(data, case, row)
                if weight:
                    w, h = case['size']
                    require(row['tiles'] == ((w + 223) // 224) * ((h + 223) // 224), 'tile count mismatch')
                    row['geometry'] = row['contract']['geometry']
                name = f"{case['id']}-{record['methods'].index(method):02d}-{phase}.png"
                (directory / name).write_bytes(data)
                row.update(status='success', file=name, sha256=sha(data), bytes=len(data))
            except Exception as exc:
                row.update(status='failed', error=str(exc), elapsedUntilErrorMs=(time.monotonic() - start) * 1000)
                if phase == 'first':
                    row['warmSkipped'] = 'no successful first run'
                break
            finally:
                checkpoint()
    finally:
        if context:
            try:
                if not page.is_closed():
                    page.evaluate('() => experiment.release()')
            except Exception as exc:
                record['errors'].append('release: ' + str(exc))
            finally:
                context.close()


def run(args):
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    directory = HERE / 'runs' / (stamp + '-' + args.device)
    directory.mkdir(parents=True)
    print(directory, flush=True)
    record = {'startedUtc': stamp, 'status': 'preparing', 'attempts': [], 'errors': [], 'cases': [],
              'decisions': [], 'methods': [], 'device': {'kind': args.device, 'label': args.label or None},
              'python': platform.python_version(), 'pillow': PIL.__version__, 'sources': {}}
    if args.device != 'phone':
        record['device'].update(os=platform.platform(), arch=platform.machine(), cpu=platform.processor() or None,
                                logicalCpus=os.cpu_count(), physicalDevice=None)
    for path in (LITE / 'experiment.js', LITE / 'prepare.py', LITE / 'run.py', HERE / 'adapter.js',
                 HERE / 'benchmark.py', HERE / 'gate.mjs', HERE.parent / 'registry' / 'index.mjs',
                 HERE.parent / 'registry' / 'candidates.json'):
        record['sources'][path.name] = sha(path.read_bytes())
    (directory / 'registry.json').write_bytes((HERE.parent / 'registry' / 'candidates.json').read_bytes())
    def checkpoint():
        save(directory / 'run.json', record)
    checkpoint()
    try:
        available = methods(directory, record)
        checkpoint()
        record['cases'] = inputs(directory / 'inputs')
        record['status'] = 'running'
        checkpoint()
        with sync_playwright() as pw:
            if args.device == 'phone':
                browser = pw.chromium.connect_over_cdp('http://127.0.0.1:' + str(args.cdp_port), timeout=15000)
            else:
                browser = pw.chromium.launch(headless=True, args=['--enable-precise-memory-info', '--disable-background-networking'])
            try:
                record['browser'] = {'name': 'Chromium', 'version': browser.version, 'headless': args.device != 'phone'}
                context, page = page_for(browser, args.device, assets_for(None, {}))
                try:
                    info = page.evaluate('() => ({userAgent:navigator.userAgent,platform:navigator.platform,cores:navigator.hardwareConcurrency,deviceMemoryGiB:navigator.deviceMemory ?? null,touchPoints:navigator.maxTouchPoints})')
                    record['browser'].update(info)
                    if args.device == 'phone':
                        require('Android' in info['userAgent'] and info['touchPoints'] > 0, 'Android touch browser not confirmed')
                    require(page.evaluate('() => experiment.checkEdges()'), 'tile geometry fixture failed')
                    record['edgeFixture'] = True
                finally:
                    context.close()
                for case in record['cases']:
                    for method, bundle in available.items():
                        measure_pair(browser, args.device, directory, record, case, method, bundle, checkpoint)
            finally:
                if args.device != 'phone':
                    browser.close()
        successes = sum(row['status'] == 'success' for row in record['attempts'])
        complete = successes == len(available) * len(record['cases']) * 2 and not record['errors']
        record['status'] = 'complete' if complete and LIGHT in available else 'partial'
    except Exception as exc:
        record['status'] = 'incomplete' if record['attempts'] else 'blocked'
        record['errors'].append(f'{type(exc).__name__}: {exc}')
    finally:
        checkpoint()
        generate(directory)
    print(record['status'])
    return 0 if record['status'] == 'complete' else 2


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--device', choices=KINDS, default='desktop')
    parser.add_argument('--label', help='non-sensitive device model or lab host description')
    parser.add_argument('--cdp-port', type=int, help='loopback-only Android USB debug forwarding port')
    parser.add_argument('--physical-phone-confirmed', action='store_true')
    opts = parser.parse_args()
    if opts.device == 'phone' and not (opts.label and opts.physical_phone_confirmed and opts.cdp_port and 0 < opts.cdp_port < 65536):
        parser.error('phone requires a physical handset confirmation, model label and local CDP port')
    if opts.device != 'phone' and (opts.cdp_port or opts.physical_phone_confirmed):
        parser.error('CDP and handset confirmation are phone-only')
    sys.exit(run(opts))
