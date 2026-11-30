import test from 'node:test';import assert from 'node:assert/strict';import {PNG} from 'pngjs';import{validateProviderOutput}from'../src/image-normalizer.js';
test('large actual-provider PNG validation streams scanlines without allocating a second full decoded canvas',async()=>{
 const source=new PNG({width:4096,height:3072});source.data.fill(190);const big=PNG.sync.write(source);const dest=new PNG({width:2048,height:1536});dest.data.fill(190);const small=PNG.sync.write(dest);
 const images={info:async stream=>{const b=await new Response(stream).arrayBuffer(),v=new DataView(b);return{width:v.getUint32(16),height:v.getUint32(20)};},input:()=>({transform:()=>({output:async()=>({response:async()=>new Response(small)})})})};
 const Native=globalThis.Uint8Array;let largest=0;globalThis.Uint8Array=new Proxy(Native,{construct(target,args){if(typeof args[0]==='number'){largest=Math.max(largest,args[0]);if(args[0]>8*1024*1024)throw Error('full decoded canvas allocation violates Worker memory envelope');}return Reflect.construct(target,args);}});
 try{const out=await validateProviderOutput({images,bytes:big,expectedOutput:{width:2048,height:1536},declaredMime:'image/png'});assert.deepEqual(out.decoded,{width:2048,height:1536});assert.ok(largest<=8*1024*1024);}finally{globalThis.Uint8Array=Native;}
});
