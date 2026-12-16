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
  localStorage.setItem('restorephoto-clarity-consent-v2', 'granted');
  localStorage.setItem('restorephoto-ga4-consent-v2', 'granted');
  window.fetch = jest.fn();
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(0);
  expect(w.dataLayer).toBeUndefined();
  expect(w.plausible).toBeUndefined();
  expect(w.gtag).toBeUndefined();
  expect(w.clarity).toBeUndefined();
  expect(window.fetch).not.toHaveBeenCalled();
});

test('a single configured vendor does not initialize any other service', () => {
  config.analyticsTags = {gtm:'GTM-ONLY'};
  const layer = w.dataLayer = [{event:'existing'}];
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(1);
  expect(tag('gtm')?.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-ONLY');
  expect(w.dataLayer).toBe(layer);
  expect(layer[0]).toEqual({event:'existing'});
  expect(w.gtag).toBeUndefined();
  expect(w.clarity).toBeUndefined();
});

test.each([undefined, {}, { plausible: {} }, { plausible: { domain: 'example.test' } }, { plausible: { src: 'https://example.test/js/script.js' } }])('absent or incomplete settings produce no tags or bootstraps: %j', settings => {
  (config as { analyticsTags?: Record<string, unknown> }).analyticsTags = settings;
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(0);
  expect(w.dataLayer).toBeUndefined();
  expect(w.gtag).toBeUndefined();
  expect(w.clarity).toBeUndefined();
  expect(w.plausible).toBeUndefined();
});

test('GTM and Cloudflare load independently of optional vendors and survive remounts', () => {
  config.analyticsTags = { gtm: 'GTM-ONLY', cloudflare: 'test-beacon-token' };
  const first = render(<React.StrictMode><AnalyticsTags /></React.StrictMode>);
  first.unmount();
  render(<AnalyticsTags />);
  expect(tags()).toHaveLength(2);
  expect(tag('gtm')?.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-ONLY');
  expect(tag('cloudflare')?.src).toBe('https://static.cloudflareinsights.com/beacon.min.js');
  expect(tag('cloudflare')?.getAttribute('data-cf-beacon')).toBe(JSON.stringify({ token: 'test-beacon-token' }));
  expect(w.dataLayer).toEqual([{ 'gtm.start': expect.any(Number), event: 'gtm.js' }]);
  expect(w.gtag).toBeUndefined();
  expect(w.clarity).toBeUndefined();
  expect(w.plausible).toBeUndefined();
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
  expect(w.clarity.q.filter((entry: IArguments) => entry[0] === 'start')).toHaveLength(1);
  expect(w.dataLayer.filter((entry: any) => entry[0] === 'config').map((entry: IArguments) => Array.from(entry))).toEqual([['config','G-TEST12345']]);
  const js = w.dataLayer.findIndex((entry: any) => entry[0] === 'js');
  const configIndex = w.dataLayer.findIndex((entry: any) => entry[0] === 'config');
  const container = w.dataLayer.findIndex((entry: any) => entry.event === 'gtm.js');
  expect(js).toBeLessThan(configIndex);
  expect(configIndex).toBeLessThan(container);
});
