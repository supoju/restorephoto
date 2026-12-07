import React from 'react';
import {render,screen,cleanup} from '@testing-library/react';
import {RestorationQuote} from '@/components/RestorationQuote';
import {PRODUCT_FACTS,HOME_FAQ,PRODUCT_FAQ} from '@/lib/product-facts';
import type {R12Quote} from '@/lib/r12-contract';
afterEach(cleanup);
const base:R12Quote={quote_id:'free-queue-copy',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',processing:{width:1024,height:683},expected_output:{width:4096,height:2732},restoration_type:'old_photo',cost_credits:0,standard_equivalent:0,resized:false,resize_consent:false,expires_at:1900000000,retention_deadline_at:1900003600};
test('free quote discloses the minimum queue wait before confirmation, without a fake completion promise',()=>{
 render(<RestorationQuote quote={base} onConfirm={()=>{}} confirming={false}/>);
 expect(screen.getByText(PRODUCT_FACTS.freeQueue)).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Confirm restoration'})).toBeEnabled();
 expect(PRODUCT_FACTS.freeQueue).toContain('at least 2 minutes');
 expect(PRODUCT_FACTS.freeQueue).toContain('Busy periods can take longer');
});
test('paid quote preserves credit cost and does not impose or display the free minimum wait',()=>{
 render(<RestorationQuote quote={{...base,mode:'paid',cost_credits:4,standard_equivalent:4}} onConfirm={()=>{}} confirming={false}/>);
 expect(screen.queryByText(PRODUCT_FACTS.freeQueue)).toBeNull();
 expect(screen.getByText('Use 4 credits.')).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Confirm restoration'})).toBeEnabled();
});
test('shared free FAQ/schema answers use the same slower-queue disclosure',()=>{
 expect(HOME_FAQ.find(x=>x.name==='Can I restore an old photo for free?')?.acceptedAnswer.text).toContain(PRODUCT_FACTS.freeQueue);
 expect(PRODUCT_FAQ.find(x=>x.name==='Is the tool free to try?')?.acceptedAnswer.text).toContain(PRODUCT_FACTS.freeQueue);
});
