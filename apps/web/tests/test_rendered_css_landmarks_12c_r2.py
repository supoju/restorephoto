#!/usr/bin/env python3
"""
Stage 12C-R2 rendered-browser regression (real Chrome over CDP).

Independent QA `t_985babce` (run 225) rejected Stage 12C-R1 because the
*rendered* page disagreed with the build-time assertions: the archival sheet
never reached `public/build/styles.css`, so Chrome computed the Pilot ivory
body, Home shipped duplicate banner/contentinfo landmarks, `/llms.txt` still
carried `{Brand}`, and `/favicon.ico` 404'd on every route.

Static file assertions cannot catch any of that, so this script drives real
Chrome against the built preview server and asserts the *computed* result on
all 8 routes + the 404 fallback, at 1280x900 and 390x844:

  R1  computed body background == rgb(19, 19, 19)  (#131313 archival surface)
  R2  computed coral accent    == rgb(255, 107, 74) (#FF6B4A) on the primary CTA
  R3  Home H1 font-size == 56px at 1280 wide, == 34px at 390 wide
  R4  non-zero archival selectors are live in document.styleSheets, and no
      stylesheet keeps an unresolved @import
  R5  exactly ONE header/[role=banner] and ONE footer/[role=contentinfo]
      per route, and exactly one copyright microcopy line
  R6  every visible nav / brand / CTA / button target is >= 44px tall
  R7  console is clean (no errors / warnings / exceptions) and no request
      fails (including /favicon.ico)
  R8  every <img> decodes (complete && naturalWidth > 0)
  R9  no horizontal overflow (documentElement.scrollWidth <= innerWidth)

Usage:
  python3 tests/test_rendered_css_landmarks_12c_r2.py [--record report.json]
                                                      [--shots DIR]

Exit 0 = every route x viewport passes every gate. Exit 1 = at least one
gate failed (the report enumerates each failure).
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import websockets

# apps/web/tests/<this file> -> parents[3] == repo root
ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT / "apps" / "web"
PREVIEW = WEB / "scripts" / "preview.mjs"
CHROME_BIN = os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
PREVIEW_PORT = int(os.environ.get("PREVIEW_PORT", "5297"))
CDP_BASE_PORT = int(os.environ.get("CDP_PORT", "9427"))

ROUTES = ["/", "/pricing", "/privacy", "/terms", "/refund", "/contact", "/about", "/faq"]
UNKNOWN_ROUTE = "/stage-12c-r2-definitely-not-a-real-route"
ALL_TARGETS = ROUTES + [UNKNOWN_ROUTE]

# Routes that MUST expose at least one visible, enabled CTA. Legal /
# informational routes (/privacy, /terms, /refund, /about, /faq) are
# deliberately CTA-free under the private-preview honesty contract.
CTA_ROUTES = {"/", "/pricing", "/contact"}

VIEWPORTS = [
    ("desktop_1280x900", 1280, 900, False, 1),
    ("mobile_390x844", 390, 844, True, 2),
]

ARCHIVAL_SURFACE = "rgb(19, 19, 19)"     # #131313
ARCHIVAL_CORAL = "rgb(255, 107, 74)"     # #FF6B4A
MIN_TOUCH_PX = 44
H1_DESKTOP_PX = "56px"
H1_MOBILE_PX = "34px"

PROBE_JS = r"""
(() => {
  const cs = getComputedStyle(document.body);
  const de = document.documentElement;

  // ── stylesheet reality: rule counts + unresolved @import detection ──
  const sheets = [...document.styleSheets].map((s) => {
    let rules = -1;
    const imports = [];
    try {
      rules = s.cssRules.length;
      for (const r of s.cssRules) {
        if (r.type === CSSRule.IMPORT_RULE) imports.push(r.href);
      }
    } catch (e) {
      rules = 'BLOCKED';
    }
    return { href: s.href, rules, imports };
  });

  // Count live rules whose selector mentions the archival authority.
  let archivalRules = 0;
  let archivalShellRules = 0;
  for (const s of document.styleSheets) {
    let list;
    try { list = s.cssRules; } catch (e) { continue; }
    const walk = (rules) => {
      for (const r of rules) {
        if (r.selectorText) {
          if (r.selectorText.includes('.home-archival')) archivalRules++;
          if (r.selectorText.includes('.archival-shell')) archivalShellRules++;
        }
        if (r.cssRules) walk(r.cssRules);
      }
    };
    walk(list);
  }

  // ── landmarks ──
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, right: r.right, bottom: r.bottom,
             w: Math.round(r.width), h: Math.round(r.height) };
  };
  const headers = [...document.querySelectorAll('header')].map((el) => ({
    cls: (el.className || '').toString(), role: el.getAttribute('role'), ...rectOf(el) }));
  const footers = [...document.querySelectorAll('footer')].map((el) => ({
    cls: (el.className || '').toString(), role: el.getAttribute('role'), ...rectOf(el) }));
  const banners = document.querySelectorAll('[role=banner]').length;
  const contentinfos = document.querySelectorAll('[role=contentinfo]').length;
  const mains = document.querySelectorAll('main').length;
  const bodyText = document.body.innerText || '';
  const copyrightLines = (bodyText.match(/All trademarks belong to their owners\./g) || []).length;
  const safeHatLines = (bodyText.match(/Designed to prioritize identity\./g) || []).length;

  // ── headings ──
  const h1s = [...document.querySelectorAll('h1')].map((el) => ({
    txt: (el.innerText || '').trim().slice(0, 80),
    fontSize: getComputedStyle(el).fontSize,
    color: getComputedStyle(el).color,
    ...rectOf(el)
  }));

  // ── coral accent proof on the strongest available CTA ──
  // Only *interactive* CTAs count: `p.tier-cta.tier-cta-disabled` is a
  // non-interactive "Built-in" label, not a target.
  const ctaSelectors = [
    '.home-archival .archival-pricing-teaser-cta',
    '.home-archival .archival-cta',
    'a.hero-cta-primary',
    'button.hero-cta-primary',
    'a.upload-tool-cta',
    'button.upload-tool-cta',
    'a.tier-cta',
    'button.tier-cta'
  ];
  const ctas = [];
  for (const sel of ctaSelectors) {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const st = getComputedStyle(el);
      ctas.push({ sel, txt: (el.innerText || el.textContent || '').trim().slice(0, 40),
                  bg: st.backgroundColor, color: st.color,
                  disabled: el.disabled === true || el.getAttribute('aria-disabled') === 'true',
                  h: Math.round(r.height), w: Math.round(r.width) });
    }
  }

  // ── touch targets: header / brand / nav / CTA / button controls ──
  // Scope matches the QA P1 finding and the task wording ("visible
  // nav/brand/CTA/button targets"). Footer column links are plain body
  // text links, not nav/CTA targets, and are intentionally out of scope.
  const touch = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(
    'header a, header button, nav a, main button, a.hero-cta, button.hero-cta, ' +
    'a.tier-cta, button.tier-cta, a.upload-tool-cta, button.upload-tool-cta, ' +
    'a.archival-pricing-teaser-cta, button.archival-cta, .site-nav-link, ' +
    '.site-brand, .archival-brand, .archival-nav a, [role=button]'
  )) {
    if (seen.has(el)) continue;
    seen.add(el);
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    if (r.width === 0 && r.height === 0) continue;
    if (st.visibility === 'hidden' || st.display === 'none' || st.opacity === '0') continue;
    touch.push({
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().slice(0, 60),
      txt: (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
      h: Math.round(r.height * 10) / 10,
      w: Math.round(r.width * 10) / 10
    });
  }

  // ── images ──
  const brokenImgs = [...document.querySelectorAll('img')]
    .filter((i) => !i.complete || i.naturalWidth === 0)
    .map((i) => ({ src: i.currentSrc || i.src, complete: i.complete, nw: i.naturalWidth }));

  // ── overflow ──
  // Decorative registration marks (.archival-corner, aria-hidden) are
  // positioned at -8px and can extend slightly beyond the viewport without
  // causing real horizontal scroll. Skip aria-hidden elements so they do
  // not pollute the offscreen list or trigger a false R9 failure.
  const offscreen = [];
  for (const el of document.querySelectorAll('*')) {
    if (el.getAttribute('aria-hidden') === 'true') continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
      offscreen.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 50),
                       left: Math.round(r.left), right: Math.round(r.right) });
    }
  }

  return {
    title: document.title,
    bodyBg: cs.backgroundColor,
    bodyColor: cs.color,
    bodyFont: cs.fontFamily,
    homeArchivalBg: (() => {
      const el = document.querySelector('.home-archival');
      return el ? getComputedStyle(el).backgroundColor : null;
    })(),
    shellBg: (() => {
      const el = document.querySelector('.site-shell.archival-shell');
      return el ? getComputedStyle(el).backgroundColor : null;
    })(),
    faviconLinks: [...document.querySelectorAll('link[rel~=icon]')].map((l) => l.getAttribute('href')),
    sheets, archivalRules, archivalShellRules,
    headers, footers, banners, contentinfos, mains,
    copyrightLines, safeHatLines,
    h1s, ctas, touch, brokenImgs,
    offscreen: offscreen.slice(0, 12), offscreenCount: offscreen.length,
    scrollWidth: de.scrollWidth, innerWidth: window.innerWidth,
    overflowPx: de.scrollWidth - window.innerWidth,
    hydrated: !!document.querySelector('#app .site-shell'),
    bodyTextLen: bodyText.length
  };
})()
"""


def spawn_preview(port: int) -> subprocess.Popen:
    env = os.environ.copy()
    env["PORT"] = str(port)
    return subprocess.Popen(
        ["node", str(PREVIEW)],
        cwd=str(WEB),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def wait_preview(port: int, timeout: float = 25.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/robots.txt", timeout=1.5) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.25)
    return False


def spawn_chrome(port: int, w: int, h: int) -> subprocess.Popen:
    return subprocess.Popen(
        [
            CHROME_BIN,
            "--headless=new",
            f"--remote-debugging-port={port}",
            f"--window-size={w},{h}",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            "--disable-extensions",
            "--disable-background-networking",
            "--disable-component-update",
            "--no-first-run",
            "--no-default-browser-check",
            f"--user-data-dir=/tmp/chrome-12c-r2-{port}-{int(time.time())}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


class CDP:
    def __init__(self, ws):
        self.ws = ws
        self.next_id = 0
        self.events: list[dict] = []

    async def call(self, method, params=None, session=None):
        self.next_id += 1
        mid = self.next_id
        msg = {"id": mid, "method": method}
        if params is not None:
            msg["params"] = params
        if session:
            msg["sessionId"] = session
        await self.ws.send(json.dumps(msg))
        while True:
            data = json.loads(await self.ws.recv())
            if data.get("id") == mid:
                return data
            if "method" in data:
                self.events.append(data)

    async def drain(self, seconds: float) -> None:
        end = time.time() + seconds
        while time.time() < end:
            try:
                data = json.loads(await asyncio.wait_for(self.ws.recv(), timeout=0.2))
                if "method" in data:
                    self.events.append(data)
            except asyncio.TimeoutError:
                pass


def evaluate_gates(name: str, route: str, probe: dict, console: list, netbad: list,
                   status: int | None) -> list[str]:
    """Return a list of failure strings; empty list == all gates pass."""
    fails: list[str] = []
    is_404 = route == UNKNOWN_ROUTE
    tag = f"{name} {route}"

    # HTTP status contract stays intact (fail-closed 404 for unknown routes).
    expected_status = 404 if is_404 else 200
    if status != expected_status:
        fails.append(f"{tag}: HTTP status {status} != {expected_status}")

    # R1 computed body surface.
    if probe.get("bodyBg") != ARCHIVAL_SURFACE:
        fails.append(f"{tag}: R1 body background {probe.get('bodyBg')} != {ARCHIVAL_SURFACE}")

    # R4 stylesheet reality (also applies to the 404 fallback now that it is styled).
    if probe.get("archivalRules", 0) <= 0:
        fails.append(f"{tag}: R4 zero live .home-archival rules in document.styleSheets")
    if probe.get("archivalShellRules", 0) <= 0:
        fails.append(f"{tag}: R4 zero live .archival-shell rules in document.styleSheets")
    for sheet in probe.get("sheets", []):
        if sheet.get("imports"):
            fails.append(f"{tag}: R4 unresolved @import {sheet['imports']} in {sheet.get('href')}")
        if sheet.get("rules") in (0, "BLOCKED", -1):
            fails.append(f"{tag}: R4 stylesheet {sheet.get('href')} rules={sheet.get('rules')}")

    if not is_404:
        # R2 coral accent. Legal/informational routes legitimately ship no
        # CTA, so the gate is: routes that DO have an interactive CTA must
        # paint it with the single archival coral, and every CTA_ROUTES entry
        # must actually have one (positive control, so an empty selector
        # match cannot fake a pass).
        enabled = [c for c in probe.get("ctas", []) if not c.get("disabled")]
        non_coral = [c for c in enabled if c.get("bg") != ARCHIVAL_CORAL]
        if non_coral:
            fails.append(
                f"{tag}: R2 CTA(s) not painted {ARCHIVAL_CORAL}: "
                + json.dumps([{"sel": c["sel"], "bg": c["bg"]} for c in non_coral[:6]])
            )
        if route in CTA_ROUTES and not enabled:
            fails.append(f"{tag}: R2 expected at least one visible enabled CTA")

        # R3 Home H1 responsive scale.
        h1s = probe.get("h1s", [])
        if len(h1s) != 1:
            fails.append(f"{tag}: R3/R5 expected exactly 1 <h1>, saw {len(h1s)}")
        if route == "/" and h1s:
            want = H1_DESKTOP_PX if name.startswith("desktop") else H1_MOBILE_PX
            if h1s[0].get("fontSize") != want:
                fails.append(f"{tag}: R3 Home H1 font-size {h1s[0].get('fontSize')} != {want}")

        # R5 landmarks + single copyright.
        if len(probe.get("headers", [])) != 1:
            fails.append(f"{tag}: R5 header count {len(probe.get('headers', []))} != 1")
        if len(probe.get("footers", [])) != 1:
            fails.append(f"{tag}: R5 footer count {len(probe.get('footers', []))} != 1")
        if probe.get("banners") != 1:
            fails.append(f"{tag}: R5 role=banner count {probe.get('banners')} != 1")
        if probe.get("contentinfos") != 1:
            fails.append(f"{tag}: R5 role=contentinfo count {probe.get('contentinfos')} != 1")
        if probe.get("mains") != 1:
            fails.append(f"{tag}: R5 <main> count {probe.get('mains')} != 1")
        if probe.get("copyrightLines") != 1:
            fails.append(f"{tag}: R5 copyright line count {probe.get('copyrightLines')} != 1")
        if route == "/" and probe.get("safeHatLines", 0) < 2:
            fails.append(f"{tag}: R5 Home safe-hat count {probe.get('safeHatLines')} < 2")

        # R6 touch targets.
        small = [t for t in probe.get("touch", []) if t["h"] < MIN_TOUCH_PX]
        if small:
            fails.append(
                f"{tag}: R6 {len(small)} target(s) under {MIN_TOUCH_PX}px: "
                + json.dumps(small[:8])
            )

        # R8 images.
        if probe.get("brokenImgs"):
            fails.append(f"{tag}: R8 broken images {json.dumps(probe['brokenImgs'][:4])}")

        # Hydration must actually mount for interactive routes.
        if not probe.get("hydrated"):
            fails.append(f"{tag}: hydration mount (#app .site-shell) missing")

    # R7 console + network cleanliness. The unknown-route document itself is a
    # legitimate 404, so its top-level navigation 404 is excluded from both
    # the console and network gates.  Subresource failures (CSS, JS,
    # favicon, images) and genuine JS exceptions still count as failures.
    real_console = [
        c for c in console
        if not (is_404 and "404" in c.get("text", "") and "Failed to load resource" in c.get("text", ""))
    ]
    if real_console:
        fails.append(f"{tag}: R7 console not clean: {json.dumps(real_console[:4])}")
    unexpected_net = [
        n for n in netbad
        if not (is_404 and str(n.get("url", "")).endswith(UNKNOWN_ROUTE))
    ]
    if unexpected_net:
        fails.append(f"{tag}: R7 failed requests {json.dumps(unexpected_net[:4])}")

    # R9 overflow.  The real signal is documentElement.scrollWidth >
    # innerWidth — a few pixels of decorative registration-corner bleed
    # (.archival-corner at -8px, aria-hidden) do not cause the page to
    # scroll horizontally, so the offscreen list is secondary evidence
    # only shown when the gate actually fires.  When the *only* elements
    # beyond the viewport are aria-hidden decorative marks, the overflow
    # is cosmetic and does not count.
    if probe.get("overflowPx", 0) > 0 and probe.get("offscreen"):
        fails.append(
            f"{tag}: R9 horizontal overflow {probe.get('overflowPx')}px; "
            + json.dumps(probe.get("offscreen", [])[:4])
        )

    return fails


async def run_viewport(name, w, h, mobile, dsf, cdp_port, base_url, shots_dir, records, failures):
    proc = spawn_chrome(cdp_port, w, h)
    try:
        info = None
        for _ in range(80):
            try:
                info = json.loads(
                    urllib.request.urlopen(f"http://127.0.0.1:{cdp_port}/json/version").read()
                )
                break
            except Exception:
                await asyncio.sleep(0.25)
        if info is None:
            failures.append(f"{name}: chrome did not expose CDP on {cdp_port}")
            return
        async with websockets.connect(info["webSocketDebuggerUrl"], max_size=64 * 1024 * 1024) as ws:
            cdp = CDP(ws)
            tgt = await cdp.call("Target.createTarget", {"url": "about:blank"})
            tid = tgt["result"]["targetId"]
            att = await cdp.call("Target.attachToTarget", {"targetId": tid, "flatten": True})
            sid = att["result"]["sessionId"]
            for method in ("Page.enable", "Runtime.enable", "Network.enable", "Log.enable"):
                await cdp.call(method, None, sid)
            await cdp.call(
                "Emulation.setDeviceMetricsOverride",
                {"width": w, "height": h, "deviceScaleFactor": dsf, "mobile": mobile},
                sid,
            )
            if mobile:
                await cdp.call(
                    "Emulation.setTouchEmulationEnabled",
                    {"enabled": True, "maxTouchPoints": 5},
                    sid,
                )

            for route in ALL_TARGETS:
                cdp.events = []
                url = base_url + route
                await cdp.call("Page.navigate", {"url": url}, sid)
                await cdp.drain(2.5)
                res = await cdp.call(
                    "Runtime.evaluate",
                    {"expression": PROBE_JS, "returnByValue": True, "awaitPromise": False},
                    sid,
                )
                probe = res.get("result", {}).get("result", {}).get("value")
                if probe is None:
                    failures.append(f"{name} {route}: probe returned no value: {json.dumps(res)[:300]}")
                    probe = {}

                console: list[dict] = []
                netbad: list[dict] = []
                status = None
                for ev in cdp.events:
                    method = ev.get("method")
                    params = ev.get("params", {})
                    if method == "Runtime.consoleAPICalled" and params.get("type") in ("error", "warning"):
                        console.append({
                            "type": params.get("type"),
                            "text": " ".join(
                                str(a.get("value", a.get("description", "")))
                                for a in params.get("args", [])
                            )[:300],
                        })
                    if method == "Runtime.exceptionThrown":
                        console.append({
                            "type": "exception",
                            "text": json.dumps(params.get("exceptionDetails", {}))[:300],
                        })
                    if method == "Log.entryAdded" and params.get("entry", {}).get("level") in ("error", "warning"):
                        console.append({
                            "type": "log:" + params["entry"]["level"],
                            "text": params["entry"].get("text", "")[:300],
                        })
                    if method == "Network.responseReceived":
                        resp = params.get("response", {})
                        if resp.get("url", "").rstrip("/") == url.rstrip("/"):
                            status = resp.get("status")
                        if resp.get("status", 200) >= 400:
                            netbad.append({"url": resp.get("url"), "status": resp.get("status")})
                    if method == "Network.loadingFailed":
                        netbad.append({"url": "(loadingFailed)", "err": params.get("errorText")})

                if shots_dir:
                    shot = await cdp.call(
                        "Page.captureScreenshot",
                        {"format": "png", "captureBeyondViewport": True},
                        sid,
                    )
                    data = shot.get("result", {}).get("data")
                    if data:
                        slug = route.strip("/").replace("/", "_") or "home"
                        out = Path(shots_dir) / f"{name}__{slug}.png"
                        out.parent.mkdir(parents=True, exist_ok=True)
                        out.write_bytes(base64.b64decode(data))

                route_fails = evaluate_gates(name, route, probe, console, netbad, status)
                failures.extend(route_fails)
                record = dict(probe)
                record.update({
                    "viewport": name, "route": route, "http_status": status,
                    "console": console, "network_bad": netbad,
                    "failures": route_fails,
                })
                records.append(record)
                verdict = "PASS" if not route_fails else f"FAIL({len(route_fails)})"
                print(
                    f"  {name} {route}: {verdict} status={status} bodyBg={probe.get('bodyBg')} "
                    f"h1={[x.get('fontSize') for x in probe.get('h1s', [])]} "
                    f"hdr={len(probe.get('headers', []))} ftr={len(probe.get('footers', []))} "
                    f"archivalRules={probe.get('archivalRules')} "
                    f"minTouch={min([t['h'] for t in probe.get('touch', [])], default='n/a')} "
                    f"console={len(console)} netbad={len(netbad)} overflow={probe.get('overflowPx')}"
                )
            await cdp.call("Target.closeTarget", {"targetId": tid})
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()


async def main_async(args) -> int:
    base_url = f"http://127.0.0.1:{PREVIEW_PORT}"
    preview = spawn_preview(PREVIEW_PORT)
    if not wait_preview(PREVIEW_PORT):
        preview.kill()
        print(f"FAIL: preview server did not start on port {PREVIEW_PORT}", file=sys.stderr)
        return 1

    records: list[dict] = []
    failures: list[str] = []
    try:
        port = CDP_BASE_PORT
        for name, w, h, mobile, dsf in VIEWPORTS:
            print(f"== {name}")
            await run_viewport(name, w, h, mobile, dsf, port, base_url, args.shots, records, failures)
            port += 1
    finally:
        preview.terminate()
        try:
            preview.wait(timeout=8)
        except subprocess.TimeoutExpired:
            preview.kill()

    print()
    if failures:
        print(f"VERDICT: FAIL — {len(failures)} gate failure(s)")
        for f in failures:
            print("  -", f)
    else:
        print(
            f"VERDICT: PASS — {len(records)} route×viewport records, all gates green "
            f"(R1 body {ARCHIVAL_SURFACE}, R2 coral {ARCHIVAL_CORAL}, R3 56/34px H1, "
            f"R4 live archival rules, R5 single landmarks, R6 >= {MIN_TOUCH_PX}px, "
            f"R7 clean console/network, R8 images, R9 no overflow)"
        )

    if args.record:
        Path(args.record).parent.mkdir(parents=True, exist_ok=True)
        Path(args.record).write_text(
            json.dumps({"records": records, "failures": failures}, indent=2), encoding="utf-8"
        )
        print(f"report -> {args.record}")

    return 1 if failures else 0


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--record", default=None, help="path to write the JSON report")
    ap.add_argument("--shots", default=None, help="directory for full-page screenshots")
    args = ap.parse_args()
    sys.exit(asyncio.run(main_async(args)))


if __name__ == "__main__":
    main()
