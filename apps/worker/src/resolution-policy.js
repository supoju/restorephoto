import { photoNativeGeometry } from './old-photo-geometry.js';
export const ORIGINAL_4096_POLICY='original_4096_v1';
export const MAX_PROCESSING_LONG_SIDE=4096;
export function faceUpscaleFactor(job){
 return job.processing_policy===ORIGINAL_4096_POLICY && Math.max(Number(job.input_width),Number(job.input_height))>2048 ? 1 : 2;
}
export function expectedJobOutput(job){
 const width=Number(job.input_width),height=Number(job.input_height);
 if(job.processing_policy!==ORIGINAL_4096_POLICY)return{width:width*2,height:height*2};
 if(job.restoration_type==='old_photo'){const g=photoNativeGeometry(width,height);return{width:g.outputWidth,height:g.outputHeight};}
 const factor=faceUpscaleFactor(job);return {width:width*factor,height:height*factor};
}