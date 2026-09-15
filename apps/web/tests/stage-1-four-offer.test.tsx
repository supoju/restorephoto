import React from 'react';
import {render,screen} from '@testing-library/react';
import {CATALOG_TIERS} from '@/lib/pricing-copy';
import {PricingPage} from '@/pages/Pricing';
test('public five-offer contract matches owner amounts and restoration counts',()=>{
 expect(CATALOG_TIERS.map(p=>[p.slug,p.amountCents,p.restorations])).toEqual([['restore_starter',299,30],['restore_family',599,75],['restore_archive',999,150],['restore_monthly',599,100],['restore_pro_monthly',1499,300]]);
});
test('both purchase types and all prices are rendered initially; free CTA is usable without checkout',()=>{
 const {container}=render(<PricingPage/>);expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(5);expect(container.querySelectorAll('[role=tab]')).toHaveLength(0);expect(screen.getByRole('link',{name:'Try it free'})).toHaveAttribute('href','/#restore-photo');
 expect(container.querySelectorAll('.pricing-simple-card button[disabled]')).toHaveLength(5);expect(container.innerHTML).not.toMatch(/checkout\.stripe\.com/);
});
