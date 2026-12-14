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
    row.homePicker=await b.value(`(()=>{
     const hero=document.querySelector('[data-block="hero"]');
     const form=hero?.querySelector('form');
     const button=form?.querySelector('button[data-primary-action="upload"]');
     const input=form?.querySelector('input[type="file"]');
     if(!button||!input||button.disabled||input.disabled)return false;
     const rect=button.getBoundingClientRect();
     const fullyVisible=scrollY===0&&rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight&&rect.height>=52&&rect.width>0&&
      [rect.top+4,rect.top+rect.height/2,rect.bottom-4].every(y=>[rect.left+6,rect.left+rect.width/2,rect.right-6].every(x=>button.contains(document.elementFromPoint(x,y))));
     const unique=document.querySelectorAll('[data-primary-action="upload"]').length===1&&form.querySelectorAll('button').length===1&&hero.querySelectorAll('input[type="file"]').length===1;
     const copy=button.textContent.trim()==='Restore your photo'&&form.textContent.includes('Preview on your device without uploading. Sign in with Google to restore your photo.')&&!/30 days|20 MB|right to upload|own or have permission/i.test(form.textContent);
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
await writeFile(out+'/report.json',JSON.stringify({rows,requests:b.requests,errors:b.errors,exceptions:b.exceptions},null,2));
const failures=rows.filter(r=>!r.visible||!r.hit||r.overflow||!r.cookieFits||!r.cookieAckHit||(r.path==='/'&&r.homePicker!==true));console.log(JSON.stringify({states:rows.length,failures},null,2));if(process.env.ASSERT_FOLD==='1')assert.deepEqual(failures,[]);
}finally{await b.close();}
