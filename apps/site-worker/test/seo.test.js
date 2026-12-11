import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from '../../web/node_modules/jsdom/lib/api.js';
import worker from '../src/index.js';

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
      const env = { public_indexing: flag, ASSETS: { fetch() { throw new Error('ops must not fetch stale assets'); } } };
      const sitemap = await worker.fetch(new Request(`https://${host}/sitemap.xml`), env);
      assert.equal(sitemap.status, 200);
      assert.match(sitemap.headers.get('content-type'), /^application\/xml/);
      const xml = new JSDOM(await sitemap.text(), { contentType: 'application/xml' }).window.document;
      assert.deepEqual([...xml.querySelectorAll('loc')].map(n => n.textContent), host === 'restorephoto.org' && flag === 'true' ? paths.map(p => `https://restorephoto.org${p}`) : []);
      const robots = await worker.fetch(new Request(`https://${host}/robots.txt`), env);
      assert.match(robots.headers.get('content-type'), /^text\/plain/);
      const text = await robots.text();
      assert.match(text, /Allow: \/\n/);
      assert.deepEqual(text.split('\n').filter(l => l.startsWith('Disallow:')), ['Disallow: /api$', 'Disallow: /api/']);
      assert.equal(text.includes('Sitemap: https://restorephoto.org/sitemap.xml'), host === 'restorephoto.org' && flag === 'true');
    }
  }
});

test('error aliases and unknown HTML are hard 404 even with an ASSETS SPA fallback', async () => {
  for (const path of ['/404', '/404.html', '/404/', '/missing', '/missing.html', '/account', '/history']) {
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

const paths = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/examples/', '/guides/', '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/guides/how-to-scan-old-photos/', '/guides/how-to-restore-old-photos/', '/tools/crop-rotate-photo/', '/guides/restorephoto/'];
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

test('how-to-restore-old-photos guide sitemap lastModified matches the page and forbidden pages are absent', async () => {
  const guideUrl = 'https://restorephoto.org/guides/how-to-restore-old-photos/';
  const forbiddenLocs = [
    'https://restorephoto.org/photo-restorer/',
    'https://restorephoto.org/restorephoto/',
    'https://restorephoto.org/how-to-restore-blurry-old-photos-on-phone/',
    'https://restorephoto.org/guides/how-to-restore-blurry-old-photos-on-phone/'
  ];
  const xmlText = await readFile(new URL('../../web/public/sitemap.xml', import.meta.url), 'utf8');
  const pageSource = await readFile(new URL('../../web/src/pages/HowToRestoreOldPhotos.tsx', import.meta.url), 'utf8');
  const declared = pageSource.match(/HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED = '(\d{4}-\d{2}-\d{2})'/);
  assert.ok(declared, 'guide page declares lastModified');
  assert.equal(declared[1], '2026-12-02');

  const dynamic = await worker.fetch(new Request('https://restorephoto.org/sitemap.xml'), {
    public_indexing: 'true',
    ASSETS: { fetch() { throw new Error('ops must not fetch stale assets'); } }
  });
  assert.equal(dynamic.status, 200);
  for (const sitemap of [xmlText, await dynamic.text()]) {
    const doc = new JSDOM(sitemap, { contentType: 'application/xml' }).window.document;
    const locs = [...doc.querySelectorAll('loc')];
    const guideLocs = locs.filter((node) => node.textContent.includes('how-to-restore-old-photos'));
    assert.deepEqual(guideLocs.map((node) => node.textContent), [guideUrl]);
    assert.equal(guideLocs[0].parentElement.querySelector('lastmod')?.textContent, declared[1]);
    for (const forbidden of forbiddenLocs) assert.equal(locs.some((node) => node.textContent === forbidden), false, forbidden);
  }

  const guide = await worker.fetch(new Request(`${guideUrl}?utm_source=test`), { public_indexing: 'true', ASSETS: assets() });
  assert.equal(guide.status, 200);
  assert.equal(guide.headers.get('x-robots-tag'), 'index,follow');
  const guideDoc = new JSDOM(await guide.text()).window.document;
  assert.deepEqual([...guideDoc.head.querySelectorAll('link[rel="canonical"]')].map((node) => node.href), [guideUrl]);

  for (const path of [
    '/photo-restorer',
    '/photo-restorer/',
    '/restorephoto',
    '/restorephoto/',
    '/how-to-restore-blurry-old-photos-on-phone',
    '/how-to-restore-blurry-old-photos-on-phone/',
    '/guides/how-to-restore-blurry-old-photos-on-phone',
    '/guides/how-to-restore-blurry-old-photos-on-phone/'
  ]) {
    const res = await worker.fetch(new Request(`https://restorephoto.org${path}`), { public_indexing: 'true', ASSETS: assets() });
    assert.equal(res.status, 404, path);
    assert.match(res.headers.get('x-robots-tag') || '', /noindex/);
  }
});
