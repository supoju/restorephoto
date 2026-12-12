import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { AnalyticsTags } from '@/components/AnalyticsTags';
import { GA_CONSENT_KEY } from '@/lib/analytics';
import siteConfig from '@/lib/site-config.json';

const oldEnv = process.env;
const oldFetch = window.fetch;
beforeEach(() => {
  process.env = { ...oldEnv, GA4_ENHANCED_MEASUREMENT_DISABLED: 'true' };
  localStorage.clear();
  history.replaceState({}, '', '/');
  window.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ authenticated: false }) }) as Response);
});
afterEach(() => {
  cleanup();
  process.env = oldEnv;
  window.fetch = oldFetch;
  document.head.querySelectorAll('[data-fpr-analytics]').forEach(node => node.remove());
});
const script = (vendor: string) => document.head.querySelector<HTMLScriptElement>(`script[data-fpr-analytics="${vendor}"]`);

test.each([undefined, 'preview', 'Production'])('no vendor runs for build flag %s', value => {
  if (value === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = value;
  localStorage.setItem(GA_CONSENT_KEY, 'granted');
  localStorage.setItem('restorephoto-clarity-consent-v2', 'granted');
  render(<AnalyticsTags />);
  expect(document.head.querySelectorAll('[data-fpr-analytics]')).toHaveLength(0);
  expect(window.fetch).not.toHaveBeenCalled();
});

test('a missing key skips its vendor', () => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  const tags: Partial<typeof siteConfig.analyticsTags> = siteConfig.analyticsTags;
  const cloudflare = tags.cloudflare;
  delete tags.cloudflare;
  try {
    render(<AnalyticsTags />);
    expect(script('cloudflare')).toBeNull();
    expect(script('plausible')).not.toBeNull();
  } finally { tags.cloudflare = cloudflare; }
});

test('production appends configured sources and bootstrap once, with existing opt-ins', async () => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  const tags = siteConfig.analyticsTags;
  const first = render(<AnalyticsTags />);
  expect(script('plausible')?.src).toBe(tags.plausible.src);
  expect(script('plausible')?.getAttribute('data-domain')).toBe(tags.plausible.domain);
  expect(script('cloudflare')?.src).toBe('https://static.cloudflareinsights.com/beacon.min.js');
  expect(JSON.parse(script('cloudflare')!.getAttribute('data-cf-beacon')!)).toEqual({ token: tags.cloudflare });
  for (const vendor of ['ga4', 'clarity', 'gtm']) expect(script(vendor)).toBeNull();

  await act(async () => {
    localStorage.setItem(GA_CONSENT_KEY, 'granted');
    localStorage.setItem('restorephoto-clarity-consent-v2', 'granted');
    window.dispatchEvent(new Event('fpr:ga-consent'));
    window.dispatchEvent(new Event('fpr:cookie-consent'));
  });
  first.unmount();
  render(<React.StrictMode><AnalyticsTags /></React.StrictMode>);
  expect(script('ga4')?.src).toBe(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
  expect(script('gtm')?.src).toBe(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
  expect(script('clarity')?.src).toBe(`https://www.clarity.ms/tag/${tags.clarity}`);
  expect(document.head.querySelectorAll('[data-fpr-analytics]')).toHaveLength(5);
  const w = window as any;
  expect(w.dataLayer.filter((item: any) => item.event === 'gtm.js')).toEqual([{ 'gtm.start': expect.any(Number), event: 'gtm.js' }]);
  expect(w.dataLayer.filter((item: any) => item[0] === 'js')).toHaveLength(1);
  expect(w.dataLayer.filter((item: any) => item[0] === 'config').map((item: IArguments) => Array.from(item).slice(0, 2))).toEqual([['config', tags.ga4]]);
  expect(Array.from(w.clarity.q[0])).toEqual(['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }]);
});
