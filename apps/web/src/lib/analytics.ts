// The site's single browser event boundary. Aggregate events never include
// account, file, quote, attempt, checkout or visit identifiers.
import { FLOW_SCHEMA, analyticsTestMode, trackPlausibleFlow } from '@/lib/photo-flow-analytics';
import { CATALOG_TIERS } from '@/lib/pricing-copy';
import type siteConfig from '../../../../lib/site-config.json';

export const GA_CONSENT_KEY = 'restorephoto-ga4-consent-v2';
const PATHS = ['/examples','/guides','/guides/restorephoto','/how-to-unblur-a-photo','/ai-photo-restoration','/photo-quality-enhancer','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos','/tools/crop-rotate-photo','/restore-scratched-photos','/restore-faded-photos','/restore-old-wedding-photos','/','/pricing','/about','/faq','/privacy','/terms','/refund','/cookies','/contact','/auth/complete'];
const EVENTS = ['page_view','home_visit','impression','cta_click','photo_upload_success','photo_flow_cancelled','tool_start','tool_submit','tool_complete','tool_error','tool_retry','result_download','signup_start','signup_complete','upgrade_click','checkout_start','checkout_error','billing_portal_open','task_start','task_complete','task_error','export','tool_job'];
export type AnalyticsEvent = string;
const ERROR_CODES = ['NETWORK_ERROR','BAD_RESPONSE','STATUS_UNCONFIRMED','UPLOAD_TOO_LARGE','EMPTY_FILE','UNSUPPORTED_MEDIA_TYPE','UPLOAD_REJECTED','NORMALIZER_INPUT_LIMIT','NORMALIZATION_CONSENT_REQUIRED','PROCESSING_UNAVAILABLE','INSUFFICIENT_CREDITS','TRIAL_EXHAUSTED','ASSET_EXPIRED','DOWNLOAD_FAILED','AUTH_REQUIRED','SESSION_REQUIRED','PROVIDER_ERROR','PROVIDER_TIMEOUT','MODERATION_REJECTED','OUTPUT_MODERATION_REJECTED'];
const SCHEMA: Record<string,string[]> = {
  page_view:[], home_visit:[], impression:['above_the_fold_time'], cta_click:['location','destination','moment','offer_id'],
  tool_start:['input_type','input_size','input_format'], tool_submit:['input_size','mode'],
  tool_complete:['duration_ms','resumed'], tool_error:['error_code','error_message','stage'],
  tool_retry:['retry_count'], result_download:['file_format','download_stage'],
  signup_start:['signup_location'], signup_complete:['auth_method'], upgrade_click:['location','plan'],
  checkout_start:['plan'], checkout_error:['plan','error_code'], billing_portal_open:[],
  task_start:['retry','lane'], task_complete:['duration_ms','lane'], task_error:['reason','stage','lane'],
  export:['file_format','lane'], tool_job:['next','outcome','reason','ms','lane','fmt','megapixels']
};
const ENUMS: Record<string,string[]> = {
  location:['hero','pricing','footer','tool','header'], signup_location:['hero','pricing','footer','tool','header','account'],
  destination:['generator','pricing','checkout'], input_type:['file'], input_format:['image/jpeg','image/jpg','image/png','image/webp'],
  mode:['free','paid'], stage:['validation','upload','processing','result_fetch','download'],
  file_format:['png','jpeg','jpg','webp','unknown'], download_stage:['clicked'], auth_method:['google'],
  error_message:['validation_failed','status_unconfirmed','processing_failed','download_failed','service_unavailable'],
  reason:FLOW_SCHEMA.tool_error.reason, moment:['wait','limit','result','export','return','page'],
  lane:['cloud','device'], next:['play','download','adjust','retry','another','leave'],
  outcome:['ok','error','stopped'], fmt:['jpg','jpeg','png','webp']
};
const NUMBERS: Record<string,number> = { input_size:536870912,duration_ms:86400000,above_the_fold_time:86400000,retry_count:1000,ms:86400000,megapixels:1000 };
const gaId = () => process.env.NEXT_PUBLIC_BUILD_ENV === 'production'
  ? ((require('../../../../lib/site-config.json') as typeof siteConfig).analyticsTags as {ga4?:string}|undefined)?.ga4
  : undefined;
