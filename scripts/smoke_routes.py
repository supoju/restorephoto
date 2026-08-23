#!/usr/bin/env python3
"""Real Chrome smoke test for the Stage 08A frontend.

Launches headless Chrome with two viewports (1280 desktop, 390x844 mobile),
visits all required routes, and captures per-route:
  - PNG screenshot
  - title, h1, robots, canonical
  - any console errors/warnings
  - any network request with status >= 400 or non-200/non-2xx MIME
  - body horizontal-scroll width vs viewport width (overflow flag)
  - presence of `#app` mounted (post-hydration ready marker)

Exit code: 0 if no hard failures; non-zero only on Chrome-launch issues.
"""
import asyncio
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import websockets

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:5183")
OUTDIR = Path(os.environ.get(
    "OUTDIR",
    "/home/projects/face-photo-restorer/docs/implementation/frontend/evidence",
))
OUTDIR.mkdir(parents=True, exist_ok=True)

ROUTES = ["/", "/pricing", "/privacy", "/terms", "/refund",
          "/contact", "/about", "/faq"]

VIEWPORTS = [
    ("desktop_1280", 1280, 900),
    ("mobile_390", 390, 844),
]

CDP_PORT = int(os.environ.get("CDP_PORT", "9223"))


def launch_chrome(cdp_port: int, w: int, h: int):
    cmd = [
        "google-chrome",
        "--headless=new",
        f"--remote-debugging-port={cdp_port}",
        f"--window-size={w},{h}",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        "--disable-extensions",
        "--disable-background-networking",
        "--disable-component-update",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-features=Translate,BackForwardCache",
        f"--user-data-dir=/tmp/chrome-smoke-{cdp_port}-{int(time.time())}",
        "about:blank",
    ]
    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return proc


async def cdp_get_targets(cdp_port: int):
    import urllib.request
    resp = urllib.request.urlopen(f"http://127.0.0.1:{cdp_port}/json/version")
    return json.loads(resp.read())


async def cdp_connect(ws_url: str):
    ws = await websockets.connect(ws_url, max_size=8 * 1024 * 1024)
    return ws


async def send(ws, msg_id, method, params=None):
    msg = {"id": msg_id, "method": method}
    if params is not None:
        msg["params"] = params
    await ws.send(json.dumps(msg))
    while True:
        raw = await ws.recv()
        data = json.loads(raw)
        if data.get("id") == msg_id:
            return data
        # event — discard


async def send_session(ws, session_id, msg_id, method, params=None):
    msg = {"id": msg_id, "method": method, "sessionId": session_id}
    if params is not None:
        msg["params"] = params
    await ws.send(json.dumps(msg))
    while True:
        raw = await ws.recv()
        data = json.loads(raw)
        if data.get("id") == msg_id:
            return data


async def smoke_route(ws, session_id, msgid_counter, route, viewport_name):
    url = BASE + route
    res = await send_session(ws, session_id, msgid_counter, "Page.enable")
    msgid_counter += 1
    res = await send_session(ws, session_id, msgid_counter, "Network.enable")
    msgid_counter += 1
    res = await send_session(ws, session_id, msgid_counter, "Runtime.enable")
    msgid_counter += 1
    res = await send_session(ws, session_id, msgid_counter, "Log.enable")
    msgid_counter += 1

    # Attach console + network collectors
    console_msgs = []
    bad_network = []

    async def reader():
        while True:
            try:
                raw = await ws.recv()
            except Exception:
                return
            data = json.loads(raw)
            method = data.get("method")
            if method in ("Runtime.consoleAPICalled", "Runtime.exceptionThrown",
                          "Log.entryAdded"):
                console_msgs.append(data)
            elif method == "Network.responseReceived":
                resp = data["params"]["response"]
                status = resp.get("status", 0)
                url_str = resp.get("url", "")
                # Local preview server always 200 for 404 body; we only flag
                # actual upstream or asset failures here.
                if status >= 400:
                    bad_network.append({"url": url_str, "status": status,
                                        "reason": "HTTP >= 400"})
                # Bad MIME for text resources is also flagged
                mt = (resp.get("mimeType") or "").lower()
                if url_str.endswith(".css") and "text/css" not in mt:
                    bad_network.append({"url": url_str, "status": status,
                                        "reason": "CSS MIME missing"})
                if (url_str.endswith(".js") or url_str.endswith(".mjs")) \
                        and "javascript" not in mt and "ecmascript" not in mt:
                    bad_network.append({"url": url_str, "status": status,
                                        "reason": "JS MIME missing"})

    # Start the reader in background
    reader_task = asyncio.create_task(reader())

    # Navigate
    res = await send_session(ws, session_id, msgid_counter, "Page.navigate",
                             {"url": url})
    msgid_counter += 1

    # Wait for load
    await asyncio.sleep(1.2)

    # Hydration ready check — must mount #app
    eval_res = await send_session(
        ws, session_id, msgid_counter, "Runtime.evaluate",
        {"expression": "JSON.stringify({"
         "url: location.href,"
         "title: document.title,"
         "h1: (document.querySelector('h1')||{}).textContent || '',"
         "h1Count: document.querySelectorAll('h1').length,"
         "robots: (document.querySelector('meta[name=\"robots\"]')||{}).content || '',"
         "canonical: (document.querySelector('link[rel=\"canonical\"]')||{}).href || '',"
         "jsonLdCount: document.querySelectorAll('script[type=\"application/ld+json\"]').length,"
         "appMounted: !!document.getElementById('app'),"
         "scrollWidth: document.documentElement.scrollWidth,"
         "clientWidth: document.documentElement.clientWidth,"
         "heroCta: (document.querySelector('.hero-cta-primary')||{}).textContent || '',"
         "helperLine: (document.querySelector('.hero-helper')||{}).textContent || '',"
         "footerHasSafeHat: !!(document.querySelector('.site-footer-safehat'))"
         "})",
         "returnByValue": True}
    )
    msgid_counter += 1
    page_state = json.loads(eval_res["result"]["result"].get("value", "{}"))

    # Screenshot
    shot_res = await send_session(
        ws, session_id, msgid_counter, "Page.captureScreenshot",
        {"format": "png", "captureBeyondViewport": False})
    msgid_counter += 1
    shot = shot_res.get("result", {}).get("data", "")
    fname = OUTDIR / f"{viewport_name}_{route.strip('/').replace('/', '_') or 'home'}.png"
    if shot:
        import base64
        fname.write_bytes(base64.b64decode(shot))

    # Stop reader
    reader_task.cancel()
    try:
        await reader_task
    except asyncio.CancelledError:
        pass

    return {
        "route": route,
        "viewport": viewport_name,
        "url": url,
        "page_state": page_state,
        "console_count": len(console_msgs),
        "console_errors": [
            {
                "method": c.get("method"),
                "params_summary": (
                    c.get("params", {}).get("type", "?")
                    if "type" in c.get("params", {})
                    else c.get("params", {}).get("entry", {}).get("level", "?")
                ),
                "text": (
                    c.get("params", {}).get("args", [{}])[0].get("value")
                    if "args" in c.get("params", {})
                    else c.get("params", {}).get("exceptionDetails", {}).get("text")
                    or json.dumps(c.get("params", {}).get("entry", {}).get("text", ""))
                    or json.dumps(c)[:200]
                )
            }
            for c in console_msgs[:30]
        ],
        "bad_network": bad_network,
    }


