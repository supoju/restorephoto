import { FLOW_SCHEMA, PLAUSIBLE_FLOW_CONSENT_KEY } from './photo-flow-analytics';

const clarityDocuments = new WeakSet<Document>();
const clarityPaths = ['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/','/pricing','/about','/faq','/privacy','/terms','/refund','/cookies'];
const publicClarityPath = (path: string) => clarityPaths.includes(path.replace(/\/$/, '') || '/');

// A privacy stop applies for the lifetime of the document, including layout remounts.
export function installClarityConsent(w: Window & { clarity?: (...args: unknown[]) => void }, load: () => void) {
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return;
  const { document, location, navigator } = w;
  if (clarityDocuments.has(document)) return;
  if (!publicClarityPath(location.pathname) || location.search || (location.hash && !/^#[a-zA-Z0-9_-]{1,80}$/.test(location.hash))) return;
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.search || ref.hash || ref.username || ref.password || (ref.origin === location.origin ? !publicClarityPath(ref.pathname) : ref.pathname !== '/')) return;
    }
  } catch { return; }

  clarityDocuments.add(document);
  document.body.setAttribute('data-clarity-mask', 'true');
  const key = 'restorephoto-clarity-consent-v2';
  let started = false, stopped = false, revision = 0;
  const preference = () => {
    try { return w.localStorage.getItem(key); } catch { return null; }
  };
  const stop = () => {
    stopped = true;
    (w as Window & { __fprClarityActive?: boolean }).__fprClarityActive = false;
    revision++;
    if (started && w.clarity) {
      w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      w.clarity('stop');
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
    (w as Window & { __fprClarityActive?: boolean }).__fprClarityActive = true;
  };
  const sync = () => {
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) stop();
    else if (preference() === 'granted') void start();
    else if (started) stop();
    else revision++;
  };
  w.addEventListener('fpr:cookie-consent', sync);
  w.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
  document.addEventListener('change', e => { if ((e.target as Element | null)?.matches?.('input[type=file]')) stop(); }, true);
  w.addEventListener('restorephoto:private-preview', stop);
  document.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a');
    if (a && (a.pathname.startsWith('/api/') || a.pathname.startsWith('/auth/'))) stop();
  }, true);
  w.addEventListener('fpr:auth-changed', stop);
  sync();
}

// Keep the existing Plausible request filtering for clients supporting init options.
export function configurePlausible(target: Window = window): boolean {
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return false;
  const w = target as any;
  const { location } = w;
  const test = w.__fprAnalyticsTest === true;
  if (w.navigator.globalPrivacyControl === true || location.pathname.startsWith('/auth/') || location.pathname.startsWith('/api')) return false;
  w.plausible = w.plausible || function () { (w.plausible.q = w.plausible.q || []).push(arguments); };
  w.plausible.init = w.plausible.init || function (options: unknown) { w.plausible.o = options; };
  w.plausible.init({
    captureOnLocalhost: test,
    formSubmissions: false,
    fileDownloads: false,
    outboundLinks: false,
    transformRequest(event: { n: string; u: string; r?: string | null; p?: Record<string, string>; $?: unknown }) {
      const nav = w.navigator;
      if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || nav.globalPrivacyControl === true) return null;
      if (!test && (!['restorephoto.org', 'www.restorephoto.org'].includes(location.hostname) || nav.webdriver || w.Cypress || w._phantom || w.__nightmare)) return null;
      const schema = FLOW_SCHEMA[event.n];
      if (!schema && !['pageview', 'engagement'].includes(event.n)) return null;
      if (schema) {
        try {
          if (w.localStorage.getItem('restorephoto-ga4-consent-v2') !== 'granted' || w.localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY) !== 'granted') return null;
        } catch { return null; }
      }
      const props: Record<string, string> = { test_mode: test ? 'true' : 'false' };
      if (schema && event.p) {
        for (const [key, values] of Object.entries(schema)) if (values.includes(event.p[key])) props[key] = event.p[key];
      }
      const page = new URL(event.u, location.origin);
      if (page.pathname.startsWith('/api') || page.pathname.startsWith('/auth/')) return null;
      const path = page.pathname.replace(/\/$/, '') || '/';
      const allowed = ['/','/pricing','/about','/faq','/terms','/privacy','/refund','/cookies','/contact','/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos','/tools/crop-rotate-photo','/restore-scratched-photos','/restore-faded-photos','/restore-old-wedding-photos'];
      const clean = new URL(allowed.includes(path) ? path : '/404', location.origin);
      for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
        const value = page.searchParams.get(key);
        if (value && /^[a-zA-Z0-9_.-]{1,100}$/.test(value)) clean.searchParams.set(key, value);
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
    },
  });
  return true;
}
