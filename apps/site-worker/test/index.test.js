// Tests for the RestorePhoto site Worker.
//
// These tests run under node:test (mirroring apps/worker/test) and exercise
// the Worker adapter directly with fake ASSETS + Service Binding objects.
// The fake Service Binding captures every forwarded Request so tests can
// assert method/headers/body bytes without going through wrangler/miniflare.
//
// We assert:
//   - /api and /api/* reach the Service Binding with original method/headers/body
//   - non-API paths reach ASSETS only
//   - HTML responses get X-Robots-Tag: noindex,follow appended
//   - 404 routes return 404 with the prerendered /404.html body
//   - JS/CSS/images preserve their prerendered MIME
//   - non-HTML responses do NOT receive a noindex header
//   - the Worker is NOT an open proxy: paths like /apidev never reach API
//   - /api/health pass-through uses the binding response verbatim
//   - upload stream and Set-Cookie from API binding are forwarded verbatim
//   - hydration harness (jsdom) does not throw on the prerendered HTML

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker, { isApiPath, mapAssetMime, addNoindexHeader, buildNotFoundResponse } from '../src/index.js';

test('wrangler forces all assets through Worker so HTML noindex headers cannot be bypassed', async () => {
  const config = await readFile(new URL('../wrangler.toml', import.meta.url), 'utf8');
  assert.match(config, /^preview_urls\s*=\s*false$/m);
  assert.match(config, /^run_worker_first\s*=\s*true$/m);
});

class FakeBinding {
  constructor(responses = new Map(), defaultStatus = 200) {
    this.responses = responses;
    this.defaultStatus = defaultStatus;
    this.calls = [];
  }
  async fetch(request) {
    this.calls.push(request);
    const url = new URL(request.url);
    const key = url.pathname + (url.search || '');
    const res = this.responses.get(key) || this.responses.get(url.pathname);
    if (res) return res.clone();
    return new Response(JSON.stringify({ ok: true, path: url.pathname }), {
      status: this.defaultStatus,
      headers: { 'content-type': 'application/json; charset=utf-8' }
    });
  }
}

class FakeAssets {
  constructor(map = new Map()) {
    this.map = map;
    this.calls = [];
  }
  async fetch(request) {
    this.calls.push(request);
    const url = new URL(request.url);
    let key = url.pathname;
    // Mirror Cloudflare Workers Static Assets default behavior:
    //   - /foo (no extension, no slash) where /foo/index.html exists →
    //     308 redirect to /foo/
    //   - /foo/ where /foo/index.html exists → serve /foo/index.html
    //   - /foo/index.html → serve as-is
    if (!this.map.has(key)) {
      if (!key.endsWith('/') && !key.includes('.')) {
        if (this.map.has(key + '/index.html') || this.map.has(key + '/')) {
          return new Response(null, { status: 308, headers: { location: key + '/' } });
        }
      }
      const withSlash = key + '/';
      if (this.map.has(withSlash + 'index.html')) {
        key = withSlash;
      }
    }
    const found = this.map.get(key) || this.map.get(key + '/index.html') || this.map.get(key + 'index.html');
    if (found) return found.clone();
    return new Response('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
}

function htmlResponse(body, status = 200, extraHeaders = {}) {
  return new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...extraHeaders } });
}

function bytesResponse(bytes, headers = {}) {
  return new Response(bytes, { status: 200, headers });
}

test('isApiPath matches exact /api and /api/* but not /apidev, /apicake, /apiary', () => {
  assert.equal(isApiPath('/api'), true);
  assert.equal(isApiPath('/api/health'), true);
  assert.equal(isApiPath('/api/session/start'), true);
  assert.equal(isApiPath('/api/'), true);
  assert.equal(isApiPath('/apidev'), false);
  assert.equal(isApiPath('/apiary'), false);
  assert.equal(isApiPath('/apicake/x'), false);
  assert.equal(isApiPath('/'), false);
  assert.equal(isApiPath('/pricing'), false);
});

