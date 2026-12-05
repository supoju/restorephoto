import React from 'react';
import {render,screen} from '@testing-library/react';
import {CATALOG_TIERS} from '@/lib/pricing-copy';
import {PricingPage} from '@/pages/Pricing';
test('public four-paid-offer contract matches owner amounts and credits',()=>{
 expect(CATALOG_TIERS.map(p=>[p.slug,p.amountCents,p.credits])).toEqual([['monthly_family_20261205',599,120],['monthly_archive_20261205',999,240],['oneoff_small_20261205',299,24],['oneoff_album_20261205',699,64]]);
});
test('all credit packs and prices are rendered initially; free CTA is usable without checkout',()=>{
 const {container}=render(<PricingPage/>);expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(5);expect(container.querySelectorAll('[role=tab]')).toHaveLength(0);expect(screen.getByRole('link',{name:'Try it free'})).toHaveAttribute('href','/#restore-photo');
 expect(container.querySelectorAll('.pricing-simple-card button[disabled]')).toHaveLength(4);expect(container.innerHTML).not.toMatch(/checkout\.stripe\.com/);
});