import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/index.js';
const paths = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/guides/how-to-restore-old-photos/', '/auth/complete/'];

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

test('event POST still passes through the API binding in production and preview', async () => {
  for (const origin of ['https://restorephoto.org', 'https://preview.workers.dev']) {
    const body = { name: 'page_view', path: '/', props: { entrance: true } };
    const request = new Request(`${origin}/api/_site/events`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
    });
    const response = await worker.fetch(request, {
      public_indexing: 'true',
      API: { async fetch(actual) {
        assert.equal(actual, request);
        assert.deepEqual(await actual.json(), body);
        return new Response(null, { status: 204 });
      } },
      ASSETS: { fetch() { assert.fail('event POST must not reach static assets'); } }
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('content-security-policy'), null);
  }
});

test('production config keeps the exact indexing flag and worker-first asset routing', async () => {
  const config = await readFile(new URL('../wrangler.production.toml', import.meta.url), 'utf8');
  // Shipsite controls preview_urls when preparing a preview. That setting is
  // separate from the indexing flag and the production workers.dev route.
  for (const line of ['public_indexing = "true"', 'workers_dev = false', 'run_worker_first = true', 'not_found_handling = "none"']) assert.ok(config.includes(line), line);
});