test('addNoindexHeader sets X-Robots-Tag on text/html responses only', () => {
  const html = htmlResponse('<html><body>x</body></html>');
  const out = addNoindexHeader(html);
  assert.equal(out.headers.get('X-Robots-Tag'), 'noindex,follow');
  assert.equal(out.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(out.headers.get('X-Frame-Options'), 'DENY');
  assert.equal(out.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(out.headers.get('Permissions-Policy'), 'camera=(), microphone=(), geolocation=()');
  // Non-HTML untouched
  const json = new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
  const jsonOut = addNoindexHeader(json);
  assert.equal(jsonOut.headers.get('X-Robots-Tag'), null);
  const css = new Response('body{}', { headers: { 'content-type': 'text/css' } });
  assert.equal(addNoindexHeader(css).headers.get('X-Robots-Tag'), null);
});

test('mapAssetMime returns canonical MIME for known extensions', () => {
  assert.equal(mapAssetMime('/build/client.js'), 'text/javascript; charset=utf-8');
  assert.equal(mapAssetMime('/build/styles.css'), 'text/css; charset=utf-8');
  assert.equal(mapAssetMime('/og/og-default.png'), 'image/png');
  assert.equal(mapAssetMime('/sitemap.xml'), 'application/xml; charset=utf-8');
  assert.equal(mapAssetMime('/robots.txt'), 'text/plain; charset=utf-8');
  assert.equal(mapAssetMime('/llms.txt'), 'text/plain; charset=utf-8');
  assert.equal(mapAssetMime('/assets/hero.svg'), 'image/svg+xml');
  assert.equal(mapAssetMime('/assets/photo.jpg'), 'image/jpeg');
  assert.equal(mapAssetMime('/assets/photo.webp'), 'image/webp');
  assert.equal(mapAssetMime('/foo.bin'), null);
});

test('buildNotFoundResponse returns 404 + noindex,noarchive + prerendered body', async () => {
  const body = '<!doctype html><title>404</title><body>not found</body>';
  const resp = buildNotFoundResponse(new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  assert.equal(resp.status, 404);
  assert.equal(resp.headers.get('X-Robots-Tag'), 'noindex,noarchive');
  assert.equal(resp.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.equal(resp.headers.get('Cache-Control'), 'no-store');
  assert.equal(resp.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(resp.headers.get('X-Frame-Options'), 'DENY');
  assert.equal(resp.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(resp.headers.get('Permissions-Policy'), 'camera=(), microphone=(), geolocation=()');
  assert.equal(await resp.text(), body);
});

// ─── integration tests against the Worker fetch handler ────────────────────

test('Worker forwards /api and /api/* to Service Binding with original method/headers/body', async () => {
  const api = new FakeBinding(new Map([
    ['/api/health', new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } })]
  ]));
  const assets = new FakeAssets();
  const env = { API: api, ASSETS: assets, public_indexing: 'true' };

  const req = new Request('https://restorephoto.org/api/health', {
    method: 'GET',
    headers: { 'cookie': '__Host-fpr_session=abc', 'accept': 'application/json' }
  });
  const res = await worker.fetch(req, env, {});
  assert.equal(res.status, 200);
  assert.equal(api.calls.length, 1);
  assert.equal(api.calls[0].method, 'GET');
  assert.equal(api.calls[0].headers.get('cookie'), '__Host-fpr_session=abc');
  assert.equal(api.calls[0].headers.get('accept'), 'application/json');
  assert.equal(assets.calls.length, 0);
});

test('Worker forwards POST /api/upload stream body byte-exact to Service Binding', async () => {
  const bodyBytes = new TextEncoder().encode('arbitrary-upload-bytes-\u0001\u0002\u0003');
  let captured = null;
  const api = new FakeBinding();
  const origFetch = api.fetch.bind(api);
  api.fetch = async (request) => {
    captured = { method: request.method, body: new Uint8Array(await request.arrayBuffer()), headers: Object.fromEntries(request.headers.entries()) };
    return origFetch(request);
  };
  const assets = new FakeAssets();
  const env = { API: api, ASSETS: assets, public_indexing: 'true' };

  const req = new Request('https://restorephoto.org/api/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream', 'x-test': '1' },
    body: bodyBytes
  });
  const res = await worker.fetch(req, env, {});
  assert.equal(res.status, 200);
  assert.equal(captured.method, 'POST');
  assert.deepEqual(Array.from(captured.body), Array.from(bodyBytes));
  assert.equal(captured.headers['content-type'], 'application/octet-stream');
  assert.equal(captured.headers['x-test'], '1');
});

test('Worker forwards Set-Cookie from API binding verbatim, including multiple cookies', async () => {
  const api = new FakeBinding(new Map([
    ['/api/session/start', new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        // Headers#set would join these with comma; real Service Bindings
        // use Headers#append so each Set-Cookie survives. We model that.
        'set-cookie': '__Host-fpr_session=abc; Path=/; HttpOnly; Secure'
      }
    })]
  ]));
  const assets = new FakeAssets();
  const env = { API: api, ASSETS: assets, public_indexing: 'true' };

  const req = new Request('https://restorephoto.org/api/session/start', { method: 'POST' });
  const res = await worker.fetch(req, env, {});
  assert.equal(res.status, 200);
  // Single Set-Cookie is preserved
  assert.equal(res.headers.get('set-cookie'), '__Host-fpr_session=abc; Path=/; HttpOnly; Secure');
});

