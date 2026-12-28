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

test('enhancer aliases lead to one indexable prerendered canonical and never enter the sitemap', async () => {
  const origin = 'https://restorephoto.org';
  const canonical = `${origin}/photo-quality-enhancer`;
  const page = await readFile(new URL('../../web/dist-static/photo-quality-enhancer/index.html', import.meta.url), 'utf8');
  const env = { public_indexing: 'true', ASSETS: assets(page) };
  const sitemap = await worker.fetch(new Request(`${origin}/sitemap.xml`), env);
  const xml = new JSDOM(await sitemap.text(), { contentType: 'application/xml' });
  const locations = [...xml.window.document.querySelectorAll('loc')].map(node => node.textContent);
  assert.deepEqual(locations.filter(url => url.includes('/photo-enhancer') || url.includes('/photo-quality-enhancer')), [canonical]);
  xml.window.close();
  for (const alias of ['/photo-enhancer', '/photo-enhancer/']) {
    const redirect = await worker.fetch(new Request(`${origin}${alias}?utm_source=search`), env);
    assert.equal(redirect.status, 308);
    const target = new URL(redirect.headers.get('location'), origin);
    assert.equal(target.href, `${canonical}?utm_source=search`);
    const response = await worker.fetch(new Request(target), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('location'), null);
    assert.equal(response.headers.get('x-robots-tag'), 'index,follow');
    const dom = new JSDOM(await response.text());
    const doc = dom.window.document;
    assert.deepEqual([...doc.querySelectorAll('link[rel="canonical"]')].map(node => node.href), [canonical]);
    assert.deepEqual([...doc.querySelectorAll('meta[name="robots"]')].map(node => node.content), ['index,follow']);
    assert.equal(doc.querySelector('main h1')?.textContent, 'Photo Quality Enhancer');
    assert.equal(doc.querySelectorAll('main .quality-workspace input[type="file"]').length, 1);
    dom.window.close();
  }
});

test('error aliases and unknown HTML are hard 404 even with an ASSETS SPA fallback', async () => {
  for (const path of ['/404', '/404.html', '/404/', '/missing', '/missing.html', '/account', '/history', '/photo-quality-enhancer-missing', '/photo-enhancer-missing', '/photo-enhancer/other']) {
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

test('unblur guide retains its canonical and content while indexing follows the production gate', async () => {
  const route = '/how-to-unblur-a-photo';
  const canonical = `https://restorephoto.org${route}`;
  const guide = `<!doctype html><html><head><title>How to Unblur a Photo | RestorePhoto</title><link rel="canonical" href="${canonical}"><meta name="robots" content="noindex,follow"></head><body><article class="growth-page how-to-unblur-photo"><h1>How to Unblur a Photo</h1><section id="motion-blur"><h2>Trailing or doubled edges: motion blur</h2></section><section id="missed-focus"><a href="/restore-blurry-face-photo/">try Face Enhancer for a blurry portrait</a></section></article></body></html>`;
  for (const [origin, flags, directive] of [
    ['https://restorephoto.org', { public_indexing: 'true' }, 'index,follow'],
    ['https://restorephoto-staging.syaoyong.workers.dev', { public_indexing: 'false', staging_hold: 'true' }, 'noindex,follow'],
    ['https://preview.workers.dev', { public_indexing: 'true' }, 'noindex,follow'],
    ['https://restorephoto.org', { public_indexing: 'true', staging_hold: 'true' }, 'noindex,follow']
  ]) {
    for (const exactOnly of [false, true]) {
      const ASSETS = { async fetch(req) {
        const path = new URL(req.url).pathname;
        if (exactOnly && path === `${route}/`) return new Response(null, { status: 404 });
        assert.equal(path, exactOnly ? `${route}/index.html` : `${route}/`);
        return new Response(guide, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate', 'x-robots-tag': 'noindex,follow', etag: '"static-guide"' } });
      } };
      const res = await worker.fetch(new Request(`${origin}${route}`), { ...flags, ASSETS });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-robots-tag'), directive);
      assert.equal(res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
      assert.equal(res.headers.get('etag'), null);
      const dom = new JSDOM(await res.text());
      const doc = dom.window.document;
      assert.equal(doc.title, 'How to Unblur a Photo | RestorePhoto');
      assert.equal(doc.querySelector('article.how-to-unblur-photo h1').textContent, 'How to Unblur a Photo');
      assert.equal(doc.querySelector('#motion-blur h2').textContent, 'Trailing or doubled edges: motion blur');
      assert.equal(doc.querySelector('#missed-focus a').getAttribute('href'), '/restore-blurry-face-photo/');
      assert.deepEqual([...doc.querySelectorAll('link[rel="canonical"]')].map(n => n.href), [canonical]);
      assert.deepEqual([...doc.querySelectorAll('meta[name="robots"]')].map(n => n.content), [directive]);
      dom.window.close();
    }
    for (const status of [404, 503]) {
      const res = await worker.fetch(new Request(`${origin}${route}`), { ...flags, ASSETS: assets(html, status) });
      assert.equal(res.status, status);
      assert.equal(res.headers.get('cache-control'), 'no-store');
      assert.match(res.headers.get('x-robots-tag'), /^noindex/);
      const dom = new JSDOM(await res.text());
      assert.match(dom.window.document.querySelector('meta[name="robots"]').content, /^noindex/);
      dom.window.close();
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

const paths = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/examples/', '/guides/', '/how-to-unblur-a-photo', '/ai-photo-restoration', '/photo-quality-enhancer', '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/guides/how-to-scan-old-photos/', '/guides/how-to-restore-old-photos/', '/guides/restorephoto/', '/tools/crop-rotate-photo/', '/restore-scratched-photos/', '/restore-faded-photos/', '/restore-old-wedding-photos/'];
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
