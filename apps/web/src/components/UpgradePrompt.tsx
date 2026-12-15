import * as React from 'react';
export function UpgradePrompt({onClose,nextFreeAt}:{onClose:()=>void;nextFreeAt?:number|null}){
 const ref=React.useRef<HTMLDialogElement>(null);
 const title=React.useId();
 React.useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;
  const dialog=ref.current;
  if(typeof dialog?.showModal==='function')dialog.showModal();
  else dialog?.setAttribute('open','');
  return ()=>{dialog?.close?.();previous?.focus?.();};
 },[]);
 return <dialog ref={ref} className="upgrade-dialog" data-shipsite-paywall="" data-shipsite-moment="limit" data-shipsite-offer="restoration-plans" data-shipsite-reason="limit" aria-labelledby={title} onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>{
  if(e.key!=='Tab')return;
  const controls=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not([disabled])'));
  const first=controls[0],last=controls[controls.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }}>
  <p className="photo-eyebrow">KEEP YOUR ALBUM MOVING</p>
  <h2 id={title}>Ready to restore another memory?</h2>
  <p>Your free photo is not available right now, and your balance does not cover this restoration. Your selected photo stays here while you decide.</p>
  {nextFreeAt&&<p>Your next free photo is available {new Date(nextFreeAt*1000).toLocaleDateString('en-US')}.</p>}
  <a className="upload-tool-cta" href="/pricing/#monthly-plans" data-shipsite-cta="" data-shipsite-moment="limit" data-shipsite-offer="restoration-plans">Explore monthly plans</a>
  <a className="upload-tool-link" href="/pricing/#one-time-packs" data-shipsite-cta="" data-shipsite-moment="limit" data-shipsite-offer="restoration-plans">Just a few photos? See one-time packs</a>
  <button type="button" className="upload-tool-link" onClick={onClose} autoFocus>Keep my photo and close</button>
  <p className="tool-workspace-footnote">No purchase or restoration has been started.</p>
 </dialog>;
}
