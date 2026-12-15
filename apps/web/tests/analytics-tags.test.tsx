import * as React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import siteConfig from '../../../lib/site-config.json';
import { AnalyticsTags } from '@/components/AnalyticsTags';

jest.mock('../../../lib/site-config.json', () => ({
  analyticsTags: {},
}));

const config = siteConfig as { analyticsTags: Record<string, unknown> };
const oldEnv = process.env.NEXT_PUBLIC_BUILD_ENV;
const oldFetch = window.fetch;
const w = window as any;
const tags = () => [...document.head.querySelectorAll<HTMLScriptElement>('script[data-site-analytics]')];
const tag = (vendor: string) => tags().find(script => script.dataset.siteAnalytics === vendor);

beforeEach(() => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  config.analyticsTags = {
    ga4: 'G-TEST12345', clarity: 'testclarity', gtm: 'GTM-TEST', cloudflare: 'test-beacon-token',
    plausible: { src: 'https://example.test/js/script.js', domain: 'example.test' },
  };
});

afterEach(() => {
  cleanup();
  for (const script of tags()) script.remove();
  for (const key of ['gtag', 'dataLayer', 'clarity', 'plausible', 'ga-disable-G-TEST12345']) delete w[key];
  localStorage.clear();
  window.fetch = oldFetch;
  if (oldEnv === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = oldEnv;
});

test.each(['preview', 'staging', '', undefined])('does not load any tags in build %s', env => {
  if (env === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = env;
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(0);
  expect(w.dataLayer).toBeUndefined();
});

test('absent keys produce no tags or bootstraps', () => {
  config.analyticsTags = {};
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(0);
  expect(w.dataLayer).toBeUndefined();
});

test('GTM can load alone without GA4 and initializes its queue only once', () => {
  config.analyticsTags = { gtm: 'GTM-ONLY' };
  const first = render(<React.StrictMode><AnalyticsTags /></React.StrictMode>);
  first.unmount();
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(1);
  expect(tag('gtm')?.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-ONLY');
  expect(w.dataLayer).toEqual([{ 'gtm.start': expect.any(Number), event: 'gtm.js' }]);
  expect(w.gtag).toBeUndefined();
});

test('missing GTM and incomplete Plausible settings skip only those tags', () => {
  config.analyticsTags = { ga4: 'G-TEST12345', cloudflare: 'test-beacon-token', plausible: { domain: 'example.test' } };
  render(<AnalyticsTags />);
  expect(tags().map(script => script.dataset.siteAnalytics)).toEqual(['ga4', 'cloudflare']);
  expect(tag('gtm')).toBeUndefined();
  expect(tag('plausible')).toBeUndefined();
});

test('production uses the config values and remounts do not duplicate scripts or bootstraps', async () => {
  localStorage.setItem('restorephoto-clarity-consent-v2', 'granted');
  window.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ authenticated: false }) }) as Response);
  const first = render(<React.StrictMode><AnalyticsTags /></React.StrictMode>);
  first.unmount();
  await act(async () => { render(<AnalyticsTags />); });

  expect(tags()).toHaveLength(5);
  expect(tags().every(script => script.async && script.textContent === '')).toBe(true);
  expect(tag('ga4')?.src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST12345');
  expect(tag('gtm')?.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TEST');
  expect(tag('clarity')?.src).toBe('https://www.clarity.ms/tag/testclarity');
  expect(tag('cloudflare')?.src).toBe('https://static.cloudflareinsights.com/beacon.min.js');
  expect(tag('cloudflare')?.getAttribute('data-cf-beacon')).toBe(JSON.stringify({ token: 'test-beacon-token' }));
  expect(tag('plausible')?.getAttribute('src')).toBe('https://example.test/js/script.js');
  expect(tag('plausible')?.getAttribute('data-domain')).toBe('example.test');
  expect(w.dataLayer.filter((entry: any) => entry[0] === 'js')).toHaveLength(1);
  expect(w.dataLayer.filter((entry: any) => entry[0] === 'config').map((entry: any) => entry[1])).toEqual(['G-TEST12345']);
  expect(w.dataLayer.filter((entry: any) => entry.event === 'gtm.js')).toEqual([{ 'gtm.start': expect.any(Number), event: 'gtm.js' }]);
  expect(w.clarity.q).toHaveLength(1);
});
