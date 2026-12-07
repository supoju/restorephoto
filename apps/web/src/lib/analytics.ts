// Explicit, consent-gated events only. Never ingest DOM text, filenames,
// account IDs, provider errors, signed URLs, OAuth parameters or payment IDs.
import {FLOW_SCHEMA,analyticsTestMode,trackPlausibleFlow} from '@/lib/photo-flow-analytics';
import {CATALOG_TIERS} from '@/lib/pricing-copy';
export const GA_CONSENT_KEY='restorephoto-ga4-consent-v2';
const PATHS=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos','/tools/crop-rotate-photo','/restore-scratched-photos','/restore-faded-photos','/restore-old-wedding-photos','/','/pricing','/about','/faq','/privacy','/terms','/refund','/cookies','/contact','/auth/complete'];
const EVENTS=['page_view','impression','cta_click','photo_upload_success','photo_flow_cancelled','tool_start','tool_submit','tool_complete','tool_error','tool_retry','result_download','signup_start','signup_complete','upgrade_click','checkout_start','checkout_error','billing_portal_open'];
export type AnalyticsEvent=typeof EVENTS[number];
const ERROR_CODES=['NETWORK_ERROR','BAD_RESPONSE','STATUS_UNCONFIRMED','UPLOAD_TOO_LARGE','EMPTY_FILE','UNSUPPORTED_MEDIA_TYPE','UPLOAD_REJECTED','NORMALIZER_INPUT_LIMIT','NORMALIZATION_CONSENT_REQUIRED','PROCESSING_UNAVAILABLE','INSUFFICIENT_CREDITS','TRIAL_EXHAUSTED','ASSET_EXPIRED','DOWNLOAD_FAILED','AUTH_REQUIRED','SESSION_REQUIRED','PROVIDER_ERROR','PROVIDER_TIMEOUT','MODERATION_REJECTED','OUTPUT_MODERATION_REJECTED'];
const ALIASES:Record<string,string>={signup_complete:'login',checkout_start:'begin_checkout'};
const SCHEMA:Record<string,string[]>={page_view:[],impression:['above_the_fold_time'],cta_click:['location','destination'],tool_start:['input_type','input_size','input_format'],tool_submit:['input_size','mode'],tool_complete:['duration_ms','resumed'],tool_error:['error_code','error_message','stage'],tool_retry:['retry_count'],result_download:['file_format','download_stage'],signup_start:['signup_location'],signup_complete:['auth_method'],upgrade_click:['location','plan'],checkout_start:['plan','price'],checkout_error:['plan','error_code'],billing_portal_open:[]};
const ENUMS:Record<string,string[]>={location:['hero','pricing','footer','tool','header'],signup_location:['hero','pricing','footer','tool','header','account'],destination:['generator','pricing','checkout'],input_type:['file'],input_format:['image/jpeg','image/jpg','image/png','image/webp'],mode:['free','paid'],stage:['validation','upload','processing','result_fetch','download'],file_format:['png','jpeg','webp','unknown'],download_stage:['clicked'],auth_method:['google'],error_message:['validation_failed','status_unconfirmed','processing_failed','download_failed','service_unavailable']};
const NUMBERS:Record<string,number>={input_size:536870912,duration_ms:86400000,above_the_fold_time:86400000,retry_count:1000,price:100000};
export function gaConfigured(){return /^G-[A-Z0-9]{6,20}$/.test(process.env.GA4_MEASUREMENT_ID||'')&&process.env.GA4_ENHANCED_MEASUREMENT_DISABLED==='true';}
function w():any{return typeof window==='undefined'?null:window;}
export function hasAnalyticsConsent(){try{return gaConfigured()&&w()?.navigator.globalPrivacyControl!==true&&localStorage.getItem(GA_CONSENT_KEY)==='granted';}catch{return false;}}
export function safePath(){const path=w()?.location.pathname.replace(/\/$/,'')||'/';return PATHS.includes(path)?path:'/404';}
export function coarseReferrer(value:string){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&u.origin!==w()?.location.origin&&!u.username&&!u.password?u.hostname:'';}catch{return '';}}
function referrer(){const fresh=coarseReferrer(document.referrer);try{if(fresh)sessionStorage.setItem('fpr-ga-source',fresh);const stored=sessionStorage.getItem('fpr-ga-source')||'';return fresh||(/^[a-z0-9.-]{1,253}$/.test(stored)?stored:'direct');}catch{return fresh||'direct';}}
function campaigns(){
 const result:Record<string,string>={};
 try{const query=new URLSearchParams(location.search);for(const [source,target] of [['utm_source','campaign_source'],['utm_medium','campaign_medium'],['utm_campaign','campaign_name']]){const value=query.get(source)||'';if(/^[a-zA-Z0-9_. -]{1,80}$/.test(value))result[target]=value;}}catch{}
 return result;
}
export function safeError(code:unknown){return typeof code==='string'&&ERROR_CODES.includes(code)?code:'OTHER';}
export function safeParams(event:string,input:Record<string,unknown>={}){
 const out:Record<string,unknown>={};
 for(const key of SCHEMA[event]||[]){const v=input[key];if(key==='error_code')out[key]=safeError(v);else if(key==='resumed'&&typeof v==='boolean')out[key]=v;else if(key==='plan'&&CATALOG_TIERS.some(p=>p.slug===v))out[key]=v;else if(key in NUMBERS&&typeof v==='number'&&Number.isFinite(v)&&v>=0)out[key]=Math.min(v,NUMBERS[key]);else if(ENUMS[key]?.includes(v as string))out[key]=v;}
 if(event.startsWith('tool_')||event==='result_download')out.tool_name='photo_restorer';
 return out;
}
// Deduplication keys remain local to this tab, never included in payloads.
export function trackEvent(event:AnalyticsEvent,input:Record<string,unknown>={},onceKey?:string):boolean{
 if(!EVENTS.includes(event)||analyticsTestMode()===null)return false;
 const plausible=safePath()!=='/404'&&trackPlausibleFlow(event,input,onceKey);
 return trackGaEvent(event,input,onceKey)||plausible;
}
function trackGaEvent(event:AnalyticsEvent,input:Record<string,unknown>={},onceKey?:string):boolean{
 try{
  if(!EVENTS.includes(event)||!hasAnalyticsConsent()||!w()?.__fprGaReady||typeof w().gtag!=='function'||safePath()==='/404')return false;
  let seen:string[]=[];try{seen=JSON.parse(sessionStorage.getItem('fpr-ga-once')||'[]');if(!Array.isArray(seen))seen=[];}catch{}
  if(onceKey){
   if(seen.includes(onceKey))return false;
   // A blocked/full store suppresses this sink rather than risking replay.
   sessionStorage.setItem('fpr-ga-once',JSON.stringify([...seen,onceKey]));
  }
  const ua=navigator.userAgent,host=referrer();
  const common={...campaigns(),page_slug:safePath(),page_location:location.origin+(safePath()==='/'?'/':safePath()+'/'),page_referrer:host==='direct'?'':`https://${host}/`,referrer:host,device_type:/iPad|tablet/i.test(ua)?'tablet':/mobile|Android/i.test(ua)?'mobile':'desktop',os:/Android/i.test(ua)?'android':/iPhone|iPad/i.test(ua)?'ios':/Windows/i.test(ua)?'windows':/Mac/i.test(ua)?'macos':/Linux/i.test(ua)?'linux':'other'};
  const params:any={...common,...safeParams(event,input),test_mode:analyticsTestMode(),transport_type:'beacon'};
  for(const [key,values] of Object.entries(FLOW_SCHEMA[event]||{}))if(values.includes(input[key] as string))params[key]=input[key];
  if(event==='signup_complete')params.method='google';
  if(event==='checkout_start'){const p=CATALOG_TIERS.find(p=>p.slug===params.plan);if(!p)return false;params.price=p.amountCents/100;params.value=p.amountCents/100;params.currency='USD';params.items=[{item_id:p.slug,item_name:p.name,price:p.amountCents/100,quantity:1}];}
  w().gtag('event',ALIASES[event]||event,params);
  return true;
 }catch{return false;}
}
export function startSignup(location='header'){
 if(trackEvent('signup_start',{signup_location:location}))try{sessionStorage.setItem('fpr-ga-login-start',String(Date.now()));}catch{}
}
export function confirmLogin(authenticated:boolean){
 if(!authenticated||!hasAnalyticsConsent())return;
 try{const t=Number(sessionStorage.getItem('fpr-ga-login-start'));if(t>0&&Date.now()-t>=0&&Date.now()-t<900000&&trackEvent('signup_complete',{auth_method:'google'},`login:${t}`))sessionStorage.removeItem('fpr-ga-login-start');}catch{}
}
export function setAnalyticsConsent(granted:boolean){
 try{localStorage.setItem(GA_CONSENT_KEY,granted?'granted':'denied');}catch{return;}
 if(!granted){w().__fprGaReady=false;w()[`ga-disable-${process.env.GA4_MEASUREMENT_ID}`]=true;try{sessionStorage.removeItem('fpr-ga-login-start');sessionStorage.removeItem('fpr-ga-source');}catch{}if(w().gtag)w().gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});}
 window.dispatchEvent(new Event('fpr:ga-consent'));
}
export function installAnalytics(){
 if(!gaConfigured()||!w()||analyticsTestMode()===null)return ()=>{};
 let pageSent=Boolean(w().__fprGaPageSent),impressionSent=Boolean(w().__fprGaImpressionSent),observer:IntersectionObserver|null=null;
 const impression=()=>{if(impressionSent||document.visibilityState!=='visible')return;const h=document.querySelector('h1');if(!h)return;const r=h.getBoundingClientRect();if(r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)return;if(trackEvent('impression',{above_the_fold_time:Math.round(performance.now())})){impressionSent=true;w().__fprGaImpressionSent=true;}};
 const begin=()=>{
  if(!hasAnalyticsConsent()){w().__fprGaReady=false;w()[`ga-disable-${process.env.GA4_MEASUREMENT_ID}`]=true;return;}
  const id=process.env.GA4_MEASUREMENT_ID!;w()[`ga-disable-${id}`]=false;
  if(!w().__fprGaInitialized){
   w().__fprGaInitialized=true;w().dataLayer=w().dataLayer||[];w().gtag=function(){w().dataLayer.push(arguments);};
   w().gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   w().gtag('js',new Date());
   const host=referrer();
   w().gtag('config',id,{...campaigns(),send_page_view:false,page_location:location.origin+(safePath()==='/'?'/':safePath()+'/'),page_referrer:host==='direct'?'':`https://${host}/`,page_title:safePath(),allow_google_signals:false,allow_ad_personalization_signals:false});
   const script=document.createElement('script');script.async=true;script.src=`https://www.googletagmanager.com/gtag/js?id=${id}`;script.dataset.fprGa='true';document.head.appendChild(script);
  }
  w().gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});w().__fprGaReady=true;
  if(!pageSent){pageSent=trackEvent('page_view');w().__fprGaPageSent=pageSent;}impression();
 };
 const click=(e:Event)=>{const target=e.target instanceof Element?e.target:null;if(!target)return;const c=target.closest<HTMLElement>('[data-analytics-cta]');if(c)trackEvent('cta_click',{location:c.dataset.analyticsCta,destination:c.dataset.analyticsDestination});const a=target.closest<HTMLAnchorElement>('a[href]');if(a){try{const u=new URL(a.href);if(u.origin===location.origin&&u.pathname==='/api/auth/google/begin')startSignup(a.closest('header')?'header':safePath()==='/pricing'?'pricing':'tool');}catch{}}};
 const storage=(e:StorageEvent)=>{if(e.key===GA_CONSENT_KEY||e.key===null)begin();};
 document.addEventListener('click',click,true);document.addEventListener('visibilitychange',impression);window.addEventListener('fpr:ga-consent',begin);window.addEventListener('storage',storage);
 if(typeof IntersectionObserver!=='undefined'){observer=new IntersectionObserver(impression);const h=document.querySelector('h1');if(h)observer.observe(h);}
 begin();
 return ()=>{observer?.disconnect();document.removeEventListener('click',click,true);document.removeEventListener('visibilitychange',impression);window.removeEventListener('fpr:ga-consent',begin);window.removeEventListener('storage',storage);};
}
