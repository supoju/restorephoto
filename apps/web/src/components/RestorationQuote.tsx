import * as React from 'react';
import { R12Quote, formatUtc } from '@/lib/r12-contract';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function RestorationQuote({ quote, onConfirm, confirming, resizeConsent, onResizeConsentChange }: { quote:R12Quote;onConfirm:()=>void;confirming:boolean;resizeConsent?:boolean;onResizeConsentChange?:(value:boolean)=>void }){
 const panel=React.useRef<HTMLElement>(null);
 React.useEffect(()=>{
  const node=panel.current;if(!node)return;
  const header=document.querySelector('header')?.getBoundingClientRect().height||0;
  node.style.scrollMarginTop=`${header+16}px`;
  node.focus({preventScroll:true});
  node.scrollIntoView?.({block:'start',behavior:'instant' as ScrollBehavior});
 },[quote.quote_id]);
 const needsConsent=quote.resized&&!quote.resize_consent;const canConfirm=!confirming&&(!needsConsent||resizeConsent===true);
 return <section ref={panel} tabIndex={-1} className="restoration-quote" aria-labelledby="quote-heading" data-testid="r12-quote">
  <h2 id="quote-heading">Review your restoration</h2>
  {quote.mode==='free'?<p><strong>Use your free photo. No credits will be charged.</strong></p>:<p><strong>Use {quote.cost_credits} {quote.cost_credits === 1 ? 'credit' : 'credits'}.</strong></p>}

  <p>{quote.restoration_type === 'old_photo' ? 'Whole-photo restoration' : 'Face enhancement'}</p>
  <p>{PRODUCT_FACTS.freeCycle} Daily availability applies.</p>
  <p>Your allowance is used only after a successful result. Failed restorations are not charged.</p>
  <details><summary>Photo details</summary>{quote.original&&<p>Original: {quote.original.width} × {quote.original.height} px.</p>}<p>Processing size: {quote.processing.width} × {quote.processing.height} px.</p><p>Expected output: {quote.expected_output.width} × {quote.expected_output.height} px.</p><p>Quote expires at {formatUtc(quote.expires_at)}.</p></details>
  {needsConsent&&<><p role="status">Please approve resizing before continuing.</p><div className="upload-tool-consent"><input id="quote-resize-consent" type="checkbox" checked={Boolean(resizeConsent)} onChange={e=>onResizeConsentChange?.(e.target.checked)}/><label htmlFor="quote-resize-consent">I agree to proportional resizing to the processing dimensions shown above.</label></div></>}
  <p>Download your photo before {formatUtc(quote.retention_deadline_at)}.</p>
  <button type="button" className="upload-tool-cta" disabled={!canConfirm} onClick={onConfirm}>{confirming?'Confirming…':'Confirm restoration'}</button>
 </section>;
}
