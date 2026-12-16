jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import render from '@/entry-server';
import { photoQualityEnhancerMeta } from '@/lib/page-meta';

const route = '/photo-quality-enhancer';
const canonical = `https://restorephoto.org${route}`;
const meta = photoQualityEnhancerMeta();

function checkEnhancer(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  expect(doc.title).toBe(meta.title);
  expect(doc.querySelectorAll('title')).toHaveLength(1);
  expect(doc.querySelectorAll('h1')).toHaveLength(1);
  expect(doc.querySelector('main h1')?.textContent).toBe(meta.h1);
  expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(meta.description);
  expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
  expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(canonical);
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
  const schemas = doc.querySelectorAll('script[type="application/ld+json"]');
  expect(schemas).toHaveLength(1);
  expect(JSON.parse(schemas[0].textContent || '{}')).toEqual(JSON.parse(meta.jsonLd));
  const workspace = doc.querySelector(`#app [data-current-path="${route}"] main .quality-workspace`);
  expect(workspace).not.toBeNull();
  expect(workspace?.querySelectorAll('input[type="file"]')).toHaveLength(1);
  expect(workspace?.querySelector('input[data-testid="upload-input"]')?.hasAttribute('disabled')).toBe(false);
  const picker = Array.from(workspace!.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Choose a photo');
  expect(picker?.disabled).toBe(false);
  expect(workspace?.textContent).toContain('Old Photo Restoration');
  expect(workspace?.textContent).toContain('Face Enhancer');
  expect(doc.querySelector('script[src="/build/client.js"][defer]')).not.toBeNull();
}

test.each([route, `${route}/`])('SSR renders the enhancer workspace and its own metadata at %s', pathname => {
  checkEnhancer(render(pathname));
});

test('the Worker asset contains the enhancer before client JavaScript runs', () => {
  checkEnhancer(readFileSync(resolve(__dirname, '../dist-static/photo-quality-enhancer/index.html'), 'utf8'));
});

test('adjacent routes keep their own pages and unknown paths do not render the enhancer', () => {
  for (const pathname of ['/', '/restore-blurry-face-photo/', '/guides/restorephoto/', '/tools/crop-rotate-photo/']) {
    const doc = new DOMParser().parseFromString(render(pathname), 'text/html');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${pathname}`);
    expect(doc.querySelector('.quality-workspace')).toBeNull();
    expect(doc.title).not.toBe(meta.title);
  }
  expect(render(`${route}/missing`)).toContain('<title>404');
});
