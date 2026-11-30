jest.mock('react-dom/server', () => jest.requireActual('react-dom/server.node'));
import render from '../src/entry-server';
import { absoluteUrl, homeMeta, pricingMeta } from '../src/lib/page-meta';

const paths = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/auth/complete/'];

test('canonical, OG, schema and public links converge on direct-200 trailing-slash pages', () => {
  for (const path of paths) {
    const html = render(path);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://restorephoto.org${path}`);
    expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(`https://restorephoto.org${path}`);
    expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow'); // raw static/SSR is never a release signal
    for (const a of doc.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href')!;
      if (/^\/(pricing|about|contact|privacy|terms|refund|cookies|faq)(?:[?#]|$)/.test(href)) throw new Error(`Non-canonical public link: ${href}`);
    }
  }
  expect(absoluteUrl('/pricing?from=nav#plans')).toBe('https://restorephoto.org/pricing/?from=nav#plans');
  expect(absoluteUrl('/og/og-default.png')).toBe('https://restorephoto.org/og/og-default.png');
});

test('404 has no home canonical and website identity resolves without invented reviews', () => {
  expect(render('/missing-r9')).not.toContain('rel="canonical"');
  const graph = JSON.parse(homeMeta().jsonLd)['@graph'];
  expect(graph.find((x: any) => x['@type'] === 'WebSite')['@id']).toBe('https://restorephoto.org/#website');
  expect(graph.find((x: any) => x['@type'] === 'SoftwareApplication').url).toBe('https://restorephoto.org/');
  expect(homeMeta().jsonLd).not.toMatch(/aggregateRating|reviewRating/);
  expect(pricingMeta().description).toBe("Try one free face enhancement every 30 days. One-time packs from $2.99 for 25 credits. Face enhancement costs 1 credit; whole-photo restoration costs 4. No subscription.");
});