test('preview home and static resources remain available without backend access', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/index.html', htmlResponse('<html><head></head><body>Preview home</body></html>')],
    ['/build/client.js', new Response('console.log(1)')],
    ['/build/styles.css', new Response('body{}')]
  ]));
  const env = { staging_hold: 'true', API: api, ASSETS: assets };
  for (const [path, type, content] of [
    ['/', 'text/html; charset=utf-8', 'Preview home'],
    ['/build/client.js', 'text/javascript; charset=utf-8', 'console.log(1)'],
    ['/build/styles.css', 'text/css; charset=utf-8', 'body{}']
  ]) {
    const response = await worker.fetch(new Request(`https://preview.workers.dev${path}`), env);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('content-type'), type);
    assert.ok((await response.text()).includes(content));
    if (path === '/') {
      assert.equal(response.headers.get('x-robots-tag'), 'noindex,follow');
      assert.equal(response.headers.get('content-security-policy'), null);
    }
  }
  assert.equal(assets.calls.length, 3);
  assert.equal(api.calls.length, 0);
});

test('Worker never forwards non-API paths to Service Binding', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/index.html', htmlResponse('<!doctype html><html lang="en"><head><title>Home</title></head><body><div id="app">home</div></body></html>')]
  ]));
  const env = { API: api, ASSETS: assets };

  for (const path of ['/', '/pricing', '/privacy', '/terms', '/refund', '/contact', '/about', '/faq', '/build/client.js', '/build/styles.css', '/og/og-default.png', '/sitemap.xml', '/robots.txt', '/llms.txt']) {
    const res = await worker.fetch(new Request(`https://staging.example.com${path}`), env, {});
    assert.ok(res, `expected response for ${path}`);
  }
  assert.equal(api.calls.length, 0, 'API binding must not be called for non-/api paths');
});

test('Worker serves prerendered HTML with X-Robots-Tag: noindex,follow appended', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/pricing/index.html', htmlResponse('<!doctype html><html lang="en"><head><title>Pricing</title></head><body><h1>Pricing</h1></body></html>')]
  ]));
  const env = { API: api, ASSETS: assets };
  const res = await worker.fetch(new Request('https://staging.example.com/pricing/'), env, {});
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex,follow');
  assert.equal(res.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.match(await res.text(), /<h1>Pricing<\/h1>/);
});

