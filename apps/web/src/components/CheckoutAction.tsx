import * as React from 'react';
import {trackEvent} from '@/lib/analytics';
import {generateIdempotencyKey, type FetchLike} from '@/lib/api-client';
const browserNavigate = (url:string) => window.location.assign(url);
export function CheckoutAction({plan,name,allowed,apiFetcher,subscription=false,navigate=browserNavigate}:{plan:string;name:string;allowed:boolean;apiFetcher?:FetchLike;subscription?:boolean;navigate?:(url:string)=>void}) {
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState<string|null>(null);
 const lock=React.useRef(false),key=React.useRef<string|null>(null);
 const start=async()=>{if(!allowed||lock.current)return;lock.current=true;setBusy(true);setError(null);trackEvent('upgrade_click',{location:'pricing',plan});let leaving=false;
 try{key.current ||= generateIdempotencyKey();const r=await (apiFetcher||globalThis.fetch.bind(globalThis))('/api/billing/checkout',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','Idempotency-Key':key.current},body:JSON.stringify({plan,catalog_version:'r12_20260911'})});
 if(r.status===401){trackEvent('checkout_error',{plan,error_code:'AUTH_REQUIRED'});setError('Sign in with Google before purchasing. Then return to this plan.');return;}
 const b=await r.json();if(!r.ok)throw new Error('checkout_unavailable');const target=new URL(b.checkout_url);if(target.protocol!=='https:'||target.hostname!=='checkout.stripe.com'||target.port||target.username||target.password)throw new Error('invalid_checkout_url');trackEvent('checkout_start',{plan});navigate(target.href);leaving=true;
 }catch{trackEvent('checkout_error',{plan,error_code:'PROCESSING_UNAVAILABLE'});setError('Checkout could not be confirmed. You have not paid on this page. Retry to check the same request, or contact support.');}finally{if(!leaving){lock.current=false;setBusy(false);}}};
 React.useEffect(()=>{const restore=()=>{lock.current=false;setBusy(false);};window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore);},[]);
 if(!allowed)return <button type="button" className="hero-cta pricing-plan-cta" data-shipsite-checkout="" data-product={plan} data-shipsite-cta="" data-shipsite-moment="page" data-shipsite-offer={plan} data-testid={`tier-cta-${plan}`} disabled title="Purchases are being updated">{subscription?'Subscribe to':'Buy'} {name}</button>;
 return <><button type="button" className="hero-cta pricing-plan-cta" data-shipsite-checkout="" data-product={plan} data-shipsite-cta="" data-shipsite-moment="page" data-shipsite-offer={plan} data-testid={`tier-cta-${plan}`} disabled={busy} onClick={()=>void start()}>{busy?'Preparing secure checkout…':`${subscription?'Subscribe to':'Buy'} ${name}`}</button>{error&&<p role="alert">{error} <a href="/api/auth/google/begin?return_to=%2Fpricing%2F">Sign in with Google</a></p>}</>;
}
