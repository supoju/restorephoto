import {generateIdempotencyKey} from '@/lib/api-client';

// Only low-cardinality business facts cross this boundary. Task/quote IDs stay local.
export const PLAUSIBLE_FLOW_CONSENT_KEY='restorephoto-plausible-flow-consent-v1';
export const FLOW_SCHEMA:Record<string,Record<string,string[]>>={
 tool_start:{},tool_submit:{},photo_upload_success:{},tool_complete:{},
 task_start:{lane:['device','cloud']},task_complete:{lane:['device','cloud']},
 task_error:{lane:['device','cloud'],reason:['unsupported_format','file_too_large','empty_file','upload_rejected','timeout','rate_limited','provider_error','result_unavailable','network_error','invalid_response','moderation_rejected','auth_required','quota_exhausted','service_unavailable','unknown']},
 export:{lane:['device','cloud'],file_format:['jpg','jpeg','png','webp']},
 cta_click:{moment:['wait','limit','result','export','return','page']},
 tool_job:{lane:['device','cloud'],outcome:['ok','error','stopped'],next:['play','download','adjust','retry','another','leave']},
 result_download:{download_stage:['clicked']},
 tool_error:{stage:['validation','upload','processing','result_fetch','download'],reason:['unsupported_format','file_too_large','empty_file','upload_rejected','timeout','rate_limited','provider_error','result_unavailable','network_error','invalid_response','moderation_rejected','auth_required','quota_exhausted','service_unavailable','unknown']},
 photo_flow_cancelled:{stage:['upload','processing']},
 home_visit:{},home_restoration_started:{},
 // A completed job is not proof that its result image was displayed.
 home_result_displayed:{},
 home_result_not_displayed:{reason:['result_unavailable','image_load_failed','network_error','invalid_response','timeout','provider_error','rate_limited','moderation_rejected','auth_required','quota_exhausted','service_unavailable','cancelled']}
};
export function flowReason(code:unknown):string{
 switch(code){
 case 'UNSUPPORTED_MEDIA_TYPE':return 'unsupported_format';
 case 'UPLOAD_TOO_LARGE':case 'NORMALIZER_INPUT_LIMIT':return 'file_too_large';
 case 'EMPTY_FILE':return 'empty_file';case 'UPLOAD_REJECTED':return 'upload_rejected';
 case 'PROVIDER_TIMEOUT':case 'TIMEOUT':return 'timeout';
 case 'RATE_LIMITED':case 'RATE_LIMIT_EXCEEDED':case 'TOO_MANY_REQUESTS':return 'rate_limited';
 case 'PROVIDER_ERROR':case 'PROVIDER_FAILED':return 'provider_error';
 case 'ASSET_EXPIRED':case 'RESULT_UNAVAILABLE':case 'DOWNLOAD_FAILED':return 'result_unavailable';
 case 'NETWORK_ERROR':return 'network_error';case 'BAD_RESPONSE':return 'invalid_response';
 case 'MODERATION_REJECTED':case 'OUTPUT_MODERATION_REJECTED':return 'moderation_rejected';
 case 'AUTH_REQUIRED':case 'SESSION_REQUIRED':return 'auth_required';
 case 'INSUFFICIENT_CREDITS':case 'TRIAL_EXHAUSTED':return 'quota_exhausted';
 case 'PROCESSING_UNAVAILABLE':case 'SERVICE_UNAVAILABLE':return 'service_unavailable';
 default:return 'unknown';
 }
}
export function analyticsTestMode(){
 // A browser test marker must never override an isolated build.
 if(process.env.NEXT_PUBLIC_BUILD_ENV!=='production'||typeof window==='undefined')return null;
 const w=window as any;
 if(w.__fprAnalyticsTest===true)return 'true';
 if(process.env.NODE_ENV!=='production'||!['restorephoto.org','www.restorephoto.org'].includes(location.hostname)||navigator.webdriver||w.Cypress||w._phantom||w.__nightmare)return null;
 return 'false';
}
function plausibleFlowMode(){
 const w=window as any,mode=analyticsTestMode();
 if(mode===null||w.navigator.globalPrivacyControl===true||localStorage.getItem('restorephoto-ga4-consent-v2')!=='granted'||localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY)!=='granted'||typeof w.plausible!=='function')return null;
 return mode;
}
const flowOnceKey=(event:string,attempt:string)=>'fpr-plausible-flow:'+event+':'+attempt;
const homeAttemptKey=(jobId:string)=>'fpr-home-attempt:'+jobId;

export function recordHomeRestorationStarted(jobId:string,retry=false){
 try{
  if(plausibleFlowMode()===null)return;
  // Only a confirmed homepage submission or retry establishes attribution.
  // A user retry can reuse the job ID but represents a new attempt.
  const key=homeAttemptKey(jobId);
  const attempt=(!retry&&sessionStorage.getItem(key))||generateIdempotencyKey();
  sessionStorage.setItem(key,attempt);
  trackPlausibleFlow('home_restoration_started',{},attempt);
 }catch{/* Analytics must not interrupt restoration. */}
}

export function recordHomeResult(event:'home_result_displayed'|'home_result_not_displayed',jobId:string,reason?:string){
 try{
  if(plausibleFlowMode()===null)return;
  const attempt=sessionStorage.getItem(homeAttemptKey(jobId));
  if(!attempt)return;
  // A later expiry or failed reload cannot undo an earlier display.
  if(event==='home_result_not_displayed'&&sessionStorage.getItem(flowOnceKey('home_result_displayed',attempt)))return;
  trackPlausibleFlow(event,reason?{reason}:{},attempt);
 }catch{/* Analytics must not interrupt restoration. */}
}

export function trackPlausibleFlow(event:string,input:Record<string,unknown>,onceKey?:string):boolean{
 try{
 const w=window as any,mode=plausibleFlowMode(),schema=FLOW_SCHEMA[event];
 if(!schema||mode===null)return false;
 const props:Record<string,string>={test_mode:mode};
 for(const [key,values] of Object.entries(schema))if(values.includes(input[key] as string))props[key]=input[key] as string;
 // Persist before invoking a queued/async SDK: callbacks, refreshes and transport failures cannot replay it.
 // Never retry analytics automatically: at-most-once attempts deliberately prefer undercount to duplication.
 if(onceKey){const key=flowOnceKey(event,onceKey);if(sessionStorage.getItem(key))return false;sessionStorage.setItem(key,'1');}
 w.plausible(event,{props});return true;
 }catch{return false;}
}
