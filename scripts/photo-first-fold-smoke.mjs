import {browser} from './local-photo-qa-cdp.mjs';
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
const out=process.env.FOLD_OUT||'/tmp/restorephoto-independent-qa/fold';const b=await browser(out);const rows=[];
const paths=['/','/pricing/','/about/','/contact/','/privacy/','/terms/','/refund/','/cookies/','/faq/','/examples/','/guides/','/restore-blurry-face-photo/','/restore-old-family-photos/','/guides/how-to-scan-old-photos/'];
if(process.env.INCLUDE_TOOL!=='0')paths.push('/tools/crop-rotate-photo/');
try{
for(const [width,height]of [[1366,768],[1440,900],[390,844],[360,640]]){
 await b.viewport(width,height);
 for(const state of ['fresh','saved']){
  await b.navigate('/');await b.value(`localStorage.clear();${state==='saved'?"localStorage.setItem('restorephoto-cookie-choice-v3','saved');":''}`);
  for(const path of paths){await b.navigate(path);await b.until(()=>b.value("!!document.querySelector('.cookie-settings-link')"),'hydration');
   const row=await b.value(`(()=>{const selectors=['[data-primary-action]','[data-primary-cta]','.archival-hero-cta','.growth-hero .growth-cta','.local-editor > .growth-cta','.page-primary-action','.site-primary-action'];let e;for(const s of selectors){e=document.querySelector(s);if(e)break;}if(!e)e=[...document.querySelectorAll('main a,main button')].find(x=>/Upload.*photo|Choose.*photo|Try.*free|Contact support|Send request/i.test(x.textContent));const r=e?.getBoundingClientRect();return {path:location.pathname,width:innerWidth,height:innerHeight,h1:document.querySelector('h1')?.textContent,overflow:document.documentElement.scrollWidth>innerWidth,text:e?.textContent,rect:r?{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}:null,visible:!!r&&r.top>=0&&r.bottom<=innerHeight&&r.width>0&&r.height>=40,hit:!!r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),cookie:!!document.querySelector('[data-testid=cookie-banner]'),cookieFits:(()=>{const e=document.querySelector('[data-testid=cookie-banner]');if(!e)return true;const q=e.getBoundingClientRect();return q.left>=0&&q.top>=0&&q.right<=innerWidth&&q.bottom<=innerHeight})(),cookieAckHit:(()=>{const e=[...document.querySelectorAll('[data-testid=cookie-banner] button')].find(e=>e.textContent==='Got it');if(!e)return true;const q=e.getBoundingClientRect();return e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))})()};})()`);
   if(path==='/'){
    await b.until(()=>b.value(`(()=>{
     const frame=document.querySelector('[data-block="before-after"] .r9-comparison');
     const images=frame?.querySelectorAll('img');
     return images?.length===2&&[...images].every(img=>img.complete&&img.naturalWidth>0&&img.naturalHeight>0)&&!!frame.querySelector('[role="slider"][data-ready="true"]');
    })()`),'home comparison images and slider');
    row.homeComparison=await b.value(`(()=>{
     const hero=document.querySelector('[data-block="hero"]');
     const gallery=hero?.nextElementSibling;
     const frame=gallery?.querySelector('.r9-comparison');
     const slider=frame?.querySelector('[role="slider"]');
     if(!gallery?.matches('[data-block="before-after"]')||!frame||!slider)return false;
     const rect=frame.getBoundingClientRect();
     const handle=slider.getBoundingClientRect();
     const sampleY=rect.top+Math.min(64,rect.height/2);
     const visible=scrollY===0&&rect.top>=0&&rect.left>=0&&rect.right<=innerWidth&&rect.width>0&&rect.height>0&&sampleY<innerHeight&&
      [0.25,0.75].every(f=>frame.contains(document.elementFromPoint(rect.left+rect.width*f,sampleY)));
     const usable=handle.width>=44&&handle.height>=44&&slider.tabIndex===0&&getComputedStyle(slider).touchAction==='none';
     const legal=['/privacy/','/terms/'].every(path=>[...document.querySelectorAll('footer a')].some(a=>a.getAttribute('href')===path));
     return visible&&usable&&legal&&document.documentElement.scrollWidth<=innerWidth&&document.querySelectorAll('h1').length===1&&hero.querySelector('h1')?.textContent.trim()==='Restore old photos';
    })()`);
    row.homePickerMetrics=await b.value(`(()=>{
     const hero=document.querySelector('[data-block="hero"]');
     const button=hero?.querySelector('button[data-primary-action="upload"]');
     if(!button)return null;
     const rect=button.getBoundingClientRect();
     const contentWidth=hero.getBoundingClientRect().width;
     const header=document.querySelector('.site-header')?.getBoundingClientRect();
     return {width:rect.width,height:rect.height,fontSize:parseFloat(getComputedStyle(button).fontSize),
      left:rect.left,top:rect.top,bottom:rect.bottom,contentWidth,headerBottom:header?.bottom??0,
      textFits:button.scrollWidth<=button.clientWidth+1&&button.scrollHeight<=button.clientHeight+1};
    })()`);
    const metrics=row.homePickerMetrics;
    row.homePickerLayout=!!metrics&&metrics.height>=72&&metrics.fontSize>=22&&metrics.textFits&&
     metrics.top>=metrics.headerBottom&&metrics.bottom<=height&&
     metrics.width>=(width<=600?metrics.contentWidth*.95:Math.min(480,metrics.contentWidth));
    row.homePicker=await b.value(`(()=>{
     const hero=document.querySelector('[data-block="hero"]');
     const form=hero?.querySelector('form');
     const button=form?.querySelector('button[data-primary-action="upload"]');
     const input=form?.querySelector('input[type="file"]');
     if(!button||!input||button.disabled||input.disabled)return false;
     const rect=button.getBoundingClientRect();
     const fullyVisible=scrollY===0&&rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight&&rect.height>=72&&rect.width>0&&
      [rect.top+4,rect.top+rect.height/2,rect.bottom-4].every(y=>[rect.left+6,rect.left+rect.width/2,rect.right-6].every(x=>button.contains(document.elementFromPoint(x,y))));
     const unique=document.querySelectorAll('main [data-primary-action]').length===1&&hero.querySelectorAll('button').length===1&&hero.querySelectorAll('input[type="file"]').length===1;
     const centered=Math.abs(rect.left+rect.width/2-document.documentElement.clientWidth/2)<=2;
     const copy=centered&&button.textContent.trim()==='Choose a photo'&&form.textContent.includes('Preview on your device without uploading. Sign in with Google to restore your photo.')&&!/30 days|20 MB|right to upload|own or have permission|credits|keep your original|real connections|repair visible damage|keep the memories|compare faces/i.test(hero.textContent)&&!hero.querySelector('input[type="checkbox"],.photo-eyebrow,.archival-hero-subhead');
     if(!fullyVisible||!unique||!copy||button.type!=='button'||input.multiple||!input.hidden)return false;
     let opens=0,submits=0;
     const onPick=event=>{event.preventDefault();opens++;};
     const onSubmit=event=>{event.preventDefault();submits++;};
     input.addEventListener('click',onPick);
     form.addEventListener('submit',onSubmit);
     try{button.click();}finally{input.removeEventListener('click',onPick);form.removeEventListener('submit',onSubmit);}
     return opens===1&&submits===0&&input.files.length===0&&scrollY===0;
    })()`);
   }
   rows.push({...row,state});if(state==='fresh')await b.shot(path.replaceAll('/','_')+'-'+width+'.png');
  }
 }
}
// Exercise the hydrated homepage, not a static replica. Only the loopback
// adapter may run these synthetic status checks; never send a business write.
const recoveryRows=[];
if(await b.value(`['localhost','127.0.0.1'].includes(location.hostname)`)){
 const key='restorephoto:pending-status:v1';
 const jobId='job_0123456789abcdef0123456789abcdef';
 for(const [width,height] of [[360,640],[390,844],[1366,768]]){
  await b.viewport(width,height);
  for(const [view,state,code] of [['unknown','processing','GENERATION_OUTCOME_UNKNOWN'],['timeout','timed_out','PROVIDER_TIMEOUT'],['failure','failed','GENERATION_FAILED'],['moderation_failure','moderation_rejected','MODERATION_REJECTED'],['paywall','failed','INSUFFICIENT_CREDITS']]){
   await b.value(`sessionStorage.setItem('${key}','${jobId}');localStorage.removeItem('restorephoto-cookie-choice-v3')`);
   await b.navigate('/');
   await b.until(()=>b.value(`!!document.querySelector('[data-view="unknown"] [data-primary-action="recovery"]')`),'pending result recovery');
   await b.value(`(()=>{
    const original=window.fetch.bind(window); window.__recoveryReads=[];
    window.fetch=async(url,init)=>{
     const path=String(url);const method=init?.method||'GET';
     if(path==='/api/jobs/${jobId}'){
      window.__recoveryReads.push(method);
      return new Response(JSON.stringify({job_id:'${jobId}',state:'${state}',phase:'${view==='unknown'?'reconciling':'terminal'}',error_code:'${code}',poll_after_ms:250,retryable:false,cancelable:false,result_available:false}),{headers:{'content-type':'application/json'}});
     }
     if(path.startsWith('/api/uploads')||path.startsWith('/api/jobs/')){window.__recoveryReads.push('unexpected');throw Error('unexpected fixture request');}
     return original(url,init);
    };
    const button=document.querySelector('[data-primary-action="recovery"]');button.click();button.click();
   })()`);
   await b.until(()=>b.value(`window.__recoveryReads?.length>0 && !!document.querySelector('[data-view="${view}"] [data-primary-action="recovery"]:not(:disabled)')`),'recovery '+view);
   const result=await b.value(`(()=>{
    const button=document.querySelector('[data-primary-action="recovery"]');const r=button.getBoundingClientRect();
    const support=button.parentElement.querySelector('a[href="/contact/"]');button.focus({preventScroll:true});
    const hit=[r.top+6,r.top+r.height/2,r.bottom-6].every(y=>[r.left+12,r.left+r.width/2,r.right-12].every(x=>button.contains(document.elementFromPoint(x,y))));
    const visible=r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.height>=72&&parseFloat(getComputedStyle(button).fontSize)>=22;
    const accessible=button.tabIndex===0&&document.activeElement===button&&['BUTTON','A'].includes(button.tagName);
    const secondary=support?.classList.contains('upload-tool-link')&&!support.classList.contains('upload-tool-cta');
    const readOnly=window.__recoveryReads.join(',')==='GET';
    const action=button.tagName==='A'?button.getAttribute('href')==='/auth/complete/':button.type==='button';
    return {visible,hit,accessible,secondary,readOnly,action};
   })()`);
   if(view==='failure'||view==='moderation_failure'){
    await b.value(`document.querySelector('[data-primary-action="recovery"]').click()`);
    await b.until(()=>b.value(`!!document.querySelector('[data-primary-action="upload"]:not(:disabled)')`),'return to picker');
   }
   recoveryRows.push({width,height,view,...result});
   await b.value(`sessionStorage.removeItem('${key}')`);
  }
 }
}
await writeFile(out+'/report.json',JSON.stringify({rows,recoveryRows,requests:b.requests,errors:b.errors,exceptions:b.exceptions},null,2));
if(process.env.ASSERT_FOLD==='1')assert.deepEqual(recoveryRows.filter(r=>!r.visible||!r.hit||!r.accessible||!r.secondary||!r.readOnly||!r.action),[]);
const failures=rows.filter(r=>!r.visible||!r.hit||r.overflow||!r.cookieFits||!r.cookieAckHit||(r.path==='/'&&(r.homePicker!==true||r.homePickerLayout!==true||r.homeComparison!==true)));console.log(JSON.stringify({states:rows.length,failures},null,2));if(process.env.ASSERT_FOLD==='1')assert.deepEqual(failures,[]);
}finally{await b.close();}
