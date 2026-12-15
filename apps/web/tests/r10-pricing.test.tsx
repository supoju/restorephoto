// Owner's simple-pricing contract supersedes the former tabbed/credit-led layout.
import React from 'react';
import {render,screen,waitFor,cleanup,fireEvent,within} from '@testing-library/react';
import {PricingPage} from '@/pages/Pricing';
import {FAQ_PRICING,pricingMeta} from '@/lib/page-meta';
import {RESTORATION_PLANS} from '@/lib/restoration-plans.generated';
import {currentCatalog,jsonResponse} from './helpers/current-offers';
afterEach(cleanup);
const fetcher=async()=>jsonResponse(currentCatalog());
test('all four paid offers plus Free are in the initial DOM without tabs, toggle, hidden cards or credit calculations',async()=>{
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Buy Small'})).toBeEnabled());
 expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(5);expect(screen.queryByRole('tab')).toBeNull();expect(container.querySelector('[hidden]')).toBeNull();
 expect(screen.getByRole('heading',{name:'One-time packs'})).toBeInTheDocument();expect(screen.getByRole('heading',{name:'Monthly plans'})).toBeInTheDocument();
 for(const p of RESTORATION_PLANS){const card=container.querySelector(`[data-slug="${p.slug}"]`)!;expect(card.textContent).toContain('$'+(p.amountCents/100).toFixed(2));expect(card.textContent).toContain(String(p.restorations));expect(card.querySelector('button')).toBeEnabled();}
 expect(container.textContent).not.toMatch(/forensic|immigration|Checkout and restoration are temporarily unavailable|\$8\.99/i);
 expect(container.querySelector('.is-popular')?.getAttribute('data-slug')).toBe('monthly_family_20261205');
 expect(screen.getByText('Best for an album')).toBeInTheDocument();expect(screen.getByText('One shared free result across both tools')).toBeInTheDocument();
});
test('comparison links lead to the matching paid groups without starting checkout',async()=>{
 const calls:Array<{path:string,method:string}>=[];
 const apiFetcher=async(url:RequestInfo|URL,init?:RequestInit)=>{calls.push({path:String(url),method:init?.method||'GET'});return jsonResponse(currentCatalog());};
 const {container}=render(<PricingPage apiFetcher={apiFetcher}/>);
 await waitFor(()=>expect(screen.getByRole('button',{name:'Buy Small'})).toBeEnabled());
 const comparison=screen.getByRole('region',{name:'Compare payment options'});
 expect(within(comparison).getAllByRole('link')).toHaveLength(2);
 expect(within(comparison).queryByRole('button')).toBeNull();
 const choices=[
  {label:'Choose one-time',target:'#one-time-packs',price:'$2.99',credits:'24 credits',photos:'Up to 6 old-photo restorations',renewal:'No renewal',group:'one_time'},
  {label:'Choose monthly',target:'#monthly-plans',price:'$5.99',credits:'120 credits / month',photos:'Up to 30 old-photo restorations',renewal:'Auto-renews',group:'monthly'}
 ];
 for(const choice of choices){
  const link=within(comparison).getByRole('link',{name:choice.label});
  const summary=link.closest('article')!;
  expect(summary).toHaveTextContent(`From ${choice.price}`);
  expect(summary).toHaveTextContent(choice.credits);
  expect(summary).toHaveTextContent(choice.photos);
  expect(summary).toHaveTextContent(choice.renewal);
  expect(link).toHaveAttribute('href',choice.target);
  const section=container.querySelector(choice.target)!;
  expect(Array.from(section.querySelectorAll('[data-slug]'),node=>node.getAttribute('data-slug'))).toEqual(RESTORATION_PLANS.filter(p=>p.group===choice.group).map(p=>p.slug));
  fireEvent.click(link);
  await waitFor(()=>expect(window.location.hash).toBe(choice.target));
  expect(calls.some(call=>call.method==='POST'||call.path==='/api/billing/checkout')).toBe(false);
 }
 window.history.replaceState(null,'',window.location.pathname+window.location.search);
});
test('short heading and comparison precede Free and paid offers, then usage rules and calculator',()=>{
 const {container}=render(<PricingPage apiFetcher={async()=>new Promise(()=>{})}/>);
 const heading=screen.getByRole('heading',{level:1,name:'Pricing'});
 const comparison=screen.getByRole('region',{name:'Compare payment options'});
 expect(heading.parentElement?.nextElementSibling).toBe(comparison);
 expect(container.textContent).not.toMatch(/ONE PHOTO\. A FAMILY ALBUM|Give your memories another look|Start with a free photo\./i);
 const free=screen.getByTestId('tier-card-free');
 expect(within(free).getByRole('link',{name:'Try it free'})).toHaveAttribute('href','/#restore-photo');
 expect(free).toHaveTextContent('1 photo every 30 days');
 expect(free).toHaveTextContent('Google sign-in required');
 expect(free).toHaveTextContent('Unused free photos do not accumulate');
 const ordered=[comparison,free,container.querySelector('#one-time-packs')!,container.querySelector('#monthly-plans')!,container.querySelector('.tool-credit-guide')!,container.querySelector('#credit-calculator')!];
 for(let i=1;i<ordered.length;i++)expect(ordered[i-1].compareDocumentPosition(ordered[i])&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(ordered[2]).toHaveTextContent('Pay once · no automatic renewal');
 expect(ordered[2]).toHaveTextContent('Valid for 12 calendar months');
 expect(ordered[3]).toHaveTextContent('Billed monthly · automatic renewal');
 expect(ordered[3]).toHaveTextContent('Credits expire at billing-period end');
 expect(ordered[3]).toHaveTextContent('No rollover');
 fireEvent.change(screen.getByLabelText(/Face Enhancer photos/),{target:{value:'1'}});
 expect(screen.getByTestId('estimated-credits')).toHaveTextContent('25 credits');
 for(const [name,target] of [['Album','#one-time-packs'],['Family','#monthly-plans']]){
  expect(screen.getByRole('link',{name:`View ${name}`})).toHaveAttribute('href',target);
  expect(within(container.querySelector<HTMLElement>(target)!).getByRole('heading',{name})).toBeInTheDocument();
 }
});
test('pricing FAQ and structured data share exactly the six relevant questions',()=>{
 const {container}=render(<PricingPage apiFetcher={fetcher}/>);const schema=JSON.parse(pricingMeta().jsonLd)['@graph'].find((n:any)=>n['@type']==='FAQPage');expect(schema.mainEntity).toEqual(FAQ_PRICING);expect(FAQ_PRICING).toHaveLength(6);
 expect(container.querySelectorAll('.pricing-quick-faq details')).toHaveLength(6);for(const q of FAQ_PRICING)expect(container.textContent).toContain(q.acceptedAnswer.text);
 expect(container.textContent).toContain('Confirmed failed restorations do not use your allowance');expect(container.textContent).toContain('automatic renewal');expect(container.textContent).toContain('Valid for 12 calendar months');expect(container.textContent).toContain('12 calendar months');
});