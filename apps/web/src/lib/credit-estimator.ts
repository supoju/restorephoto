import {RESTORATION_PLANS,TOOL_CREDIT_COST} from './restoration-plans.generated';
export const MAX_ESTIMATE_PHOTOS=10000;
export function parsePhotoCount(value:string):number|null{
 if(!/^\d{1,5}$/.test(value))return null;
 const count=Number(value);return Number.isSafeInteger(count)&&count<=MAX_ESTIMATE_PHOTOS?count:null;
}
export function estimatePhotoCredits(oldPhotos:number,faces:number){
 if([oldPhotos,faces].some(n=>!Number.isSafeInteger(n)||n<0||n>MAX_ESTIMATE_PHOTOS))throw new RangeError('Use a whole photo count within the supported range.');
 return oldPhotos*TOOL_CREDIT_COST.old_photo+faces*TOOL_CREDIT_COST.face;
}
export function singlePlanOptions(credits:number){
 if(!Number.isSafeInteger(credits)||credits<=0)return [];
 return (['one_time','monthly'] as const).flatMap(group=>{
  const plan=[...RESTORATION_PLANS].filter(p=>p.group===group&&p.credits>=credits).sort((a,b)=>a.credits-b.credits||a.amountCents-b.amountCents)[0];
  return plan?[plan]:[];
 });
}