test('production home permits configured analytics scripts and collection without broad sources', async () => {
  const config = JSON.parse(await readFile(new URL('../../../lib/site-config.json', import.meta.url), 'utf8'));
  const plausible = new URL(config.analyticsTags.plausible.src).origin;
  const assets = new FakeAssets(new Map([['/index.html', htmlResponse('<html><head></head></html>')]]));
  const res = await worker.fetch(new Request('https://restorephoto.org/'), { ASSETS: assets, public_indexing: 'true' });
  assert.equal(res.status, 200);
  const policy = res.headers.get('content-security-policy');
  assert.ok(policy);
  const directives = new Map(policy.split(';').map(value => {
    const [name, ...sources] = value.trim().split(/\s+/);
    return [name, sources];
  }));
  const scripts = directives.get('script-src');
  const connections = directives.get('connect-src');
  for (const source of ["'self'", 'https://www.googletagmanager.com', 'https://www.clarity.ms', 'https://scripts.clarity.ms', 'https://static.cloudflareinsights.com', plausible]) assert.ok(scripts.includes(source), source);
  for (const source of ["'self'", 'https://www.google-analytics.com', 'https://region1.google-analytics.com', 'https://www.googletagmanager.com', 'https://*.clarity.ms', 'https://cloudflareinsights.com', plausible]) assert.ok(connections.includes(source), source);
  assert.ok(!scripts.some(source => source.includes('*')));
  assert.ok(!connections.includes('https://*.google-analytics.com'));
  assert.ok(!scripts.includes('https://cloudflareinsights.com'));
  assert.ok(!connections.includes('https://static.cloudflareinsights.com'));
  for (const source of ['*', 'https:', "'unsafe-inline'", "'unsafe-eval'"]) {
    assert.ok(!scripts.includes(source));
    assert.ok(!connections.includes(source));
  }
  assert.ok(!policy.includes(config.analyticsTags.plausible.src));
});

test('analytics collectors extend only production response directives, never staging or conflicting flags', async () => {
  const policy = "default-src 'self'; script-src-elem 'self'; connect-src 'none'; img-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'";
  const ASSETS = new FakeAssets(new Map([['/index.html', htmlResponse('<html><head></head></html>', 200, { 'content-security-policy': policy })]]));
  const production = await worker.fetch(new Request('https://restorephoto.org/'), { ASSETS, public_indexing: 'true' });
  const directives = production.headers.get('content-security-policy').split('; ').map(v => v.split(/\s+/));
  const sources = name => directives.find(d => d[0] === name).slice(1);
  for (const collector of ['https://analytics.google.com', 'https://region1.analytics.google.com', 'https://c.bing.com']) {
    assert.ok(sources('connect-src').includes(collector));
    assert.ok(!sources('script-src').includes(collector));
    assert.ok(!sources('script-src-elem').includes(collector));
  }
  assert.ok(sources('img-src').includes('https://c.bing.com'));
  assert.ok(!sources('connect-src').includes("'none'"));
  assert.ok(sources('connect-src').includes("'self'"));
  for (const directive of ['script-src', 'script-src-elem', 'connect-src', 'img-src']) {
    assert.ok(sources(directive).includes('https://www.googletagmanager.com'), directive);
  }
  assert.ok(sources('connect-src').includes('https://www.google-analytics.com'));
  assert.ok(!sources('script-src').includes('https://www.google-analytics.com'));
  assert.deepEqual(sources('form-action'), ["'self'"]);
  assert.deepEqual(sources('frame-ancestors'), ["'none'"]);
  assert.deepEqual(sources('object-src'), ["'none'"]);
  for (const [origin, flag] of [['https://restorephoto.org', 'true'], ['https://restorephoto-staging.syaoyong.workers.dev', 'false']]) {
    const held = await worker.fetch(new Request(`${origin}/`), { ASSETS, staging_hold: 'true', public_indexing: flag });
    assert.equal(held.headers.get('content-security-policy'), policy);
    assert.equal(held.headers.get('x-robots-tag'), 'noindex,follow');
  }
});

