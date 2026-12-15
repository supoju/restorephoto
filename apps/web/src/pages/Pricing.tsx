import * as React from 'react';
import {ToolCreditGuide} from '@/components/ToolCreditGuide';
import {CreditCalculator} from '@/components/CreditCalculator';
import { AccountRestorations } from '@/components/AccountRestorations';
import { FAQ_PRICING } from '@/lib/page-meta';
import { CATALOG_TIERS } from '@/lib/pricing-copy';
import { TOOL_CREDIT_COST } from '@/lib/restoration-plans.generated';

import type { FetchLike } from '@/lib/api-client';
import { CheckoutAction } from '@/components/CheckoutAction';
import { ManageSubscription } from '@/components/ManageSubscription';
import { usePurchaseAvailability } from '@/lib/purchase-availability';
export interface PricingPageProps { apiFetcher?:FetchLike }
export function PricingPage({apiFetcher}:PricingPageProps={}){
 const availability=usePurchaseAvailability(apiFetcher);const [returned,setReturned]=React.useState<string|null>(null);
 React.useEffect(()=>{setReturned(new URLSearchParams(location.search).get('checkout'));},[]);
 const monthly=CATALOG_TIERS.filter(p=>p.group==='monthly');
 const once=CATALOG_TIERS.filter(p=>p.group==='one_time');
 const comparison=(plans:readonly (typeof CATALOG_TIERS[number])[])=>{
  const start=plans.reduce((lowest,p)=>p.amountCents<lowest.amountCents?p:lowest);
  const recurring=start.group==='monthly';
  return <article className="pricing-choice">
   <h2>{recurring?'Monthly':'One-time'}</h2>
   <p className="pricing-choice-price">From <strong>${(start.amountCents/100).toFixed(2)}</strong></p>
   <p className="pricing-choice-count">{start.credits} credits{recurring?' / month':''}</p>
   <p className="pricing-choice-photos">Up to {Math.floor(start.credits/TOOL_CREDIT_COST.old_photo)} old-photo restorations</p>
   <p className="pricing-choice-renewal">{recurring?'Auto-renews':'No renewal'}</p>
   <a className="pricing-choice-link" href={recurring?'#monthly-plans':'#one-time-packs'}>{recurring?'Choose monthly':'Choose one-time'}</a>
  </article>;
 };
 const card=(p:typeof CATALOG_TIERS[number])=><article key={p.slug} className={`pricing-simple-card${p.popular?' is-popular':''}`} data-slug={p.slug} data-testid={`tier-card-${p.slug}`}>
  {p.popular&&<span className="pricing-popular">Best for an album</span>}
  <h3>{p.name}</h3><p className="simple-price">${(p.amountCents/100).toFixed(2)}<span>{p.group==='monthly'?' / month':' once'}</span></p>
  <p className="simple-count"><strong>{p.credits}</strong> credits{p.group==='monthly'?' per billing month':''}</p>
  <p className="pricing-photo-value">Up to {Math.floor(p.credits/TOOL_CREDIT_COST.old_photo)} old-photo restorations</p>
  <p className="pricing-audience">{p.group==='monthly'?(p.credits>=240?'For a larger collection, at our lowest price per credit.':'For bringing a family album back to life.'):p.credits<=24?'For a handful of treasured photographs.':'For a small album, without recurring payments.'}</p>
  <ul className="simple-terms">{p.group==='monthly'?<><li>Billed monthly · automatic renewal</li><li>Cancel renewal anytime</li><li>Credits expire at billing-period end</li><li>No rollover</li></>:<><li>Pay once · no automatic renewal</li><li>Valid for 12 calendar months</li></>}<li>Photos up to 4K (4,096 px)</li><li>Original proportions preserved</li></ul>
  <CheckoutAction plan={p.slug} name={p.name} subscription={p.group==='monthly'} allowed={availability.ready} apiFetcher={apiFetcher}/>
 </article>;
 return <div className="pricing-simple">
  <link rel="stylesheet" href="/assets/pricing-simple.css"/><link rel="stylesheet" href="/assets/pricing-refresh.css"/>
  <div className="pricing-intro"><h1 id="pricing-h1">Pricing</h1></div>
  <section className="pricing-comparison" aria-label="Compare payment options">
   {comparison(once)}
   {comparison(monthly)}
  </section>
  <article className="pricing-simple-card pricing-free-card" data-testid="tier-card-free">
   <div className="pricing-free-summary">
    <h2>Free · $0</h2>
    <p>1 photo every 30 days</p>
    <a className="pricing-free-cta" href="/#restore-photo">Try it free</a>
   </div>
   <p className="pricing-free-note">Google sign-in required. No card required.</p>
   <details className="pricing-free-facts"><summary>Free photo details</summary><ul><li>One shared free result across both tools</li><li>Available again 30 days after success</li><li>Unused free photos do not accumulate</li><li>Same 4K input limit</li></ul></details>
  </article>
  {returned==='success'&&<p role="status">Your current plan and balance are shown below and refresh automatically. If your purchase is not listed yet, payment confirmation is still pending. Please do not purchase again. <a href="/contact/">Need help?</a></p>}
  {returned==='cancel'&&<p role="status">You left checkout. If you are unsure whether a payment completed, contact support before trying again.</p>}
  <AccountRestorations apiFetcher={apiFetcher}/>
  <section id="one-time-packs" tabIndex={-1} className="pricing-offer-section pricing-one_time" aria-labelledby="heading-one-time">
   <div className="pricing-group-heading"><h2 id="heading-one-time">One-time packs</h2><p>No subscription · Valid for 12 calendar months</p></div>
   <div className="pricing-visible-grid">{once.map(card)}</div>
  </section>
  <section id="monthly-plans" tabIndex={-1} className="pricing-offer-section pricing-monthly" aria-labelledby="heading-monthly"><div className="pricing-group-heading"><h2 id="heading-monthly">Monthly plans</h2><p>Automatic renewal · Cancel anytime</p></div><div className="pricing-visible-grid">
   {monthly.map(card)}
  </div><p className="pricing-footnote">Monthly plans renew automatically until canceled. Cancel from Manage subscription below; your paid plan remains usable until the current billing period ends.</p></section>
  <ToolCreditGuide/>
  <CreditCalculator/>
  <p className="pricing-resolution-note">Photos above 4K are resized proportionally to a maximum long edge of 4,096 pixels. Smaller photos keep their actual input dimensions. Output dimensions depend on the tool and are shown before you confirm. More pixels do not guarantee more recovered detail.</p>
  <p className="pricing-footnote">Face enhancement uses 1 credit; old-photo restoration uses 4. Photo counts above assume all credits are used for old-photo restoration; you can mix both tools. Free and paid photos use the same input-size policy. Larger dimensions do not guarantee better detail.</p>
  <p className="pricing-footnote">Confirmed failed restorations do not use your allowance. AI can reconstruct details and change faces. Compare every result with your original.</p>
  <div className="pricing-availability" data-catalog-loaded={String(availability.loaded)}>{availability.loaded&&!availability.ready&&<p>Purchases are being updated. <a href="/contact/">Contact us</a> if you need help.</p>}</div>
  <section className="pricing-quick-faq" aria-labelledby="pricing-faq-h2"><h2 id="pricing-faq-h2">A few quick answers</h2>{FAQ_PRICING.map(q=><details key={q.name}><summary>{q.name}</summary><p>{q.acceptedAnswer.text}</p></details>)}</section>
  <ManageSubscription apiFetcher={apiFetcher}/>
 </div>;
}
export default PricingPage;
