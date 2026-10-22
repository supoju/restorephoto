/** Local-only helpers: no network, analytics, persistence, or original-file writes. */
export const LOCAL_MAX_BYTES = 20 * 1024 * 1024;
export const LOCAL_MAX_PIXELS = 12_000_000;
export const LOCAL_MAX_EDGE = 8192;
export type Rect = {x:number; y:number; width:number; height:number};
export type Dimensions = {width:number; height:number};
const integer = (n:number, fallback:number) => Number.isFinite(n) ? Math.round(n) : fallback;
export function cropDimensions(rect:Rect, rotation:number):Dimensions {
 return rotation % 180 ? {width:rect.height,height:rect.width} : {width:rect.width,height:rect.height};
}
export function clampRect(rect:Rect,bounds:Dimensions):Rect {
 const width=Math.max(1,Math.min(integer(rect.width,1),bounds.width));
 const height=Math.max(1,Math.min(integer(rect.height,1),bounds.height));
 return {x:Math.max(0,Math.min(integer(rect.x,0),bounds.width-width)),y:Math.max(0,Math.min(integer(rect.y,0),bounds.height-height)),width,height};
}
export function checkDimensions(d:Dimensions):Dimensions {
 if(!d.width||!d.height||d.width>LOCAL_MAX_EDGE||d.height>LOCAL_MAX_EDGE||d.width*d.height>LOCAL_MAX_PIXELS)
  throw new Error('This photo exceeds the local editing limit: 12 megapixels and 8,192 pixels per side. Choose a smaller working copy; your original is unchanged.');
 return d;
}
const tag=(a:Uint8Array,o:number)=>String.fromCharCode(...a.slice(o,o+4));
const le32=(a:Uint8Array,o:number)=>(a[o]|a[o+1]<<8|a[o+2]<<16|a[o+3]<<24)>>>0;
const be32=(a:Uint8Array,o:number)=>(a[o]<<24|a[o+1]<<16|a[o+2]<<8|a[o+3])>>>0;
const invalid=()=>new Error('This image is unsupported or damaged. Choose a still JPG, PNG, or WebP image, or export another working copy.');
/** Scan bounded bytes BEFORE decoding. Reject animated formats rather than silently editing frame one. */
export async function imageHeaderDimensions(file:File):Promise<Dimensions> {
 if(!['image/jpeg','image/jpg','image/png','image/webp'].includes(file.type))throw invalid();
 if(!file.size||file.size>LOCAL_MAX_BYTES)throw new Error('Choose a non-empty photo up to 20 MB. Your original stays unchanged.');
 const a=new Uint8Array(await file.slice(0,LOCAL_MAX_BYTES).arrayBuffer());let d:Dimensions|null=null;
 if(a.length>=33&&[137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v)&&tag(a,12)==='IHDR'){
  d={width:be32(a,16),height:be32(a,20)};checkDimensions(d);
  for(let p=8;p+12<=a.length;){const n=be32(a,p),t=tag(a,p+4);if(t==='acTL')throw new Error('Animated images are not supported. Choose a still photo.');if(n>a.length-p-12)throw invalid();p+=12+n;if(t==='IEND')break;}
 } else if(a[0]===255&&a[1]===216){
  for(let p=2;p+3<a.length;){if(a[p++]!==255)throw invalid();while(a[p]===255)p++;const m=a[p++];if(m===217||m===218)break;if(m===1||m===216||(m>=208&&m<=215))continue;
   const n=a[p]*256+a[p+1];if(n<2||p+n>a.length)throw invalid();
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)){if(n<8)throw invalid();d={width:a[p+5]*256+a[p+6],height:a[p+3]*256+a[p+4]};break;}p+=n;
  }
 } else if(tag(a,0)==='RIFF'&&tag(a,8)==='WEBP'){
  if(le32(a,4)+8>a.length)throw invalid();
  for(let p=12;p+8<=a.length;){const t=tag(a,p),n=le32(a,p+4),s=p+8;if(n>a.length-s)throw invalid();
   if(t==='ANIM'||t==='ANMF'||(t==='VP8X'&&n>=10&&(a[s]&2)))throw new Error('Animated images are not supported. Choose a still photo.');
   if(t==='VP8X'&&n>=10)d={width:1+a[s+4]+(a[s+5]<<8)+(a[s+6]<<16),height:1+a[s+7]+(a[s+8]<<8)+(a[s+9]<<16)};
   if(!d&&t==='VP8 '&&n>=10&&a[s+3]===157&&a[s+4]===1&&a[s+5]===42)d={width:(a[s+6]|a[s+7]<<8)&16383,height:(a[s+8]|a[s+9]<<8)&16383};
   if(!d&&t==='VP8L'&&n>=5&&a[s]===47){const bits=le32(a,s+1);d={width:1+(bits&16383),height:1+((bits>>>14)&16383)};}p=s+n+(n%2);
  }
 }
 if(!d)throw invalid();return checkDimensions(d);
}
export function canvasBlob(canvas:HTMLCanvasElement,type:'image/png'|'image/jpeg'):Promise<Blob>{
 return new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b&&b.size?resolve(b):reject(new Error('Your browser could not export this copy. Try PNG, a smaller crop, or choose another photo.')),type,type==='image/jpeg'?0.92:undefined);}catch{reject(new Error('Not enough browser memory to export this copy. Reset, close other tabs, or choose a smaller photo.'));}});
}
