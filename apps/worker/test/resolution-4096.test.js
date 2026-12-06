import test from 'node:test';import assert from 'node:assert/strict';
import {processingDimensions} from '../src/image-normalizer.js';
import {paddingGeometry,photoNativeGeometry} from '../src/old-photo-geometry.js';
import {fixture} from './r10-sql-fixture.mjs';
test('4096 processing preserves actual smaller input and downscales ordinary 48MP scans',()=>{
 assert.deepEqual(processingDimensions({width:8000,height:6000,targetLongSide:4096}),{width:4096,height:3072});
 assert.deepEqual(processingDimensions({width:777,height:531,targetLongSide:4096}),{width:777,height:531});
 assert.throws(()=>processingDimensions({width:40000,height:40000,targetLongSide:4096}));
});
test('whole-photo native 4K geometry maps padding to the full retained frame',()=>{
 const g=paddingGeometry(1024,768,4096);assert.equal(g.ratio,'4:3');
 assert.deepEqual(photoNativeGeometry(1024,768),{width:4096,height:3072,left:0,top:0,right:0,bottom:0,outputWidth:4096,outputHeight:3072});
 const p=photoNativeGeometry(777,531);assert.ok(p.outputWidth<=4096);assert.ok(p.outputHeight<=4096);assert.ok(p.left>=0&&p.right>=0);
});
test('SQLite persists explicit 4096 policy without rewriting historical quotes',async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');
 const q={quote_id:'new',visitor_id:'v',request_hash:'h',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',target_long_side:4096,original_sha256:'a',normalized_sha256:'b',normalized_object_key:'normalized/n',source_width:8000,source_height:6000,input_width:4096,input_height:3072,input_bytes:100,cost_credits:0,resize_consent:true,created_at:2000,expires_at:3000,retention_deadline_at:90000,restoration_type:'old_photo',processing_policy:'original_4096_v1'};
 assert.equal(await f.repo.saveR12Quote(q),true);assert.equal((await f.repo.getR12Quote('new','v')).processing_policy,'original_4096_v1');
});
import {pillowImages,realPng} from './real-images-fixture.mjs';
import {normalizeImage} from '../src/image-normalizer.js';
import {padPhotoInput4096,unpadPhotoOutput4096} from '../src/old-photo-geometry.js';
import {createApp} from '../src/index.js';
test('real codec large original is downscaled before Worker canvas decode; below4096 stays actual size',async()=>{
 const images=pillowImages();
 for(const [width,height,expected] of [[8000,6000,{width:4096,height:3072}],[777,531,{width:777,height:531}]]){
  const bytes=realPng(width,height);const r=await normalizeImage({images,source:new Blob([bytes]).stream(),sourceBytes:bytes.length,sourceMime:'image/png',targetLongSide:4096,resizeConsent:true});
  assert.deepEqual(r.processing,expected);assert.deepEqual(await images.info(new Blob([r.bytes]).stream()),expected);
 }
});
test('real codec border padding and native4K crop retain original aspect without forced2x downscale',async()=>{
 const images=pillowImages();const input=realPng(777,531),padded=await padPhotoInput4096(images,input,777,531);
 assert.deepEqual(await images.info(new Blob([padded.bytes]).stream()),{width:padded.geometry.width,height:padded.geometry.height});
 const g=photoNativeGeometry(777,531),native=realPng(g.width,g.height),out=await unpadPhotoOutput4096(images,native,777,531);
 assert.deepEqual(await images.info(new Blob([out]).stream()),{width:g.outputWidth,height:g.outputHeight});assert.ok(g.outputWidth>777*2);
});
for(const [type,width,height] of [['face',777,531],['face',3072,2048],['old_photo',777,531]])test(`new 4096 ${type} ${width}x${height} quote and confirmation expose explicit policy, mode, type and truthful expected pixels`,async()=>{
 const f=fixture();await f.repo.ensureVisitor('v');await f.repo.linkGoogleIdentity({subject:'offline',email:'fixture@example.test',profileName:'fixture'},'v');
 const app=createApp({store:f.repo,now:()=>2000000,providerEnabled:true,images:pillowImages(),assets:{putNormalized:async()=> 'normalized/offline.png'},queue:{send:async()=>{}}});
 const form=new FormData();form.set('file',new Blob([realPng(width,height)],{type:'image/png'}),'offline.png');
 for(const[k,v]of Object.entries({consent:'true',mode:'free',entitlement_version:'r12_20260911',target_long_side:'4096',resize_consent:'false',restoration_type:type}))form.set(k,v);
 const response=await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'original-policy-prepare'},body:form}));
 assert.equal(response.status,201);const q=await response.json();assert.equal(q.processing_policy,'original_4096_v1');assert.deepEqual(q.processing,{width,height});if(type==='face'){const factor=Math.max(width,height)<=2048?2:1;assert.equal(q.upscale_factor,factor);assert.deepEqual(q.expected_output,{width:width*factor,height:height*factor});}assert.equal(q.restoration_type,type);assert.equal(q.mode,'free');
 const confirmation=await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'original-policy-confirm','content-type':'application/json'},body:JSON.stringify({quote_id:q.quote_id,quote_version:1,confirm:true})}));
 assert.equal(confirmation.status,202);const j=await confirmation.json();assert.equal(j.processing_policy,q.processing_policy);assert.deepEqual(j.expected_output,q.expected_output);
 assert.equal((await f.repo.getJob(j.job_id,'v')).processing_policy,'original_4096_v1');
});
