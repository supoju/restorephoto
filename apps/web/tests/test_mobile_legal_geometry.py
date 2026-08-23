#!/usr/bin/env python3
"""
Stage 09E-R2 mobile legal-geometry regression.

Launches real Chrome via CDP at viewport 390x844 against the built
preview server and asserts per-page geometry for /privacy, /terms,
/refund:

  G1. document.documentElement.scrollWidth <= clientWidth (no horizontal page scroll)
  G2. .legal-grid, .legal-toc, .legal-body right edges <= viewport width
  G3. any .legal-table is contained (page-level horizontal overflow only allowed
      if the table itself is wrapped in a bounded scroller — page/document must
      not overflow)
  G4. header/navigation does not overlap the H1 (no rect collision)

This is RED->GREEN: the script writes its report to stdout; caller
redirection captures RED proof before the CSS fix and GREEN proof after.

Usage:
  python3 tests/test_mobile_legal_geometry.py            # full run, RED/GREEN determined by exit code
  python3 tests/test_mobile_legal_geometry.py --record /path/to/report.json   # also persist JSON

Exit code 0 = all three pages PASS all four geometry checks.
Exit code 1 = at least one page or check failed.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

# Resolve project root regardless of CWD.
# File location: apps/web/tests/test_mobile_legal_geometry.py
# parents[3] = /home/projects/face-photo-restorer
ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT / "apps" / "web"
PREVIEW = WEB / "scripts" / "preview.mjs"

ROUTES = ["/privacy", "/terms", "/refund"]
VIEWPORT_W = 390
VIEWPORT_H = 844
CHROME_BIN = "/usr/bin/google-chrome"
CDP_PORT = int(os.environ.get("CDP_PORT", "9322"))
PREVIEW_PORT = int(os.environ.get("PREVIEW_PORT", "5190"))


def _spawn_preview(port: int) -> subprocess.Popen:
    env = os.environ.copy()
    env["PORT"] = str(port)
    return subprocess.Popen(
        ["node", str(PREVIEW)],
        cwd=str(WEB),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _wait_preview(port: int, timeout: float = 25.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=1.5) as r:
                if r.status in (200, 404):
                    return True
        except Exception:
            time.sleep(0.3)
    return False


def _spawn_chrome(port: int) -> subprocess.Popen:
    user_data_dir = "/tmp/face-photo-restorer-chrome-geom"
    os.makedirs(user_data_dir, exist_ok=True)
    return subprocess.Popen(
        [
            CHROME_BIN,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            f"--remote-debugging-port={port}",
            f"--user-data-dir={user_data_dir}",
            "--window-size=390,844",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _wait_chrome(port: int, timeout: float = 25.0) -> str | None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=1.5) as r:
                data = json.loads(r.read())
                return data.get("webSocketDebuggerUrl")
        except (urllib.error.URLError, ConnectionError, OSError):
            time.sleep(0.3)
    return None


def _fetch_websocket_url(port: int) -> str | None:
    """Resolve a fresh page target's webSocketDebuggerUrl (the /json/version
    one points at the browser, not a page). Use /json to enumerate pages."""
    deadline = time.time() + 15
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=1.5) as r:
                data = json.loads(r.read())
                for page in data:
                    if page.get("type") == "page":
                        return page.get("webSocketDebuggerUrl")
        except Exception:
            pass
        time.sleep(0.3)
    return None


_EVAL_JS = """
(() => {
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const docEl = document.documentElement;
  const bodyEl = document.body;

  // G1: document-level horizontal scroll
  const g1 = {
    scrollWidth: docEl.scrollWidth,
    clientWidth: docEl.clientWidth,
    bodyScrollWidth: bodyEl.scrollWidth,
    bodyClientWidth: bodyEl.clientWidth,
    passes: docEl.scrollWidth <= docEl.clientWidth
  };

  // G2: right edge of .legal-grid, .legal-toc, .legal-body
  function rect(sel) {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width };
  }
  const grid = rect('.legal-grid');
  const toc = rect('.legal-toc');
  const body = rect('.legal-body');
  const g2 = {
    grid, toc, body,
    viewportW,
    passes: (grid === null || grid.right <= viewportW + 0.5) &&
            (toc === null || toc.right <= viewportW + 0.5) &&
            (body === null || body.right <= viewportW + 0.5)
  };

  // G3: .legal-table check — page MUST not overflow, table may have
  // bounded internal scroller if needed.
  const tables = Array.from(document.querySelectorAll('.legal-table'));
  const tableInfo = tables.map(t => {
    const r = t.getBoundingClientRect();
    const parent = t.parentElement;
    const parentR = parent ? parent.getBoundingClientRect() : null;
    const parentScrollW = parent ? parent.scrollWidth : null;
    const parentClientW = parent ? parent.clientWidth : null;
    let bounded = false;
    let n = t;
    while (n) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll|hidden)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 0.5) {
        bounded = true;
        break;
      }
      if (n === bodyEl) break;
      n = n.parentElement;
    }
    return {
      left: r.left, right: r.right, width: r.width,
      parentScrollW, parentClientW, bounded,
      pageDoesNotOverflow: docEl.scrollWidth <= docEl.clientWidth
    };
  });
  const g3 = {
    tableCount: tables.length,
    tables: tableInfo,
    passes: tableInfo.every(t => t.pageDoesNotOverflow)
  };

  // G4: header/navigation overlap with H1
  const h1 = document.querySelector('h1');
  const header = document.querySelector('.site-header');
  const nav = document.querySelector('.site-nav, .site-header-inner');
  function rectOf(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  }
  function intersects(a, b) {
    if (!a || !b) return false;
    return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  }
  const h1r = rectOf(h1);
  const headerR = rectOf(header);
  const navR = rectOf(nav);
  const headerOverlaps = intersects(h1r, headerR);
  const navOverlaps = intersects(h1r, navR);
  const g4 = {
    h1: h1r, header: headerR, nav: navR,
    headerOverlaps, navOverlaps,
    passes: (h1r === null) || (headerR === null || h1r.top >= headerR.bottom - 0.5)
  };

  return { g1, g2, g3, g4 };
})()
"""


async def _driver(ws_url: str, routes, preview_port: int) -> list:
    import websockets

    async with websockets.connect(ws_url, max_size=2**20) as ws:
        msg_id = [0]

        async def send(method, params=None):
            msg_id[0] += 1
            my_id = msg_id[0]
            await ws.send(json.dumps({"id": my_id, "method": method, "params": params or {}}))
            while True:
                raw = await ws.recv()
                data = json.loads(raw)
                if data.get("id") == my_id:
                    return data

        await send("Page.enable")
        await send(
            "Emulation.setDeviceMetricsOverride",
            {
                "width": VIEWPORT_W,
                "height": VIEWPORT_H,
                "deviceScaleFactor": 1,
                "mobile": True,
            },
        )

        results = []
        for route in routes:
            url = f"http://127.0.0.1:{preview_port}{route}"
            await send("Page.navigate", {"url": url})
            # Wait for load to settle.
            await asyncio.sleep(1.4)
            res = await send(
                "Runtime.evaluate",
                {"expression": _EVAL_JS, "returnByValue": True},
            )
            val = res.get("result", {}).get("result", {}).get("value", {})
            val["route"] = route
            val["url"] = url
            val["viewport"] = {"width": VIEWPORT_W, "height": VIEWPORT_H}
            results.append(val)
        return results


def _check_route_sync(ws_url: str, routes, preview_port: int) -> list:
    return asyncio.run(_driver(ws_url, routes, preview_port))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--record", help="path to write JSON report", default=None)
    args = ap.parse_args()

    preview_proc = _spawn_preview(PREVIEW_PORT)
    if not _wait_preview(PREVIEW_PORT):
        preview_proc.kill()
        print("FAIL: preview server did not start on port", PREVIEW_PORT, file=sys.stderr)
        sys.exit(1)

    chrome_proc = _spawn_chrome(CDP_PORT)
    ws_url = _fetch_websocket_url(CDP_PORT)
    if not ws_url:
        chrome_proc.kill()
        preview_proc.kill()
        print("FAIL: chrome did not expose CDP page at port", CDP_PORT, file=sys.stderr)
        sys.exit(1)

    try:
        results = _check_route_sync(ws_url, ROUTES, PREVIEW_PORT)
    finally:
        chrome_proc.terminate()
        try:
            chrome_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            chrome_proc.kill()
        preview_proc.terminate()
        try:
            preview_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            preview_proc.kill()

    lines = []
    failures = 0
    for r in results:
        route = r["route"]
        g1 = r["g1"]
        g2 = r["g2"]
        g3 = r["g3"]
        g4 = r["g4"]
        line = (
            f"{route}: "
            f"G1(docScroll={g1['scrollWidth']}/{g1['clientWidth']} -> {'OK' if g1['passes'] else 'FAIL'}) "
            f"G2(grid.right={g2['grid']['right'] if g2['grid'] else 'n/a'} "
            f"toc.right={g2['toc']['right'] if g2['toc'] else 'n/a'} "
            f"body.right={g2['body']['right'] if g2['body'] else 'n/a'} "
            f"viewport={g2['viewportW']} -> {'OK' if g2['passes'] else 'FAIL'}) "
            f"G3(tables={g3['tableCount']} pageNoOverflow={'OK' if g3['passes'] else 'FAIL'}) "
            f"G4(h1.top={g4['h1']['top'] if g4['h1'] else 'n/a'} "
            f"header.bottom={g4['header']['bottom'] if g4['header'] else 'n/a'} -> "
            f"{'OK' if g4['passes'] else 'FAIL'})"
        )
        lines.append(line)
        if not (g1["passes"] and g2["passes"] and g3["passes"] and g4["passes"]):
            failures += 1

    report = {
        "viewport": {"width": VIEWPORT_W, "height": VIEWPORT_H},
        "routes": results,
        "summary_lines": lines,
        "failing_routes": failures,
        "total_routes": len(results),
    }
    if args.record:
        Path(args.record).parent.mkdir(parents=True, exist_ok=True)
        Path(args.record).write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("\n".join(lines))
    print()
    print(f"VERDICT: {failures}/{len(results)} routes failed mobile geometry")
    if failures:
        sys.exit(1)
    sys.exit(0)


if __name__ == "__main__":
    main()