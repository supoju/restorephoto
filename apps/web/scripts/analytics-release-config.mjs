// Only an explicit production build enables owner tags; NODE_ENV is not a release flag.
import { readFileSync } from 'node:fs';

export const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV ?? '';

// The checked-in site settings are the release authority. Never require owner
// credentials for a preview, or let legacy environment values override them.
export function validateProductionAnalytics(tags, env = process.env) {
  if (!tags || typeof tags !== 'object' ||
      typeof tags.ga4 !== 'string' || !/^G-[A-Z0-9]+$/.test(tags.ga4) ||
      typeof tags.clarity !== 'string' || !/^[a-z0-9]+$/i.test(tags.clarity) ||
      typeof tags.cloudflare !== 'string' || !/^[a-f0-9]{32}$/i.test(tags.cloudflare) ||
      (tags.gtm !== undefined && (typeof tags.gtm !== 'string' || !/^GTM-[A-Z0-9]+$/.test(tags.gtm))) ||
      tags.plausible?.domain !== 'restorephoto.org' ||
      tags.plausible?.src !== 'https://plausible.shipsolo.io/js/script.js') {
    throw new Error('Invalid or incomplete production analytics settings in lib/site-config.json');
  }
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
