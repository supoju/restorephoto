import {MAX_PROCESSING_LONG_SIDE,faceUpscaleFactor} from '../resolution-policy.js';
// Only the boolean false disables ceilings. Missing/malformed fixture policies
// retain enforcement. Preserve SQL placeholders even when bypassing a guard.
export function budgetLimitsEnabled(policy) { return policy?.budgetLimitsEnabled !== false; }
export function budgetLimitSql(policy, predicate) {
 return budgetLimitsEnabled(policy) ? `(${predicate})` : `(1=1 OR (${predicate}))`;
}
// These statements MUST run inside the caller's asserted atomic D1 batch.
// Legacy test policies without a daily ceiling use the (stricter) total ceiling.
export function operatingReserve(repository, policy, cost, now) {
 const day=Math.floor(now/86400)*86400;
 return repository.statement(`UPDATE operating_budget SET total_reserved=total_reserved+?,utc_day=?,day_reserved=CASE WHEN utc_day=? THEN day_reserved+? ELSE ? END WHERE id=1 AND ${budgetLimitSql(policy,'total_reserved+?<=? AND (CASE WHEN utc_day=? THEN day_reserved ELSE 0 END)+?<=?')}`,cost,day,day,cost,cost,cost,policy.maxReservedUsdMicrosTotal,day,cost,policy.maxReservedUsdMicrosPerUtcDay ?? policy.maxReservedUsdMicrosTotal);
}
export function operatingJobReserve(policy,job,{free=false}={}){
 const fallback=free ? policy.freeReserveUsdMicros : policy.reserveUsdMicrosByCost?.[job.cost_credits] ?? policy.reserveUsdMicros;
 if(!policy.faceReserveUsdMicrosPerOutputMiPixel)return fallback;
 const width=Number(job.input_width),height=Number(job.input_height);
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||Math.max(width,height)>MAX_PROCESSING_LONG_SIDE)return null;
 const factor=faceUpscaleFactor(job);
 const estimate=job.restoration_type==='old_photo' ? policy.oldPhotoReserveUsdMicros : Math.max(1,Math.ceil(width*height*factor*factor/1048576))*policy.faceReserveUsdMicrosPerOutputMiPixel;
 return free ? Math.max(fallback,estimate) : Math.max(fallback,estimate);
}