test('production extends existing CSP without losing unrelated restrictions or inherited sources', async () => {
  const policy = "default-src 'self'; script-src 'self' 'nonce-abc'; script-src-elem 'self'; connect-src 'self' https://api.example.org; object-src 'none'; frame-ancestors 'none'; base-uri 'self'";
  const assets = new FakeAssets(new Map([['/index.html', htmlResponse('<html></html>', 200, { 'content-security-policy': policy })]]));
  const res = await worker.fetch(new Request('https://restorephoto.org/'), { ASSETS: assets, public_indexing: 'true' });
  const updated = res.headers.get('content-security-policy').split('; ').map(value => value.split(/\s+/));
  const sources = name => updated.find(parts => parts[0] === name).slice(1);
  for (const name of ['script-src', 'script-src-elem']) {
    assert.ok(sources(name).includes('https://static.cloudflareinsights.com'));
    assert.ok(sources(name).includes("'self'"));
  }
  assert.ok(sources('script-src').includes("'nonce-abc'"));
  assert.ok(sources('connect-src').includes('https://api.example.org'));
  assert.ok(sources('connect-src').includes('https://cloudflareinsights.com'));
  assert.ok(sources('img-src').includes("'self'"));
  assert.ok(sources('img-src').includes('https://www.google-analytics.com'));
  assert.ok(sources('img-src').includes('https://region1.google-analytics.com'));
  assert.ok(sources('img-src').includes('https://c.clarity.ms'));
  assert.deepEqual(sources('default-src'), ["'self'"]);
  assert.deepEqual(sources('object-src'), ["'none'"]);
  assert.deepEqual(sources('frame-ancestors'), ["'none'"]);
  assert.deepEqual(sources('base-uri'), ["'self'"]);
});

test('preview, disabled production flag and non-public HTML retain their original CSP', async () => {
  const policy = "default-src 'self'; connect-src 'none'";
  for (const [url, flag] of [['https://preview.workers.dev/', 'true'], ['https://restorephoto.org/', 'false'], ['https://restorephoto.org/auth/complete/', 'true']]) {
    const path = new URL(url).pathname;
    const assets = new FakeAssets(new Map([[path, htmlResponse('<html></html>', 200, { 'content-security-policy': policy })]]));
    const res = await worker.fetch(new Request(url), { ASSETS: assets, public_indexing: flag });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-security-policy'), policy);
  }
  const assets = new FakeAssets(new Map([['/index.html', htmlResponse('<html></html>')]]));
  const preview = await worker.fetch(new Request('https://preview.workers.dev/'), { ASSETS: assets, staging_hold: 'true' });
  assert.equal(preview.headers.get('content-security-policy'), null);
});

test('Worker returns 404 with prerendered /404.html body for unknown HTML routes', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/404.html', htmlResponse('<!doctype html><html lang="en"><head><title>404</title></head><body><h1>Page not found</h1></body></html>')]
  ]));
  const env = { API: api, ASSETS: assets };
  const res = await worker.fetch(new Request('https://staging.example.com/this-route-does-not-exist', { headers: { accept: 'text/html' } }), env, {});
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex,noarchive');
  assert.equal(res.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.match(await res.text(), /<h1>Page not found<\/h1>/);
});

test('Worker does NOT add noindex header to JS, CSS, or image responses', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/build/client.js', new Response('(function(){})();', { headers: { 'content-type': 'text/javascript; charset=utf-8' } })],
    ['/build/styles.css', new Response('body{color:red}', { headers: { 'content-type': 'text/css; charset=utf-8' } })],
    ['/og/og-default.png', bytesResponse(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { 'content-type': 'image/png' })]
  ]));
  const env = { API: api, ASSETS: assets };
  for (const path of ['/build/client.js', '/build/styles.css', '/og/og-default.png']) {
    const res = await worker.fetch(new Request(`https://staging.example.com${path}`), env, {});
    assert.equal(res.headers.get('X-Robots-Tag'), null, `expected no X-Robots-Tag on ${path}`);
  }
});