export function gaConfigured() { return Boolean(gaId()); }
function w(): any { return typeof window === 'undefined' ? null : window; }
export function hasAnalyticsConsent() {
  try { return gaConfigured() && w()?.navigator.globalPrivacyControl !== true && localStorage.getItem(GA_CONSENT_KEY) === 'granted'; }
  catch { return false; }
}
export function safePath() {
  const path = w()?.location.pathname.replace(/\/$/,'') || '/';
  return PATHS.includes(path) ? path : '/404';
}
export function coarseReferrer(value:string) {
  try {
    const url = new URL(value);
    return ['http:','https:'].includes(url.protocol) && url.hostname !== w()?.location.hostname && !url.username && !url.password ? url.hostname : '';
  } catch { return ''; }
}
function attribution() {
  const result: Record<string,string> = {};
  const query = new URLSearchParams(location.search);
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_content']) {
    const value = query.get(key) || '';
    if (/^[a-zA-Z0-9_.-]{1,60}$/.test(value) && (key !== 'utm_content' || /^(hero|header|footer|sidebar|inline|pricing|button|banner|nav|link|card|email|social)([-_][a-z0-9]{1,12})?$/.test(value))) result[key] = value;
  }
  return result;
}
export function gaPageConfig() {
  const host = coarseReferrer(document.referrer);
  const campaign = attribution();
  return { send_page_view:false, page_location:location.origin + (safePath() === '/' ? '/' : safePath() + '/'),
    page_referrer:host ? `https://${host}/` : '', page_title:safePath(), allow_google_signals:false,
    allow_ad_personalization_signals:false, ...(campaign.utm_source ? {campaign_source:campaign.utm_source} : {}),
    ...(campaign.utm_medium ? {campaign_medium:campaign.utm_medium} : {}), ...(campaign.utm_campaign ? {campaign_name:campaign.utm_campaign} : {}) };
}
export function safeError(code:unknown) { return typeof code === 'string' && ERROR_CODES.includes(code) ? code : 'OTHER'; }
export function safeParams(event:string,input:Record<string,unknown>={}) {
  const out: Record<string,unknown> = {};
  for (const key of SCHEMA[event] || []) {
    const value = input[key];
    if (key === 'error_code') out[key] = safeError(value);
    else if ((key === 'resumed' || key === 'retry') && typeof value === 'boolean') out[key] = value;
    else if ((key === 'plan' || key === 'offer_id') && CATALOG_TIERS.some(p => p.slug === value)) out[key] = value;
    else if (key in NUMBERS && typeof value === 'number' && Number.isFinite(value) && value >= 0) out[key] = Math.min(value,NUMBERS[key]);
    else if (ENUMS[key]?.includes(value as string)) out[key] = value;
  }
  if (event.startsWith('tool_') && event !== 'tool_job' || event === 'result_download') out.tool_name = 'photo_restorer';
  if (event === 'task_error' && !out.reason) out.reason = 'unknown';
  return out;
}

