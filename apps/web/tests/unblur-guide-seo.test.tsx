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
  expect(main).toMatch(/href="\/restore-blurry-face-photo\/?(?:#[^"]*)?"/);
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
});

test('prerender emits the guide body and its single canonical sitemap entry', async () => {
  const html = await readFile(path.join(staticRoot, route.slice(1), 'index.html'), 'utf8');
  expectGuide(html);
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
