// Only an explicit production build enables owner tags; NODE_ENV is not a release flag.
import { readFileSync } from 'node:fs';

export const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV ?? '';

// The checked-in site settings are the release authority. Never require owner
// credentials for a preview, or let legacy environment values override them.
export function validateProductionAnalytics(tags, env = process.env) {
  if (tags == null) return;
  if (typeof tags !== 'object' || Array.isArray(tags)) {
    throw new Error('Invalid analyticsTags in lib/site-config.json');
  }
  // Missing vendors are disabled independently. Reject malformed configured IDs.
  const patterns = {
    ga4: /^G-[A-Z0-9]+$/,
    clarity: /^[a-z0-9]+$/i,
    cloudflare: /^[a-f0-9]{32}$/i,
    gtm: /^GTM-[A-Z0-9]+$/
  };
  for (const [vendor, pattern] of Object.entries(patterns)) {
    const value = tags[vendor];
    if (value == null || value === '') continue;
    if (typeof value !== 'string' || !pattern.test(value)) {
      throw new Error(`Invalid ${vendor} setting in lib/site-config.json`);
    }
  }
  const plausible = tags.plausible;
  if (plausible != null && (typeof plausible !== 'object' || Array.isArray(plausible))) {
    throw new Error('Invalid plausible settings in lib/site-config.json');
  }
  if (plausible?.src && plausible.domain) {
    const { src, domain } = plausible;
    if (typeof src !== 'string' || !URL.canParse(src) ||
        typeof domain !== 'string' || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(domain)) {
      throw new Error('Invalid plausible settings in lib/site-config.json');
    }
    const url = new URL(src);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
        !/^[a-z0-9.-]+$/i.test(url.hostname) || !url.pathname.endsWith('.js')) {
      throw new Error('Invalid plausible script URL in lib/site-config.json');
    }
  }
  if (!tags.ga4) return;
  if (env.GA4_MEASUREMENT_ID && env.GA4_MEASUREMENT_ID !== tags.ga4) {
    throw new Error('Conflicting production GA4 measurement ID');
  }
  if (env.GA4_ENHANCED_MEASUREMENT_DISABLED !== undefined && env.GA4_ENHANCED_MEASUREMENT_DISABLED !== 'true') {
    throw new Error('Production GA4 enhanced measurement must be disabled');
  }
}

if (buildEnv === 'production') {
  const config = JSON.parse(readFileSync(new URL('../../../lib/site-config.json', import.meta.url), 'utf8'));
  validateProductionAnalytics(config.analyticsTags);
}
