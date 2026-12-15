"""Run a private Chromium benchmark. Browser requests never reach a socket."""
import base64
import io
import json
import os
import platform
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import PIL
from PIL import Image

from prepare import CACHE, DIST, ORT, ROOT, check_digest, inputs, require, save, sha, verified_model

os.environ['PLAYWRIGHT_BROWSERS_PATH'] = str(ROOT / '.browser')
from playwright.sync_api import sync_playwright

ORIGIN = 'http://127.0.0.1:18743'
HTML = b'<!doctype html><meta charset=utf-8><title>Private comparison</title><script src="/ort.wasm.min.js"></script><script src="/experiment.js"></script>'


def resources():
    runtime = json.loads((CACHE / 'runtime.json').read_text())
    require(runtime['version'] == ORT, 'runtime version mismatch')
    files = {'/': ('text/html', HTML), '/experiment.js': ('text/javascript', (ROOT / 'experiment.js').read_bytes())}
    for name in DIST:
        data = (CACHE / name).read_bytes()
        check_digest(data, runtime['files'][name])
        files['/' + name] = ('application/wasm' if name.endswith('.wasm') else 'text/javascript', data)
    return files, runtime


def local_page(browser, files):
    context = browser.new_context(service_workers='block')
    def handle(route):
        request = route.request
        path = request.url.removeprefix(ORIGIN)
        if request.method != 'GET' or not request.url.startswith(ORIGIN + '/') or path not in files:
            route.abort('blockedbyclient')
            return
        mime, data = files[path]
        route.fulfill(status=200, content_type=mime, body=data, headers={
            'Cache-Control': 'no-store',
            'Content-Security-Policy': "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; img-src 'self' data: blob:; worker-src 'none'"})
    context.route('**/*', handle)
    page = context.new_page()
    page.goto(ORIGIN + '/')
    return context, page


def validate_png(png, case, row):
    desired = [n * 4 for n in case['size']]
    require(row['input'] == case['size'] and row['output'] == desired, 'dimension mismatch')
    with Image.open(io.BytesIO(png)) as image:
        image.load()
        require(image.format == 'PNG' and list(image.size) == desired, 'invalid output PNG')
        require(image.convert('RGBA').getchannel('A').getextrema() == (255, 255), 'unwritten pixels')
    require(row['written'] == desired[0] * desired[1], 'incomplete image')
    if row['candidate'] == 'lite':
        w, h = case['size']
        require(row['tiles'] == ((w + 223) // 224) * ((h + 223) // 224), 'missing tile')
    require(row['wholeMs'] > 0, 'missing timing')


def run():
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    directory = ROOT / 'runs' / stamp
    directory.mkdir(parents=True)
    report = {'startedUtc': stamp, 'status': 'preparing', 'attempts': [], 'errors': [],
              'phone': '未测', 'mobileEmulation': '未测', 'visualSeamAssessment': '未测',
              'memoryNote': 'JS heap snapshots only; null = 未测; process and WASM peak 未测',
              'timing': 'first: new browser context incl. model fetch, hash, session init; warm: same live session; both include local input fetch, decode, render and PNG data URL encoding. Excludes browser startup, script loading, disk writes and PNG verification.',
              'device': {'kind': 'desktop-headless-host', 'os': platform.system(), 'release': platform.release(), 'arch': platform.machine(), 'cpu': platform.processor() or '未测', 'logicalCpus': os.cpu_count(), 'physicalDevice': '未测'},
              'python': platform.python_version(), 'pillow': PIL.__version__, 'scriptSha256': sha((ROOT / 'experiment.js').read_bytes())}
    def checkpoint():
        rows = report['attempts']
        ok = sum(r['status'] == 'success' for r in rows)
        failed = sum(r['status'] == 'failed' for r in rows)
        report['counts'] = {'success': ok, 'failed': failed, 'failureRate': failed/(failed+ok) if failed+ok else None}
        save(directory / 'run.json', report)
    checkpoint()
    print(directory, flush=True)
    try:
        weight, model = verified_model()
        report['model'] = model
        (directory / 'model-card.md').write_bytes((CACHE / 'card.md').read_bytes())
        files, report['runtime'] = resources()
        cases = inputs(directory / 'inputs')
        report['cases'] = cases
        report['status'] = 'running'
        checkpoint()
        config = {'sha256': model['cardDeclaredSha256'], 'bytes': model['bytes'], 'spec': model['spec']}
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, args=['--enable-precise-memory-info', '--disable-background-networking'])
            try:
                report['browser'] = {'name': 'Chromium', 'version': browser.version, 'headless': True}
                context, page = local_page(browser, files)
                try:
                    report['browser'].update(page.evaluate('() => ({userAgent:navigator.userAgent, cores:navigator.hardwareConcurrency, deviceMemoryGiB:navigator.deviceMemory ?? null})'))
                    require(page.evaluate('() => experiment.checkEdges()'), 'edge fixture failed')
                finally:
                    context.close()
                for case in cases:
                    source = (directory / 'inputs' / case['file']).read_bytes()
                    check_digest(source, case['sha256'])
                    for candidate in ('lite', 'ordinary'):
                        assets = dict(files)
                        assets['/input'] = ('image/jpeg' if case['format'] == 'JPEG' else 'image/png', source)
                        if candidate == 'lite':
                            assets['/model'] = ('application/octet-stream', weight)
                        context, page = local_page(browser, assets)
                        try:
                            for phase in ('first', 'warm'):
                                row = {'case': case['id'], 'inputSha256': case['sha256'], 'candidate': candidate, 'phase': phase, 'status': 'running'}
                                report['attempts'].append(row)
                                checkpoint()
                                start = time.monotonic()
                                try:
                                    result = page.evaluate('args => experiment.measure(args)', {'candidate': candidate, 'phase': phase, 'config': config})
                                    png = base64.b64decode(result.pop('png'), validate=True)
                                    row.update(result)
                                    validate_png(png, case, row)
                                    name = f"{case['id']}-{candidate}-{phase}.png"
                                    (directory / name).write_bytes(png)
                                    row.update(status='success', file=name, sha256=sha(png), bytes=len(png))
                                except Exception as exc:
                                    row.update(status='failed', error=str(exc), elapsedUntilErrorMs=(time.monotonic()-start)*1000)
                                    if phase == 'first':
                                        row['warmSkipped'] = 'first run failed; no valid cached session'
                                    break
                                finally:
                                    checkpoint()
                        finally:
                            try:
                                if not page.is_closed():
                                    page.evaluate('() => experiment.release()')
                            except Exception as exc:
                                report['errors'].append('release: ' + str(exc))
                            context.close()
            finally:
                browser.close()
        require(report['counts']['success'] == len(cases)*4 and not report['errors'], 'incomplete benchmark; see attempts')
        report['status'] = 'complete'
    except Exception as exc:
        report['status'] = 'blocked' if not report['attempts'] else 'incomplete'
        report['errors'].append(f'{type(exc).__name__}: {exc}')
        raise
    finally:
        checkpoint()


if __name__ == '__main__':
    run()
