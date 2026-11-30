import {PNG} from 'pngjs';
const RATIOS=[[1,1],[4,3],[3,4],[16,9],[9,16]];
export function paddingGeometry(width,height){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||Math.max(width,height)>1024)throw new Error('Invalid whole-photo processing dimensions');
 const candidates=RATIOS.map(([a,b])=>{const k=Math.ceil(Math.max(width/a,height/b));return{width:a*k,height:b*k,ratio:`${a}:${b}`};}).sort((a,b)=>a.width*a.height-b.width*b.height);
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
