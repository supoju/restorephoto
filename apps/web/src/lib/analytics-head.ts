import { GA_CONSENT_KEY } from './analytics';
import { FLOW_SCHEMA, PLAUSIBLE_FLOW_CONSENT_KEY } from './photo-flow-analytics';

export type PlausibleContext = {
  location: Pick<Location, 'origin' | 'hostname'>;
  navigator?: { globalPrivacyControl?: boolean; webdriver?: boolean };
  localStorage?: Pick<Storage, 'getItem'>;
  __fprAnalyticsTest?: boolean;
  Cypress?: unknown;
  _phantom?: unknown;
  __nightmare?: unknown;
};

type PlausibleEvent = { n: string; u: string; r?: string | null; p?: Record<string, string>; $?: unknown };

const allowedPaths = new Set(['/', '/pricing', '/about', '/faq', '/terms', '/privacy', '/refund', '/cookies', '/contact', '/examples', '/guides', '/restore-blurry-face-photo', '/restore-old-family-photos', '/guides/how-to-scan-old-photos', '/guides/how-to-restore-old-photos', '/tools/crop-rotate-photo', '/restore-scratched-photos', '/restore-faded-photos', '/restore-old-wedding-photos']);

export function createPlausibleOptions(browser: PlausibleContext) {
  return {
    captureOnLocalhost: browser.__fprAnalyticsTest === true,
    formSubmissions: false,
    fileDownloads: false,
    outboundLinks: false,
    transformRequest(event: PlausibleEvent) {
      const test = browser.__fprAnalyticsTest === true;
      const nav = browser.navigator;
      if (nav?.globalPrivacyControl === true) return null;
      const { hostname, origin } = browser.location;
      if (!test && (!['restorephoto.org', 'www.restorephoto.org'].includes(hostname) || nav?.webdriver || browser.Cypress || browser._phantom || browser.__nightmare)) return null;
      const schema = Object.prototype.hasOwnProperty.call(FLOW_SCHEMA, event.n) ? FLOW_SCHEMA[event.n] : undefined;
      if (!schema && !['pageview', 'engagement'].includes(event.n)) return null;
      if (schema) {
        try {
          if (browser.localStorage?.getItem(GA_CONSENT_KEY) !== 'granted' || browser.localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY) !== 'granted') return null;
        } catch { return null; }
      }
      const props: Record<string, string> = { test_mode: test ? 'true' : 'false' };
      if (schema) for (const [key, values] of Object.entries(schema)) {
        const value = event.p?.[key];
        if (value !== undefined && values.includes(value)) props[key] = value;
      }
      const page = new URL(event.u, origin);
      if (page.pathname.startsWith('/api') || page.pathname.startsWith('/auth/')) return null;
      const path = page.pathname.replace(/\/$/, '') || '/';
      const clean = new URL(allowedPaths.has(path) ? path : '/404', origin);
      for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
        const value = page.searchParams.get(key);
        if (value && /^[a-zA-Z0-9_.-]{1,100}$/.test(value)) clean.searchParams.set(key, value);
      }
      event.u = clean.href;
      if (event.r) {
        try {
          const ref = new URL(event.r);
          event.r = ['http:', 'https:'].includes(ref.protocol) && !ref.username && !ref.password && ref.origin !== origin ? ref.origin : null;
        } catch { event.r = null; }
      }
      event.p = props;
      delete event.$;
      return event;
    }
  };
}
