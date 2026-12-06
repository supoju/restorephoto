import test from 'node:test';import assert from 'node:assert/strict';
import {expectedJobOutput} from '../src/resolution-policy.js';
import {FalCodeFormerAdapter,createDeterministicMockTransport} from '../src/fal-codeformer.js';
import {fixture} from './r10-sql-fixture.mjs';
for(const [size,factor]of [[1024,2],[2048,2],[2049,1],[3072,1],[4096,1]])test(`new Face ${size} uses bounded factor ${factor}, legacy stays2`,async()=>{
 const job={input_width:size,input_height:size,restoration_type:'face',processing_policy:'original_4096_v1'};
 assert.deepEqual(expectedJobOutput(job),{width:size*factor,height:size*factor});
 assert.deepEqual(expectedJobOutput({...job,processing_policy:'legacy_pixels_v1'}),{width:size*2,height:size*2});
 const f=fixture();await f.repo.ensureVisitor('v');await f.repo.linkGoogleIdentity({subject:'offline',email:'offline@example.test'},'v');
 const q={quote_id:'q',visitor_id:'v',request_hash:'h',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',target_long_side:4096,original_sha256:'a',normalized_sha256:'b',normalized_object_key:'normalized/q',source_width:size,source_height:size,input_width:size,input_height:size,input_bytes:100,cost_credits:0,resize_consent:false,created_at:2000,expires_at:3000,retention_deadline_at:90000,restoration_type:'face',processing_policy:'original_4096_v1'};
 assert.equal(await f.repo.saveR12Quote(q),true);assert.equal((await f.repo.getR12Quote('q','v')).upscale_factor,factor);
 const saved=await f.repo.consumeR12Quote('q','v',{job_id:'j',retention_deadline_at:90000});assert.ok(saved);assert.equal(saved.upscale_factor,factor);
 assert.deepEqual(expectedJobOutput(saved),{width:size*factor,height:size*factor});assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
});
test('adapter only allows integer1/2 without weakening any other request fields',()=>{
 const adapter=new FalCodeFormerAdapter({transport:createDeterministicMockTransport()});const input={image_url:'https://local.test/input.png',fidelity:.5,upscale_factor:1,face_upscale:false,seed:0};
 assert.equal(adapter.requestInput(input).upscale_factor,1);
 for(const factor of [0,1.5,3,4,'1',null])assert.throws(()=>adapter.requestInput({...input,upscale_factor:factor}));
 assert.throws(()=>adapter.requestInput({...input,extra:true}));
});
import {operatingJobReserve} from '../src/store/operating-budget.js';
for(const [size,cost]of [[1024,20000],[2048,80000],[2049,25000],[3072,45000],[4096,80000]])test(`Face ${size} reserves its bounded output MiPixels`,()=>{
 const p={faceReserveUsdMicrosPerOutputMiPixel:5000,reserveUsdMicrosByCost:{1:5000},oldPhotoReserveUsdMicros:50000};
 assert.equal(operatingJobReserve(p,{input_width:size,input_height:size,cost_credits:1,restoration_type:'face',processing_policy:'original_4096_v1'}),cost);
});
import {realPng,pillowImages} from './real-images-fixture.mjs';import {validateProviderOutput} from '../src/image-normalizer.js';
test('new output boundary rejects8192 rather than accepting a wasteful8K result; legacy validation still accepts its historical larger canvas',async()=>{
 const bytes=realPng(8192,8192),images=pillowImages();
 await assert.rejects(()=>validateProviderOutput({images,bytes,expectedOutput:{width:4096,height:4096},maxLongSide:4096,maxPixels:16777216}));
 const old=await validateProviderOutput({images,bytes,expectedOutput:{width:4096,height:4096}});assert.deepEqual(old.decoded,{width:4096,height:4096});
});
