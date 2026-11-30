import test from 'node:test';import assert from 'node:assert/strict';
import {FalPhotoRestorationAdapter} from '../src/fal-photo-restoration.js';
test('whole-photo adapter makes exactly one model submission with explicit supported fields and resumes endpoint-family queue paths',async()=>{
 const calls=[];const transport={async request(r){calls.push(r);return{ok:true,status:200,json:r.method==='POST'?{request_id:'photo-request'}:r.url.endsWith('/status')?{status:'COMPLETED'}:{images:[{url:'https://fal.media/test.png'}]}}}};
 const p=new FalPhotoRestorationAdapter({transport,key:'synthetic-key'});
 await p.submit({image_url:'https://input.test/private-grant',aspect_ratio:{ratio:'4:3'},fix_colors:false});await p.status('photo-request');const result=await p.result('photo-request');
 assert.equal(calls.filter(c=>c.method==='POST').length,1);assert.equal(calls[0].url,'https://queue.fal.run/fal-ai/image-apps-v2/photo-restoration');
 assert.deepEqual(calls[0].body,{image_url:'https://input.test/private-grant',enhance_resolution:true,fix_colors:false,remove_scratches:true,aspect_ratio:{ratio:'4:3'}});
 assert.equal(calls[1].url,'https://queue.fal.run/fal-ai/image-apps-v2/requests/photo-request/status');assert.equal(result.image_url,'https://fal.media/test.png');
 await assert.rejects(()=>p.submit({image_url:'https://input.test/a',fidelity:.5}),/unsupported/);
});