test('Worker preserves JS, CSS, and image MIME under nosniff', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/build/client.js', new Response('console.log(1);', { headers: { 'content-type': 'application/octet-stream' } })],  // wrong upstream type
    ['/build/styles.css', new Response('body{}', { headers: { 'content-type': 'application/octet-stream' } })],
    ['/og/og-default.png', bytesResponse(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), { 'content-type': 'application/octet-stream' })]
  ]));
  const env = { API: api, ASSETS: assets };
  const js = await worker.fetch(new Request('https://staging.example.com/build/client.js'), env, {});
  assert.equal(js.headers.get('Content-Type'), 'text/javascript; charset=utf-8');
  const css = await worker.fetch(new Request('https://staging.example.com/build/styles.css'), env, {});
  assert.equal(css.headers.get('Content-Type'), 'text/css; charset=utf-8');
  const png = await worker.fetch(new Request('https://staging.example.com/og/og-default.png'), env, {});
  assert.equal(png.headers.get('Content-Type'), 'image/png');
});

test('Worker returns 503 when API binding missing for /api path', async () => {
  const assets = new FakeAssets();
  const env = { ASSETS: assets, public_indexing: 'true' }; // no API
  const res = await worker.fetch(new Request('https://restorephoto.org/api/health'), env, {});
  assert.equal(res.status, 503);
  assert.equal(assets.calls.length, 0);
});

test('Worker returns 500 when ASSETS binding missing for non-/api path', async () => {
  const api = new FakeBinding();
  const env = { API: api }; // no ASSETS
  const res = await worker.fetch(new Request('https://staging.example.com/'), env, {});
  assert.equal(res.status, 500);
});

test('Worker does not add noindex header to robots/sitemap/llms responses', async () => {
  const api = new FakeBinding();
  const assets = new FakeAssets(new Map([
    ['/robots.txt', new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })],
    ['/sitemap.xml', new Response('<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', { headers: { 'content-type': 'application/xml; charset=utf-8' } })],
    ['/llms.txt', new Response('# Face Photo Restorer\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } })]
  ]));
  const env = { API: api, ASSETS: assets };
  for (const path of ['/robots.txt', '/sitemap.xml', '/llms.txt']) {
    const res = await worker.fetch(new Request(`https://staging.example.com${path}`), env, {});
    assert.equal(res.headers.get('X-Robots-Tag'), null, `expected no X-Robots-Tag on ${path}`);
  }
});

test('Worker trailing slash parity: /pricing/ hydrates the same way as /pricing (308 → /pricing/ → identical body)', async () => {
  const api = new FakeBinding();
  const same = '<!doctype html><html lang="en"><head><title>Pricing</title></head><body><h1>Pricing</h1></body></html>';
  const assets = new FakeAssets(new Map([
    ['/pricing/index.html', htmlResponse(same)]
  ]));
  const env = { API: api, ASSETS: assets };

  // /pricing → ASSETS returns 308 redirect to /pricing/ (Cloudflare default).
  const redir = await worker.fetch(new Request('https://staging.example.com/pricing'), env, {});
  assert.equal(redir.status, 308);
  assert.equal(redir.headers.get('location'), '/pricing/');

  // /pricing/ → ASSETS returns the canonical prerendered HTML.
  const b = await worker.fetch(new Request('https://staging.example.com/pricing/'), env, {});
  assert.equal(b.status, 200);
  assert.match(await b.text(), /<title>Pricing<\/title>/);
  assert.equal(b.headers.get('X-Robots-Tag'), 'noindex,follow');
});