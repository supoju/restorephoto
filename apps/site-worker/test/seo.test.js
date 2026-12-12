import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from '../../web/node_modules/jsdom/lib/api.js';
import worker, { renderSitemap } from '../src/index.js';

// Controlled DOM substitute for Node only. Production uses Cloudflare HTMLRewriter.
class TestHTMLRewriter {
  handlers = [];
  on(selector, handler) { this.handlers.push([selector, handler]); return this; }
  transform(response) {
    const handlers = this.handlers;
    const body = new ReadableStream({ async start(controller) {
      try {
        const dom = new JSDOM(await response.text());
        for (const [selector, handler] of handlers) {
          for (const node of dom.window.document.querySelectorAll(selector)) {
            handler.element({
              getAttribute: (key) => node.getAttribute(key),
              remove: () => node.remove(),
              append: (html) => node.insertAdjacentHTML('beforeend', html)
            });
          }
        }
        controller.enqueue(new TextEncoder().encode(dom.serialize()));
        controller.close();
        dom.window.close();
      } catch (error) { controller.error(error); }
    } });
    return new Response(body, response);
  }
}
globalThis.HTMLRewriter = TestHTMLRewriter;
test('dynamic robots and sitemap share the environment gate, never block rendering or noindex HTML', async () => {
  for (const host of ['restorephoto.org', 'www.restorephoto.org', 'preview.workers.dev', 'localhost']) {
    for (const flag of ['true', 'false', undefined, true]) {
      // www is redirected separately; inspect ops at canonical/preview hosts here.
      if (host.startsWith('www.')) continue;
      const index = host === 'restorephoto.org' && flag === 'true';
      const fixtureDate = '2025-04-03';
      let sitemapRequests = 0;
      const env = { public_indexing: flag, ASSETS: { fetch(request) {
        assert.ok(index, 'only canonical production with indexing enabled may read the built sitemap');
        assert.equal(request.url, 'https://restorephoto.org/sitemap.xml');
        sitemapRequests++;
        return new Response(renderSitemap(fixtureDate), { headers: { 'content-type': 'application/xml' } });
      } } };
      const sitemap = await worker.fetch(new Request(`https://${host}/sitemap.xml`), env);
      assert.equal(sitemap.status, 200);
      assert.match(sitemap.headers.get('content-type'), /^application\/xml/);
      const xml = new JSDOM(await sitemap.text(), { contentType: 'application/xml' }).window.document;
      assert.deepEqual([...xml.querySelectorAll('loc')].map(n => n.textContent), index ? paths.map(p => `https://restorephoto.org${p}`) : []);
      const guideEntries = [...xml.querySelectorAll('url')].filter(node => node.querySelector('loc').textContent === 'https://restorephoto.org/guides/how-to-restore-old-photos/');
      assert.equal(guideEntries.length, index ? 1 : 0);
      if (index) assert.equal(guideEntries[0].querySelector('lastmod')?.textContent, fixtureDate);
      const robots = await worker.fetch(new Request(`https://${host}/robots.txt`), env);
      assert.match(robots.headers.get('content-type'), /^text\/plain/);
      const text = await robots.text();
      assert.match(text, /Allow: \/\n/);
      assert.deepEqual(text.split('\n').filter(l => l.startsWith('Disallow:')), ['Disallow: /api$', 'Disallow: /api/']);
      assert.equal(text.includes('Sitemap: https://restorephoto.org/sitemap.xml'), index);
      assert.equal(sitemapRequests, index ? 1 : 0);
    }
  }
});

test('error aliases and unknown HTML are hard 404 even with an ASSETS SPA fallback', async () => {
  for (const path of ['/404', '/404.html', '/404/', '/missing', '/missing.html', '/account', '/history', '/photo-restorer/', '/restorephoto/', '/how-to-restore-blurry-old-photos-on-phone/', '/guides/how-to-restore-blurry-old-photos-on-phone/']) {
    for (const fallbackStatus of [200, 404, 307]) {
      const env = { public_indexing: 'true', ASSETS: { fetch: async (req) => new Response(html, { status: fallbackStatus, headers: { 'content-type': 'text/html', location: '/404', 'cache-control': 'public, max-age=3600' } }) } };
      const res = await worker.fetch(new Request(`https://restorephoto.org${path}`), env);
      assert.equal(res.status, 404, `${path} upstream=${fallbackStatus}`);
      assert.equal(res.headers.get('x-robots-tag'), 'noindex,noarchive');
      assert.equal(res.headers.get('cache-control'), 'no-store');
      assert.equal(res.headers.get('location'), null);
      const doc = new JSDOM(await res.text()).window.document;
      assert.equal(doc.querySelector('meta[name="robots"]').content, 'noindex,noarchive');
      assert.equal(doc.querySelector('link[rel="canonical"]'), null);
    }
  }
});

