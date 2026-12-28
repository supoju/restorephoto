import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from '../../web/node_modules/jsdom/lib/api.js';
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

test('slashless unblur guide serves its directory index directly, including refresh and HEAD', async () => {
  const origin = 'https://restorephoto.org';
  const route = '/how-to-unblur-a-photo';
  const query = '?utm_source=guide';
  const guide = '<html><head><title>How to Unblur a Photo</title></head><body><h1>How to Unblur a Photo</h1></body></html>';
  for (const method of ['GET', 'GET', 'HEAD']) {
    const calls = [];
    const response = await worker.fetch(new Request(`${origin}${route}${query}`, { method }), {
      public_indexing: 'true',
      ASSETS: { async fetch(req) {
        calls.push([req.method, req.url]);
        const body = new URL(req.url).pathname === `${route}/` ? guide : '<html>Home fallback</html>';
        return new Response(method === 'HEAD' ? null : body, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      } }
    });
    assert.deepEqual(calls, [[method, `${origin}${route}/${query}`]]);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
    assert.equal(await response.text(), method === 'HEAD' ? '' : guide);
  }
});

for (const [route, title] of [['/ai-photo-restoration', 'AI Photo Restoration'], ['/photo-quality-enhancer', 'Photo Quality Enhancer']]) {
  test(`${title} serves its own index on GET, refresh and HEAD with slashless aliases`, async () => {
  const origin = 'https://restorephoto.org';
  const query = '?source=footer';
  const page = `<html><head><title>${title}</title></head><body><h1>${title}</h1></body></html>`;
  for (const method of ['GET', 'GET', 'HEAD']) {
    const calls = [];
    const response = await worker.fetch(new Request(`${origin}${route}${query}`, { method }), {
      public_indexing: 'true',
      ASSETS: { async fetch(req) {
        calls.push([req.method, req.url]);
        return new Response(method === 'HEAD' ? null : page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      } }
    });
    assert.deepEqual(calls, [[method, `${origin}${route}/${query}`]]);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
    assert.equal(await response.text(), method === 'HEAD' ? '' : page);
  }
  for (const alias of [`${route}/`, `${route}/index.html`]) {
    for (const from of [origin, 'http://www.restorephoto.org']) {
      const response = await worker.fetch(new Request(`${from}${alias}${query}`), {
        ASSETS: { fetch() { throw new Error('redirect must precede ASSETS'); } }
      });
      assert.equal(response.status, 308);
      assert.equal(new URL(response.headers.get('location'), from).href, `${origin}${route}${query}`);
      assert.equal(response.headers.get('x-robots-tag'), null);
    }
  }
  });
}

test('both photo enhancer search aliases redirect once to the existing tool and preserve the query', async () => {
  const origin = 'https://restorephoto.org';
  const route = '/photo-quality-enhancer';
  const page = await readFile(new URL('../../web/dist-static/photo-quality-enhancer/index.html', import.meta.url), 'utf8');
  for (const alias of ['/photo-enhancer', '/photo-enhancer/']) {
    for (const from of [origin, 'http://www.restorephoto.org', 'https://preview.workers.dev']) {
      const destination = from === 'https://preview.workers.dev' ? from : origin;
      for (const [method, query] of [['GET', ''], ['GET', '?utm_source=search&next=%2Fpricing%2F&tag=a&tag=b'], ['HEAD', '?source=refresh']]) {
        const redirect = await worker.fetch(new Request(`${from}${alias}${query}`, { method }), {
          ASSETS: { fetch() { throw new Error('aliases must redirect before asset lookup'); } }
        });
        assert.equal(redirect.status, 308);
        assert.equal(redirect.headers.get('x-robots-tag'), null);
        const location = redirect.headers.get('location');
        assert.equal(location, `${from === destination ? '' : destination}${route}${query}`);
        const response = await worker.fetch(new Request(new URL(location, from), { method }), {
          public_indexing: 'true',
          ASSETS: { async fetch(req) {
            assert.equal(req.url, `${destination}${route}/${query}`);
            assert.equal(req.method, method);
            return new Response(method === 'HEAD' ? null : page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
          } }
        });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('location'), null);
        assert.equal(await response.text(), method === 'HEAD' ? '' : page);
      }
    }
  }
});

test('direct navigation, footer navigation and refresh resolve the actual prerendered enhancer index', async () => {
  const origin = 'https://restorephoto.org';
  const route = '/photo-quality-enhancer';
  const guide = '/how-to-unblur-a-photo';
  const root = new URL('../../web/dist-static/', import.meta.url);
  const files = new Map();
  for (const file of ['index.html', 'photo-quality-enhancer/index.html', 'how-to-unblur-a-photo/index.html', '404.html']) {
    files.set(`/${file}`, await readFile(new URL(file, root), 'utf8'));
  }
  const env = {
    public_indexing: 'true',
    ASSETS: { async fetch(request) {
      const { pathname } = new URL(request.url);
      const key = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
      if (!files.has(key)) return new Response('Not found', { status: 404 });
      return new Response(files.get(key), { headers: { 'content-type': 'text/html; charset=utf-8' } });
    } }
  };
  const get = (path, headers = {}) => worker.fetch(new Request(`${origin}${path}`, { headers }), env);
  const home = await get('/');
  assert.equal(home.status, 200);
  const footer = JSDOM.fragment(await home.text()).querySelector(`footer a[href="${route}"]`);
  assert.equal(footer?.textContent, 'Photo Quality Enhancer');
  for (const [path, headers] of [[route, {}], [footer.getAttribute('href'), { referer: `${origin}/` }], [route, { 'cache-control': 'no-cache' }]]) {
    const response = await get(path, headers);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
    const html = await response.text();
    assert.equal(html, files.get(`${route}/index.html`));
    const page = JSDOM.fragment(html);
    assert.equal(page.querySelector('main h1')?.textContent, 'Photo Quality Enhancer');
    assert.equal(page.querySelectorAll('main .photo-quality-enhancer .quality-workspace input[type="file"]').length, 1);
    const workspace = page.querySelector('main .photo-quality-enhancer #restore-photo.quality-workspace');
    assert.ok(workspace, 'The enhancer must expose the linked photo workspace');
    const pickers = [...workspace.querySelectorAll('button')].filter(button => /Choose a photo/i.test(button.textContent));
    assert.equal(pickers.length, 1, 'The workspace must render one Choose a photo button');
    assert.ok(page.querySelector('.quality-care a[href="#restore-photo"]'), 'The comparison guide must link to the existing workspace');
  }
  const guideResponse = await get(guide);
  assert.equal(guideResponse.status, 200);
  assert.equal(JSDOM.fragment(await guideResponse.text()).querySelector('main h1')?.textContent, 'How to Unblur a Photo');
  assert.equal((await get(`${route}-missing`)).status, 404);
  files.delete(`${route}/index.html`);
  const missing = await get(route);
  assert.equal(missing.status, 404);
  assert.equal(JSDOM.fragment(await missing.text()).querySelector('h1')?.textContent, 'Page not found');
});

test('registered guides recover exact prerendered indexes on directory misses without a home fallback', async () => {
  const origin = 'https://restorephoto.org';
  const cache = 'public, max-age=0, must-revalidate';
  const fixtures = new Map([
    ['/how-to-unblur-a-photo/index.html', '<!doctype html><html><head><title>How to Unblur a Photo | RestorePhoto</title><link rel="canonical" href="https://restorephoto.org/how-to-unblur-a-photo"></head><body><article class="growth-page how-to-unblur-photo"><h1>How to Unblur a Photo</h1><p>Keep the original untouched.</p><h2>Trailing or doubled edges: motion blur</h2><a href="/restore-blurry-face-photo/">try Face Enhancer for a blurry portrait</a></article></body></html>'],
    ['/guides/restorephoto/index.html', '<html><head><title>How to Use RestorePhoto | Quick Start</title></head><body><h1>How to use RestorePhoto</h1></body></html>'],
    ['/index.html', '<html><body><h1>Restore old photos</h1></body></html>']
  ]);
  for (const route of ['/how-to-unblur-a-photo', '/guides/restorephoto/']) {
    const directory = route.endsWith('/') ? route : `${route}/`;
    const file = `${directory}index.html`;
    for (const [method, query] of [['GET', ''], ['GET', '?source=refresh'], ['HEAD', '']]) {
      const calls = [];
      const ASSETS = { async fetch(req) {
        const url = new URL(req.url);
        calls.push([req.method, url.pathname, url.search]);
        const body = fixtures.get(url.pathname);
        if (!body) return new Response(null, { status: 404, headers: { 'cache-control': 'public, max-age=3600' } });
        assert.equal(req.redirect, 'manual');
        return new Response(req.method === 'HEAD' ? null : body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache } });
      } };
      const response = await worker.fetch(new Request(`${origin}${route}${query}`, { method }), { public_indexing: 'true', ASSETS });
      assert.deepEqual(calls, [[method, directory, query], [method, file, query]]);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('location'), null);
      assert.equal(response.headers.get('cache-control'), cache);
      const body = await response.text();
      assert.equal(body, method === 'HEAD' ? '' : fixtures.get(file));
      if (method === 'GET' && route === '/how-to-unblur-a-photo') {
        assert.match(body, /<title>How to Unblur a Photo \| RestorePhoto<\/title>/);
        assert.match(body, /Trailing or doubled edges: motion blur/);
        assert.ok(body.includes('href="/restore-blurry-face-photo/"'));
        assert.doesNotMatch(body, /Restore old photos|Page not found/);
      }
    }
  }
});

