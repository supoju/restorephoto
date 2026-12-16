jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));
import { readFileSync } from 'node:fs';
import path from 'node:path';
import render from '../src/entry-server';
import { aiPhotoRestorationMeta } from '../src/lib/page-meta';

const route = '/ai-photo-restoration';
const canonical = 'https://restorephoto.org/ai-photo-restoration';
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

function checkPage(html: string) {
  const doc = parse(html);
  const meta = aiPhotoRestorationMeta();
  expect(doc.querySelectorAll('title')).toHaveLength(1);
  expect(doc.title).toBe('AI Photo Restoration: Does It Still Look Like Them? | RestorePhoto');
  expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(meta.description);
  expect(meta.description).toMatch(/gaze.*corners of the mouth.*face shape/i);
  expect(doc.querySelectorAll('h1')).toHaveLength(1);
  expect(doc.querySelector('main h1')?.textContent?.trim()).toMatch(/ai photo restoration/i);
  expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
  expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(canonical);
  expect(doc.querySelector('#app [data-current-path]')?.getAttribute('data-current-path')).toBe(route);
  expect(doc.querySelector('script[src="/build/client.js"]')).not.toBeNull();
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph'];
  expect(graph).toEqual(expect.arrayContaining([expect.objectContaining({ '@type': 'WebPage', url: canonical, name: meta.title })]));
  // The production Worker, not the raw static asset, releases indexing.
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
}

test('SSR and the prerendered restoration page share their own metadata and mount', () => {
  checkPage(render(route));
  checkPage(render(`${route}/`));
  checkPage(readFileSync(path.join(__dirname, '../dist-static/ai-photo-restoration/index.html'), 'utf8'));
});

test('existing tools keep their canonical URLs and link to the new tool from the footer', () => {
  for (const existing of ['/', '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/restore-scratched-photos/', '/restore-faded-photos/', '/restore-old-wedding-photos/', '/tools/crop-rotate-photo/', '/guides/how-to-restore-old-photos/']) {
    const doc = parse(render(existing));
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${existing}`);
    expect(doc.title).not.toBe(aiPhotoRestorationMeta().title);
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).not.toBe(aiPhotoRestorationMeta().description);
    const links = doc.querySelectorAll(`footer a[href="${route}"]`);
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe('AI Photo Restoration');
    expect(doc.querySelector('footer a[href="/restore-blurry-face-photo/"]')).not.toBeNull();
    expect(doc.querySelector('footer a[href="/restore-old-family-photos/"]')).not.toBeNull();
  }
});

test('static sitemap lists only the exact restoration URL once and robots allows crawling', () => {
  const xml = readFileSync(path.join(__dirname, '../public/sitemap.xml'), 'utf8');
  const sitemap = new DOMParser().parseFromString(xml, 'application/xml');
  const urls = Array.from(sitemap.querySelectorAll('loc'), node => node.textContent);
  expect(urls.filter(url => url?.startsWith(canonical))).toEqual([canonical]);
  expect(urls).toContain('https://restorephoto.org/guides/how-to-restore-old-photos/');
  const robots = readFileSync(path.join(__dirname, '../public/robots.txt'), 'utf8');
  expect(robots).toMatch(/^Allow: \/$/m);
  expect(robots.split('\n').filter(line => line.startsWith('Disallow:'))).toEqual(['Disallow: /api$', 'Disallow: /api/']);
});
