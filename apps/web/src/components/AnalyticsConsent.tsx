import * as React from 'react';
import {GA_CONSENT_KEY,installAnalytics,setAnalyticsConsent} from '@/lib/analytics';
import {PLAUSIBLE_FLOW_CONSENT_KEY} from '@/lib/photo-flow-analytics';
export const COOKIE_CHOICE_KEY='restorephoto-cookie-choice-v3';
export const CLARITY_CHOICE_KEY='restorephoto-clarity-consent-v2';
export function AnalyticsConsent(){
 const [open,setOpen]=React.useState(false),[settings,setSettings]=React.useState(false);
 const [ga,setGa]=React.useState(false),[clarity,setClarity]=React.useState(false),[gpc,setGpc]=React.useState(false),[error,setError]=React.useState(false);
 const title=React.useRef<HTMLHeadingElement>(null);
 const read=()=>{try{setGa(localStorage.getItem(GA_CONSENT_KEY)==='granted'&&localStorage.getItem(PLAUSIBLE_FLOW_CONSENT_KEY)==='granted');setClarity(localStorage.getItem(CLARITY_CHOICE_KEY)==='granted');}catch{}};
 React.useEffect(()=>{
   const privacy=(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl===true;setGpc(privacy);
   try{setOpen(localStorage.getItem(COOKIE_CHOICE_KEY)!=='saved'&&!privacy);}catch{setOpen(!privacy);}read();
   const dispose=installAnalytics();
   const storage=()=>{read();};window.addEventListener('storage',storage);
   return()=>{dispose();window.removeEventListener('storage',storage);};
 },[]);
 const save=(google:boolean,microsoft:boolean)=>{
   google=google&&!gpc;microsoft=microsoft&&!gpc;
   try{localStorage.setItem(PLAUSIBLE_FLOW_CONSENT_KEY,'denied');localStorage.setItem(CLARITY_CHOICE_KEY,microsoft?'granted':'denied');localStorage.setItem(GA_CONSENT_KEY,google?'granted':'denied');localStorage.setItem(COOKIE_CHOICE_KEY,'saved');localStorage.setItem(PLAUSIBLE_FLOW_CONSENT_KEY,google?'granted':'denied');}catch{setError(true);return;}
   setGa(google);setClarity(microsoft);setAnalyticsConsent(google);window.dispatchEvent(new Event('fpr:cookie-consent'));setOpen(false);setSettings(false);setError(false);
 };
 return <>
   <button type="button" className="cookie-settings-link" onClick={()=>{read();setOpen(true);setSettings(true);requestAnimationFrame(()=>title.current?.focus());}}>Cookie settings</button>
   {open&&<aside className="cookie-banner" aria-label="Cookie preferences" data-testid="cookie-banner" data-mode={settings?'settings':'notice'}>
     <h2 ref={title} tabIndex={-1}>{settings?'Cookie settings':'Cookies on RestorePhoto'}</h2>
     <p>{settings?'Essential cookies keep the site working. Optional tool-event measurement and analytics cookies stay off unless you enable them here. Cookie-free public page measurement is explained in our policy.':'Essential cookies keep the site working. Optional analytics stay off.'} <a href="/cookies/">Cookie policy</a>.</p>
     {gpc&&<p role="status">Your browser's privacy signal keeps optional analytics off.</p>}
     {settings&&<fieldset><legend>Optional analytics (off by default)</legend><label><input type="checkbox" checked={ga&&!gpc} disabled={gpc} onChange={e=>setGa(e.target.checked)}/> Visits and tool events — Plausible and Google Analytics (when configured)</label><label><input type="checkbox" checked={clarity&&!gpc} disabled={gpc} onChange={e=>setClarity(e.target.checked)}/> Microsoft Clarity — heatmaps and masked recordings</label><p>You can change these choices anytime. After stopping Clarity, re-enabling it takes effect on the next page visit.</p></fieldset>}
     <div className="cookie-actions">{settings?<><button type="button" onClick={()=>save(ga,clarity)}>Save preferences</button><button type="button" onClick={()=>save(false,false)}>Essential only</button></>:<button type="button" onClick={()=>save(false,false)}>Got it</button>}</div>
     {error&&<p role="alert">Your browser could not save all settings. Please check your storage settings; these choices may not persist.</p>}
   </aside>}
 </>;
}
