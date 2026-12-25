/** @jest-environment node */
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import render from '@/entry-server';
import {HomePage,RESTORATION_EXAMPLES} from '@/pages/Home';
import {ArchiveFacePortrait,isVerifiedArchivePortrait,matchesArchiveManifest,releasedArchivePortrait,type ArchiveFacePortraitData} from '@/components/ArchiveFacePortrait';
import archiveManifest from '../public/assets/examples/archive-face-portrait/manifest.json';
const paths=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos'];
test('old-photo guide route retains its canonical and links to the homepage workspace',()=>{
 for(const path of ['/guides/how-to-restore-old-photos','/guides/how-to-restore-old-photos/']){
  const html=render(path);
  expect(html).toContain('<link rel="canonical" href="https://restorephoto.org/guides/how-to-restore-old-photos/">');
  expect(html).toContain('href="/#restore-photo">Open the upload tool and restore one photo</a>');
 }
 expect(render('/')).toContain('id="restore-photo"');
});
test('blurry-face visitors see the existing comparison before the detailed selection advice',()=>{
 const html=render('/restore-blurry-face-photo');
 expect(html.indexOf('data-example="portrait"')).toBeLessThan(html.indexOf('Can a blurry face photo be restored?'));
 expect(html).toContain('Face Enhancer focuses on faces.');
});
test('unapproved archive release keeps both blurry-face URL forms on the original single-tool workspace',()=>{
 expect(releasedArchivePortrait()).toBeNull();
 for(const path of ['/restore-blurry-face-photo','/restore-blurry-face-photo/']){
  const html=render(path);
  expect(html.match(/data-testid="upload-tool"/g)).toHaveLength(1);
  expect(html.match(/type="file"/g)).toHaveLength(1);
  expect(html).toContain('data-restoration-type="face"');
  expect(html).toContain('Synthetic portrait; actual corresponding face-enhancement output. Not a customer photo.');
  expect(html).toContain('data-example="portrait"');
  expect(html).not.toContain('growth-archive-face');
  expect(html).not.toContain('Load the original portrait');
  expect(html).not.toContain('What changed around the eyes and mouth?');
  expect(html).not.toContain('/assets/examples/archive-face-portrait/');
 }
});
test('invalid or self-authorizing manifest data cannot supply an archive release',()=>{
 const empty={} as ArchiveFacePortraitData;
 expect(isVerifiedArchivePortrait(empty)).toBe(false);
 expect(renderToStaticMarkup(<ArchiveFacePortrait data={empty}/>)).toBe('');
 for(const value of [null,undefined,{},[],archiveManifest,{schemaVersion:1,available:true,publicationAuthorized:true,observationsVerified:true}]){
  expect(matchesArchiveManifest(value,empty)).toBe(false);
 }
 expect(releasedArchivePortrait()).toBeNull();
});
test('archive manifest requires the exact reviewed pair, geometry, credit and content-addressed paths',()=>{
 // Structural test values only; no release record, real image or execution is asserted.
 const beforeSha256='0123456789abcdef'.repeat(4),afterSha256='fedcba9876543210'.repeat(4);
 const before=`/assets/examples/archive-face-portrait/before-${beforeSha256}.png`;
 const after=`/assets/examples/archive-face-portrait/after-${afterSha256}.png`;
 const portrait:ArchiveFacePortraitData={
  id:'unit-test',title:'Test fixture',attribution:'Test credit',sourceUrl:'https://example.invalid/item',
  rightsUrl:'https://example.invalid/rights',rightsLabel:'Test rights',publicDomain:true,editingAndDisplayVerified:true,
  restorationType:'face',sameInputVerified:true,observationsVerified:true,eyes:'Test eye field',mouthCorners:'Test mouth field',
  before:{src:before,sha256:beforeSha256,width:320,height:480,alt:'Test input'},
  after:{src:after,sha256:afterSha256,width:640,height:960,alt:'Test output'}
 };
 const manifest={schemaVersion:1,available:true,width:320,height:480,sourceUrl:portrait.sourceUrl,attribution:portrait.attribution,before,after,beforeSha256,afterSha256};
 expect(matchesArchiveManifest(manifest,portrait)).toBe(true);
 for(const change of [{available:false},{schemaVersion:2},{sourceUrl:''},{attribution:'Other credit'},{width:321},{afterSha256:beforeSha256},{after:before},{before:'/assets/examples/other.png'},{publicationAuthorized:true}]){
  expect(matchesArchiveManifest({...manifest,...change},portrait)).toBe(false);
 }
 for(const change of [{eyes:''},{mouthCorners:' '},{sameInputVerified:false},{observationsVerified:false},{editingAndDisplayVerified:false},{publicDomain:false},{restorationType:'old_photo'}]){
  expect(matchesArchiveManifest(manifest,{...portrait,...change} as ArchiveFacePortraitData)).toBe(false);
 }
 expect(releasedArchivePortrait()).toBeNull();
});
test('other growth and whole-photo scenario routes do not select the archive workspace',()=>{
 for(const path of [...paths.filter(path=>path!=='/restore-blurry-face-photo'),'/restore-scratched-photos','/restore-faded-photos','/restore-old-wedding-photos']){
  const html=render(path);
  expect(html).not.toContain('growth-archive-face');
  expect(html).not.toContain('Load the original portrait');
 }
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