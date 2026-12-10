/** @jest-environment node */
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import render, {registeredPagePaths} from '@/entry-server';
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
test('the restore guide has one registered route and renders its canonical copy and links',()=>{
 const path='/guides/how-to-restore-old-photos';
 const canonical=`<link rel="canonical" href="https://restorephoto.org${path}/">`;
 const title='<title>How to Restore Old Photos | RestorePhoto</title>';
 const h1='<h1>How to Restore Old Photos</h1>';
 const limitation='AI cannot reconstruct detail that is already lost.';
 const html=render(`${path}/`);
 expect(html.match(/<link rel="canonical"[^>]*>/g)).toEqual([canonical]);
 expect(html).toContain(title);
 expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
 expect(html).toContain(h1);
 const body=html.split('</head>')[1];
 for(const phrase of ['To restore old photos,','restore old photos online free','ai restore old photos',limitation])expect(body).toContain(phrase);
 for(const [href,text] of [
  ['/#restore-photo','homepage upload tool'],
  ['/pricing/','pricing'],
  ['/guides/how-to-scan-old-photos/','guide to scanning and preparing old photos'],
  ['/restore-old-family-photos/','family-photo checklist'],
  ['/restore-blurry-face-photo/','blurry-face guide']
 ])expect(body).toContain(`href="${href}">${text}</a>`);
 expect(registeredPagePaths().filter(registeredPath=>{
  const page=render(registeredPath);
  return [canonical,title,h1,limitation].some(marker=>page.includes(marker));
 })).toEqual([path]);
});
test('homepage exposes three genuine examples and crawlable growth links',()=>{
 expect(RESTORATION_EXAMPLES).toHaveLength(3);const s=renderToStaticMarkup(<HomePage/>);
 for(const e of RESTORATION_EXAMPLES)expect(s).toContain(e.after);
 for(const path of paths)expect(s).toContain(`href="${path}/"`);
});
