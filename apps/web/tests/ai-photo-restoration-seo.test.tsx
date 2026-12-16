jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import render from '../src/entry-server';
import { aiPhotoRestorationMeta } from '../src/lib/page-meta';

const route = '/ai-photo-restoration';
const canonical = 'https://restorephoto.org/ai-photo-restoration';
const root = path.resolve(__dirname, '..');

function checkPage(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const meta = aiPhotoRestorationMeta();
  expect(doc.querySelectorAll('title')).toHaveLength(1);
  expect(doc.title).toBe('AI Photo Restoration – Does It Still Look Like Them? | RestorePhoto');
  expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(meta.description);
  expect(meta.description).toMatch(/gaze.*corners of the mouth.*face shape/i);
  expect(doc.querySelectorAll('h1')).toHaveLength(1);
  expect(doc.querySelector('main h1')?.textContent).toMatch(/AI photo restoration/i);
  expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
  expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(canonical);
  const schema = JSON.parse(doc.querySelector('head script[type="application/ld+json"]')!.textContent!);
  expect(schema['@graph'][0].url).toBe(canonical);
  expect(doc.querySelector(`#app [data-current-path="${route}"]`)).not.toBeNull();
  expect(doc.querySelector('main [data-testid="upload-tool"]')).not.toBeNull();
  // Only the production Worker can release the static indexing hold.
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
}

test('direct SSR and the prerendered directory index expose the same restoration tool', async () => {
  checkPage(render(route));
  checkPage(render(`${route}/`));
  checkPage(await readFile(path.join(root, 'dist-static', route.slice(1), 'index.html'), 'utf8'));
});

test('the shared footer links directly to the tool and existing pages retain distinct metadata', () => {
  const home = new DOMParser().parseFromString(render('/'), 'text/html');
  const links = home.querySelectorAll(`footer a[href="${route}"]`);
  expect(links).toHaveLength(1);
  expect(links[0].textContent).toBe('AI Photo Restoration');
  expect(links[0].getAttribute('rel')).not.toBe('nofollow');
  for (const existing of ['/', '/how-to-unblur-a-photo', '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/restore-scratched-photos/', '/restore-faded-photos/', '/restore-old-wedding-photos/']) {
    const doc = new DOMParser().parseFromString(render(existing), 'text/html');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${existing}`);
    expect(doc.title).not.toBe(aiPhotoRestorationMeta().title);
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).not.toBe(aiPhotoRestorationMeta().description);
  }
});

test('the static sitemap contains exactly one canonical restoration URL and robots allows crawling', async () => {
  const xml = await readFile(path.join(root, 'public', 'sitemap.xml'), 'utf8');
  const sitemap = new DOMParser().parseFromString(xml, 'application/xml');
  const urls = Array.from(sitemap.querySelectorAll('loc'), node => node.textContent || '');
  expect(urls.filter(url => new URL(url).pathname.replace(/\/$/, '') === route)).toEqual([canonical]);
  expect(urls).toEqual(expect.arrayContaining(['https://restorephoto.org/how-to-unblur-a-photo', 'https://restorephoto.org/guides/how-to-restore-old-photos/']));
  const robots = await readFile(path.join(root, 'public', 'robots.txt'), 'utf8');
  expect(robots).toMatch(/^Allow: \/$/m);
  expect(robots.split('\n').filter(line => line.startsWith('Disallow:'))).toEqual(['Disallow: /api$', 'Disallow: /api/']);
});
