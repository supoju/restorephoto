import { coarseReferrer, hasAnalyticsConsent, safePath } from './analytics';
import { analyticsTestMode, PLAUSIBLE_FLOW_CONSENT_KEY } from './photo-flow-analytics';
import { clarityActive } from './analytics-head';

// The site's default measurement mode is aggregate. No visit, account,
// attempt, checkout or file identifiers belong in this transport.
type Scalar = string | number | boolean;
type Props = Record<string, Scalar>;
type EventName = 'page_view' | 'task_start' | 'task_complete' | 'task_error' | 'export' | 'tool_job' | 'cta_click' | 'paywall_shown' | 'first_paid_use';
type EventWindow = Window & {
  __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  __fprGaReady?: boolean;
  gtag?: (...args: unknown[]) => void;
  plausible?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
};
const endpoint = '/api/_site/events';
const names = new Set<string>(['page_view','task_start','task_complete','task_error','export','tool_job','cta_click','paywall_shown','first_paid_use']);
const enums: Record<string, readonly string[]> = {
  lane: ['cloud','device'],
  outcome: ['ok','error','stopped'],
  next: ['play','download','adjust','retry','another','leave'],
  fmt: ['jpg','jpeg','png','webp'],
  moment: ['wait','limit','result','export','return','page'],
  where: ['processing'],
  reason: ['unsupported_format','file_too_large','empty_file','upload_rejected','timeout','rate_limited','provider_error','result_unavailable','network_error','invalid_response','moderation_rejected','auth_required','quota_exhausted','service_unavailable','unknown','image_load_failed','export_failed','limit','length','size','quality','wait']
};
function cleanProps(input: Record<string, unknown>): Props {
  const props: Props = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(enums, key) && enums[key].includes(value)) props[key] = value;
    else if ((key === 'entrance' || key === 'retry') && value === true) props[key] = true;
    else if (key === 'probe' && value === 1) props.probe = 1;
    else if (key === 'ms' && typeof value === 'number' && Number.isFinite(value) && value >= 0) props.ms = Math.min(86400000, Math.round(value));
    else if (key === 'megapixels' && typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 100) props.megapixels = Math.round(value * 100) / 100;
    else if (key === 'referrer' && typeof value === 'string' && /^[a-z0-9.-]{1,253}$/i.test(value)) props.referrer = value;
    else if (['utm_source','utm_medium','utm_campaign','utm_content'].includes(key) && typeof value === 'string' && /^[a-z0-9_.-]{1,64}$/i.test(value)) props[key] = value;
    else if (['plan_id','offer_id'].includes(key) && typeof value === 'string' && /^[a-z0-9][a-z0-9_.-]{0,39}$/.test(value)) props[key] = value;
    else if (key === 'variant' && typeof value === 'string' && value.length <= 120 && /^[a-z0-9_.-]+:[a-z0-9_.-]+(?:,[a-z0-9_.-]+:[a-z0-9_.-]+)*$/.test(value)) props.variant = value;
  }
  return props;
}

function sendToConsentedVendors(w: EventWindow, name: EventName, props: Props) {
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || analyticsTestMode() === null) return;
  // installAnalytics owns the consent-aware GA page view; Plausible owns its
  // automatic public page view. Never send a second page view to either SDK.
  if (name !== 'page_view') {
    try {
      if (hasAnalyticsConsent() && w.__fprGaReady) w.gtag?.('event', name, props);
    } catch { /* SDK failures cannot block the first-party event. */ }
    try {
      if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl !== true && localStorage.getItem('restorephoto-ga4-consent-v2') === 'granted' && localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY) === 'granted') {
        w.plausible?.(name, { props });
      }
    } catch { /* Optional collection remains off when preferences are unavailable. */ }
  }
  try {
    if (clarityActive(document)) {
      w.clarity?.('event', name);
      w.clarity?.('set', 'funnel_step', name);
    }
  } catch { /* Optional SDK. */ }
}

export function track(name: EventName, input: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined' || !names.has(name)) return;
  try {
    const w = window as EventWindow;
    const path = safePath();
    const props = cleanProps(input);
    const at = new Date().toISOString();
    (w.__shipsiteEvents ||= []).push({ name, path, at });
    const body = JSON.stringify({ name, path, props, sid: '' });
    let queued = false;
    if (name === 'tool_job' && props.next === 'leave') {
      try { queued = navigator.sendBeacon?.(endpoint, new Blob([body], { type: 'application/json' })) === true; } catch { /* Fall back to keepalive. */ }
    }
    if (!queued) {
      try {
        void window.fetch(endpoint, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
      } catch { /* A missing transport must not interrupt the visitor's action. */ }
    }
    sendToConsentedVendors(w, name, props);
  } catch { /* Never retry an ambiguous delivery or interrupt the photo workflow. */ }
}

export function entranceProps(): Props {
  const props: Props = {};
  try {
    const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'reload') return props;
    const host = coarseReferrer(document.referrer);
    if (document.referrer && (!host || host === location.hostname)) return props;
    props.entrance = true;
    if (host) props.referrer = host;
    const query = new URLSearchParams(location.search);
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      const value = query.get(key);
      if (value && /^[a-z0-9_.-]{1,64}$/i.test(value)) props[key] = value;
    }
  } catch { /* Keep the page view even without navigation metadata. */ }
  return props;
}
