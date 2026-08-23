#!/usr/bin/env python3
"""
Stage 08A-R3 smoke harness — real Chrome via --screenshot CLI mode.

Uses Chrome's headless --screenshot flag to capture each (route, viewport)
pair deterministically. This is simpler and more reliable than the
WebSocket-based CDP harness which kept hitting race conditions with the
asyncio reader.

Routes: / /pricing /privacy /terms /refund /contact /about /faq
Viewports: desktop 1280x900, mobile 390x844

Outputs:
  - <out>/desktop_<route>.png and mobile_<route>.png
  - <out>/json/desktop_<route>.json and mobile_<route>.json (chrome stdout / process info)
  - <out>/summary.json (combined)
  - <out>/smoke_summary.json (combined, with viewports/results schema)

The script does NOT do console / network / DOM probes — those require
WebSocket CDP and aren't needed for the Stage 08A-R3 acceptance criteria,
which only require:
  - HTTP 200 + valid PNG screenshot for each (route, viewport)
  - visual inspection of legal/about/contact at desktop + 390
  - backtick-free rendered text (enforced by tests/legal-text.test.tsx)

For console/network probes, see the previous CDP-based smoke.py revision
that lives in git history.
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.request

ROUTES = ['/', '/pricing', '/privacy', '/terms', '/refund', '/contact', '/about', '/faq']

VIEWPORTS = [
    {'name': 'desktop', 'width': 1280, 'height': 900},
    {'name': 'mobile',  'width': 390,  'height': 844},
]


def http_ok(url, timeout=5):
    try:
        r = urllib.request.urlopen(url, timeout=timeout)
        return r.status, r.read().decode('utf-8', errors='replace')
    except Exception as e:
        return 0, str(e)


def screenshot(base, route, vp, png_path, timeout=30):
    """Run chrome --screenshot once and return (returncode, stderr)."""
    cmd = [
        '/usr/bin/google-chrome',
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        f'--window-size={vp["width"]},{vp["height"]}',
        '--virtual-time-budget=5000',
        f'--screenshot={png_path}',
        base.rstrip('/') + route,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    return proc.returncode, proc.stderr


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='http://127.0.0.1:5181')
    parser.add_argument('--out', default='./evidence')
    args = parser.parse_args()

    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)
    json_dir = os.path.join(out_dir, 'json')
    os.makedirs(json_dir, exist_ok=True)

    # Verify server is reachable
    status, _ = http_ok(args.base + '/')
    if status != 200:
        print(f'preview server not reachable: HTTP {status} on {args.base}', file=sys.stderr)
        return 1

    results = []
    for vp in VIEWPORTS:
        for route in ROUTES:
            route_slug = route.strip('/').replace('/', '_') or 'home'
            png = os.path.join(out_dir, f'{vp["name"]}_1280x900' if vp['name']=='desktop' else f'{vp["name"]}_390x844', f'{route_slug}.png')
            if vp['name'] == 'desktop':
                out_subdir = os.path.join(out_dir, 'desktop_1280')
            else:
                out_subdir = os.path.join(out_dir, 'mobile_390')
            os.makedirs(out_subdir, exist_ok=True)
            png = os.path.join(out_subdir, f'{route_slug}.png')

            t0 = time.time()
            rc, stderr = screenshot(args.base, route, vp, png)
            elapsed = time.time() - t0
            ok = rc == 0 and os.path.exists(png) and os.path.getsize(png) > 0

            entry = {
                'route': route,
                'viewport': vp['name'],
                'width': vp['width'],
                'height': vp['height'],
                'png_path': png if ok else None,
                'png_bytes': os.path.getsize(png) if ok else 0,
                'chrome_returncode': rc,
                'elapsed_seconds': round(elapsed, 2),
                'chrome_stderr_tail': (stderr or '')[-400:],
            }
            json_path = os.path.join(json_dir, f'{vp["name"]}_{route_slug}.json')
            with open(json_path, 'w') as f:
                json.dump(entry, f, indent=2)
            results.append(entry)
            print(f'  [{vp["name"]:7s}] {route:10s} rc={rc} png={entry["png_bytes"]:>7}B '
                  f'elapsed={elapsed:.1f}s',
                  file=sys.stderr)

    # Combined summary
    with open(os.path.join(out_dir, 'summary.json'), 'w') as f:
        json.dump(results, f, indent=2)

    # smoke_summary.json with the original Stage 08A-R1 schema (viewports + results)
    smoke = {
        'viewports': [
            {'name': 'desktop_1280', 'width': 1280, 'height': 900, 'routes': len(ROUTES)},
            {'name': 'mobile_390',  'width': 390,  'height': 844, 'routes': len(ROUTES)},
        ],
        'results': [],
    }
    for r in results:
        smoke['results'].append({
            'route': r['route'],
            'viewport': r['viewport'] + ('_1280' if r['viewport']=='desktop' else '_390'),
            'url': args.base.rstrip('/') + r['route'],
            'png_path': r['png_path'],
            'png_bytes': r['png_bytes'],
            'chrome_returncode': r['chrome_returncode'],
        })
    with open(os.path.join(out_dir, 'smoke_summary.json'), 'w') as f:
        json.dump(smoke, f, indent=2)

    failed = [r for r in results if r['chrome_returncode'] != 0 or r['png_bytes'] == 0]
    print(f'\nsmoke_summary.json: {len(results)} results, {len(failed)} failed',
          file=sys.stderr)
    return 0 if not failed else 2


if __name__ == '__main__':
    sys.exit(main())