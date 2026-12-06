import {PNG} from 'pngjs';
import {validateProviderOutput} from './image-normalizer.js';
const RATIOS=[[1,1],[4,3],[3,4],[16,9],[9,16]];
export function paddingGeometry(width,height,maxLongSide=1024){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||Math.max(width,height)>maxLongSide)throw new Error('Invalid whole-photo processing dimensions');
 const candidates=RATIOS.map(([a,b])=>{const k=Math.ceil(Math.max(width/a,height/b));return{width:a*k,height:b*k,ratio:`${a}:${b}`};}).filter(g=>maxLongSide===1024 || (g.width<=maxLongSide&&g.height<=maxLongSide)).sort((a,b)=>a.width*a.height-b.width*b.height);
 const best=candidates[0];return{...best,left:Math.floor((best.width-width)/2),top:Math.floor((best.height-height)/2)};
}
export function padPhotoInput(bytes,width,height){
 const g=paddingGeometry(width,height);const source=PNG.sync.read(Buffer.from(bytes));if(source.width!==width||source.height!==height)throw new Error('Whole-photo input geometry mismatch');
 const output=new PNG({width:g.width,height:g.height});output.data.fill(255);
 PNG.bitblt(source,output,0,0,width,height,g.left,g.top);
 return{bytes:new Uint8Array(PNG.sync.write(output)),geometry:g};
}
export function photoInputOptions(bytes,width,height){
 const g=paddingGeometry(width,height),p=PNG.sync.read(Buffer.from(bytes));
 if(p.width!==g.width||p.height!==g.height)throw new Error('Whole-photo stored input geometry mismatch');
 let monochrome=true;
 for(let i=0;i<p.data.length;i+=4){if(Math.max(p.data[i],p.data[i+1],p.data[i+2])-Math.min(p.data[i],p.data[i+1],p.data[i+2])>3){monochrome=false;break;}}
 return{aspect_ratio:{ratio:g.ratio},fix_colors:!monochrome};
}
export function unpadPhotoOutput(bytes,width,height){
 const g=paddingGeometry(width,height),source=PNG.sync.read(Buffer.from(bytes));
 if(source.width!==g.width*2||source.height!==g.height*2)throw new Error('Whole-photo output geometry mismatch');
 const out=new PNG({width:width*2,height:height*2});PNG.bitblt(source,out,g.left*2,g.top*2,width*2,height*2,0,0);
 return new Uint8Array(PNG.sync.write(out));
}
// Native endpoint canvas; crop only padding, never rescale the restored frame.
export function photoNativeGeometry(width,height){
 const g=paddingGeometry(width,height,4096),scale=4096/Math.max(g.width,g.height);
 const nativeWidth=Math.round(g.width*scale),nativeHeight=Math.round(g.height*scale);
 const left=Math.round(g.left*scale),top=Math.round(g.top*scale);
 const right=Math.round((g.width-width-g.left)*scale),bottom=Math.round((g.height-height-g.top)*scale);
 return{width:nativeWidth,height:nativeHeight,left,top,right,bottom,outputWidth:nativeWidth-left-right,outputHeight:nativeHeight-top-bottom};
}
export async function boundedResponse(response){
 if(!response?.ok||!response.body)throw new Error('Image transform unavailable');
 const reader=response.body.getReader();const chunks=[];let size=0;
 try{while(true){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000000)throw new Error('Image transform byte limit');chunks.push(value);}}finally{await reader.cancel();reader.releaseLock();}
 const bytes=new Uint8Array(size);let at=0;for(const part of chunks){bytes.set(part,at);at+=part.length;}return bytes;
}
export async function padPhotoInput4096(images,bytes,width,height){
 const g=paddingGeometry(width,height,4096);
 const right=g.width-width-g.left,bottom=g.height-height-g.top;
 if(!images?.input||!images?.info)throw new Error('Images binding required');
 const out=await images.input(new Blob([bytes]).stream()).transform({border:{color:'white',left:g.left,top:g.top,right,bottom}}).output({format:'image/png',anim:false});
 const result=await boundedResponse(await out.response());
 const info=await images.info(new Blob([result]).stream());if(info.width!==g.width||info.height!==g.height)throw new Error('Whole-photo padding transform mismatch');
 await validateProviderOutput({images,bytes:result,expectedOutput:{width:g.width,height:g.height},declaredMime:'image/png'});
 return{bytes:result,geometry:g};
}
export async function photoInputOptions4096(images,bytes,width,height){
 const g=paddingGeometry(width,height,4096);const info=await images.info(new Blob([bytes]).stream());
 if(info.width!==g.width||info.height!==g.height)throw new Error('Whole-photo stored input geometry mismatch');
 // Classify only a 32px thumbnail: no full 4K JS decoded canvas.
 const out=await images.input(new Blob([bytes]).stream()).transform({width:32,height:32,fit:'scale-down'}).output({format:'image/png',anim:false});
 const thumbnailBytes=await boundedResponse(await out.response());const thumbInfo=await images.info(new Blob([thumbnailBytes]).stream());
 if(thumbInfo.width<1||thumbInfo.height<1||Math.max(thumbInfo.width,thumbInfo.height)>32)throw new Error('Whole-photo thumbnail bounds');
 await validateProviderOutput({images,bytes:thumbnailBytes,expectedOutput:thumbInfo,declaredMime:'image/png'});
 const thumbnail=PNG.sync.read(Buffer.from(thumbnailBytes));let monochrome=true;
 for(let i=0;i<thumbnail.data.length;i+=4)if(Math.max(...thumbnail.data.subarray(i,i+3))-Math.min(...thumbnail.data.subarray(i,i+3))>3){monochrome=false;break;}
 return{aspect_ratio:{ratio:g.ratio},fix_colors:!monochrome};
}
export async function unpadPhotoOutput4096(images,bytes,width,height){
 const g=photoNativeGeometry(width,height);
 const out=await images.input(new Blob([bytes]).stream()).transform({trim:{left:g.left,top:g.top,right:g.right,bottom:g.bottom}}).output({format:'image/png',anim:false});
 return boundedResponse(await out.response());
}
