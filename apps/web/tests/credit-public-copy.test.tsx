import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {RefundPage} from '@/pages/Refund';
import {HomePage} from '@/pages/Home';
import {GrowthPage} from '@/pages/Growth';
import {PRODUCT_FACTS,PRODUCT_FAQ} from '@/lib/product-facts';
import {FAQ_PRICING} from '@/lib/pricing-copy';
import {pricingMeta} from '@/lib/page-meta';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
test('refund introductory banner distinguishes definitive failures from unresolved holds',()=>{
 const doc=new DOMParser().parseFromString(renderToStaticMarkup(<RefundPage/>),'text/html');
 const text=doc.querySelector('.page-safehat')?.textContent || '';
 expect(text).toMatch(/definitive/i);expect(text).toMatch(/reconciling|unresolved/i);expect(text).toMatch(/held/i);
});
test('home first-row hero actions explicitly offer both restoration tools',()=>{
 const doc=new DOMParser().parseFromString(renderToStaticMarkup(<HomePage/>),'text/html');
 const actions=doc.querySelector('.photo-hero-actions')!;
 expect(actions.querySelector('a[href="/restore-blurry-face-photo/"]')?.textContent).toContain('Face Enhancer');
 expect(actions.querySelector('a[href="/restore-old-family-photos/"]')?.textContent).toContain('Old Photo Restoration');
});
test('crawler facts advertise only current credits, costs and face-only free eligibility',()=>{
 const text=readFileSync(resolve(__dirname,'../public/llms.txt'),'utf8');
 expect(text).not.toMatch(/30 restorations|75 restorations|150 restorations|Pro Monthly|packs, and monthly plans|One photo uses one restoration/);
 for(const phrase of ['25 credits','60 credits','120 credits','1 credit','4 credits','12 calendar months','free face'])expect(text).toContain(phrase);
});
test('public copy distinguishes paid whole-photo repair from face-only free eligibility',()=>{
 const html=[renderToStaticMarkup(<HomePage/>),renderToStaticMarkup(<GrowthPage path="/restore-old-family-photos"/>),renderToStaticMarkup(<GrowthPage path="/restore-blurry-face-photo"/>),JSON.stringify(PRODUCT_FACTS),JSON.stringify(PRODUCT_FAQ),JSON.stringify(FAQ_PRICING),JSON.stringify(pricingMeta())].join(' ');
 expect(html).not.toMatch(/1 photo = 1 restoration|Private preview|new processing is not enabled|monthly plans from|Scratch removal, torn-photo reconstruction, and colorization are not offered/);
 expect(PRODUCT_FACTS.freeLogin).toMatch(/face/i);
 expect(PRODUCT_FACTS.billing).not.toMatch(/monthly subscription/);
});
