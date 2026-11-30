import {FalCodeFormerAdapter,FalAdapterError} from './fal-codeformer.js';
export class FalPhotoRestorationAdapter extends FalCodeFormerAdapter {
 constructor(options={}){super({...options,endpoint:'fal-ai/image-apps-v2'});}
 async submit(input){
  if(!input||Object.keys(input).some(k=>!['image_url','aspect_ratio','fix_colors'].includes(k)))throw new FalAdapterError('invalid_request','unsupported whole-photo input field');
  if(typeof input.image_url!=='string'||!/^https:\/\//.test(input.image_url)||!['1:1','4:3','3:4','16:9','9:16'].includes(input.aspect_ratio?.ratio)||typeof input.fix_colors!=='boolean')throw new FalAdapterError('invalid_request','invalid whole-photo input');
  const body={image_url:input.image_url,enhance_resolution:true,fix_colors:input.fix_colors,remove_scratches:true,aspect_ratio:{ratio:input.aspect_ratio.ratio}};
  const response=await this.transport.request({method:'POST',url:`${this.baseUrl}/fal-ai/image-apps-v2/photo-restoration`,headers:{authorization:`Key ${this.key}`,'content-type':'application/json'},body});
  if(!response||response.ok===false||response.status>=400)throw new FalAdapterError('failed','whole-photo provider submission failed');
  const payload=response.json??response.body;const id=payload?.request_id;
  if(typeof id!=='string'||!id)throw new FalAdapterError('failed','whole-photo provider omitted request id');
  return{request_id:id,state:'queued'};
 }
}
