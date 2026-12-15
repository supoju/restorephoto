import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/index.js';
const paths = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/auth/complete/'];

test('known aliases and production www/http converge in one 308 with query preserved', async () => {
  for (const origin of ['https://restorephoto.org', 'http://restorephoto.org', 'https://www.restorephoto.org', 'http://www.restorephoto.org', 'https://preview.workers.dev']) {
    for (const path of paths) {
      for (const alias of new Set([path, path === '/' ? '/index.html' : path.slice(0, -1), `${path}index.html`])) {
        const canonicalOrigin = origin.includes('restorephoto.org') ? 'https://restorephoto.org' : origin;
        if (origin === canonicalOrigin && alias === path) continue;
        const res = await worker.fetch(new Request(`${origin}${alias}?utm_source=x&return_to=%2Fpricing%2F`), { ASSETS: { fetch() { throw new Error('redirect must precede ASSETS'); } } });
        assert.equal(res.status, 308);
        assert.equal(new URL(res.headers.get('location'), origin).href, `${canonicalOrigin}${path}?utm_source=x&return_to=%2Fpricing%2F`);
        assert.equal(res.headers.get('x-robots-tag'), null, 'canonical redirects must not emit a conflicting noindex directive');
      }
    }
  }
});

test('API precedes redirects; original Request and every response field except robots survive', async () => {
  for (const path of ['/api', '/api/', '/api/upload', '/api/oauth/callback?state=a%2Bb']) {
    for (const status of [200, 201, 302, 401, 500]) {
      const req = new Request(`http://www.restorephoto.org${path}`, { method: 'POST', headers: { cookie: 'session=test', 'content-type': 'application/octet-stream' }, body: new Uint8Array([0, 255, 1]) });
      const headers = new Headers({ 'cache-control': 'private, no-store', 'content-type': 'application/json', location: '/original', 'content-length': '3' });
      headers.append('set-cookie', 'a=1; Path=/; HttpOnly');
      headers.append('set-cookie', 'b=2; Expires=Wed, 09 Sep 2026 12:00:00 GMT; Path=/; Secure');
      const original = new Response('API', { status, statusText: 'Binding Status', headers });
      const res = await worker.fetch(req, { public_indexing: 'true', API: { async fetch(actual) { assert.equal(actual, req); assert.deepEqual([...new Uint8Array(await actual.arrayBuffer())], [0, 255, 1]); return original; } } });
      assert.equal(res.headers.get('x-robots-tag'), 'noindex');
      assert.equal(res.status, status);
      assert.equal(res.statusText, 'Binding Status');
      assert.equal(await res.text(), 'API');
      for (const [key, value] of original.headers) if (key !== 'set-cookie') assert.equal(res.headers.get(key), value);
      assert.deepEqual(res.headers.getSetCookie(), original.headers.getSetCookie());
    }
  }
  const unavailable = await worker.fetch(new Request('http://www.restorephoto.org/api'), {});
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get('x-robots-tag'), 'noindex');
});

test('event-shaped POST requests retain the original API binding response on production and preview', async () => {
  const fixture = { name: 'page_view', path: '/', props: { probe: 1 }, sid: '' };
  for (const origin of ['https://restorephoto.org', 'https://preview.workers.dev']) {
    const request = new Request(`${origin}/api/_site/events`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixture)
    });
    let calls = 0;
    const API = { async fetch(actual) {
      calls++;
      assert.equal(actual, request);
      assert.equal(actual.method, 'POST');
      assert.deepEqual(await actual.json(), fixture);
      return Response.json({ error_code: 'AUTH_REQUIRED' }, { status: 401 });
    } };
    const response = await worker.fetch(request, { API, public_indexing: 'true' });
    assert.equal(calls, 1);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error_code: 'AUTH_REQUIRED' });
    assert.equal(response.headers.get('content-security-policy'), null);
  }
});

test('production enables exact string flag without enabling preview endpoints', async () => {
  const config = await readFile(new URL('../wrangler.production.toml', import.meta.url), 'utf8');
  for (const line of ['public_indexing = "true"', 'workers_dev = false', 'preview_urls = false', 'run_worker_first = true', 'not_found_handling = "none"']) assert.ok(config.includes(line), line);
});