async def run():
    summary = {"viewports": [], "results": []}
    for viewport_name, vw, vh in VIEWPORTS:
        proc = launch_chrome(CDP_PORT, vw, vh)
        # Wait for CDP endpoint
        ws_url = None
        for _ in range(40):
            await asyncio.sleep(0.4)
            try:
                ver = await cdp_get_targets(CDP_PORT)
                ws_url = ver.get("webSocketDebuggerUrl")
                if ws_url:
                    break
            except Exception:
                pass
        if not ws_url:
            print(f"Chrome CDP not ready on port {CDP_PORT}", file=sys.stderr)
            proc.kill()
            return 1
        ws = await cdp_connect(ws_url)
        # Create a target via Target.createTarget
        target = await send(ws, 1, "Target.createTarget", {"url": "about:blank"})
        target_id = target["result"]["targetId"]
        # Attach
        attach = await send(ws, 2, "Target.attachToTarget",
                            {"targetId": target_id, "flatten": True})
        session_id = attach["result"]["sessionId"]
        # Set device emulation
        await send_session(ws, session_id, 3, "Emulation.setDeviceMetricsOverride",
                           {"width": vw, "height": vh, "deviceScaleFactor": 1,
                            "mobile": vw <= 800})
        msgid_counter = 100
        viewport_results = []
        for r in ROUTES:
            res = await smoke_route(ws, session_id, msgid_counter, r,
                                    viewport_name)
            msgid_counter += 10
            viewport_results.append(res)
        await send_session(ws, session_id, msgid_counter, "Page.close")
        await ws.close()
        proc.kill()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        summary["viewports"].append({
            "name": viewport_name, "width": vw, "height": vh,
            "routes": len(viewport_results),
        })
        summary["results"].extend(viewport_results)
    # Write JSON summary
    (OUTDIR / "smoke_summary.json").write_text(json.dumps(summary, indent=2))

    # Print concise summary
    hard = []
    for r in summary["results"]:
        ps = r["page_state"]
        if not ps.get("appMounted"):
            hard.append((r["route"], r["viewport"], "appMounted false"))
        if ps.get("scrollWidth", 0) > ps.get("clientWidth", 0) + 1:
            hard.append((r["route"], r["viewport"],
                         f"overflow scrollWidth={ps['scrollWidth']} > clientWidth={ps['clientWidth']}"))
        if not ps.get("h1"):
            hard.append((r["route"], r["viewport"], "h1 missing"))
        for ce in r["console_errors"]:
            if ce.get("params_summary") in ("error", "severe"):
                hard.append((r["route"], r["viewport"],
                             f"console error: {ce.get('text')[:120]}"))
        for bn in r["bad_network"]:
            hard.append((r["route"], r["viewport"], f"bad network: {bn}"))

    if hard:
        print("SMOKE_HARD_FAILURES:")
        for h in hard:
            print(" -", h)
        return 2
    print(f"SMOKE_OK routes={len(summary['results'])} "
          f"screenshots={OUTDIR}")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(run()))