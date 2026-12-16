jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import render from '@/entry-server';
import { homeMeta, photoQualityEnhancerMeta, restorePhotoGuideMeta } from '@/lib/page-meta';
import { growthMeta } from '@/lib/growth-content';

const path = '/photo-quality-enhancer';
const canonical = 'https://restorephoto.org/photo-quality-enhancer';

test('photo quality enhancer has its own tool-selection intent and production URL', () => {
  const meta = photoQualityEnhancerMeta();
  expect(meta.title).toMatch(/^Photo Quality Enhancer\b/i);
  expect(meta.h1).toBe('Photo Quality Enhancer');
  expect(meta.description).toMatch(/choose/i);
  expect(meta.description).toMatch(/whole photo/i);
  expect(meta.description).toMatch(/faded/i);
  expect(meta.description).toMatch(/blurry face/i);
  expect(meta.canonical).toBe(canonical);

  const home = homeMeta();
  const face = growthMeta('/restore-blurry-face-photo');
  const guide = restorePhotoGuideMeta();
  expect(home.canonical).toBe('https://restorephoto.org/');
  expect(home.title).toMatch(/Old Photo Restoration/);
  expect(face.canonical).toBe('https://restorephoto.org/restore-blurry-face-photo/');
  expect(face.title).toMatch(/Blurry Face Photos/);
  expect(guide.canonical).toBe('https://restorephoto.org/guides/restorephoto/');
  const pages = [meta, home, face, guide];
  for (const field of ['title', 'description', 'canonical', 'h1'] as const) {
    expect(new Set(pages.map(page => page[field])).size).toBe(pages.length);
  }

  const graph = JSON.parse(meta.jsonLd)['@graph'];
  expect(graph).toContainEqual(expect.objectContaining({
    '@type': 'WebPage', '@id': canonical, url: canonical,
    name: meta.title, description: meta.description
  }));
  expect(graph).toContainEqual(expect.objectContaining({
    '@type': 'BreadcrumbList',
    itemListElement: expect.arrayContaining([
      expect.objectContaining({ position: 2, name: meta.h1, item: canonical })
    ])
  }));
});

test('sitemap lists the exact production enhancer URL once without a slash alias', () => {
  const xml = readFileSync(resolve(__dirname, '../public/sitemap.xml'), 'utf8');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  expect(doc.querySelector('parsererror')).toBeNull();
  const locations = Array.from(doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc'), node => node.textContent?.trim());
  expect(locations.filter(url => url === canonical || url === `${canonical}/`)).toEqual([canonical]);
  expect(locations).toContain('https://restorephoto.org/guides/how-to-restore-old-photos/');
});

test.each([
  ['/', 'footer'],
  ['/restore-blurry-face-photo/', 'footer'],
  ['/guides/how-to-restore-old-photos/', 'main [aria-labelledby="old-photo-modes"]'],
  ['/guides/restorephoto/', 'main nav[aria-label="Restoration tools"]']
])('existing page %s exposes a direct crawlable enhancer link and retains its canonical', (route, region) => {
  const doc = new DOMParser().parseFromString(render(route), 'text/html');
  const link = doc.querySelector(`${region} a[href="${path}"]`);
  expect(link?.textContent).toMatch(/photo quality enhancer/i);
  expect(link?.getAttribute('rel') || '').not.toMatch(/nofollow/i);
  expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${route}`);
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
});
