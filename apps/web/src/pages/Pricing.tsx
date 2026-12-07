import * as React from 'react';
import {ToolCreditGuide} from '@/components/ToolCreditGuide';
import {CreditCalculator} from '@/components/CreditCalculator';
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
 const monthly=CATALOG_TIERS.filter(p=>p.group==='monthly');
 const once=CATALOG_TIERS.filter(p=>p.group==='one_time');
 const card=(p:typeof CATALOG_TIERS[number])=><article key={p.slug} className={`pricing-simple-card${p.popular?' is-popular':''}`} data-slug={p.slug} data-testid={`tier-card-${p.slug}`}>
  {p.popular&&<span className="pricing-popular">Best for an album</span>}
  <h3>{p.name}</h3><p className="simple-price">${(p.amountCents/100).toFixed(2)}<span>{p.group==='monthly'?' / month':' once'}</span></p>
  <p className="simple-count"><strong>{p.credits}</strong> credits{p.group==='monthly'?' per billing month':''}</p>
  <p className="pricing-photo-value">Up to {Math.floor(p.credits/4)} old-photo restorations</p>
  <p className="pricing-audience">{p.group==='monthly'?(p.credits>=240?'For a larger collection, at our lowest price per credit.':'For bringing a family album back to life.'):p.credits<=24?'For a handful of treasured photographs.':'For a small album, without recurring payments.'}</p>
  <ul className="simple-terms">{p.group==='monthly'?<><li>Billed monthly · automatic renewal</li><li>Cancel renewal anytime</li><li>Credits expire at billing-period end</li><li>No rollover</li></>:<><li>Pay once · no automatic renewal</li><li>Valid for 12 calendar months</li></>}<li>Photos up to 4K (4,096 px)</li><li>Original proportions preserved</li></ul>
  <CheckoutAction plan={p.slug} name={p.name} subscription={p.group==='monthly'} allowed={availability.ready} apiFetcher={apiFetcher}/>
 </article>;
 return <div className="pricing-simple">
  <link rel="stylesheet" href="/assets/pricing-simple.css"/><link rel="stylesheet" href="/assets/pricing-refresh.css"/>
  <section className="pricing-intro" aria-labelledby="pricing-h1"><p className="photo-eyebrow">ONE PHOTO. A FAMILY ALBUM. YOUR CHOICE.</p><h1 id="pricing-h1">Give your memories another look</h1><p>Start with a free photo. Choose a monthly plan for an album, or a one-time pack for a few more.</p></section>
  {returned==='success'&&<p role="status">Your current plan and balance are shown below and refresh automatically. If your purchase is not listed yet, payment confirmation is still pending. Please do not purchase again. <a href="/contact/">Need help?</a></p>}
  {returned==='cancel'&&<p role="status">You left checkout. If you are unsure whether a payment completed, contact support before trying again.</p>}
  <ToolCreditGuide/>
  <CreditCalculator/>
  <p className="pricing-resolution-note">Photos above 4K are resized proportionally to a maximum long edge of 4,096 pixels. Smaller photos keep their actual input dimensions. Output dimensions depend on the tool and are shown before you confirm. More pixels do not guarantee more recovered detail.</p>
  <AccountRestorations apiFetcher={apiFetcher}/>
  <section id="monthly-plans" className="pricing-offer-section pricing-monthly" aria-labelledby="heading-monthly"><div className="pricing-group-heading"><h2 id="heading-monthly">Monthly plans</h2><p>More value for your ongoing photo project</p></div><div className="pricing-visible-grid">
   <article className="pricing-simple-card pricing-free-card" data-testid="tier-card-free"><h3>Free</h3><p className="simple-price">$0</p><p className="simple-count"><strong>1 photo</strong> every 30 days</p><p className="pricing-photo-value">Try either restoration tool</p><p className="pricing-audience">Start with one memory. No card required.</p><ul className="simple-terms"><li>Google sign-in required</li><li>One shared free result across both tools</li><li>Available again 30 days after success</li><li>Unused free photos do not accumulate</li><li>Same 4K input limit</li></ul><a className="pricing-free-cta" href="/#restore-photo">Try it free</a></article>
   {monthly.map(card)}
  </div><p className="pricing-footnote">Monthly plans renew automatically until canceled. Cancel from Manage subscription below; your paid plan remains usable until the current billing period ends.</p></section>
  <section id="one-time-packs" className="pricing-offer-section pricing-one_time" aria-labelledby="heading-one-time"><div className="pricing-group-heading"><h2 id="heading-one-time">Just a few more photos?</h2><p>One-time packs · no subscription</p></div><div className="pricing-visible-grid">{once.map(card)}</div></section>
  <p className="pricing-footnote">Face enhancement uses 1 credit; old-photo restoration uses 4. Photo counts above assume all credits are used for old-photo restoration; you can mix both tools. Free and paid photos use the same input-size policy. Larger dimensions do not guarantee better detail.</p>
  <p className="pricing-footnote">Confirmed failed restorations do not use your allowance. AI can reconstruct details and change faces. Compare every result with your original.</p>
  <div className="pricing-availability" data-catalog-loaded={String(availability.loaded)}>{availability.loaded&&!availability.ready&&<p>Purchases are being updated. <a href="/contact/">Contact us</a> if you need help.</p>}</div>
  <section className="pricing-quick-faq" aria-labelledby="pricing-faq-h2"><h2 id="pricing-faq-h2">A few quick answers</h2>{FAQ_PRICING.map(q=><details key={q.name}><summary>{q.name}</summary><p>{q.acceptedAnswer.text}</p></details>)}</section>
  <ManageSubscription apiFetcher={apiFetcher}/>
 </div>;
}
export default PricingPage;
