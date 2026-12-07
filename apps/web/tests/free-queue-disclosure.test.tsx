import React from 'react';
import {render,screen,cleanup} from '@testing-library/react';
import {RestorationQuote} from '@/components/RestorationQuote';
import {HOME_FAQ,PRODUCT_FAQ} from '@/lib/product-facts';
import type {R12Quote} from '@/lib/r12-contract';
afterEach(cleanup);
const base:R12Quote={quote_id:'free-queue-copy',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',processing:{width:1024,height:683},expected_output:{width:4096,height:2732},restoration_type:'old_photo',cost_credits:0,standard_equivalent:0,resized:false,resize_consent:false,expires_at:1900000000,retention_deadline_at:1900003600};
const retired=/(?:\b[12] minutes?|slower queue|minimum wait|before processing starts)/i;
test('free quote keeps explicit confirmation without public artificial-wait copy or timing promises',()=>{
 const {container}=render(<RestorationQuote quote={base} onConfirm={()=>{}} confirming={false}/>);
 expect(container.textContent).not.toMatch(retired);
 expect(screen.getByText('Use your free photo. No credits will be charged.')).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Confirm restoration'})).toBeEnabled();
});
test('paid quote preserves credit cost and gains no free wait copy',()=>{
 const {container}=render(<RestorationQuote quote={{...base,mode:'paid',cost_credits:4,standard_equivalent:4}} onConfirm={()=>{}} confirming={false}/>);
 expect(container.textContent).not.toMatch(retired);
 expect(screen.getByText('Use 4 credits.')).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Confirm restoration'})).toBeEnabled();
});
test('public FAQ/schema remove queue-duration marketing without changing the free eligibility cycle',()=>{
 for(const text of [HOME_FAQ.find(x=>x.name==='Can I restore an old photo for free?')!.acceptedAnswer.text,PRODUCT_FAQ.find(x=>x.name==='Is the tool free to try?')!.acceptedAnswer.text]){
  expect(text).not.toMatch(retired);expect(text).toContain('30 days');
 }
});
