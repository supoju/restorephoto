import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server.node';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { OLD_PHOTO_EXAMPLES } from '@/lib/old-photo-demos';
import { HomePage, RESTORATION_EXAMPLES } from '@/pages/Home';
import { AboutPage } from '@/pages/About';
import { FaqPage } from '@/pages/Faq';
import { PricingPage } from '@/pages/Pricing';
import { PRODUCT_FACTS, PRODUCT_FAQ, HOME_FAQ } from '@/lib/product-facts';
import { R12_PLANS } from '@/lib/r12-contract';
import { homeMeta, faqMeta, FAQ_DETAILS } from '@/lib/page-meta';
const html = (Page: React.ComponentType) => renderToStaticMarkup(<Page />);
test('new synthetic demos bind each real model input/output and public derivatives to recorded hashes',()=>{
 const root=resolve(__dirname,'../../..');
 const manifest:{path:string;sha256:string;dimensions:number[]}[]=JSON.parse(readFileSync(resolve(root,'docs/design/growth-demo-20260923/published-assets.json'),'utf8'));
 const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
 for(const id of ['family','wedding']){
   const receipt=JSON.parse(readFileSync(resolve(root,`docs/design/growth-demo-20260923/${id}/receipt.json`),'utf8'));
   expect(receipt.status).toBe('COMPLETED');expect(receipt.request_id).toMatch(/^[\da-f-]+$/);
   expect(hash(resolve(root,`docs/design/growth-demo-20260923/${id}/input.jpg`))).toBe(receipt.input_sha256);
   expect(hash(resolve(root,`docs/design/growth-demo-20260923/${id}/fal-output.png`))).toBe(receipt.output_sha256);
   const example=RESTORATION_EXAMPLES.find(e=>e.id===id)!;
   expect(example.before).toContain(`${id}-20260923/before-960.webp`);
   expect(example.after).toContain(`${id}-20260923/after-960.webp`);
   for(const entry of manifest.filter((e:{path:string})=>e.path.includes(`/${id}-20260923/`))){
     expect(hash(resolve(root,entry.path))).toBe(entry.sha256);
     expect(entry.dimensions).toEqual(entry.path.includes('-960.')?[960,540]:[480,270]);
   }
   expect(manifest.filter((e:{path:string})=>e.path.includes(`/${id}-20260923/`))).toHaveLength(4);
 }
});
test('home has one AI caution, product-first hero, and real expandable comparisons', () => {
 const s=html(HomePage);expect(s).toContain('>Restore old photos</h1>');expect(s.split(PRODUCT_FACTS.caution)).toHaveLength(2);
 expect(s).not.toMatch(/forensic|immigration|identity preservation|best-effort|Honest limits|noindex stub/i);
 expect(s).toContain('Choose a photo');expect(s).toContain('restoration-gallery');
 const hero=new DOMParser().parseFromString(s,'text/html').querySelector('[data-block="hero"]')!;
 expect(hero.textContent).toContain('Preview on your device without uploading. Sign in with Google to restore your photo.');
 expect(hero.textContent).not.toContain(PRODUCT_FACTS.freeLogin);
 expect(hero.textContent).not.toContain(PRODUCT_FACTS.upload);
 expect(hero.querySelector('button')?.textContent).toBe('Choose a photo');
 expect(hero.nextElementSibling?.getAttribute('data-block')).toBe('before-after');
 expect(hero.nextElementSibling?.querySelectorAll('[role="slider"]')).toHaveLength(3);
 expect(hero.querySelectorAll('button')).toHaveLength(1);
 expect(hero.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
 expect(hero.querySelector('[aria-pressed],input[type="checkbox"],a[href^="/pricing"]')).toBeNull();
 expect(hero.textContent).not.toMatch(/Check my photo|View plans/);
 expect(RESTORATION_EXAMPLES.length).toBeGreaterThan(0);
 for(const e of OLD_PHOTO_EXAMPLES){expect(s).toContain(e.caption);for(const side of ['before','after'])expect(readFileSync(resolve(__dirname,'../public'+e.base+side+'-960.webp')).length).toBeGreaterThan(1000);}
});
test('homepage keeps the old-photo SEO contract narrow and factual', () => {
 const s=html(HomePage);
 expect(homeMeta().title).toBe('AI Old Photo Restoration – Repair Faded & Damaged Photos | RestorePhoto');
 expect(homeMeta().h1).toBe('Restore old photos');
 expect(s).not.toMatch(/Repair visible damage|OLD PHOTOS\. REAL CONNECTIONS|Keep the memories|What to check after face enhancement|Compare faces|Compare carefully and keep your original/i);
 expect(s).not.toContain('face-restoration-seo');const document=new DOMParser().parseFromString(s,'text/html');
 expect(document.querySelector('[data-block=hero]')?.textContent).not.toContain('Face Enhancer');
 expect(document.querySelector('[data-testid=upload-tool]')?.getAttribute('data-restoration-type')).toBe('old_photo');
 expect(document.querySelector('h1')?.textContent).toBe(homeMeta().h1);
 expect(document.querySelector('[data-block="before-after"] + .tool-credit-guide')).not.toBeNull();
 expect(s).toContain('Face Enhancer');
 expect(s).toContain('Severe tears or missing areas may need a specialist.');
});
test.each([HomePage, AboutPage, FaqPage, PricingPage])('public product pages do not publish the removed annual-plan sentence', Page=>{
 const s=html(Page);expect(s).not.toContain('There is no annual plan.');
});
test('FAQ carries detailed free policy while About points to pricing',()=>{
 const s=html(FaqPage);for(const fact of [PRODUCT_FACTS.freeLogin,PRODUCT_FACTS.freeCycle,PRODUCT_FACTS.freeSize])expect(s).toContain(fact);
 const about=html(AboutPage);expect(about).toContain(PRODUCT_FACTS.freeLogin);expect(about).toContain('href="/pricing/"');
 expect(about).not.toMatch(/512|Valid for|retention period/i);
 expect(s).not.toMatch(/no sign.?up|no login|one-time free|\$4\.99|\$7\.99|Save 17%/i);
});
test('homepage and FAQ schema reflect their own rendered question sets',()=>{
 expect(JSON.parse(homeMeta().jsonLd)['@graph'].find((n:any)=>n['@type']==='FAQPage').mainEntity).toEqual(HOME_FAQ);
 expect(JSON.parse(faqMeta().jsonLd)['@graph'].find((n:any)=>n['@type']==='FAQPage').mainEntity).toEqual(FAQ_DETAILS);
 expect(new Set(FAQ_DETAILS.map(q=>q.name)).size).toBe(FAQ_DETAILS.length);
 const faq=html(FaqPage);
 expect(faq).toContain('forensic');expect(faq).not.toContain('noindex stub');
 expect(faq.match(/data-block="hero"[\s\S]*?<\/section>/)?.[0]).not.toMatch(/legal|immigration|forensic|ID use/i);
 expect(faq).toContain('JPG, PNG or WebP · Max 20 MB');
 expect(faq).not.toMatch(/bytes|8,192|16,777,216|decoded dimensions/i);
});
test('examples lead with before/after while keeping a short, honest caution',()=>{
 const { GrowthPage } = require('@/pages/Growth');
 const s=renderToStaticMarkup(<GrowthPage path="/examples" />);
 expect(s).toContain('Three inputs. Three actual model outputs.');
 expect(s).toContain('Keep the original close');
 expect(s).not.toMatch(/What these examples do not prove|guaranteed scratch removal|guaranteed tear reconstruction|not a colorization example/i);
});
test('frontend four current paid offers match immutable backend entries',()=>{
 const source=readFileSync(resolve(__dirname,'../../worker/src/restoration-offers.js'),'utf8');
 const rows=[...source.matchAll(/plan: '([^']+)', name: '([^']+)', amountCents: (\d+), restorations: (\d+), mode: '(payment|subscription)'/g)];
 expect(rows).toHaveLength(7);expect(R12_PLANS).toHaveLength(4);expect(rows.filter(([,slug])=>R12_PLANS.some(p=>p.slug===slug))).toHaveLength(4);rows.filter(([,slug])=>R12_PLANS.some(p=>p.slug===slug)).forEach(([,slug,name,cents,count,mode])=>{const p=R12_PLANS.find(p=>p.slug===slug)!;expect(p.name).toBe(name);expect(p.amountCents).toBe(Number(cents));expect(p.restorations).toBe(Number(count));expect(p.creditsLabel).toContain(Number(count).toLocaleString('en-US'));expect(p.cadence).toBe(mode==='payment'?'one_time':'monthly');expect(html(PricingPage)).toContain('$'+(p.amountCents/100).toFixed(2));});
});

test('homepage uses five short answers and no internal upload or billing detail',()=>{
 const s=html(HomePage);expect(HOME_FAQ).toHaveLength(5);for(const q of HOME_FAQ)expect(s).toContain(q.acceptedAnswer.text);expect(s).toContain(PRODUCT_FACTS.upload);
 expect(s).not.toMatch(/bytes|MiB|pixel total|pixels total|8,?192|16,?777,?216|processing adapter|512/i);
 expect(s).toContain('30 days after your successful result');expect(s).toContain('24 hours after upload');
 expect(s).not.toContain(PRODUCT_FACTS.freeSize);expect(html(FaqPage)).toContain(PRODUCT_FACTS.freeSize);
});