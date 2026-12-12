/** @jest-environment node */
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import render from '@/entry-server';
import {HomePage,RESTORATION_EXAMPLES} from '@/pages/Home';
const paths=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos'];
test('old photo guide renders its ordered workflow and keeps its canonical and existing tool targets',()=>{
 const path='/guides/how-to-restore-old-photos';
 const html=render(path+'/');
 expect(html).toContain(`<link rel="canonical" href="https://restorephoto.org${path}/">`);
 const article=html.match(/<article class="growth-page">[\s\S]*?<\/article>/)?.[0]??'';
 expect(article).toContain('<h1>How to Restore Old Photos</h1>');
 expect(article).toContain('scan and restore old photos');
 let cursor=-1;
 for(const step of ['Quick answer','Keep the original.','Check a working copy.','Restore and compare.','1. Protect and digitize the print','Before uploading, check for glare, zoom in to check sharpness, and inspect the crop','2. Prepare a separate working copy','Keep your high-resolution master unchanged.','JPG, PNG, or WebP','If that copy is over 20 MB, save a smaller working copy','Choose the repair your photo needs','A recognizable but blurry face','Fading across the whole photo','3. Compare before you keep the result','compare facial features, clothing, and the background with the untouched copy before deciding whether to save it']){
  const next=article.indexOf(step);
  expect(next).toBeGreaterThan(cursor);
  cursor=next;
 }
 for(const href of ['/#restore-photo','/restore-blurry-face-photo/#restore-photo','/restore-old-family-photos/#restore-old-photo']){
  expect(article).toContain(`href="${href}"`);
  const [target,anchor]=href.split('#');
  expect(render(target)).toContain(`id="${anchor}"`);
 }
});
test('blurry-face visitors see the existing comparison before the detailed selection advice',()=>{
 const html=render('/restore-blurry-face-photo');
 expect(html.indexOf('data-example="portrait"')).toBeLessThan(html.indexOf('Can a blurry face photo be restored?'));
 expect(html).toContain('Face Enhancer focuses on faces.');
});
test('family visitors see whole-photo workflow with shared eligibility, never a face-only uploader',()=>{
 const html=render('/restore-old-family-photos');
 expect(html).toContain('Whole-photo restoration: actual examples');
 expect(html).toContain('review the processing details');expect(html).toContain('Try one photo free if eligible');
 expect(html.match(/data-old-photo-case=/g)).toHaveLength(3);
 expect(html).toContain('data-testid="upload-tool"');
 expect(html).toContain('Review every face, clothing, background and frame edges.');
 expect(html).toContain('Keep an untouched scan');
});
test('gallery exposes six labelled static face crops without adding controls or changing other pages',()=>{
 const html=render('/examples');
 for(const id of ['portrait','family','wedding'])for(const side of ['before','after']){
  expect(html).toContain(`/assets/examples/face-details/${id}-${side}.webp`);
  expect(html).toContain(`alt="${side==='before'?'Before':'After'}: ${id} face detail`);
 }
 expect(html.match(/class="face-detail-pair"/g)).toHaveLength(3);
 expect(html.match(/role="slider"/g)).toHaveLength(6);
 expect(html).toContain('Same area, same crop. No extra sharpening.');
 for(const path of ['/','/restore-blurry-face-photo','/restore-old-family-photos'])expect(render(path)).not.toContain('/assets/examples/face-details/');
});
test.each(paths)('growth page %s is SSR crawlable with unique canonical and body',path=>{
 const html=render(path);expect(html).not.toContain('<title>404');expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
 expect(html).toContain(`https://restorephoto.org${path}/`);expect(html).toContain('application/ld+json');expect(html).toContain(path==='/restore-old-family-photos'?'id="restore-old-photo"':path.startsWith('/restore-')?'id="restore-photo"':'/#restore-photo');
 expect(html).toContain('name="robots" content="noindex,follow"');
});
test('homepage exposes three genuine examples and crawlable growth links',()=>{
 expect(RESTORATION_EXAMPLES).toHaveLength(3);const s=renderToStaticMarkup(<HomePage/>);
 for(const id of ['garden-family','wedding-couple','american-portrait'])expect(s).toContain(`/assets/old-photo-western/${id}/after-960.webp`);
 for(const path of ['/pricing/','/guides/how-to-restore-old-photos/'])expect(s).toContain(`href="${path}"`);
});