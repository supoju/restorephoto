// Migrated from the four-offer operational tests; keeps purchase safety and error contracts.
import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {PricingPage} from '@/pages/Pricing';
import {currentCatalog,jsonResponse} from './helpers/current-offers';
const mockNavigate=jest.fn();
jest.mock('@/components/CheckoutAction',()=>{const actual=jest.requireActual('@/components/CheckoutAction');return {...actual,CheckoutAction:(props:any)=><actual.CheckoutAction {...props} navigate={mockNavigate}/>};});
afterEach(()=>{cleanup();mockNavigate.mockClear();});
test('ready catalog does not initiate checkout until an explicit purchase click; intent contains only plan and version',async()=>{
 const calls:Array<{path:string,init?:RequestInit}>=[];
 const fetcher=async(url:RequestInfo|URL,init?:RequestInit)=>{const path=String(url);calls.push({path,init});return path==='/api/public-catalog'?jsonResponse(currentCatalog()):jsonResponse({checkout_url:'https://checkout.stripe.com/local-only'});};
 render(<PricingPage apiFetcher={fetcher}/>);const button=screen.getByRole('button',{name:'Subscribe to Family'});await waitFor(()=>expect(button).toBeEnabled());expect(calls.filter(c=>c.init?.method==='POST')).toHaveLength(0);
 fireEvent.click(button);fireEvent.click(button);await waitFor(()=>expect(mockNavigate).toHaveBeenCalledWith('https://checkout.stripe.com/local-only'));expect(screen.queryByRole('link',{name:'Continue to Stripe'})).toBeNull();
 const posts=calls.filter(c=>c.init?.method==='POST');expect(posts).toHaveLength(1);expect(posts[0].path).toBe('/api/billing/checkout');expect(JSON.parse(String(posts[0].init?.body))).toEqual({plan:'monthly_family_20261205',catalog_version:'r12_20260911'});expect(new Headers(posts[0].init?.headers).get('Idempotency-Key')?.length).toBeGreaterThanOrEqual(16);
});
test.each([401,503])('checkout failure %s never produces a payment success or a Stripe link',async(status)=>{
 const fetcher=async(url:RequestInfo|URL)=>String(url)==='/api/public-catalog'?jsonResponse(currentCatalog()):jsonResponse({error_code:status===401?'AUTH_REQUIRED':'PAYMENT_PROVIDER_ERROR'},status);
 render(<PricingPage apiFetcher={fetcher}/>);const b=screen.getByRole('button',{name:'Buy Small'});await waitFor(()=>expect(b).toBeEnabled());fireEvent.click(b);expect(await screen.findByRole('alert')).toBeInTheDocument();expect(screen.queryByRole('link',{name:'Continue to Stripe'})).toBeNull();
});
test('untrusted checkout destination is never linked',async()=>{
 render(<PricingPage apiFetcher={async url=>String(url)==='/api/public-catalog'?jsonResponse(currentCatalog()):jsonResponse({checkout_url:'https://checkout.stripe.com.evil.test/pay'})}/>);
 const b=screen.getByRole('button',{name:'Buy Album'});await waitFor(()=>expect(b).toBeEnabled());fireEvent.click(b);await screen.findByRole('alert');expect(screen.queryByRole('link',{name:'Continue to Stripe'})).toBeNull();
});