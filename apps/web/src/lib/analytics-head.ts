import { GA_CONSENT_KEY } from './analytics';
import { FLOW_SCHEMA, PLAUSIBLE_FLOW_CONSENT_KEY } from './photo-flow-analytics';

const plausiblePaths = ['/', '/pricing', '/about', '/faq', '/terms', '/privacy', '/refund', '/cookies', '/contact', '/examples', '/guides', '/restore-blurry-face-photo', '/restore-old-family-photos', '/guides/how-to-scan-old-photos', '/guides/how-to-restore-old-photos', '/tools/crop-rotate-photo', '/restore-scratched-photos', '/restore-faded-photos', '/restore-old-wedding-photos'];
const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const normalize = (path: string) => path.replace(/\/$/, '') || '/';
const testMode = () => (window as Window & { __fprAnalyticsTest?: boolean }).__fprAnalyticsTest === true;
const hasGpc = () => (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
const safeCampaign = (key: string, value: string) => campaignKeys.includes(key) && /^[a-zA-Z0-9_.-]{1,100}$/.test(value);

// The configured script can auto-report the current URL. Fail closed on private
// routes and URLs before loading it, even if it does not use the request hook.
export function canLoadPlausible() {
  if (!plausiblePaths.includes(normalize(location.pathname)) || location.hash) return false;
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (!safeCampaign(key, value)) return false;
  }
  try {
    if (!document.referrer) return true;
    const ref = new URL(document.referrer);
    return ['http:', 'https:'].includes(ref.protocol) && !ref.username && !ref.password && !ref.search && !ref.hash &&
      (ref.origin === location.origin ? plausiblePaths.includes(normalize(ref.pathname)) : ref.pathname === '/');
  } catch { return false; }
}

interface PlausibleRequest {
  n: string;
  u: string;
  r?: string | null;
  p?: Record<string, string>;
  $?: unknown;
}

export function plausibleOptions() {
  return {
    captureOnLocalhost: testMode(),
    formSubmissions: false,
    fileDownloads: false,
    outboundLinks: false,
    transformRequest(event: PlausibleRequest) {
      const test = testMode();
      const w = window as Window & { Cypress?: unknown; _phantom?: unknown; __nightmare?: unknown };
      if (hasGpc()) return null;
      if (!test && (!['restorephoto.org', 'www.restorephoto.org'].includes(location.hostname) || navigator.webdriver || w.Cypress || w._phantom || w.__nightmare)) return null;
      const schema = Object.prototype.hasOwnProperty.call(FLOW_SCHEMA, event.n) ? FLOW_SCHEMA[event.n] : undefined;
      if (!schema && !['pageview', 'engagement'].includes(event.n)) return null;
      if (schema) {
        try {
          if (localStorage.getItem(GA_CONSENT_KEY) !== 'granted' || localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY) !== 'granted') return null;
        } catch { return null; }
      }
      const props: Record<string, string> = { test_mode: test ? 'true' : 'false' };
      if (schema) {
        for (const [key, values] of Object.entries(schema)) {
          const value = event.p?.[key];
          if (value !== undefined && values.includes(value)) props[key] = value;
        }
      }
      const page = new URL(event.u, location.origin);
      if (page.pathname.startsWith('/api') || page.pathname.startsWith('/auth/')) return null;
      const path = normalize(page.pathname);
      const clean = new URL(plausiblePaths.includes(path) ? path : '/404', location.origin);
      for (const key of campaignKeys) {
        const value = page.searchParams.get(key);
        if (value && safeCampaign(key, value)) clean.searchParams.set(key, value);
      }
      event.u = clean.href;
      if (event.r) {
        try {
          const ref = new URL(event.r);
          event.r = ['http:', 'https:'].includes(ref.protocol) && !ref.username && !ref.password && ref.origin !== location.origin ? ref.origin : null;
        } catch { event.r = null; }
      }
      event.p = props;
      delete event.$;
      return event;
    }
  };
}

const clarityPaths = ['/examples', '/guides', '/restore-blurry-face-photo', '/restore-old-family-photos', '/guides/how-to-scan-old-photos', '/', '/pricing', '/about', '/faq', '/privacy', '/terms', '/refund', '/cookies'];
const clarityDocuments = new WeakSet<Document>();

// This controller lives for the document, not the layout. In particular, a
// remount must not undo a stop after consent withdrawal or private preview.
export function installClarityConsent(load: () => void, w: Window = window) {
  const doc = w.document;
  const loc = w.location;
  const publicPath = (path: string) => clarityPaths.includes(normalize(path));
  if (clarityDocuments.has(doc) || !publicPath(loc.pathname) || loc.search || (loc.hash && !/^#[a-zA-Z0-9_-]{1,80}$/.test(loc.hash))) return;
  try {
    if (doc.referrer) {
      const ref = new URL(doc.referrer);
      if (ref.search || ref.hash || ref.username || ref.password || (ref.origin === loc.origin ? !publicPath(ref.pathname) : ref.pathname !== '/')) return;
    }
  } catch { return; }
  clarityDocuments.add(doc);
  const key = 'restorephoto-clarity-consent-v2';
  let started = false, stopped = false, revision = 0;
  const preference = () => {
    try { return w.localStorage.getItem(key); } catch { return null; }
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    revision++;
    const clarity = (w as Window & { clarity?: (...args: unknown[]) => void }).clarity;
    if (started && clarity) {
      clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      clarity('stop');
    }
  };
  const start = async () => {
    if (started || stopped || preference() !== 'granted') return;
    const ticket = ++revision;
    try {
      const response = await w.fetch('/api/auth/account', { credentials: 'same-origin', cache: 'no-store' });
      const account = await response.json();
      if (!response.ok || account.authenticated !== false || ticket !== revision || stopped || preference() !== 'granted') return;
    } catch { return; }
    started = true;
    load();
  };
  const sync = () => {
    if ((w.navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) stop();
    else if (preference() === 'granted') void start();
    else if (started) stop();
    else revision++;
  };
  doc.body.setAttribute('data-clarity-mask', 'true');
  w.addEventListener('fpr:cookie-consent', sync);
  w.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
  doc.addEventListener('change', e => {
    if ((e.target as Element | null)?.matches?.('input[type=file]')) stop();
  }, true);
  doc.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a');
    if (a && (a.pathname.startsWith('/api/') || a.pathname.startsWith('/auth/'))) stop();
  }, true);
  w.addEventListener('restorephoto:private-preview', stop);
  w.addEventListener('fpr:auth-changed', stop);
  sync();
}
