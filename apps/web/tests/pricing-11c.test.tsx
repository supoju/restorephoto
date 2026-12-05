import React from 'react';
import {render,screen,waitFor,fireEvent,cleanup} from '@testing-library/react';
import {PricingPage} from '@/pages/Pricing';
import {matchesCurrentOffers} from '@/lib/purchase-availability';
import {currentCatalog,jsonResponse} from './helpers/current-offers';
afterEach(cleanup);
test.each(['paused','wrong-price','wrong-count','wrong-mode','old-catalog','network'])('catalog state %s fails closed without hiding any plan',async(kind)=>{
 const value=currentCatalog();if(kind==='paused')value.checkout_available=false;if(kind==='wrong-price')value.plans[0].amount_cents=1;if(kind==='wrong-count')value.plans[0].credits=999;if(kind==='wrong-mode')value.plans[0].mode='payment';if(kind==='old-catalog')(value as any).offer_version='old';const calls:string[]=[];
 const fetcher=async(url:RequestInfo|URL,init?:RequestInit)=>{calls.push(init?.method||'GET');if(kind==='network')throw Error('local network fixture');return jsonResponse(value);};
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);await waitFor(()=>expect(container.querySelector('[data-catalog-loaded="true"]')).not.toBeNull());
 const buttons=screen.getAllByRole('button',{name:/^(Buy |Subscribe to )/});expect(buttons).toHaveLength(4);for(const b of buttons){expect(b).toBeDisabled();fireEvent.click(b);}expect(calls).not.toContain('POST');expect(container.textContent).not.toContain('Checkout and restoration are temporarily unavailable.');
});
test('duplicate and missing registry offer rows are rejected',()=>{
 const body=currentCatalog();expect(matchesCurrentOffers(body)).toBe(true);body.plans[1]={...body.plans[0]};expect(matchesCurrentOffers(body)).toBe(false);body.plans.pop();expect(matchesCurrentOffers(body)).toBe(false);
});