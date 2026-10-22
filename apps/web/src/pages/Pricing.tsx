import * as React from 'react';
import { AccountRestorations } from '@/components/AccountRestorations';
import { FAQ_PRICING } from '@/lib/page-meta';
import { CATALOG_TIERS } from '@/lib/pricing-copy';
import type { FetchLike } from '@/lib/api-client';
import { CheckoutAction } from '@/components/CheckoutAction';
import { ManageSubscription } from '@/components/ManageSubscription';
import { usePurchaseAvailability } from '@/lib/purchase-availability';
export interface PricingPageProps { apiFetcher?:FetchLike }
export function PricingPage({apiFetcher}:PricingPageProps={}){
 const availability=usePurchaseAvailability(apiFetcher);const [returned,setReturned]=React.useState<string|null>(null);
 React.useEffect(()=>{setReturned(new URLSearchParams(location.search).get('checkout'));},[]);
 return <div className="pricing-simple">
  <link rel="stylesheet" href="/assets/pricing-simple.css"/>
  <section className="pricing-intro" aria-labelledby="pricing-h1"><h1 id="pricing-h1">Simple photo restoration pricing</h1><p>1 photo = 1 restoration.</p></section>
  <div className="pricing-free-banner"><div><strong>1 free restoration every 30 days</strong><span>Google sign-in · No payment required</span></div><a href="/#restore-photo" data-primary-action="try" data-analytics-cta="pricing" data-analytics-destination="generator">Try it free</a></div>
  {returned==='success'&&<p role="status">Your current plan and balance are shown below and refresh automatically. If your new purchase is not listed yet, payment confirmation is still pending. Please do not purchase again. <a href="/contact/">Need help?</a></p>}
  {returned==='cancel'&&<p role="status">You left checkout. If you are unsure whether a payment completed, contact support before trying again.</p>}
  <AccountRestorations apiFetcher={apiFetcher}/>
  {(['one_time','monthly'] as const).map(group=><section key={group} className={`pricing-offer-section pricing-${group}`} aria-labelledby={`heading-${group}`}>
    <div className="pricing-group-heading"><h2 id={`heading-${group}`}>{group==='one_time'?'One-Time Packs':'Monthly Plans'}</h2><p>{group==='one_time'?'Pay once. No subscription.':'More photos for ongoing projects.'}</p></div>
    <div className="pricing-visible-grid">{CATALOG_TIERS.filter(p=>p.group===group).map(p=><article key={p.slug} className={`pricing-simple-card${p.popular?' is-popular':''}`} data-slug={p.slug} data-testid={`tier-card-${p.slug}`}>
      {p.popular&&<span className="pricing-popular">Most Popular</span>}
      <h3>{p.name}</h3><p className="simple-price">${(p.amountCents/100).toFixed(2)}{group==='monthly'&&<span>/mo</span>}</p>
      <p className="simple-count"><strong>{p.restorations}</strong> restorations{group==='monthly'&&<span>/month</span>}</p>
      <ul className="simple-terms">{group==='one_time'?<><li>One-time payment</li><li>Valid for 12 months</li></>:<><li>Renews monthly</li><li>Cancel anytime</li><li>Valid this billing month</li></>}</ul>
      <CheckoutAction plan={p.slug} name={p.name} allowed={availability.ready} apiFetcher={apiFetcher}/>
    </article>)}</div>
  </section>)}
  <p className="pricing-footnote">Failed restorations are not charged. One-time packs do not renew. Unused monthly restorations do not roll over.</p>
  <div className="pricing-availability" data-catalog-loaded={String(availability.loaded)}>{availability.loaded&&!availability.ready&&<p>Purchases are being updated. <a href="/contact/">Contact us</a> if you need help with an existing plan.</p>}</div>
  <section className="pricing-quick-faq" aria-labelledby="pricing-faq-h2"><h2 id="pricing-faq-h2">A few quick answers</h2>{FAQ_PRICING.map(q=><details key={q.name}><summary>{q.name}</summary><p>{q.acceptedAnswer.text}</p></details>)}</section>
  <ManageSubscription apiFetcher={apiFetcher}/>
 </div>;
}
export default PricingPage;