test('a missing registered guide stays a non-cacheable 404 until its asset becomes available', async () => {
  const route = '/how-to-unblur-a-photo';
  const url = `https://restorephoto.org${route}`;
  for (const failure of ['missing', 'redirect', 'wrong-mime']) {
    let available = false;
    const calls = [];
    const ASSETS = { async fetch(req) {
      const path = new URL(req.url).pathname;
      calls.push(path);
      if (path === `${route}/` && available) return new Response('<html><body><h1>How to Unblur a Photo</h1></body></html>', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=0, must-revalidate' } });
      if (path === `${route}/index.html`) {
        if (failure === 'redirect') return new Response(null, { status: 308, headers: { location: `${route}/` } });
        if (failure === 'wrong-mime') return new Response('not HTML', { headers: { 'content-type': 'application/json' } });
      }
      if (path === '/404.html') return new Response('<html><body>Page not found</body></html>', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=3600', 'cdn-cache-control': 'max-age=3600', 'cloudflare-cdn-cache-control': 'max-age=3600' } });
      return new Response(null, { status: 404 });
    } };
    const env = { public_indexing: 'true', ASSETS };
    const missing = await worker.fetch(new Request(url), env);
    assert.deepEqual(calls, [`${route}/`, `${route}/index.html`, '/404.html']);
    assert.equal(missing.status, 404);
    assert.equal(missing.headers.get('location'), null);
    assert.equal(missing.headers.get('cache-control'), 'no-store');
    assert.equal(missing.headers.get('cdn-cache-control'), null);
    assert.equal(missing.headers.get('cloudflare-cdn-cache-control'), null);
    assert.equal(missing.headers.get('x-robots-tag'), 'noindex,noarchive');
    assert.match(await missing.text(), /Page not found/);
    available = true;
    calls.length = 0;
    const refreshed = await worker.fetch(new Request(url), env);
    assert.deepEqual(calls, [`${route}/`]);
    assert.equal(refreshed.status, 200);
    assert.match(await refreshed.text(), /How to Unblur a Photo/);
    calls.length = 0;
    const unknown = await worker.fetch(new Request(`${url}-missing`), env);
    assert.equal(unknown.status, 404);
    assert.deepEqual(calls, [`${route}-missing`, '/404.html']);
  }
});

test('unblur guide aliases converge to the slashless canonical without changing the face tool', async () => {
  const route = '/how-to-unblur-a-photo';
  const env = { ASSETS: { fetch() { throw new Error('redirect must precede ASSETS'); } } };
  for (const [from, to] of [[`${route}/`, route], [`${route}/index.html`, route], ['/restore-blurry-face-photo', '/restore-blurry-face-photo/']]) {
    for (const origin of ['https://restorephoto.org', 'http://www.restorephoto.org']) {
      const res = await worker.fetch(new Request(`${origin}${from}?source=test`), env);
      assert.equal(res.status, 308);
      assert.equal(new URL(res.headers.get('location'), origin).href, `https://restorephoto.org${to}?source=test`);
    }
  }
  const truncated = await worker.fetch(new Request('https://restorephoto.org/how-to-unblur-a-phot'), {
    ASSETS: { fetch: async () => new Response('<html>Not found</html>', { status: 404, headers: { 'content-type': 'text/html' } }) }
  });
  assert.equal(truncated.status, 404);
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

test('event-shaped POST requests retain the original API binding response on both production hosts', async () => {
  const fixture = { name: 'page_view', path: '/', props: { probe: 1 }, sid: '' };
  for (const origin of ['https://restorephoto.org', 'https://www.restorephoto.org']) {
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

test('API isolation rejects preview, unknown hosts and conflicting environments before any fallback', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('API isolation must never fall back to the network');
  });
  let productionCalls = 0;
  let assetCalls = 0;
  const API = { fetch() { productionCalls++; return new Response('production'); } };
  const ASSETS = { fetch() { assetCalls++; return new Response('<html>home</html>'); } };
  const headers = {
    host: 'restorephoto.org',
    forwarded: 'host=restorephoto.org;proto=https',
    'x-forwarded-host': 'www.restorephoto.org',
    'x-original-host': 'restorephoto.org',
    'x-forwarded-proto': 'https',
    origin: 'https://restorephoto.org',
    referer: 'https://restorephoto.org/',
    accept: 'text/html',
    'content-type': 'application/json'
  };
  const cases = [];
  for (const host of ['preview.workers.dev', 'preview.pages.dev', 'staging.example.com', 'unknown.example', 'restorephoto.org.evil.test', 'evilrestorephoto.org', 'preview.restorephoto.org', 'www.restorephoto.org.evil.test', 'restorephoto.org:8443']) {
    cases.push([host, { staging_hold: 'true' }], [host, { public_indexing: 'true' }]);
  }
  for (const host of ['restorephoto.org', 'www.restorephoto.org']) {
    for (const flags of [{}, { staging_hold: 'true' }, { public_indexing: 'true', staging_hold: 'true' }, { public_indexing: 'false' }, { public_indexing: true }, { public_indexing: 'TRUE' }]) {
      cases.push([host, flags]);
    }
  }
  for (const [host, flags] of cases) {
    for (const path of ['/api', '/api/', '/api/health', '/api/_site/events', '/api/auth/google/callback?state=a%2Bb', '/api/private-grants/test', '/api/uploads/prepare']) {
      const label = `${host}${path} ${JSON.stringify(flags)}`;
      const request = new Request(`https://${host}${path}`, { method: 'POST', headers, body: '{}' });
      const response = await worker.fetch(request, { ...flags, API, ASSETS });
      assert.equal(productionCalls, 0, label);
      assert.equal(assetCalls, 0, label);
      assert.equal(network.mock.callCount(), 0, label);
      assert.equal(response.status, 503, label);
      assert.equal(response.headers.get('location'), null, label);
      assert.equal(response.headers.get('cache-control'), 'no-store', label);
      assert.equal(response.headers.get('x-robots-tag'), 'noindex', label);
      assert.match(response.headers.get('content-type'), /^application\/json/, label);
      assert.equal((await response.json()).error.code, 'API_BINDING_UNAVAILABLE', label);
    }
  }
});

test('preview without an isolated binding refuses API root and subpaths even for GET', async () => {
  const env = {
    staging_hold: 'true',
    ASSETS: { fetch() { throw new Error('API requests must not fall through to assets'); } }
  };
  for (const path of ['/api', '/api/', '/api/safety-status', '/api/_site/events']) {
    const response = await worker.fetch(new Request(`https://preview.workers.dev${path}`), env);
    assert.equal(response.status, 503, path);
    assert.equal(response.headers.get('location'), null);
    assert.equal((await response.json()).error.code, 'API_BINDING_UNAVAILABLE');
  }
});

test('production API root and subpaths forward exactly once with method, query, body and response intact', async () => {
  for (const origin of ['https://restorephoto.org', 'https://www.restorephoto.org', 'http://restorephoto.org', 'http://www.restorephoto.org']) {
    for (const path of ['/api', '/api/', '/api/upload', '/api/_site/events']) {
      const url = `${origin}${path}?state=a%2Bb&next=%2Fpricing%2F`;
      const request = new Request(url, { method: 'POST', headers: { 'x-test': 'preserve' }, body: 'original payload' });
      let calls = 0;
      const response = await worker.fetch(request, {
        public_indexing: 'true',
        API: { async fetch(actual) {
          calls++;
          assert.equal(actual, request);
          assert.equal(actual.url, url);
          assert.equal(actual.method, 'POST');
          assert.equal(actual.headers.get('x-test'), 'preserve');
          assert.equal(await actual.text(), 'original payload');
          return new Response('accepted', { status: 202, headers: { 'x-backend': 'preserve' } });
        } },
        ASSETS: { fetch() { throw new Error('production API must precede assets'); } }
      });
      assert.equal(calls, 1, url);
      assert.equal(response.status, 202, url);
      assert.equal(response.headers.get('x-backend'), 'preserve');
      assert.equal(response.headers.get('x-robots-tag'), 'noindex');
      assert.equal(await response.text(), 'accepted');
    }
  }
});

test('only the configured staging event POST can use the isolated staging service', async t => {
  const staging = 'https://restorephoto-staging.syaoyong.workers.dev';
  const config = await readFile(new URL('../wrangler.toml', import.meta.url), 'utf8');
  const production = await readFile(new URL('../wrangler.production.toml', import.meta.url), 'utf8');
  assert.match(config, /binding = "API"\s+service = "restorephoto-staging-api"/);
  assert.match(production, /binding = "API"\s+service = "restorephoto-api"/);
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('no network fallback'); });
  const value = { name: 'task_start', path: '/', props: { probe: 1 }, sid: '' };
  const request = new Request(`${staging}/api/_site/events`, { method: 'POST', headers: { origin: staging, 'content-type': 'application/json' }, body: JSON.stringify(value) });
  let calls = 0;
  const env = { staging_hold: 'true', public_indexing: 'false', API: { async fetch(actual) {
    calls++;
    assert.equal(actual, request);
    assert.deepEqual(await actual.json(), value);
    return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
  } } };
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  for (const [url, flags, method] of [
    [`${staging}/api/_site/events`, { public_indexing: 'true' }, 'POST'],
    [`${staging}/api/_site/events`, { staging_hold: undefined }, 'POST'],
    [`${staging}/api/_site/events`, { API: undefined }, 'POST'],
    [`${staging}/api/_site/events`, {}, 'GET'],
    [`${staging}/api/session/start`, {}, 'POST'],
    [`${staging}/api/uploads/prepare`, {}, 'POST'],
    ['https://preview.workers.dev/api/_site/events', {}, 'POST'],
    ['https://restorephoto.org/api/_site/events', {}, 'POST']
  ]) {
    const refused = await worker.fetch(new Request(url, { method }), { ...env, ...flags });
    assert.equal(refused.status, 503, url);
  }
  assert.equal(calls, 1);
  assert.equal(network.mock.callCount(), 0);
});

test('production enables exact string flag without enabling preview endpoints', async () => {
  const config = await readFile(new URL('../wrangler.production.toml', import.meta.url), 'utf8');
  for (const line of ['public_indexing = "true"', 'workers_dev = false', 'preview_urls = false', 'run_worker_first = true', 'not_found_handling = "none"']) assert.ok(config.includes(line), line);
});
