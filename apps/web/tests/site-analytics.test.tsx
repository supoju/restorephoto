import React from 'react';
import { cleanup, render } from '@testing-library/react';
import siteConfig from '../../../lib/site-config.json';
import { SiteAnalytics } from '@/components/SiteAnalytics';

jest.mock('../../../lib/site-config.json', () => ({ analyticsTags: {} }));

const win = window as any;
const fixture = {
  ga4: 'G-FIXTURE123', clarity: 'clarity-fixture', gtm: 'GTM-FIXTURE', cloudflare: 'token-fixture',
  plausible: { src: 'https://metrics.example.test/js/script.js', domain: 'example.test' }
};
const originalEnv = process.env.NEXT_PUBLIC_BUILD_ENV;
const scripts = () => Array.from(document.head.querySelectorAll<HTMLScriptElement>('script[data-site-analytics]'));
const deleteGlobals = () => {
  for (const name of ['dataLayer', 'gtag', 'clarity', 'plausible', '__fprInstallClarity', `ga-disable-${fixture.ga4}`]) delete win[name];
};

beforeEach(() => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  Object.assign(siteConfig, { analyticsTags: { ...fixture } });
  win.__fprInstallClarity = jest.fn((load: () => void) => load());
});
afterEach(() => {
  cleanup();
  scripts().forEach(script => script.remove());
  jest.restoreAllMocks();
  deleteGlobals();
  if (originalEnv === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = originalEnv;
});

test.each(['preview', undefined, 'Production'])('does nothing for build env %s', env => {
  if (env === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = env;
  render(<SiteAnalytics />);
  expect(scripts()).toHaveLength(0);
  expect(win.dataLayer).toBeUndefined();
  expect(win.gtag).toBeUndefined();
  expect(win.plausible).toBeUndefined();
  expect(win.__fprInstallClarity).not.toHaveBeenCalled();
});

test('production appends configured URLs and attributes, with bootstrap ready before append', () => {
  const dataLayer: unknown[] = [{ event: 'already_there' }];
  win.dataLayer = dataLayer;
  const append = document.head.appendChild.bind(document.head);
  const snapshots = new Map<string, unknown>();
  jest.spyOn(document.head, 'appendChild').mockImplementation(node => {
    if (node instanceof HTMLScriptElement) {
      const vendor = node.dataset.siteAnalytics;
      if (vendor === 'ga4') snapshots.set(vendor, dataLayer.slice());
      if (vendor === 'gtm') snapshots.set(vendor, dataLayer.at?.(-1) ?? dataLayer[dataLayer.length - 1]);
      if (vendor === 'clarity') snapshots.set(vendor, Array.from(win.clarity.q[0]));
      if (vendor === 'plausible') snapshots.set(vendor, typeof win.plausible.o.transformRequest);
    }
    return append(node);
  });
  const { container } = render(<SiteAnalytics />);
  expect(container).toBeEmptyDOMElement();
  expect(win.dataLayer).toBe(dataLayer);
  const queue = snapshots.get('ga4') as ArrayLike<unknown>[];
  expect(queue[0]).toEqual({ event: 'already_there' });
  expect(Array.from(queue[2])).toEqual(['js', expect.any(Date)]);
  expect(Array.from(queue[3])).toEqual(['config', fixture.ga4, expect.objectContaining({ send_page_view: false })]);
  expect(snapshots.get('gtm')).toEqual({ 'gtm.start': expect.any(Number), event: 'gtm.js' });
  expect(snapshots.get('clarity')).toEqual(['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }]);
  expect(snapshots.get('plausible')).toBe('function');
  const tags = Object.fromEntries(scripts().map(script => [script.dataset.siteAnalytics, script]));
  expect(scripts().map(script => script.src)).toEqual([
    `https://www.googletagmanager.com/gtag/js?id=${fixture.ga4}`,
    `https://www.clarity.ms/tag/${fixture.clarity}`,
    `https://www.googletagmanager.com/gtm.js?id=${fixture.gtm}`,
    'https://static.cloudflareinsights.com/beacon.min.js',
    fixture.plausible.src
  ]);
  expect(scripts().every(script => script.async)).toBe(true);
  expect(tags.plausible.getAttribute('data-domain')).toBe(fixture.plausible.domain);
  expect(tags.cloudflare.getAttribute('data-cf-beacon')).toBe(JSON.stringify({ token: fixture.cloudflare }));
});

test.each(Object.keys(fixture))('omitting %s skips its tag and bootstrap', vendor => {
  const configured: Record<string, unknown> = { ...fixture };
  delete configured[vendor];
  Object.assign(siteConfig, { analyticsTags: configured });
  render(<SiteAnalytics />);
  expect(scripts().map(script => script.dataset.siteAnalytics).sort()).toEqual(Object.keys(configured).sort());
  if (vendor === 'ga4') expect(win.gtag).toBeUndefined();
  if (vendor === 'clarity') expect(win.__fprInstallClarity).not.toHaveBeenCalled();
  if (vendor === 'plausible') expect(win.plausible).toBeUndefined();
  if (vendor === 'gtm') expect(win.dataLayer).not.toContainEqual(expect.objectContaining({ event: 'gtm.js' }));
});

test('a remount does not repeat tags or their bootstrap', () => {
  const first = render(<React.StrictMode><SiteAnalytics /></React.StrictMode>);
  const initial = scripts();
  const dataLayer = win.dataLayer.slice();
  first.unmount();
  render(<SiteAnalytics />);
  expect(scripts()).toHaveLength(5);
  scripts().forEach((script, index) => expect(script).toBe(initial[index]));
  expect(win.dataLayer).toEqual(dataLayer);
  expect(win.__fprInstallClarity).toHaveBeenCalledTimes(1);
});
