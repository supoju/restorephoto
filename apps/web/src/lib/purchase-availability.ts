import * as React from 'react';
import type { FetchLike } from './api-client';
import { RESTORATION_PLANS, OFFER_VERSION } from './restoration-plans.generated';
export function matchesCurrentOffers(value: any): boolean {
 return value?.offer_version===OFFER_VERSION && value.currency==='usd' && value.catalog_version==='r12_20260911' && Array.isArray(value.plans) && value.plans.length===RESTORATION_PLANS.length && RESTORATION_PLANS.every(p=>{
  const rows=value.plans.filter((x:any)=>x.plan===p.slug);const row=rows[0];
  return rows.length===1&&row.amount_cents===p.amountCents&&row.restorations===p.restorations&&row.credits===p.restorations*5&&row.mode===(p.group==='monthly'?'subscription':'payment');
 });
}
export function usePurchaseAvailability(fetcher?:FetchLike){
 const [state,setState]=React.useState({ready:false,loaded:false});
 React.useEffect(()=>{let active=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),6000);
 void(async()=>{try{const r=await (fetcher||globalThis.fetch.bind(globalThis))('/api/public-catalog',{signal:controller.signal,credentials:'omit'});const b=r.ok?await r.json():null;if(active)setState({loaded:true,ready:matchesCurrentOffers(b)&&b.checkout_available===true&&b.provider_available===true});}catch{if(active)setState({ready:false,loaded:true});}finally{clearTimeout(timer);}})();
 return()=>{active=false;clearTimeout(timer);controller.abort();};},[fetcher]);return state;
}
