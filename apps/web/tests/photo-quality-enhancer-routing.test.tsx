jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import render from '../src/entry-server';
import { photoQualityEnhancerMeta } from '../src/lib/page-meta';

const route = '/photo-quality-enhancer';
const canonical = `https://restorephoto.org${route}`;
const output = resolve(__dirname, '../dist-static');

function checkEnhancer(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const meta = photoQualityEnhancerMeta();
  expect(doc.querySelectorAll('title')).toHaveLength(1);
  expect(doc.title).toBe(meta.title);
  expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(meta.description);
  expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
  expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(canonical);
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
  expect(doc.querySelectorAll('h1')).toHaveLength(1);
  expect(doc.querySelector('h1')?.textContent).toBe('Photo Quality Enhancer');
  const page = doc.querySelector(`#app [data-current-path="${route}"] main .photo-quality-enhancer`);
  expect(page).not.toBeNull();
  expect(page?.querySelectorAll('input[type="file"]')).toHaveLength(1);
  expect(page?.querySelector('.restoration-hero .quality-workspace [data-testid="upload-input"]')).not.toBeNull();
  const picker = page?.querySelector('[data-testid="upload-picker"]');
  expect(picker?.textContent).toMatch(/Choose a photo/i);
  expect(picker?.hasAttribute('disabled')).toBe(false);
  expect(page?.textContent).toContain('The whole photo looks faded');
  expect(page?.textContent).toContain('Only the face looks soft');
  const care = page?.querySelector('.quality-care');
  expect(care?.textContent).toMatch(/original photo and a compressed copy/i);
  expect(care?.textContent).toContain('100% zoom');
  expect(care?.textContent).toMatch(/eyes.*hair.*text.*background edges/i);
  expect(care?.textContent).toContain('start with the clearer original');
  expect(care?.textContent).toContain('Neither tool can reliably recover the exact details lost to compression');
  expect(care?.querySelector('a[href="#restore-photo"]')).not.toBeNull();
  expect(page?.querySelectorAll('#restore-photo.quality-workspace')).toHaveLength(1);
  expect(doc.querySelector('script[src="/build/client.js"][defer]')).not.toBeNull();
  const schema = doc.querySelectorAll('head script[type="application/ld+json"]');
  expect(schema).toHaveLength(1);
  expect(JSON.parse(schema[0].textContent || '{}')).toEqual(JSON.parse(meta.jsonLd));
}

test.each([route, `${route}/`])('SSR serves the enhancer workspace and metadata at %s', path => {
  checkEnhancer(render(path));
});

test('the Worker asset contains the enhancer rather than the homepage or a 404 shell', () => {
  checkEnhancer(readFileSync(resolve(output, 'photo-quality-enhancer/index.html'), 'utf8'));
  const xml = readFileSync(resolve(output, 'sitemap.xml'), 'utf8');
  const sitemap = new DOMParser().parseFromString(xml, 'application/xml');
  expect(sitemap.querySelector('parsererror')).toBeNull();
  const urls = Array.from(sitemap.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc'), node => node.textContent?.trim());
  expect(urls.filter(url => url?.includes(route) || url?.includes('/photo-enhancer'))).toEqual([canonical]);
  const home = new DOMParser().parseFromString(readFileSync(resolve(output, 'index.html'), 'utf8'), 'text/html');
  expect(home.querySelector(`footer a[href="${route}"]`)).not.toBeNull();
});

test('the enhancer route does not capture neighboring tools, guides or unknown paths', () => {
  for (const path of ['/', '/how-to-unblur-a-photo', '/ai-photo-restoration', '/restore-blurry-face-photo/', '/tools/crop-rotate-photo/']) {
    const doc = new DOMParser().parseFromString(render(path), 'text/html');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${path}`);
    expect(doc.querySelector('.quality-workspace')).toBeNull();
  }
  expect(render(`${route}-missing`)).toContain('<title>404');
});
