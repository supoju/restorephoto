import * as React from 'react';
import type {FetchLike} from '@/lib/api-client';
import {formatUtc} from '@/lib/r12-contract';
const browserFetch:FetchLike=(url,init)=>fetch(url,init);
type Plan={name:string;kind:string;credits_granted:number|null;credits_available:number|null;credits_used:number|null;credits_reserved:number|null;expires_at:number;status:string};
type Balance={balances_by_version:Array<{catalog_version:string;spendable:number}>;paid_plans:Plan[];reconciliation_required?:boolean;free?:{available:boolean;state:string;next_eligible_at?:number|null}};
export function AccountRestorations({apiFetcher,authenticated,compact=false}:{apiFetcher?:FetchLike;authenticated?:boolean;compact?:boolean}){
 const fetcher=apiFetcher||browserFetch;
 const [signedIn,setSignedIn]=React.useState(authenticated===true),[balance,setBalance]=React.useState<Balance|null>(null),[error,setError]=React.useState(false),[busy,setBusy]=React.useState(false);
 const refreshRef=React.useRef<()=>void>(()=>{});
 React.useEffect(()=>{
  let active=true,generation=0,timer:ReturnType<typeof setTimeout>|undefined,attempts=0;
  const returned=new URLSearchParams(window.location.search).get('checkout')==='success';
  const refresh=async()=>{
   const current=++generation;setBusy(true);setError(false);setBalance(null);
   try{
    let verified=authenticated;
    if(verified===undefined){const r=await fetcher('/api/auth/account',{credentials:'same-origin',cache:'no-store'});verified=r.ok&&(await r.json()).authenticated===true;}
    if(!active||current!==generation)return;setSignedIn(verified===true);
    if(!verified)return;
    const r=await fetcher('/api/quota',{credentials:'same-origin',cache:'no-store'});
    if(r.status===401){if(active&&current===generation){setSignedIn(false);setBalance(null);}return;}
    const b=await r.json();
    if(!r.ok||!Array.isArray(b.balances_by_version)||!Array.isArray(b.paid_plans)||b.balances_by_version.some((x:any)=>!Number.isSafeInteger(x.spendable)||x.spendable<0))throw new Error('balance_unavailable');
    if(active&&current===generation){setBalance(b);if(returned&&attempts++<10){clearTimeout(timer);timer=setTimeout(()=>void refresh(),3000);}}
   }catch{if(active&&current===generation){setError(true);setBalance(null);}}
   finally{if(active&&current===generation)setBusy(false);}
  };
  const changed=()=>{clearTimeout(timer);void refresh();};refreshRef.current=changed;void refresh();
  window.addEventListener('focus',changed);window.addEventListener('pageshow',changed);window.addEventListener('fpr:quota-changed',changed);window.addEventListener('fpr:auth-changed',changed);
  return()=>{active=false;++generation;clearTimeout(timer);for(const e of ['focus','pageshow','fpr:quota-changed','fpr:auth-changed'])window.removeEventListener(e,changed);};
 },[fetcher,authenticated]);
 if(!signedIn||authenticated===false)return null;
 const count=balance?(balance.balances_by_version.find(b=>b.catalog_version==='r12_20260911')?.spendable ?? 0):null;
 if(compact)return <a className="account-balance-link" href="/auth/complete/">{count===null?'Your plan & balance':`${count} credits available`}</a>;
 return <section className="account-restorations" aria-label="Your plan and balance">
  <div className="account-balance-heading"><h2>Your restorations</h2><button type="button" disabled={busy} onClick={()=>refreshRef.current()}>Refresh balance</button></div>
  {error?<p role="alert">Could not load your balance. Please refresh; your purchased credits have not been removed.</p>:!balance?<p role="status">Loading your balance…</p>:<>
   <p className="account-balance-total" role="status">{count} credits available</p><p>Face enhancement uses 1 credit; whole-photo restoration uses 4. Credits for processing jobs are held separately and charged only on success.</p>
   {balance.reconciliation_required&&<p role="alert">Your balance needs review. Please contact support before purchasing again.</p>}
   {balance.paid_plans.length===0?<p>No paid credit pack has been credited to this account yet.</p>:<div className="account-plan-grid">{balance.paid_plans.map((p,i)=><article className="account-plan" key={i}><h3>{p.name}</h3><p>{p.kind==='monthly'?'Monthly plan':'One-time pack'} · {p.status}</p>{Number.isSafeInteger(p.credits_available)?<><strong>{p.credits_available} available</strong><p>{p.credits_used} credits used · {p.credits_granted} credits purchased{p.credits_reserved?` · ${p.credits_reserved} processing`:''}</p></>:<p>Earlier allowance preserved. Contact support to use it.</p>}<p>Valid until {formatUtc(p.expires_at)}</p></article>)}</div>}
   <p>{balance.free?.available?'Free restoration: 1 available.':balance.free?.next_eligible_at?`Next free restoration: ${formatUtc(balance.free.next_eligible_at)}.`:'Free restoration is not available right now.'}</p>
   <a className="button-link" href="/#restore-photo">Restore a photo</a>
  </>}
 </section>;
}