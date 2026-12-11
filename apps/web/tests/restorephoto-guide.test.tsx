/** @jest-environment node */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import render, { registeredPagePaths } from '@/entry-server';

const path = '/guides/restorephoto/';
const canonical = `https://restorephoto.org${path}`;

function headOf(html: string): string {
  return html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? '';
}

test('the RestorePhoto guide renders directly and has independent production metadata', () => {
  const html = render(path);
  const head = headOf(html);
  expect(registeredPagePaths()).toContain(path.slice(0, -1));
  expect(html).toContain('<h1>How to Use RestorePhoto</h1>');
  expect(head).toContain('<title>How to Use RestorePhoto | Photo Restoration Guide</title>');
  expect(head).toContain('<meta name="description" content="Learn when to use RestorePhoto for face enhancement and how to choose a file, sign in, confirm restoration, and download your result.">');
  expect(head.match(/<link rel="canonical"[^>]*>/g)).toEqual([`<link rel="canonical" href="${canonical}">`]);
  expect(head).toContain('<meta name="robots" content="noindex,follow">');
  for (const existing of ['/guides/', '/guides/how-to-restore-old-photos/']) {
    expect(render(existing)).not.toContain('<h1>How to Use RestorePhoto</h1>');
  }
});

test('the guide links to the homepage uploader without embedding another uploader', () => {
  const article = render(path).match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? '';
  const hero = article.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
  expect(hero).toMatch(/<a\b[^>]*href="\/#restore-photo">Open the restoration tool<\/a>/);
  expect(article).not.toMatch(/type="file"|<form\b|data-testid="upload-tool"/);
  expect(render('/')).toMatch(/id="restore-photo"[\s\S]*?data-testid="upload-tool"/);
  expect(article).toContain('Whole-photo repair is not a mode in RestorePhoto.');
  expect(article).toContain('If no file is selected, choose it again');
  const steps = [...article.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(match => match[1]);
  expect(steps).toEqual([
    expect.stringContaining('<strong>Check photo</strong>'),
    expect.stringContaining('<strong>Sign in with Google</strong>'),
    expect.stringContaining('then confirm to start processing'),
    expect.stringContaining('<strong>Download result</strong>')
  ]);
});

test('the static sitemap contains exactly one entry for the canonical guide', () => {
  const sitemapPath = ['public/sitemap.xml', 'apps/web/public/sitemap.xml']
    .map(relative => resolve(process.cwd(), relative))
    .find(candidate => existsSync(candidate));
  if (!sitemapPath) throw new Error('Could not locate the web sitemap');
  const sitemap = readFileSync(sitemapPath, 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  expect(locations.filter(location => location === canonical)).toEqual([canonical]);
});
