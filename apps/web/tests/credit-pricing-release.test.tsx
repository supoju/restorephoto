import React from 'react';
import {render,screen,cleanup} from '@testing-library/react';
import {PricingPage} from '@/pages/Pricing';
import {matchesCurrentOffers} from '@/lib/purchase-availability';
import {AccountRestorations} from '@/components/AccountRestorations';
afterEach(cleanup);
test('pricing offers only three one-time credit packs with explicit operation costs',()=>{
 const {container}=render(<PricingPage apiFetcher={async()=>new Promise(()=>{})}/>);
 expect(container.querySelectorAll('[data-slug]')).toHaveLength(3);
 expect(screen.queryByText('Monthly Plans')).toBeNull();
 expect(screen.getByText(/Face enhancement: 1 credit/)).toBeInTheDocument();
 for(const n of [25,60,120])expect(screen.getByText(String(n))).toBeInTheDocument();
});
test('current catalog is checked against actual credits rather than old five-credit denomination',()=>{
 const catalog={offer_version:'credits_20261130',catalog_version:'r12_20260911',currency:'usd',plans:[['credits_starter',299,25],['credits_family',599,60],['credits_archive',999,120]].map(([plan,amount_cents,credits])=>({plan,amount_cents,credits,restorations:credits,mode:'payment'}))};
 expect(matchesCurrentOffers(catalog)).toBe(true);
 expect(matchesCurrentOffers({...catalog,plans:catalog.plans.map(p=>({...p,credits:Number(p.credits)*5}))})).toBe(false);
});
test('account reports raw credits and credit plan fields, never inferred photos',async()=>{
 render(<AccountRestorations authenticated apiFetcher={async()=>new Response(JSON.stringify({balances_by_version:[{catalog_version:'r12_20260911',spendable:25}],paid_plans:[{name:'Starter',kind:'one_time',credits_granted:25,credits_available:25,credits_used:0,credits_reserved:0,expires_at:1800000000,status:'active'}]}))}/>);
 expect(await screen.findByText('25 credits available')).toBeInTheDocument();
 expect(screen.getByText(/0 credits used · 25 credits purchased/)).toBeInTheDocument();
 expect(screen.queryByText(/photos left/)).toBeNull();
});
