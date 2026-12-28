jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import render from '../src/entry-server';
import {
  aiPhotoRestorationMeta,
  homeMeta,
  howToUnblurPhotoMeta,
  photoQualityEnhancerMeta,
  restorePhotoGuideMeta
} from '../src/lib/page-meta';
import { growthMeta } from '../src/lib/growth-content';

const path = '/photo-quality-enhancer';
const canonical = 'https://restorephoto.org/photo-quality-enhancer';

function documentFor(route: string) {
  return new DOMParser().parseFromString(render(route), 'text/html');
}

test('photo quality enhancer targets tool selection rather than restoration or blur diagnosis', () => {
  const meta = photoQualityEnhancerMeta();
  expect(meta.h1).toBe('Photo Quality Enhancer');
  expect(meta.title).toMatch(/^Photo Quality Enhancer/i);
  expect(meta.description).toMatch(/choose/i);
  expect(meta.description).toMatch(/whole photo/i);
  expect(meta.description).toMatch(/face/i);
  expect(meta.canonical).toBe(canonical);

  const pages = [
    meta,
    homeMeta(),
    howToUnblurPhotoMeta(),
    aiPhotoRestorationMeta(),
    restorePhotoGuideMeta(),
    growthMeta('/restore-blurry-face-photo'),
    growthMeta('/guides/how-to-restore-old-photos')
  ];
  for (const field of ['title', 'description', 'canonical'] as const) {
    expect(new Set(pages.map(page => page[field])).size).toBe(pages.length);
  }
  expect(homeMeta().title).toContain('Old Photo Restoration');
  expect(homeMeta().canonical).toBe('https://restorephoto.org/');
  expect(howToUnblurPhotoMeta().title).toContain('How to Unblur a Photo');
  expect(howToUnblurPhotoMeta().canonical).toBe('https://restorephoto.org/how-to-unblur-a-photo');

  const graph = JSON.parse(meta.jsonLd)['@graph'];
  expect(graph).toContainEqual(expect.objectContaining({
    '@type': 'WebPage', '@id': canonical, url: canonical,
    name: meta.title, description: meta.description
  }));
  expect(graph).toContainEqual(expect.objectContaining({
    '@type': 'BreadcrumbList',
    itemListElement: expect.arrayContaining([
      expect.objectContaining({ name: meta.h1, item: canonical })
    ])
  }));
});

test('the sitemap contains exactly one direct production URL for the enhancer', () => {
  const source = readFileSync(resolve(__dirname, '../public/sitemap.xml'), 'utf8');
  const sitemap = new DOMParser().parseFromString(source, 'application/xml');
  expect(sitemap.querySelector('parsererror')).toBeNull();
  const locations = Array.from(
    sitemap.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc'),
    node => node.textContent?.trim() || ''
  );
  expect(locations.filter(location => location.includes(path) || location.includes('/photo-enhancer'))).toEqual([canonical]);
  expect(locations).toEqual(expect.arrayContaining([
    'https://restorephoto.org/guides/how-to-restore-old-photos/',
    'https://restorephoto.org/how-to-unblur-a-photo',
    'https://restorephoto.org/ai-photo-restoration'
  ]));
});

test.each([
  ['/', 'footer'],
  ['/restore-blurry-face-photo/', 'footer'],
  ['/guides/how-to-restore-old-photos/', 'main [aria-labelledby="old-photo-modes"]'],
  ['/guides/restorephoto/', 'main nav[aria-label="Restoration tools"]']
])('%s exposes a direct enhancer link in %s without changing its canonical or SSR indexing policy', (route, region) => {
  const doc = documentFor(route);
  const links = doc.querySelectorAll(`${region} a[href="${path}"]`);
  expect(links).toHaveLength(1);
  expect(links[0].textContent).toMatch(/photo quality enhancer/i);
  expect(links[0].getAttribute('rel') || '').not.toMatch(/nofollow/i);
  expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${route}`);
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
});