// No persistent browser state for aggregate measurement. A new document owns
// a new set; a React remount does not redefine a business occurrence.
const seen = new WeakMap<Document,Set<string>>();
function claim(key:string) {
  let keys = seen.get(document);
  if (!keys) { keys = new Set(); seen.set(document,keys); }
  if (keys.has(key)) return false;
  keys.add(key);
  return true;
}
function enabled() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  // Explicit previews report only to their own same-origin Worker. No vendor SDKs.
  const production = process.env.NEXT_PUBLIC_BUILD_ENV === 'production';
  const preview = process.env.NEXT_PUBLIC_BUILD_ENV === 'preview' &&
    !['restorephoto.org','www.restorephoto.org'].includes(location.hostname);
  const staging = location.origin === 'https://restorephoto-staging.syaoyong.workers.dev';
  return (production || preview || staging) && w().navigator.globalPrivacyControl !== true &&
    safePath() !== '/404' && !safePath().startsWith('/auth/');
}
function pageProps() {
  const referrer = coarseReferrer(document.referrer);
  const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (navigation?.type === 'reload' || (document.referrer && !referrer)) return {};
  return { entrance:true, ...(referrer ? {referrer} : {}), ...attribution() };
}
function post(name:string, props:Record<string,unknown>) {
  const path = safePath();
  const payload = JSON.stringify({name,path,props,sid:''});
  try {
    (w().__shipsiteEvents ||= []).push({name,path,at:new Date().toISOString()});
  } catch { /* A third-party global cannot prevent delivery. */ }
  try {
    if (name === 'tool_job' && props.next === 'leave' && typeof navigator.sendBeacon === 'function') {
      if (navigator.sendBeacon('/api/_site/events',new Blob([payload],{type:'application/json'}))) return true;
    }
    if (typeof window.fetch !== 'function') return false;
    // No authenticated API wrapper: a 401 must never replay this POST.
    // An origin-only referrer retains the browser's same-origin POST Origin
    // without forwarding page queries, fragments or authorization codes.
    void window.fetch('/api/_site/events',{method:'POST',mode:'same-origin',redirect:'error',credentials:'omit',
      referrerPolicy:'origin',keepalive:true,headers:{'content-type':'application/json'},body:payload}).catch(() => {});
    return true;
  } catch { return false; }
}
function google(event:string,props:Record<string,unknown>) {
  try {
    if (!hasAnalyticsConsent() || !w().__fprGaReady || typeof w().gtag !== 'function') return false;
    const host = coarseReferrer(document.referrer);
    const params: Record<string,unknown> = {...gaPageConfig(),page_slug:safePath(),referrer:host || 'direct',...props,test_mode:analyticsTestMode(),transport_type:'beacon'};
    if (event === 'signup_complete') params.method = 'google';
    if (event === 'checkout_start') {
      const plan = CATALOG_TIERS.find(p => p.slug === params.plan);
      if (!plan) return false;
      const price = plan.amountCents / 100;
      Object.assign(params,{price,value:price,currency:'USD',items:[{item_id:plan.slug,item_name:plan.name,price,quantity:1}]});
    }
    w().gtag('event',event === 'signup_complete' ? 'login' : event === 'checkout_start' ? 'begin_checkout' : event,params);
    return true;
  } catch { return false; }
}
const SITE_EVENTS = new Set(['page_view','home_visit','task_start','task_complete','task_error','export','cta_click','tool_job']);
export function track(event:AnalyticsEvent,input:Record<string,unknown>={},onceKey?:string):boolean {
  if (!enabled() || !EVENTS.includes(event)) return false;
  const siteEvent = SITE_EVENTS.has(event);
  if (!siteEvent && analyticsTestMode() === null) return false;
  if (event === 'home_visit' && safePath() !== '/') return false;
  const props: Record<string,unknown> = event === 'page_view' ? pageProps() : safeParams(event,input);
  if (onceKey && !claim(`${event}:${onceKey}`)) return false;
  // Preserve explicit QA marking without forwarding arbitrary caller properties.
  const siteProps = input.probe === 1 || input.probe === true ? {...props,probe:1} : props;
  const sent = siteEvent && post(event,siteProps);
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return sent;
  const ga = google(event,props);
  const plausible = trackPlausibleFlow(event,{...input,...props});
  if (siteEvent && w().__fprClarityActive && typeof w().clarity === 'function') {
    try { w().clarity('event',event); w().clarity('set','funnel_step',event); } catch { /* optional SDK */ }
  }
  return sent || ga || plausible;
}
export const trackEvent = track;

// A job is measured at its outcome, then flushed at the first subsequent
// action. No File, input name or job ID is retained by this helper.
export function createJobMeasurement(lane:'device'|'cloud') {
  let started:number | null = null;
  let pending:Record<string,unknown> | null = null;
  let format:string | undefined;
  let megapixels:number | undefined;
  let attempts = 0;
  const leave = () => next('leave');
  function next(action:'play'|'download'|'adjust'|'retry'|'another'|'leave') {
    if (!pending) return;
    const facts = pending;
    pending = null;
    window.removeEventListener('pagehide',leave);
    track('tool_job',{...facts,next:action});
  }
  function start(mime?:string,retry=false,pixels?:number) {
    if (!enabled() || started !== null) return;
    next(retry ? 'retry' : 'another');
    started = Date.now();
    format = mime?.split('/')[1];
    megapixels = pixels === undefined ? undefined : Math.round(pixels / 10000) / 100;
    track('task_start',{lane,...(retry || attempts > 0 ? {retry:true} : {})});
    attempts++;
  }
  function finish(outcome:'ok'|'error'|'stopped',reason?:string) {
    if (started === null) return false;
    const ms = Math.max(0,Date.now() - started);
    started = null;
    const error = outcome === 'error' ? {reason:reason || 'unknown'} : {};
    pending = {outcome,lane,ms,fmt:format,megapixels,...error};
    window.addEventListener('pagehide',leave);
    if (outcome === 'ok') track('task_complete',{lane,duration_ms:ms});
    else if (outcome === 'error') track('task_error',{lane,...error});
    return true;
  }
  return {start,finish,next};
}

