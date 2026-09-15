// Owner's simple-pricing contract supersedes the former tabbed/credit-led layout.
import React from 'react';
import {render,screen,waitFor,cleanup} from '@testing-library/react';
import {PricingPage} from '@/pages/Pricing';
import {FAQ_PRICING,pricingMeta} from '@/lib/page-meta';
import {RESTORATION_PLANS} from '@/lib/restoration-plans.generated';
import {currentCatalog,jsonResponse} from './helpers/current-offers';
afterEach(cleanup);
const fetcher=async()=>jsonResponse(currentCatalog());
test('all five plans are in the initial DOM without tabs, toggle, hidden cards or credit calculations',async()=>{
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Buy Starter'})).toBeEnabled());
 expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(5);expect(screen.queryByRole('tab')).toBeNull();expect(container.querySelector('[hidden]')).toBeNull();
 expect(screen.getByRole('heading',{name:'One-Time Packs'})).toBeInTheDocument();expect(screen.getByRole('heading',{name:'Monthly Plans'})).toBeInTheDocument();
 for(const p of RESTORATION_PLANS){const card=container.querySelector(`[data-slug="${p.slug}"]`)!;expect(card.textContent).toContain('$'+(p.amountCents/100).toFixed(2));expect(card.textContent).toContain(String(p.restorations));expect(card.querySelector('button')).toBeEnabled();}
 expect(container.textContent).not.toMatch(/credits|pixels|forensic|immigration|Checkout and restoration are temporarily unavailable|\$8\.99|Up to/i);
 expect(container.querySelector('.is-popular')?.getAttribute('data-slug')).toBe('restore_family');
 expect(screen.getByText('Most Popular')).toBeInTheDocument();expect(screen.getByText('1 free restoration every 30 days')).toBeInTheDocument();
});
test('pricing FAQ and structured data share exactly the five relevant questions',()=>{
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);const schema=JSON.parse(pricingMeta().jsonLd)['@graph'].find((n:any)=>n['@type']==='FAQPage');expect(schema.mainEntity).toEqual(FAQ_PRICING);expect(FAQ_PRICING).toHaveLength(5);
 expect(container.querySelectorAll('.pricing-quick-faq details')).toHaveLength(5);for(const q of FAQ_PRICING)expect(container.textContent).toContain(q.acceptedAnswer.text);
 expect(container.textContent).toContain('Failed restorations are not charged');expect(container.textContent).toContain('Cancel anytime');expect(container.textContent).toContain('Renews monthly');expect(container.textContent).toContain('Valid for 12 months');expect(container.textContent).toContain('do not roll over');
});
