import * as React from 'react';
import {trackEvent} from '@/lib/analytics';
import { generateIdempotencyKey, type FetchLike } from '@/lib/api-client';
export function ManageSubscription({apiFetcher}:{apiFetcher?:FetchLike}){
 const [busy,setBusy]=React.useState(false),[message,setMessage]=React.useState(''),[url,setUrl]=React.useState<string|null>(null);const lock=React.useRef(false);
 const open=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setMessage('');try{
  const r=await(apiFetcher||globalThis.fetch.bind(globalThis))('/api/billing/portal',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','Idempotency-Key':generateIdempotencyKey()},body:'{}'});
  if(r.status===401){setMessage('Sign in with Google to manage your subscription.');return;}
  const b=await r.json();if(!r.ok)throw Error();const target=new URL(b.portal_url);if(target.protocol!=='https:'||target.hostname!=='billing.stripe.com'||target.username||target.password)throw Error();trackEvent('billing_portal_open');setUrl(target.href);
 }catch{setMessage('We could not open subscription settings. Contact support for cancellation help.');}finally{lock.current=false;setBusy(false);}};
 return <div className="pricing-manage"><button type="button" className="text-button" disabled={busy} onClick={()=>void open()}>{busy?'Opening settings…':'Manage subscription'}</button>{url&&<a href={url} rel="noreferrer">Continue to subscription settings</a>}{message&&<p role="status">{message} <a href="/api/auth/google/begin?return_to=%2Fpricing%2F">Sign in</a> · <a href="/contact/">Contact support</a></p>}</div>;
}
