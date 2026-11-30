import React from 'react';
import {render,screen} from '@testing-library/react';
import {CATALOG_TIERS} from '@/lib/pricing-copy';
import {PricingPage} from '@/pages/Pricing';
test('public three-pack contract matches owner amounts and credits',()=>{
 expect(CATALOG_TIERS.map(p=>[p.slug,p.amountCents,p.credits])).toEqual([['credits_starter',299,25],['credits_family',599,60],['credits_archive',999,120]]);
});
test('all credit packs and prices are rendered initially; free CTA is usable without checkout',()=>{
 const {container}=render(<PricingPage/>);expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(3);expect(container.querySelectorAll('[role=tab]')).toHaveLength(0);expect(screen.getByRole('link',{name:'Try it free'})).toHaveAttribute('href','/#restore-photo');
 expect(container.querySelectorAll('.pricing-simple-card button[disabled]')).toHaveLength(3);expect(container.innerHTML).not.toMatch(/checkout\.stripe\.com/);
});
