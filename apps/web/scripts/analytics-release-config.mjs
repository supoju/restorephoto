import { readFileSync } from 'node:fs';

export function webBuildAssetsPath() {
  // The local preview server serves public/build directly, not release assets.
  return process.env.NEXT_PUBLIC_BUILD_ENV === 'production' ? 'dist/production-build' : 'public/build';
}

export function analyticsBuildDefines() {
  const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV;
  const publicConfig = {};
  if (buildEnv === 'production') {
    const source = JSON.parse(readFileSync(new URL('../../../lib/site-config.json', import.meta.url), 'utf8'));
    const tags = source.analyticsTags;
    if (tags && typeof tags === 'object') {
      const analyticsTags = {};
      for (const key of ['ga4', 'clarity', 'gtm', 'cloudflare']) {
        if (typeof tags[key] === 'string') analyticsTags[key] = tags[key];
      }
      if (typeof tags.plausible?.src === 'string' && typeof tags.plausible.domain === 'string') {
        analyticsTags.plausible = { src: tags.plausible.src, domain: tags.plausible.domain };
      }
      publicConfig.analyticsTags = analyticsTags;
    }
  }
  return {
    'process.env.NEXT_PUBLIC_BUILD_ENV': buildEnv === undefined ? 'undefined' : JSON.stringify(buildEnv),
    'globalThis.__shipsiteSiteConfig': JSON.stringify(publicConfig)
  };
}
