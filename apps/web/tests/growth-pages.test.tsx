/** @jest-environment node */
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import render,{registeredHtmlPaths} from '@/entry-server';
import {HomePage,RESTORATION_EXAMPLES} from '@/pages/Home';
const paths=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos'];
test('blurry-face visitors see the existing comparison before the detailed selection advice',()=>{
 const html=render('/restore-blurry-face-photo');
 expect(html.indexOf('data-example="portrait"')).toBeLessThan(html.indexOf('Can a blurry face photo be restored?'));
 expect(html).toContain('Scratch removal, torn-photo reconstruction, and colorization are not offered.');
});
test('family visitors see paired examples before selection advice and understand one-photo processing',()=>{
 const html=render('/restore-old-family-photos');
 const example=html.indexOf('data-example="family"');
 expect(html).toContain('Restore one photo first. The tool processes one photo at a time, not a whole album.');
 expect(html.indexOf('Restore one photo first. The tool processes one photo at a time, not a whole album.')).toBeLessThan(example);
 expect(example).toBeLessThan(html.indexOf('Choose one photograph where the people are still recognizable.'));
 expect(html.match(/data-example=/g)).toHaveLength(2);
 expect(html).toContain('there is no individual face selector or per-face retry');
});
test('gallery exposes six labelled static face crops without adding controls or changing other pages',()=>{
 const html=render('/examples');
 for(const id of ['portrait','family','wedding'])for(const side of ['before','after']){
  expect(html).toContain(`/assets/examples/face-details/${id}-${side}.webp`);
  expect(html).toContain(`alt="${side==='before'?'Before':'After'}: ${id} face detail`);
 }
 expect(html.match(/class="face-detail-pair"/g)).toHaveLength(3);
 expect(html.match(/role="slider"/g)).toHaveLength(3);
 expect(html).toContain('Same area, same crop. No extra sharpening.');
 for(const path of ['/','/restore-blurry-face-photo','/restore-old-family-photos'])expect(render(path)).not.toContain('/assets/examples/face-details/');
});
test.each(paths)('growth page %s is SSR crawlable with unique canonical and body',path=>{
 const html=render(path);expect(html).not.toContain('<title>404');expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
 expect(html).toContain(`https://restorephoto.org${path}/`);expect(html).toContain('application/ld+json');expect(html).toContain(path.startsWith('/restore-')?'href="#restore-photo"':'/#restore-photo');
 expect(html).toContain('name="robots" content="noindex,follow"');
});
test('homepage exposes three genuine examples and crawlable growth links',()=>{
 expect(RESTORATION_EXAMPLES).toHaveLength(3);const s=renderToStaticMarkup(<HomePage/>);
 for(const e of RESTORATION_EXAMPLES)expect(s).toContain(e.after);
 for(const path of paths)expect(s).toContain(`href="${path}/"`);
});
test('how to restore old photos renders at one guide URL',()=>{
 const path='/guides/how-to-restore-old-photos';
 const html=render(path);
 expect(html).not.toContain('<title>404');
 expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
 expect(html).toContain('<title>How to Restore Old Photos | RestorePhoto</title>');
 expect(html).toContain('How to restore old photos</h1>');
 expect(html.match(/rel="canonical"/g)).toHaveLength(1);
 expect(html).toContain('rel="canonical" href="https://restorephoto.org/guides/how-to-restore-old-photos/"');
 expect(render(path+'/')).toContain('rel="canonical" href="https://restorephoto.org/guides/how-to-restore-old-photos/"');
 for(const variant of ['restore old photos','restore old photos online free','ai restore old photos'])expect(html).toContain(variant);
 expect(html).toContain('AI cannot reconstruct detail that is already lost.');
 expect(html).toContain('Protect and digitize the original.');
 expect(html).toContain('Save a working copy.');
 expect(html).toContain('<a href="/#restore-photo">homepage upload tool</a>');
 expect(html).toContain('After the free quota is used, open <a href="/pricing/">pricing</a>');
 expect(html).toContain('href="/guides/how-to-scan-old-photos/"');
 expect(html).toContain('href="/restore-old-family-photos/"');
 expect(html).toContain('href="/restore-blurry-face-photo/"');
 expect(registeredHtmlPaths().filter(p=>render(p).includes('<title>How to Restore Old Photos | RestorePhoto</title>'))).toEqual([path]);
 expect(registeredHtmlPaths().filter(p=>render(p).includes('ai restore old photos'))).toEqual([path]);
 for(const alias of ['/how-to-restore-old-photos','/restore-old-photos','/guides/restore-old-photos','/guides/ai-restore-old-photos'])expect(render(alias)).toContain('<title>404');
});
