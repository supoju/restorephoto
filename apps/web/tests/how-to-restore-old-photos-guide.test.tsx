/** @jest-environment node */
// Review evidence for the guide route. Does not deploy or release the site.
import React from 'react';
import {existsSync, readFileSync, readdirSync} from 'fs';
import path from 'path';
import {renderToStaticMarkup} from 'react-dom/server.node';
import render from '@/entry-server';
import {HomePage} from '@/pages/Home';
import {howToRestoreOldPhotosMeta, HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED} from '@/pages/HowToRestoreOldPhotos';

const GUIDE_PATH = '/guides/how-to-restore-old-photos/';
const REQUIRED_PHRASES = [
  'restore photo',
  'old photo restore free online',
  'restore old photos online free',
  'restore old photo',
  'photo restore',
  'restore old photos free',
  'ai restore old photos',
  'restore photo ai',
  'restore old photos with ai',
  'photo restore ai',
  'restore faded photos',
  'old photo restoration',
  'photo restoration',
  'old photos restored'
];
const SECTION_PHRASES = ['old photo restoration', 'photo restoration', 'old photos restored'];
const OUTBOUND = [
  '/',
  '/guides/how-to-scan-old-photos/',
  '/restore-old-family-photos/',
  '/restore-blurry-face-photo/'
];
const FORBIDDEN_ROUTES = [
  '/photo-restorer',
  '/photo-restorer/',
  '/guides/photo-restorer',
  '/guides/photo-restorer/',
  '/restorephoto',
  '/restorephoto/',
  '/guides/restorephoto',
  '/guides/restorephoto/',
  '/how-to-restore-blurry-old-photos-on-phone',
  '/how-to-restore-blurry-old-photos-on-phone/',
  '/guides/how-to-restore-blurry-old-photos-on-phone',
  '/guides/how-to-restore-blurry-old-photos-on-phone/'
];

function resolveWeb(relativeFromWeb: string): string {
  const candidates: string[] = [];
  try {
    candidates.push(path.join(__dirname, '..', relativeFromWeb));
  } catch {
    // Native ESM runners do not define __dirname.
  }
  candidates.push(path.join(process.cwd(), relativeFromWeb));
  candidates.push(path.join(process.cwd(), 'apps', 'web', relativeFromWeb));
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error(`Unable to resolve apps/web/${relativeFromWeb} from ${process.cwd()}`);
  return found;
}

function textOf(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function guideHtml(): string {
  const needle = `https://restorephoto.org${GUIDE_PATH}`;
  let last = '';
  for (const candidate of [GUIDE_PATH.slice(0, -1), GUIDE_PATH]) {
    last = render(candidate);
    if (last.includes(needle) && !/<title>[^<]*404/i.test(last)) return last;
  }
  expect(last).toContain(needle);
  expect(last).not.toMatch(/<title>[^<]*404/i);
  return last;
}

function articleOf(html: string): string {
  const article = html.match(/<article\b[\s\S]*?<\/article>/i);
  if (!article) throw new Error('guide route did not render an article');
  return article[0];
}

function anchorHrefs(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map((match) => match[1]);
}

function hasLink(hrefs: string[], expected: string): boolean {
  return hrefs.some((href) => {
    const withoutHash = href.split('#')[0].split('?')[0];
    if (expected === '/') {
      return withoutHash === '/' || withoutHash === 'https://restorephoto.org' || withoutHash === 'https://restorephoto.org/';
    }
    const pathOnly = withoutHash.replace(/^https:\/\/restorephoto\.org/i, '');
    const slashed = pathOnly.endsWith('/') ? pathOnly : `${pathOnly}/`;
    return slashed === expected;
  });
}

function markerCount(html: string, marker: string): number {
  return html.split(marker).length - 1;
}

function collectNames(dir: string, names: string[] = []): string[] {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    names.push(entry.name.toLowerCase());
    if (entry.isDirectory()) collectNames(path.join(dir, entry.name), names);
  }
  return names;
}

