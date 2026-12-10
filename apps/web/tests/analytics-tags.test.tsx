import React from 'react';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { AnalyticsTags } from '@/components/AnalyticsTags';

const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV;
const tags = {
  ga4: 'G-TEST12345', clarity: 'owner-clarity', gtm: 'GTM-OWNER', cloudflare: 'owner-token',
  plausible: { src: 'https://example.org/js/script.js?owner=1', domain: 'owner.example.org' }
};
const scripts = () => [...document.head.querySelectorAll<HTMLScriptElement>('script[data-shipsite-analytics]')];
const w = window as any;

beforeEach(() => { globalThis.__shipsiteSiteConfig = { analyticsTags: tags }; });
afterEach(() => {
  cleanup();
  scripts().forEach(script => script.remove());
  for (const key of ['gtag', 'dataLayer', 'clarity', 'plausible']) delete w[key];
  delete w.__shipsiteSiteConfig;
  if (buildEnv === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = buildEnv;
});

test.each(['preview', undefined, 'Production'])('loads nothing for build environment %s', env => {
  if (env === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = env;
  render(<AnalyticsTags />);
  expect(scripts()).toHaveLength(0);
  expect(w.dataLayer).toBeUndefined();
  expect(w.gtag).toBeUndefined();
  expect(w.clarity).toBeUndefined();
  expect(w.plausible).toBeUndefined();
});

test('loads each configured vendor once in production, including across remounts', () => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  const first = render(<React.StrictMode><AnalyticsTags /><AnalyticsTags /></React.StrictMode>);
  expect(first.container).toBeEmptyDOMElement();
  first.unmount();
  render(<AnalyticsTags />);
  expect(scripts().map(script => script.getAttribute('src'))).toEqual([
    'https://www.googletagmanager.com/gtag/js?id=G-TEST12345',
    'https://www.clarity.ms/tag/owner-clarity',
    'https://www.googletagmanager.com/gtm.js?id=GTM-OWNER',
    'https://static.cloudflareinsights.com/beacon.min.js', tags.plausible.src
  ]);
  expect(scripts().every(script => script.async && script.textContent === '')).toBe(true);
  expect(scripts()[3].getAttribute('data-cf-beacon')).toBe(JSON.stringify({ token: tags.cloudflare }));
  expect(scripts()[4].getAttribute('data-domain')).toBe(tags.plausible.domain);
  expect(w.dataLayer.filter((entry: any) => entry[0] === 'js')).toHaveLength(1);
  expect(w.dataLayer.filter((entry: any) => entry[0] === 'config').map((entry: IArguments) => Array.from(entry))).toEqual([['config', tags.ga4]]);
  expect(w.dataLayer.filter((entry: any) => entry.event === 'gtm.js')).toEqual([{ 'gtm.start': expect.any(Number), event: 'gtm.js' }]);
  expect(typeof w.clarity).toBe('function');
});

test('an absent key creates neither a tag nor a bootstrap; the Cloudflare token comes from config', () => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  globalThis.__shipsiteSiteConfig = { analyticsTags: { cloudflare: 'rotated-token' } };
  render(<AnalyticsTags />);
  expect(scripts()).toHaveLength(1);
  expect(scripts()[0].getAttribute('data-cf-beacon')).toBe('{"token":"rotated-token"}');
  expect(w.dataLayer).toBeUndefined();
  expect(w.gtag).toBeUndefined();
  expect(w.clarity).toBeUndefined();
  expect(w.plausible).toBeUndefined();
});

test.each(['production', 'preview'])('the %s build exposes only its intended config and asset path', env => {
  const { defines, assetsPath } = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { analyticsBuildDefines, webBuildAssetsPath } from './scripts/analytics-release-config.mjs';
    console.log(JSON.stringify({ defines: analyticsBuildDefines(), assetsPath: webBuildAssetsPath() }));
  `], { encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production', NEXT_PUBLIC_BUILD_ENV: env } }));
  const ownerConfig = JSON.parse(readFileSync('src/lib/site-config.json', 'utf8'));
  expect(JSON.parse(defines['process.env.NEXT_PUBLIC_BUILD_ENV'])).toBe(env);
  expect(JSON.parse(defines['globalThis.__shipsiteSiteConfig'])).toEqual(
    env === 'production' ? { analyticsTags: ownerConfig.analyticsTags } : {}
  );
  expect(assetsPath).toBe(env === 'production' ? 'dist/production-build' : 'public/build');
});

test('production without owner config loads no fallback tags', () => {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  globalThis.__shipsiteSiteConfig = {};
  render(<AnalyticsTags />);
  expect(scripts()).toHaveLength(0);
});
