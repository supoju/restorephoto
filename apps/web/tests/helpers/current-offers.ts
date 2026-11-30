import { RESTORATION_PLANS, OFFER_VERSION } from '@/lib/restoration-plans.generated';
export function currentCatalog(ready=true){return {offer_version:OFFER_VERSION,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',currency:'usd',checkout_available:ready,provider_available:ready,plans:RESTORATION_PLANS.map(p=>({plan:p.slug,amount_cents:p.amountCents,restorations:p.restorations,credits:p.credits,mode:'payment'}))};}
export const jsonResponse=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