describe('how-to-restore-old-photos guide', () => {
  test('route /guides/how-to-restore-old-photos/ renders a practical how-to, not an upload tool or generic blog', () => {
    const html = guideHtml();
    const meta = howToRestoreOldPhotosMeta();
    const article = articleOf(html);
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain(`https://restorephoto.org${GUIDE_PATH}`);
    expect(html).toContain('application/ld+json');
    expect(html).toContain('HowTo');
    expect(meta.canonical).toBe(`https://restorephoto.org${GUIDE_PATH}`);
    expect(meta.jsonLd).toContain('"@type":"HowTo"');
    expect(meta.jsonLd).toContain('"@type":"HowToStep"');
    expect(article).toContain('<ol>');
    expect(article).toContain('id="sequence"');
    expect(article.match(/<li\b/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
    const scan = render('/guides/how-to-scan-old-photos');
    for (const marker of ['type="file"', 'restorephoto:choose-file', 'id="restore-photo"', '<form']) {
      expect(markerCount(html, marker)).toBe(markerCount(scan, marker));
    }
  });

  test('title, h1, body, h2s, and faq cover required restore phrases on this page', () => {
    const html = guideHtml();
    const article = articleOf(html);
    expect(textOf(html.match(/<title\b[\s\S]*?<\/title>/i)?.[0] ?? '')).toContain('how to restore old photos');
    expect(textOf(article.match(/<h1\b[\s\S]*?<\/h1>/i)?.[0] ?? '')).toContain('how to restore old photos');
    expect(howToRestoreOldPhotosMeta().title.toLowerCase()).toContain('how to restore old photos');
    expect(howToRestoreOldPhotosMeta().h1.toLowerCase()).toContain('how to restore old photos');
    const copy = textOf(article);
    expect(REQUIRED_PHRASES.filter((phrase) => !copy.includes(phrase))).toEqual([]);
    const sections = [...article.matchAll(/<section\b[\s\S]*?<\/section>/gi)].map((match) => textOf(match[0]));
    expect(sections.length).toBeGreaterThanOrEqual(SECTION_PHRASES.length);
    expect(SECTION_PHRASES.filter((phrase) => !sections.some((section) => section.includes(phrase)))).toEqual([]);
    for (const route of ['/old-photo-restoration', '/photo-restoration', '/old-photos-restored', '/guides/old-photo-restoration', '/guides/photo-restoration', '/guides/old-photos-restored']) {
      expect(render(route)).not.toContain('rel="canonical"');
    }
  });

  test('quick answer and ordered steps lead from preserving the original to comparing the result', () => {
    const article = articleOf(guideHtml());
    const sequence = article.match(/<section\b[^>]*\bid="sequence"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';
    const answer = textOf(sequence.match(/<p\b[^>]*>[\s\S]*?<\/p>/i)?.[0] ?? '');
    expect(answer).toMatch(/how to restore old photos.*keep the original.*check the digital copy.*restore a working copy.*compare the result/);

    const list = sequence.match(/<ol>[\s\S]*?<\/ol>/i)?.[0] ?? '';
    const steps = [...list.matchAll(/<li>([\s\S]*?)<\/li>/gi)].map((match) => textOf(match[1]));
    expect(steps).toEqual([
      expect.stringMatching(/scan and restore old photos.*before uploading.*glare.*sharpness.*crop/),
      expect.stringMatching(/untouched digital master.*jpg, png, or webp.*exceeds 20 mb.*smaller copy/),
      expect.stringMatching(/homepage tool.*portrait enhancement for a blurry face.*old photo restoration if the whole photo is faded/),
      expect.stringMatching(/compare the result.*before deciding whether to save.*facial features.*clothing.*background/)
    ]);
    expect(sequence).toContain('<a href="/">Try one photo on the homepage</a>');
    expect(textOf(sequence)).not.toMatch(/\b(?:paid|payment|purchase|pricing|plans?|credits?|eligib\w*)\b/);
    expect(render('/')).toContain('id="restore-photo"');
  });

  test('four outbound links plus homepage and guides inbound links', () => {
    const hrefs = anchorHrefs(articleOf(guideHtml()));
    expect(OUTBOUND.filter((href) => !hasLink(hrefs, href))).toEqual([]);
    expect(hasLink(anchorHrefs(render('/')), GUIDE_PATH)).toBe(true);
    expect(hasLink(anchorHrefs(render('/guides')), GUIDE_PATH)).toBe(true);
    expect(hasLink(anchorHrefs(renderToStaticMarkup(<HomePage />)), GUIDE_PATH)).toBe(true);
  });

  test('sitemap lists the guide URL with lastModified aligned to the page', () => {
    const sitemap = readFileSync(resolveWeb('public/sitemap.xml'), 'utf8');
    const canonical = howToRestoreOldPhotosMeta().canonical;
    expect(canonical).toBe(`https://restorephoto.org${GUIDE_PATH}`);
    const locAt = sitemap.indexOf(`<loc>${canonical}</loc>`);
    expect(locAt).toBeGreaterThanOrEqual(0);
    const lastmod = sitemap.slice(locAt).match(/<lastmod>([^<]+)<\/lastmod>/);
    expect(lastmod?.[1]).toBe(HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED);
    expect(lastmod?.[1]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(`${lastmod?.[1]}T00:00:00Z`))).toBe(false);
    expect(howToRestoreOldPhotosMeta().jsonLd).toContain(`"dateModified":"${HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED}"`);
    expect(sitemap).not.toContain('/photo-restorer');
    expect(sitemap).not.toContain('/restorephoto/');
    expect(sitemap).not.toContain('blurry-old-photos-on-phone');
    expect(sitemap).not.toContain('/old-photo-restoration');
    expect(sitemap).not.toContain('/photo-restoration');
    expect(sitemap).not.toContain('/old-photos-restored');
  });

  test('no new page exists for photo restorer, restorephoto, or how to restore blurry old photos on phone', () => {
    for (const route of FORBIDDEN_ROUTES) {
      expect(render(route)).not.toContain('rel="canonical"');
    }
    const blurry = render('/restore-blurry-face-photo');
    expect(blurry).toContain('https://restorephoto.org/restore-blurry-face-photo/');
    expect(blurry).not.toContain('<title>404');
    expect(textOf(render('/'))).toContain('photo restorer');
    expect(render('/')).toContain('RestorePhoto');
    const pageNames = collectNames(resolveWeb('src/pages'));
    expect(pageNames.filter((name) => /photo-restorer|photorestorer|restorephoto|blurry-old-photos-on-phone|blurryoldphotosonphone/.test(name))).toEqual([]);
  });
});
