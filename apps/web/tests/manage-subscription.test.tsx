import React from 'react';
import { render,screen,fireEvent,waitFor,cleanup } from '@testing-library/react';
import { ManageSubscription } from '@/components/ManageSubscription';
import { jsonResponse } from './helpers/current-offers';
afterEach(cleanup);
test('subscription management opens only on click and never claims cancellation before Stripe confirms',async()=>{
 const calls:Array<{url:string,init?:RequestInit}>=[];const fetcher=async(url:RequestInfo|URL,init?:RequestInit)=>{calls.push({url:String(url),init});return jsonResponse({portal_url:'https://billing.stripe.com/local-fixture'});};
 render(<ManageSubscription apiFetcher={fetcher}/>);expect(calls).toHaveLength(0);fireEvent.click(screen.getByRole('button',{name:'Manage subscription'}));fireEvent.click(screen.getByRole('button',{name:'Opening settings…'}));
 expect(await screen.findByRole('link',{name:'Continue to subscription settings'})).toHaveAttribute('href','https://billing.stripe.com/local-fixture');expect(calls).toHaveLength(1);expect(calls[0].url).toBe('/api/billing/portal');expect(calls[0].init?.method).toBe('POST');expect(screen.queryByText(/cancelled successfully/i)).toBeNull();
});
test.each([401,503])('portal error %s gives sign-in or support, not fake success',async status=>{
 render(<ManageSubscription apiFetcher={async()=>jsonResponse({},status)}/>);fireEvent.click(screen.getByRole('button',{name:'Manage subscription'}));expect(await screen.findByRole('status')).toBeInTheDocument();expect(screen.queryByRole('link',{name:'Continue to subscription settings'})).toBeNull();
});