test('the canonical guide serves its HTML asset without dropping its canonical', async () => {
  const url = 'https://restorephoto.org/guides/how-to-restore-old-photos/';
  const request = new Request(url);
  const res = await worker.fetch(request, { public_indexing: 'true', ASSETS: { fetch(actual) {
    assert.equal(actual, request);
    const guideHtml = html.replace('href="https://restorephoto.org/"', `href="${url}"`).replace('<h1>Page</h1>', '<h1>How to Restore Old Photos</h1>');
    return assets(guideHtml).fetch();
  } } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-robots-tag'), 'index,follow');
  const doc = new JSDOM(await res.text()).window.document;
  assert.deepEqual([...doc.querySelectorAll('link[rel="canonical"]')].map(node => node.href), [url]);
  assert.equal(doc.querySelector('h1').textContent, 'How to Restore Old Photos');
});

test('production sitemap rejects a missing artifact or an HTML asset fallback', async () => {
  for (const ASSETS of [undefined, assets(), assets('', 404)]) {
    const res = await worker.fetch(new Request('https://restorephoto.org/sitemap.xml'), { public_indexing: 'true', ASSETS });
    assert.equal(res.status, 503);
    assert.match(res.headers.get('content-type'), /^application\/xml/);
    assert.doesNotMatch(await res.text(), /<loc>/);
  }
});

test('known HTML failures stay failclosed and resource MIME/cache/security stay intact', async () => {
  for (const status of [404, 500, 503]) {
    const res = await worker.fetch(new Request('https://restorephoto.org/pricing/'), { public_indexing: 'true', ASSETS: assets(html, status) });
    assert.equal(res.status, status);
    assert.match(res.headers.get('x-robots-tag'), /^noindex/);
    assert.match(await res.text(), /content="noindex/);
  }
  for (const [path, type] of [['/build/client.js', 'text/javascript; charset=utf-8'], ['/build/styles.css', 'text/css; charset=utf-8'], ['/photo.webp', 'image/webp'], ['/verification.txt', 'text/plain; charset=utf-8']]) {
    const headers = { 'content-type': type, 'cache-control': 'public, max-age=0, must-revalidate', 'x-content-type-options': 'nosniff', 'x-custom-security': 'keep' };
    const res = await worker.fetch(new Request(`https://restorephoto.org${path}`), { public_indexing: 'true', ASSETS: { fetch: async () => new Response('original', { headers }) } });
    assert.equal(res.status, 200);
    for (const [key, value] of Object.entries(headers)) assert.equal(res.headers.get(key), value);
    assert.equal(await res.text(), 'original');
  }
});

const paths = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/examples/', '/guides/', '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/guides/how-to-scan-old-photos/', '/guides/how-to-restore-old-photos/', '/guides/restorephoto/', '/tools/crop-rotate-photo/', '/restore-scratched-photos/', '/restore-faded-photos/', '/restore-old-wedding-photos/'];
const html = '<!doctype html><html><head><link rel="canonical" href="https://restorephoto.org/"><meta name="robots" content="noindex,follow"><meta name="ROBOTS" content="none"><meta name="googlebot" content="noindex"><script>const sample = \'<meta name="robots" content="script-data">\';</script><meta name="google-site-verification" content="keep"></head><body><h1>Page</h1></body></html>';
function assets(body = html, status = 200) { return { fetch: async () => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate', 'etag': '"static"' } }) }; }

for (const host of ['restorephoto.org', 'preview.workers.dev', 'preview.pages.dev', 'localhost', 'restorephoto.org.evil.test']) {
  for (const flag of ['true', 'false', undefined, true, 'TRUE', ' true ']) {
    test(`robots environment matrix ${host} flag=${String(flag)} (${typeof flag})`, async () => {
      for (const path of [...paths, '/auth/complete/']) {
        const res = await worker.fetch(new Request(`https://${host}${path}`), { public_indexing: flag, ASSETS: assets() });
        const expected = host === 'restorephoto.org' && flag === 'true' && paths.includes(path) ? 'index,follow' : 'noindex,follow';
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('x-robots-tag'), expected);
        const doc = new JSDOM(await res.text()).window.document;
        assert.equal(doc.head.querySelectorAll('meta[name="robots"]').length, 1);
        assert.equal(doc.head.querySelector('meta[name="robots"]').content, expected);
        assert.equal(doc.head.querySelectorAll('meta[name="ROBOTS"],meta[name="googlebot"]').length, 0);
        assert.match(doc.querySelector('script').textContent, /script-data/);
        assert.equal(doc.querySelector('[name="google-site-verification"]').content, 'keep');
        assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
      }
    });
  }
}