export function startSignup(location='header') {
  if (!hasAnalyticsConsent()) return;
  if (track('signup_start',{signup_location:location})) try { sessionStorage.setItem('fpr-ga-login-start',String(Date.now())); } catch {}
}
export function confirmLogin(authenticated:boolean) {
  if (!authenticated || !hasAnalyticsConsent()) return;
  try {
    const t = Number(sessionStorage.getItem('fpr-ga-login-start'));
    if (t > 0 && Date.now() - t >= 0 && Date.now() - t < 900000 && track('signup_complete',{auth_method:'google'},`login:${t}`)) sessionStorage.removeItem('fpr-ga-login-start');
  } catch {}
}
export function setAnalyticsConsent(granted:boolean) {
  try { localStorage.setItem(GA_CONSENT_KEY,granted ? 'granted' : 'denied'); } catch { return; }
  if (!granted) {
    w().__fprGaReady = false;
    if (gaConfigured()) w()[`ga-disable-${gaId()}`] = true;
    try { sessionStorage.removeItem('fpr-ga-login-start'); sessionStorage.removeItem('fpr-ga-source'); } catch {}
    if (gaConfigured() && w().gtag) w().gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  }
  window.dispatchEvent(new Event('fpr:ga-consent'));
}
export function installAnalytics() {
  if (!enabled()) return () => {};
  // AnalyticsConsent already mounts this controller once in the shared Layout.
  // Record the anonymous entrance independently of optional SDK consent.
  if (!w().__fprSitePageSent) {
    w().__fprSitePageSent = true;
    track('page_view');
    if (hasAnalyticsConsent() && w().__fprGaReady) w().__fprGaPageSent = true;
  }
  if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return () => {};
  let observer:IntersectionObserver | null = null;
  const impression = () => {
    if (w().__fprGaImpressionSent || document.visibilityState !== 'visible') return;
    const h = document.querySelector('h1');
    if (!h) return;
    const r = h.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return;
    if (track('impression',{above_the_fold_time:Math.round(performance.now())})) w().__fprGaImpressionSent = true;
  };
  const begin = () => {
    const id = gaId();
    if (!id || typeof w().gtag !== 'function') return;
    if (!hasAnalyticsConsent()) { w().__fprGaReady = false; w()[`ga-disable-${id}`] = true; return; }
    w()[`ga-disable-${id}`] = false;
    if (!w().__fprGaReady) w().gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    w().__fprGaReady = true;
    if (!w().__fprGaPageSent) w().__fprGaPageSent = google('page_view',pageProps());
    impression();
  };
  const click = (e:Event) => {
    const target = e.target instanceof Element ? e.target : null;
    const a = target?.closest<HTMLAnchorElement>('a[href]');
    if (!a) return;
    try {
      const url = new URL(a.href);
      if (url.origin === location.origin && url.pathname === '/api/auth/google/begin') startSignup(a.closest('header') ? 'header' : safePath() === '/pricing' ? 'pricing' : 'tool');
    } catch {}
  };
  const storage = (e:StorageEvent) => { if (e.key === GA_CONSENT_KEY || e.key === null) begin(); };
  document.addEventListener('click',click,true);
  document.addEventListener('visibilitychange',impression);
  window.addEventListener('fpr:ga-consent',begin);
  window.addEventListener('storage',storage);
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(impression);
    const h = document.querySelector('h1');
    if (h) observer.observe(h);
  }
  begin();
  return () => {
    observer?.disconnect();
    document.removeEventListener('click',click,true);
    document.removeEventListener('visibilitychange',impression);
    window.removeEventListener('fpr:ga-consent',begin);
    window.removeEventListener('storage',storage);
  };
}
