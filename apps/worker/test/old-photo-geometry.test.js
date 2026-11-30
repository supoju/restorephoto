import test from 'node:test';import assert from 'node:assert/strict';import {PNG} from 'pngjs';
import {paddingGeometry,padPhotoInput,unpadPhotoOutput} from '../src/old-photo-geometry.js';
function png(w,h){const p=new PNG({width:w,height:h});for(let y=0;y<h;y++)for(let x=0;x<w;x++){const at=(y*w+x)*4;p.data[at]=x%256;p.data[at+1]=y%256;p.data[at+2]=55;p.data[at+3]=255;}return PNG.sync.write(p);}
test('arbitrary photo ratios use deterministic padding, never resize/stretch/crop original pixels',()=>{
 for(const [w,h] of [[300,200],[200,300],[400,300],[320,180],[103,101],[500,50]]){
  const g=paddingGeometry(w,h),input=png(w,h),padded=padPhotoInput(input,w,h);const decoded=PNG.sync.read(Buffer.from(padded.bytes));
  assert.ok(g.width>=w&&g.height>=h);assert.ok(['1:1','4:3','3:4','16:9','9:16'].includes(g.ratio));
  for(const [x,y] of [[0,0],[w-1,h-1],[Math.floor(w/2),Math.floor(h/2)]]){const a=(y*w+x)*4,b=((y+g.top)*g.width+x+g.left)*4;assert.deepEqual([...decoded.data.subarray(b,b+4)],[...PNG.sync.read(input).data.subarray(a,a+4)]);}
  const restored=new PNG({width:g.width*2,height:g.height*2});for(let y=0;y<restored.height;y++)for(let x=0;x<restored.width;x++){const a=(y*restored.width+x)*4,b=(Math.floor(y/2)*g.width+Math.floor(x/2))*4;decoded.data.copy(restored.data,a,b,b+4);}
  const cropped=PNG.sync.read(Buffer.from(unpadPhotoOutput(PNG.sync.write(restored),w,h)));assert.equal(cropped.width,w*2);assert.equal(cropped.height,h*2);assert.deepEqual([...cropped.data.subarray(0,4)],[...PNG.sync.read(input).data.subarray(0,4)]);
 }
});
