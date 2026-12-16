/** @jest-environment node */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import render from '@/entry-server';
import { howToUnblurPhotoMeta } from '@/lib/page-meta';

const route = '/how-to-unblur-a-photo';
const canonical = `https://restorephoto.org${route}`;
const staticRoot = path.resolve(__dirname, '../dist-static');

function expectGuide(html: string) {
  const meta = howToUnblurPhotoMeta();
  expect(html).not.toContain('<title>404');
  expect(html.match(/<title>[^<]*<\/title>/g)).toEqual([
    '<title>How to Unblur a Photo | RestorePhoto</title>'
  ]);
  expect(html.match(/<meta name="description"[^>]*>/g)).toEqual([
    `<meta name="description" content="${meta.description}">`
  ]);
  expect(meta.description).toMatch(/motion blur/i);
  expect(meta.description).toMatch(/focus/i);
  expect(meta.description).toMatch(/compression/i);
  expect(meta.description).toMatch(/scan/i);
  expect(html.match(/<link rel="canonical"[^>]*>/g)).toEqual([
    `<link rel="canonical" href="${canonical}">`
  ]);
  expect(html).toContain(`<meta property="og:url" content="${canonical}">`);
  expect(html).toContain(`data-current-path="${route}"`);
  expect(html.match(/<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/g)).toHaveLength(1);
  expect(html).toMatch(/<h1(?:\s[^>]*)?>How to Unblur a Photo<\/h1>/);
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
  expect(main).toMatch(/motion|streak/i);
  expect(main).toMatch(/focus/i);
  expect(main).toMatch(/compression|compressed/i);
  expect(main).toMatch(/scan/i);
  expect(main).toContain('<article class="growth-page how-to-unblur-photo">');
  expect(main).toContain('Keep the original untouched.');
  expect(main).toContain('Compare at the original size before saving');
  expect(main).toContain('new filename');
  expect(main).toContain('<a href="/restore-blurry-face-photo/">try Face Enhancer for a blurry portrait</a>');
  expect(main).not.toContain('data-testid="upload-tool"');
  expect(html).toContain('<div id="app">');
  expect(html).toContain('<script src="/build/client.js" defer></script>');
  // Static documents stay on the shared preview hold. The Worker releases
  // both the HTML directive and HTTP header on the gated production origin.
  expect(html.match(/<meta name="robots"[^>]*>/g)).toEqual([
    '<meta name="robots" content="noindex,follow">'
  ]);
}

test('guide SSR and trailing-slash alias render the same independent page', () => {
  const html = render(route);
  expectGuide(html);
  expect(render(`${route}/`)).toBe(html);
  expect(render(`${route}-missing`)).toContain('<title>404');
  expect(render('/')).not.toContain('<h1>How to Unblur a Photo</h1>');
});

test('prerender emits the guide body and its single canonical sitemap entry', async () => {
  const html = await readFile(path.join(staticRoot, route.slice(1), 'index.html'), 'utf8');
  expectGuide(html);
  // Compare the complete article, not just a few keywords that could also
  // appear in a navigation link, a fallback page or a truncated guide.
  const article = (document: string) => document.match(/<article\b[^>]*>[\s\S]*?<\/article>/)?.[0];
  const expectedArticle = article(render(route));
  expect(expectedArticle).toBeDefined();
  expect(article(html)).toBe(expectedArticle);
  const tool = await readFile(path.join(staticRoot, 'restore-blurry-face-photo', 'index.html'), 'utf8');
  expect(tool).toContain('<h1>Restore Blurry Face Photos</h1>');
  expect(tool).toContain('id="restore-photo"');
  expect(tool).toContain('data-testid="upload-tool"');
  const sitemap = await readFile(path.join(staticRoot, 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  expect(locations.filter(url => url.replace(/\/$/, '') === canonical)).toEqual([canonical]);
});

test('the existing face tool keeps its own canonical and metadata', () => {
  const html = render('/restore-blurry-face-photo');
  expect(html.match(/<link rel="canonical"[^>]*>/g)).toEqual([
    '<link rel="canonical" href="https://restorephoto.org/restore-blurry-face-photo/">'
  ]);
  expect(html).toContain('<title>Restore Blurry Face Photos Online | RestorePhoto</title>');
  expect(html).not.toContain(`<title>${howToUnblurPhotoMeta().title}</title>`);
});
