/** @jest-environment node */
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import render from '@/entry-server';
import {HomePage,RESTORATION_EXAMPLES} from '@/pages/Home';
const paths=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos'];
test('blurry-face visitors see the existing comparison before the detailed selection advice',()=>{
 const html=render('/restore-blurry-face-photo');
 expect(html.indexOf('data-example="portrait"')).toBeLessThan(html.indexOf('Can a blurry face photo be restored?'));
 expect(html).toContain('Face Enhancer focuses on faces.');
});
test('family visitors see a paid whole-photo workflow, never the old face-only uploader',()=>{
 const html=render('/restore-old-family-photos');
 expect(html).toContain('Whole-photo restoration: actual examples');
 expect(html).toContain('Whole-photo restoration uses 4 credits');
 expect(html.match(/data-old-photo-case=/g)).toHaveLength(2);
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
 expect(html.match(/role="slider"/g)).toHaveLength(5);
 expect(html).toContain('Same area, same crop. No extra sharpening.');
 for(const path of ['/','/restore-blurry-face-photo','/restore-old-family-photos'])expect(render(path)).not.toContain('/assets/examples/face-details/');
});
test.each(paths)('growth page %s is SSR crawlable with unique canonical and body',path=>{
 const html=render(path);expect(html).not.toContain('<title>404');expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
 expect(html).toContain(`https://restorephoto.org${path}/`);expect(html).toContain('application/ld+json');expect(html).toContain(path==='/restore-old-family-photos'?'href="#restore-old-photo"':path.startsWith('/restore-')?'href="#restore-photo"':'/#restore-photo');
 expect(html).toContain('name="robots" content="noindex,follow"');
});
test('homepage exposes three genuine examples and crawlable growth links',()=>{
 expect(RESTORATION_EXAMPLES).toHaveLength(3);const s=renderToStaticMarkup(<HomePage/>);
 for(const e of RESTORATION_EXAMPLES)expect(s).toContain(e.after);
 for(const path of paths)expect(s).toContain(`href="${path}/"`);
});