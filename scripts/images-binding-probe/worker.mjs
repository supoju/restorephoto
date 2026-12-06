// Isolated remote-dev Images parity probe: no DB, Queue, model keys, or payment path.
import {normalizeImage} from '../../apps/worker/src/image-normalizer.js';
import {padPhotoInput4096,unpadPhotoOutput4096,photoInputOptions4096} from '../../apps/worker/src/old-photo-geometry.js';
export default {async fetch(request,env){
 const url=new URL(request.url);const headers={'cache-control':'no-store','x-robots-tag':'noindex, nofollow, noarchive'};
 if(request.method!=='POST')return Response.json({probe:'images-only'}, {headers});
 const size=Number(request.headers.get('content-length'));if(!Number.isSafeInteger(size)||size<1||size>20000000)return new Response('size',{status:413,headers});
 try{
  if(url.pathname==='/normalize'){
   const r=await normalizeImage({images:env.IMAGES,source:request.body,sourceBytes:size,sourceMime:request.headers.get('content-type')?.split(';')[0]||'image/png',targetLongSide:4096,resizeConsent:true});
   return new Response(r.bytes,{headers:{...headers,'content-type':'image/png','x-original':`${r.original.width}x${r.original.height}`,'x-processing':`${r.processing.width}x${r.processing.height}`}});
  }
  const width=Number(url.searchParams.get('w')),height=Number(url.searchParams.get('h'));if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||Math.max(width,height)>4096)throw Error('dimensions');
  const bytes=new Uint8Array(await request.arrayBuffer());if(bytes.length!==size)throw Error('size');
  if(url.pathname==='/pad'){
   const r=await padPhotoInput4096(env.IMAGES,bytes,width,height);const options=await photoInputOptions4096(env.IMAGES,r.bytes,width,height);
   return new Response(r.bytes,{headers:{...headers,'content-type':'image/png','x-padded':`${r.geometry.width}x${r.geometry.height}`,'x-model-ratio':options.aspect_ratio.ratio}});
  }
  if(url.pathname==='/unpad')return new Response(await unpadPhotoOutput4096(env.IMAGES,bytes,width,height),{headers:{...headers,'content-type':'image/png'}});
  return new Response('not found',{status:404,headers});
 }catch(error){return Response.json({error:error?.code||'PROBE_FAILED',stage:error?.details?.stage||null},{status:422,headers});}
}};
