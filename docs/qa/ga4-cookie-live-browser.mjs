// Synthetic anonymous live-browser verification. No login, upload, model or payment.
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
const out=new URL('./ga4-cookie-live/',import.meta.url).pathname;await mkdir(out,{recursive:true});
const profile=await mkdtemp('/tmp/fpr-ga4-release-');const pause=ms=>new Promise(r=>setTimeout(r,ms));
const chrome=spawn('/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${profile}`,'--remote-debugging-port=0','about:blank'],{stdio:'ignore'});
let ws;
try{
 let port;for(let i=0;i<100;i++){try{port=(await readFile(profile+'/DevToolsActivePort','utf8')).split('\n')[0];break;}catch{await pause(100);}}
 const target=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let id=0;const pending=new Map(),responses=[],requests=[],errors=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);return;}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(m.method==='Network.responseReceived'){const r=m.params.response;if(/google-analytics\.com|googletagmanager\.com|clarity\.ms/.test(r.url))responses.push({url:r.url,status:r.status});}if(m.method==='Network.requestWillBeSent'){const r=m.params.request;if(/google-analytics\.com|googletagmanager\.com|clarity\.ms/.test(r.url))requests.push({url:r.url,body:r.postData||''});}});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
 const val=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const wait=async(expression)=>{for(let i=0;i<160;i++){if(await val(expression))return;await pause(150);}throw Error('Timed out: '+expression);};
 const click=async selector=>{const r=await val(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing button');e.scrollIntoView({block:'center',behavior:'instant'});const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...r,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...r,button:'left',clickCount:1});};
 const shot=async file=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(out+'/'+file,Buffer.from(r.data,'base64'));};
 const gaEvents=()=>requests.filter(r=>/google-analytics\.com\/g\/collect/.test(r.url)).flatMap(r=>{const common=new URL(r.url).searchParams;return (r.body?r.body.split('\n'):['']).map(b=>{const fields=new URLSearchParams(common);for(const [k,v]of new URLSearchParams(b))fields.set(k,v);return {event:fields.get('en'),measurementId:fields.get('tid'),page:fields.get('dl'),referrer:fields.get('dr')};});});
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send('Page.navigate',{url:'https://restorephoto.org/'});await wait("!!document.querySelector('.cookie-banner')");await pause(1000);
 if(requests.length)throw Error('Optional request before consent');
 const initial=await val("({banners:document.querySelectorAll('.cookie-banner').length,oldBanners:document.querySelectorAll('.clarity-consent,.ga-consent').length,overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...document.querySelectorAll('.cookie-actions button')].map(e=>({text:e.textContent,height:e.getBoundingClientRect().height}))})");
 if(initial.banners!==1||initial.oldBanners||initial.overflow||initial.buttons.some(b=>b.height<44))throw Error('Cookie geometry failed');await shot('cookie-mobile-390.png');
 await click('.cookie-actions button:nth-child(2)');await pause(700);if(requests.length)throw Error('Optional request after rejection');
 await send('Page.reload');await wait("document.readyState==='complete'&&!!document.querySelector('.cookie-settings-link')");if(await val("!!document.querySelector('.cookie-banner')"))throw Error('Rejected choice not remembered');if(requests.length)throw Error('Rejected reload loaded tracker');
 await click('.cookie-settings-link');await click('.cookie-banner input:first-of-type');await click('.cookie-actions button:nth-child(3)');
 for(let i=0;i<160;i++){if(gaEvents().some(e=>e.event==='page_view')&&responses.some(r=>/google-analytics\.com\/g\/collect/.test(r.url)&&r.status>=200&&r.status<300))break;await pause(150);}
 if(!gaEvents().some(e=>e.event==='page_view')||requests.some(r=>/clarity\.ms/.test(r.url)))throw Error('GA-only selective consent failed '+JSON.stringify({events:gaEvents(),responses}));
 await click('[data-analytics-cta="hero"]');for(let i=0;i<160;i++){if(gaEvents().some(e=>e.event==='cta_click'))break;await pause(150);}
 if(!gaEvents().some(e=>e.event==='cta_click'))throw Error('Real CTA event not observed '+JSON.stringify({events:gaEvents(),responses}));
 if(gaEvents().filter(e=>e.event==='page_view').length!==1)throw Error('Duplicate page_view');
 await click('.cookie-settings-link');await click('.cookie-actions button:first-child');
 for(let i=0;i<160;i++){if(responses.some(r=>/clarity\.ms\/collect/.test(r.url)&&r.status>=200&&r.status<300))break;await pause(150);}
 if(!responses.some(r=>/clarity\.ms\/collect/.test(r.url)&&r.status>=200&&r.status<300))throw Error('Clarity collection not observed');
 await click('.cookie-settings-link');await click('.cookie-actions button:nth-child(2)');await pause(1500);const beforeWithdraw=requests.length;await click('[data-analytics-cta="hero"]');await pause(1500);if(requests.length!==beforeWithdraw)throw Error('Requests continued after withdrawal');
 // Fresh document: GA-only with deliberately sensitive URL/referrer fixture. No real account data.
 await val("localStorage.setItem('restorephoto-ga4-consent-v2','granted')");
 await send('Page.navigate',{url:'https://restorephoto.org/pricing/?code=private_synthetic_sentinel&email=private_synthetic_sentinel',referrer:'https://www.google.com/search?q=private_synthetic_sentinel'});
 await wait("document.readyState==='complete'&&!!document.querySelector('.cookie-settings-link')");
 for(let i=0;i<120;i++){if(gaEvents().some(e=>e.page==='https://restorephoto.org/pricing/'))break;await pause(150);}
 const pricing=gaEvents().find(e=>e.page==='https://restorephoto.org/pricing/');if(!pricing||pricing.referrer!=='https://www.google.com/')throw Error('Coarse attribution not retained '+JSON.stringify(pricing));
 if(requests.some(r=>(r.url+r.body).includes('private_synthetic_sentinel')))throw Error('Sensitive URL leaked');
 const report={initial,defaultNoOptionalRequests:true,rejectAndReloadSilent:true,selectiveGaOnly:true,withdrawalStops:true,gaEvents:gaEvents(),responses:responses.map(r=>({url:new URL(r.url).origin+new URL(r.url).pathname,status:r.status})),privateParametersFiltered:true,errors,syntheticAnonymousSession:true,noPaymentOrModelCall:true};
 if(errors.length)throw Error('Browser JS exceptions: '+JSON.stringify(errors));await writeFile(out+'/verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{ws?.close();chrome.kill('SIGTERM');await pause(500);await rm(profile,{recursive:true,force:true});}
