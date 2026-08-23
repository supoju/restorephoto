#!/usr/bin/env python3
"""
Stage 09E-R2 screenshot + console + markdown scan capture.

For each of /privacy, /terms, /refund at viewport 1280x900 and 390x844:
  - Take a PNG screenshot into docs/implementation/frontend/evidence/stage-09e/chrome_{viewport_dir}/
  - Capture console messages (must have zero errors)
  - Detect effective-date placeholder visibility
  - Scan the rendered HTML body for raw backticks and raw paired `**` Markdown

Usage:
  python3 tests/capture_legal_screenshots.py
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT / "apps" / "web"
PREVIEW = WEB / "scripts" / "preview.mjs"
EVIDENCE = ROOT / "docs" / "implementation" / "frontend" / "evidence" / "stage-09e"

ROUTES = ["/privacy", "/terms", "/refund"]
VIEWPORTS = [
    {"w": 1280, "h": 900, "dir": "1280"},
    {"w": 390, "h": 844, "dir": "390"},
]
CHROME_BIN = "/usr/bin/google-chrome"
CDP_PORT = int(os.environ.get("CDP_PORT", "9324"))
PREVIEW_PORT = int(os.environ.get("PREVIEW_PORT", "5192"))


def _spawn_preview(port):
    env = os.environ.copy()
    env["PORT"] = str(port)
    return subprocess.Popen(
        ["node", str(PREVIEW)],
        cwd=str(WEB),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _wait_preview(port, timeout=25.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=1.5) as r:
                if r.status in (200, 404):
                    return True
        except Exception:
            time.sleep(0.3)
    return False


def _spawn_chrome(port):
    user_data_dir = "/tmp/face-photo-restorer-chrome-shot"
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
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def _find_page_ws(port, timeout=25.0):
    deadline = time.time() + timeout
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


_SCAN_AND_CAPTURE_JS = """
(() => {
  const body = document.body;
  const bodyText = body ? body.innerText : '';
  const bodyHtml = body ? body.innerHTML : '';

  // effective-date placeholder: rendered text mentions 'pending' or '{...}'
  const effMatches = (bodyText.match(/\\bpending-Owner[a-zA-Z0-9_-]*\\b|\\{[a-zA-Z0-9_-]+\\}/g) || []).slice(0,5);

  // raw backticks in body innerText (excluding inside code blocks is OK; raw
  // backticks as user-visible text means the legal text leaked its markdown)
  const rawBackticks = (bodyText.match(/`/g) || []).length;

  // raw paired `**` Markdown delimiters in body innerText
  const rawMdBold = (bodyText.match(/\\*\\*/g) || []).length;

  return {
    effectiveDatePlaceholderSamples: effMatches,
    rawBacktickCount: rawBackticks,
    rawPairedDoubleAsterisk: rawMdBold,
    h1: (document.querySelector('h1') || {}).innerText || null,
  };
})()
"""


async def _driver(ws_url, screenshots, console_log, scan_log):
    import websockets

    async with websockets.connect(ws_url, max_size=2**20) as ws:
        nid = [0]

        async def send(method, params=None):
            nid[0] += 1
            i = nid[0]
            await ws.send(json.dumps({"id": i, "method": method, "params": params or {}}))
            while True:
                raw = await ws.recv()
                data = json.loads(raw)
                if data.get("id") == i:
                    return data

        await send("Page.enable")
        await send("Runtime.enable")

        console = []
        # Listen for console messages and exceptions in the same loop.

        async def reader():
            while True:
                try:
                    raw = await ws.recv()
                except Exception:
                    return
                data = json.loads(raw)
                m = data.get("method", "")
                if m == "Runtime.consoleAPICalled":
                    args = data.get("params", {}).get("args", [])
                    text = " ".join(
                        a.get("value", "") or a.get("description", "") for a in args
                    )
                    level = data.get("params", {}).get("type", "log")
                    console.append({"level": level, "text": text})
                elif m == "Runtime.exceptionThrown":
                    ed = data.get("params", {}).get("exceptionDetails", {})
                    console.append(
                        {
                            "level": "error",
                            "text": ed.get("text", "exceptionThrown")
                            + " "
                            + str(ed.get("exception", {}).get("description", "")),
                        }
                    )

        reader_task = asyncio.create_task(reader())

        for vp in VIEWPORTS:
            await send(
                "Emulation.setDeviceMetricsOverride",
                {
                    "width": vp["w"],
                    "height": vp["h"],
                    "deviceScaleFactor": 1,
                    "mobile": vp["w"] < 600,
                },
            )
            for route in ROUTES:
                # Clear console before this nav.
                # We can't truly clear CDP buffer, so track deltas.
                baseline = len(console)
                url = f"http://127.0.0.1:{PREVIEW_PORT}{route}"
                await send("Page.navigate", {"url": url})
                await asyncio.sleep(1.6)
                png_res = await send(
                    "Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False}
                )
                png_b64 = png_res.get("result", {}).get("data", "")
                # capture page meta
                scan_res = await send(
                    "Runtime.evaluate",
                    {"expression": _SCAN_AND_CAPTURE_JS, "returnByValue": True},
                )
                scan = scan_res.get("result", {}).get("result", {}).get("value", {})

                name = route.strip("/") + ".png"
                out_dir = EVIDENCE / f"chrome_{vp['dir']}"
                out_dir.mkdir(parents=True, exist_ok=True)
                (out_dir / name).write_bytes(base64.b64decode(png_b64))
                screenshots.append(
                    {
                        "viewport": vp,
                        "route": route,
                        "path": str(out_dir / name),
                        "h1": scan.get("h1"),
                    }
                )
                delta = console[baseline:]
                console_log.append(
                    {
                        "viewport": vp,
                        "route": route,
                        "messages": delta,
                        "error_count": sum(1 for m in delta if m["level"] == "error"),
                    }
                )
                scan_log.append(
                    {
                        "viewport": vp,
                        "route": route,
                        "effectiveDatePlaceholderSamples": scan.get(
                            "effectiveDatePlaceholderSamples", []
                        ),
                        "rawBacktickCount": scan.get("rawBacktickCount", 0),
                        "rawPairedDoubleAsterisk": scan.get("rawPairedDoubleAsterisk", 0),
                        "h1": scan.get("h1"),
                    }
                )

        reader_task.cancel()
        try:
            await reader_task
        except Exception:
            pass


def main():
    preview = _spawn_preview(PREVIEW_PORT)
    if not _wait_preview(PREVIEW_PORT):
        preview.kill()
        print("FAIL: preview did not start", file=sys.stderr)
        sys.exit(1)
    chrome = _spawn_chrome(CDP_PORT)
    ws = _find_page_ws(CDP_PORT)
    if not ws:
        chrome.kill()
        preview.kill()
        print("FAIL: chrome CDP not up", file=sys.stderr)
        sys.exit(1)

    screenshots = []
    console_log = []
    scan_log = []
    try:
        asyncio.run(_driver(ws, screenshots, console_log, scan_log))
    finally:
        chrome.terminate()
        try:
            chrome.wait(timeout=5)
        except subprocess.TimeoutExpired:
            chrome.kill()
        preview.terminate()
        try:
            preview.wait(timeout=5)
        except subprocess.TimeoutExpired:
            preview.kill()

    report = {
        "screenshots": screenshots,
        "console": console_log,
        "scan": scan_log,
    }
    (EVIDENCE / "capture-report.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )
    # human-readable summary
    print("Screenshots:")
    for s in screenshots:
        print(f"  [{s['viewport']['w']}x{s['viewport']['h']}] {s['route']} -> {s['path']}")
    print()
    total_errors = sum(c["error_count"] for c in console_log)
    print(f"Console errors total: {total_errors}")
    if total_errors:
        for c in console_log:
            if c["error_count"]:
                print(f"  {c['route']} @ {c['viewport']['w']}x{c['viewport']['h']}:")
                for m in c["messages"]:
                    if m["level"] == "error":
                        print(f"    [{m['level']}] {m['text'][:200]}")
    print()
    print("Markdown-leak scan (body innerText):")
    bad = False
    for s in scan_log:
        if s["rawBacktickCount"] or s["rawPairedDoubleAsterisk"]:
            bad = True
        print(
            f"  [{s['viewport']['w']}x{s['viewport']['h']}] {s['route']}: "
            f"rawBackticks={s['rawBacktickCount']} raw**={s['rawPairedDoubleAsterisk']} "
            f"effectiveDateSamples={s['effectiveDatePlaceholderSamples'][:3]}"
        )
    print()
    if total_errors or bad:
        print("VERDICT: FAIL")
        sys.exit(1)
    print("VERDICT: PASS")


if __name__ == "__main__":
    main()