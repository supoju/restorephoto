// Owner's simple-pricing contract supersedes the former tabbed/credit-led layout.
import React from 'react';
import {render,screen,waitFor,cleanup} from '@testing-library/react';
import {PricingPage} from '@/pages/Pricing';
import {FAQ_PRICING,pricingMeta} from '@/lib/page-meta';
import {RESTORATION_PLANS} from '@/lib/restoration-plans.generated';
import {currentCatalog,jsonResponse} from './helpers/current-offers';
afterEach(cleanup);
const fetcher=async()=>jsonResponse(currentCatalog());
test('all four paid offers plus Free are in the initial DOM without tabs, toggle, hidden cards or credit calculations',async()=>{
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Buy Small'})).toBeEnabled());
 expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(5);expect(screen.queryByRole('tab')).toBeNull();expect(container.querySelector('[hidden]')).toBeNull();
 expect(screen.getByRole('heading',{name:'Just a few more photos?'})).toBeInTheDocument();expect(screen.getByRole('heading',{name:'Monthly plans'})).toBeInTheDocument();
 for(const p of RESTORATION_PLANS){const card=container.querySelector(`[data-slug="${p.slug}"]`)!;expect(card.textContent).toContain('$'+(p.amountCents/100).toFixed(2));expect(card.textContent).toContain(String(p.restorations));expect(card.querySelector('button')).toBeEnabled();}
 expect(container.textContent).not.toMatch(/forensic|immigration|Checkout and restoration are temporarily unavailable|\$8\.99/i);
 expect(container.querySelector('.is-popular')?.getAttribute('data-slug')).toBe('monthly_family_20261205');
 expect(screen.getByText('Best for an album')).toBeInTheDocument();expect(screen.getByText('One shared free result across both tools')).toBeInTheDocument();
});
test('pricing FAQ and structured data share exactly the six relevant questions',()=>{
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);const schema=JSON.parse(pricingMeta().jsonLd)['@graph'].find((n:any)=>n['@type']==='FAQPage');expect(schema.mainEntity).toEqual(FAQ_PRICING);expect(FAQ_PRICING).toHaveLength(6);
 expect(container.querySelectorAll('.pricing-quick-faq details')).toHaveLength(6);for(const q of FAQ_PRICING)expect(container.textContent).toContain(q.acceptedAnswer.text);
 expect(container.textContent).toContain('Confirmed failed restorations do not use your allowance');expect(container.textContent).toContain('automatic renewal');expect(container.textContent).toContain('Valid for 12 calendar months');expect(container.textContent).toContain('12 calendar months');
});