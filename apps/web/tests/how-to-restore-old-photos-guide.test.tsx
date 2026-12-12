/** @jest-environment node */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import render from '@/entry-server';

const guide = '/guides/how-to-restore-old-photos/';
const canonical = `https://restorephoto.org${guide}`;
const webRoot = resolve(__dirname, '..');
const duplicatePaths = ['/photo-restorer/', '/restorephoto/', '/how-to-restore-blurry-old-photos-on-phone/', '/guides/how-to-restore-blurry-old-photos-on-phone/'];

function expectGuide(html: string) {
  expect(html).toContain('<title>How to Restore Old Photos:');
  expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  expect(html).toContain('<h1>How to Restore Old Photos</h1>');
  expect(html.match(/<link rel="canonical"[^>]*>/g)).toEqual([`<link rel="canonical" href="${canonical}">`]);
  expect(html).toContain('name="description" content="Learn how to restore old photos');
  expect(html).toContain('How to restore a photo in six steps');
  expect(html).toContain('how to restore faded photos');
  expect(html).toContain('Can you restore old photos online for free?');
  const article = html.match(/<article class="growth-page">[\s\S]*?<\/article>/)?.[0] ?? '';
  for (const path of ['/', '/guides/how-to-scan-old-photos/', '/restore-old-family-photos/', '/restore-blurry-face-photo/']) {
    expect(article).toContain(`href="${path}"`);
  }
  expect(html).not.toMatch(/type="file"|data-testid="upload-tool"/);
  expect(article).not.toContain('data-primary-action="upload"');
}

test('the canonical guide is editorial and linked from Home and the guides index', () => {
  expectGuide(render(guide));
  for (const path of ['/', '/guides/']) expect(render(path)).toContain(`href="${guide}"`);
  for (const path of duplicatePaths) expect(render(path)).toContain('<title>404');
  expect(render('/guides/restorephoto/')).toContain('<h1>How to use RestorePhoto</h1>');
  expect(render('/restore-blurry-face-photo/')).toContain('How to restore a blurry old photo on your phone');
});

test('prerender includes the guide and one dated canonical sitemap entry', () => {
  const built = (file: string) => readFileSync(resolve(webRoot, 'dist-static', file), 'utf8');
  expectGuide(built('guides/how-to-restore-old-photos/index.html'));
  for (const file of ['index.html', 'guides/index.html']) expect(built(file)).toContain(`href="${guide}"`);
  const sitemap = built('sitemap.xml');
  const guideEntries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .filter(([, entry]) => entry.includes(`<loc>${canonical}</loc>`));
  expect(guideEntries).toHaveLength(1);
  const contentDate = execFileSync('git', ['log', '-1', '--full-history', '--no-merges', '--format=%as', '--', 'src/components/HowToRestoreOldPhotosGuide.tsx'], { cwd: webRoot, encoding: 'utf8' }).trim();
  expect(contentDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(guideEntries[0][1]).toContain(`<lastmod>${contentDate}</lastmod>`);
  for (const path of duplicatePaths) expect(sitemap).not.toContain(`<loc>https://restorephoto.org${path}</loc>`);
});
