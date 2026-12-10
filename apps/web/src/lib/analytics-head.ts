import { FLOW_SCHEMA, PLAUSIBLE_FLOW_CONSENT_KEY } from './photo-flow-analytics';

interface SiteConfig {
  analyticsTags?: {
    ga4?: string;
    clarity?: string;
    gtm?: string;
    cloudflare?: string;
    plausible?: { src: string; domain: string };
  };
}

declare global {
  var __shipsiteSiteConfig: SiteConfig | undefined;
}

export function getSiteConfig(): SiteConfig {
  return globalThis.__shipsiteSiteConfig ?? {};
}

const publicPaths = ['/', '/pricing', '/about', '/faq', '/terms', '/privacy', '/refund', '/cookies', '/contact', '/examples', '/guides', '/restore-blurry-face-photo', '/restore-old-family-photos', '/guides/how-to-scan-old-photos', '/tools/crop-rotate-photo'];
const normalize = (path: string) => path.replace(/\/$/, '') || '/';

type PlausibleEvent = { n: string; u: string; r?: string | null; p?: Record<string, string>; $?: unknown };

export function plausibleOptions(w: Window = window) {
  const browser = w as Window & { __fprAnalyticsTest?: boolean; Cypress?: unknown; _phantom?: unknown; __nightmare?: unknown };
  const nav = w.navigator as Navigator & { globalPrivacyControl?: boolean };
  return {
    captureOnLocalhost: browser.__fprAnalyticsTest === true,
    formSubmissions: false,
    fileDownloads: false,
    outboundLinks: false,
    transformRequest(event: PlausibleEvent) {
      const test = browser.__fprAnalyticsTest === true;
      if (nav.globalPrivacyControl === true) return null;
      if (!test && (!['restorephoto.org', 'www.restorephoto.org'].includes(w.location.hostname) || nav.webdriver || browser.Cypress || browser._phantom || browser.__nightmare)) return null;
      const schema = Object.prototype.hasOwnProperty.call(FLOW_SCHEMA, event.n) ? FLOW_SCHEMA[event.n] : undefined;
      if (!schema && !['pageview', 'engagement'].includes(event.n)) return null;
      if (schema) {
        try {
          if (w.localStorage.getItem('restorephoto-ga4-consent-v2') !== 'granted' || w.localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY) !== 'granted') return null;
        } catch { return null; }
      }
      const props: Record<string, string> = { test_mode: test ? 'true' : 'false' };
      if (schema) for (const [key, values] of Object.entries(schema)) {
        const value = event.p?.[key];
        if (value !== undefined && values.includes(value)) props[key] = value;
      }
      const page = new URL(event.u, w.location.origin);
      if (page.pathname.startsWith('/api') || page.pathname.startsWith('/auth/')) return null;
      const path = normalize(page.pathname);
      const clean = new URL(publicPaths.includes(path) ? path : '/404', w.location.origin);
      for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
        const value = page.searchParams.get(key);
        if (value && /^[a-zA-Z0-9_.-]{1,100}$/.test(value)) clean.searchParams.set(key, value);
      }
      event.u = clean.href;
      if (event.r) {
        try {
          const ref = new URL(event.r);
          event.r = ['http:', 'https:'].includes(ref.protocol) && !ref.username && !ref.password && ref.origin !== w.location.origin ? ref.origin : null;
        } catch { event.r = null; }
      }
      event.p = props;
      delete event.$;
      return event;
    }
  };
}

type Plausible = ((...args: unknown[]) => void) & {
  q?: IArguments[];
  o?: ReturnType<typeof plausibleOptions>;
  init?: (options: ReturnType<typeof plausibleOptions>) => void;
};

export function configurePlausible() {
  const w = window as Window & { plausible?: Plausible };
  const tag: Plausible = (w.plausible = w.plausible || function () { (tag.q = tag.q || []).push(arguments); });
  tag.init = tag.init || (options => { tag.o = options; });
  tag.init(plausibleOptions());
}

// The layout owns script loading; this controller only manages the SDK's consent and stop commands.
export function configureClarityConsent(command: (...args: unknown[]) => void) {
  const key = 'restorephoto-clarity-consent-v2';
  const consent = (granted: boolean) => command('consentv2', { ad_Storage: 'denied', analytics_Storage: granted ? 'granted' : 'denied' });
  const gpc = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  const publicPath = (path: string) => publicPaths.includes(normalize(path)) && !['/contact', '/tools/crop-rotate-photo'].includes(normalize(path));
  let granted = false;
  let stopped = false;
  let revision = 0;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    revision++;
    consent(false);
    command('stop');
  };
  const eligible = () => {
    if (!publicPath(location.pathname) || location.search || (location.hash && !/^#[a-zA-Z0-9_-]{1,80}$/.test(location.hash))) return false;
    try {
      if (!document.referrer) return true;
      const ref = new URL(document.referrer);
      return !ref.search && !ref.hash && !ref.username && !ref.password && (ref.origin === location.origin ? publicPath(ref.pathname) : ref.pathname === '/');
    } catch { return false; }
  };
  document.body.setAttribute('data-clarity-mask', 'true');
  if (!eligible() || gpc()) { stop(); return; }
  consent(false);
  const preference = () => {
    try { return localStorage.getItem(key) === 'granted'; } catch { return false; }
  };
  const sync = async () => {
    const ticket = ++revision;
    if (stopped) return;
    if (gpc() || (granted && !preference())) { stop(); return; }
    if (granted || !preference()) return;
    try {
      const response = await fetch('/api/auth/account', { credentials: 'same-origin', cache: 'no-store' });
      const account = await response.json();
      if (ticket !== revision || stopped || !preference()) return;
      if (!response.ok || account.authenticated !== false || gpc()) { stop(); return; }
      granted = true;
      consent(true);
    } catch { if (ticket === revision) stop(); }
  };
  window.addEventListener('fpr:cookie-consent', sync);
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) void sync(); });
  document.addEventListener('change', e => { if (e.target instanceof Element && e.target.matches('input[type=file]')) stop(); }, true);
  window.addEventListener('restorephoto:private-preview', stop);
  document.addEventListener('click', e => {
    const a = e.target instanceof Element ? e.target.closest('a') : null;
    if (a && (a.pathname.startsWith('/api/') || a.pathname.startsWith('/auth/'))) stop();
  }, true);
  window.addEventListener('fpr:auth-changed', stop);
  void sync();
}
