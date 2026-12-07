import * as React from 'react';
import {estimatePhotoCredits,parsePhotoCount,singlePlanOptions,MAX_ESTIMATE_PHOTOS} from '@/lib/credit-estimator';
import {TOOL_CREDIT_COST} from '@/lib/restoration-plans.generated';
export function CreditCalculator(){
 const [oldPhotos,setOldPhotos]=React.useState('6');
 const [faces,setFaces]=React.useState('0');
 const oldCount=parsePhotoCount(oldPhotos),faceCount=parsePhotoCount(faces);
 const valid=oldCount!==null&&faceCount!==null;
 const total=valid?estimatePhotoCredits(oldCount,faceCount):null;
 const options=total===null?[]:singlePlanOptions(total);
 const field=(id:string,label:string,value:string,set:(v:string)=>void,cost:number)=><label className="credit-calculator-field" htmlFor={id}><span>{label}</span><small>{cost} {cost===1?'credit':'credits'} per successful photo</small><input id={id} type="number" inputMode="numeric" min={0} max={MAX_ESTIMATE_PHOTOS} step={1} value={value} aria-invalid={parsePhotoCount(value)===null} aria-describedby="credit-calculator-help" onChange={e=>set(e.target.value)}/></label>;
 return <section id="credit-calculator" className="credit-calculator" aria-labelledby="credit-calculator-title">
  <div className="credit-calculator-heading"><p className="photo-eyebrow">PLAN YOUR PHOTOS</p><h2 id="credit-calculator-title">How many credits will you need?</h2><p>Mix both tools. See the credits needed before choosing a plan.</p></div>
  <div className="credit-calculator-inputs">{field('calculator-old-photos','Old Photo Restoration photos',oldPhotos,setOldPhotos,TOOL_CREDIT_COST.old_photo)}{field('calculator-faces','Face Enhancer photos',faces,setFaces,TOOL_CREDIT_COST.face)}</div>
  <p id="credit-calculator-help" className="credit-calculator-note">Use whole numbers from 0 to {MAX_ESTIMATE_PHOTOS.toLocaleString('en-US')} for each tool.</p>
  <div className="credit-calculator-result" aria-live="polite" aria-atomic="true">
   {total===null?<p role="status">Enter a valid whole number for each tool to see your estimate.</p>:<><output aria-label="Estimated credits" data-testid="estimated-credits"><strong>{total.toLocaleString('en-US')}</strong> {total===1?'credit':'credits'}</output><p className="credit-calculator-breakdown">{oldCount} × {TOOL_CREDIT_COST.old_photo} + {faceCount} × {TOOL_CREDIT_COST.face} credits</p>
   {total===0?<p>Add a photo above to compare plans.</p>:options.length===0?<p>No single plan listed covers this estimate. <a href="/contact/">Contact us</a> before purchasing for a larger project.</p>:<><p>Smallest single-plan options that cover this estimate:</p><ul className="credit-calculator-options">{options.map(p=><li key={p.slug}><div><strong>{p.name}</strong><span>{p.group==='one_time'?'One-time pack':'Monthly subscription'} · {p.credits} credits</span></div><div><strong>{p.priceLabel}</strong><a href={p.group==='one_time'?'#one-time-packs':'#monthly-plans'}>View {p.name}</a></div></li>)}</ul></>}
   </>}
  </div>
  <p className="credit-calculator-note">Estimate only. Existing credits and your free photo are not subtracted. Monthly plans renew automatically; monthly credits expire at the billing-period end. One-time packs do not renew and last 12 calendar months. This calculator does not purchase a plan or charge your account.</p>
 </section>;
}
