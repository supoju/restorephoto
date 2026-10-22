import {mkdir,writeFile,readFile,mkdtemp,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const base=process.env.GROWTH_BASE||'http://127.0.0.1:5196';
const out=process.env.GROWTH_OUT||'/tmp/restorephoto-growth-browser';await mkdir(out,{recursive:true});
const profile=await mkdtemp('/tmp/restorephoto-growth-chrome-');
const chrome=spawn('/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let port;
async function poll(fn,label){for(let i=0;i<100;i++){try{if(await fn())return;}catch{}await sleep(100);}throw Error('Timeout '+label);}
const report=[];
try{
 await poll(async()=>{port=Number((await readFile(profile+'/DevToolsActivePort','utf8')).split('\n')[0]);return port>0;},'Chrome start');
 const tab=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));let seq=0;const pending=new Map(),exceptions=[],consoleErrors=[],requests=[];
 ws.addEventListener('message',async({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(Error(m.error.message)):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')consoleErrors.push(m.params.args.map(a=>a.value||a.description||'').join(' '));else if(m.method==='Network.requestWillBeSent'){const {request}=m.params;requests.push({method:request.method,url:request.url.split('?')[0]});}});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 const value=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
 const shot=async file=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(out+'/'+file,Buffer.from(r.data,'base64'));};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 // No OAuth, checkout, upload, model requests are initiated by this smoke.
 for(const [width,height] of [[1366,900],[390,844],[360,800]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
  await send('Emulation.setTouchEmulationEnabled',{enabled:width<600});
  for(const route of ['/','/examples/','/guides/','/restore-blurry-face-photo/','/restore-old-family-photos/','/guides/how-to-scan-old-photos/','/tools/crop-rotate-photo/']){
   const previousDocument=await value('performance.timeOrigin');
   await send('Page.navigate',{url:base+route});
   await poll(()=>value(`performance.timeOrigin!==${previousDocument} && document.readyState==='complete' && [...document.querySelectorAll('link[rel=stylesheet]')].length>0 && [...document.querySelectorAll('link[rel=stylesheet]')].every(x=>!!x.sheet)`),'new document and styles');
   await value('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
   await poll(()=>value(`location.pathname===${JSON.stringify(route)} && document.readyState==='complete' && !!document.querySelector('h1')`),'page');
   // Cookie banner appears only after React effects; comparison also has an explicit ready marker.
   if(route==='/'){
    await poll(()=>value("!!document.querySelector('[data-ready=true]')"),'hydration');
    await shot(`home-${width}-cookies.png`);
    const btn=await value(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>e.textContent==='Essential only');if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    if(btn){await send('Input.dispatchMouseEvent',{type:'mousePressed',...btn,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...btn,button:'left',clickCount:1});await poll(()=>value("!document.querySelector('[data-testid=cookie-banner]')"),'cookie dismissal');}
   }
   const state=await value(`({h1:document.querySelector('h1').textContent,h1s:document.querySelectorAll('h1').length,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,canonical:document.querySelector('link[rel=canonical]')?.href,sliders:document.querySelectorAll('.photo-divider-handle').length})`);
   assert.equal(state.h1s,1);assert.ok(state.scrollWidth<=width,`overflow ${route} ${width}: ${state.scrollWidth}`);
   assert.equal(state.canonical,'https://restorephoto.org'+route);
   if(route==='/'){
    const cta=await value("(()=>{const r=document.querySelector('.archival-hero-cta').getBoundingClientRect();return {height:r.height,bottom:r.bottom}})()");assert.ok(cta.height>=44&&cta.bottom<height,'home CTA fold');
   }
   if(route==='/tools/crop-rotate-photo/'){
    const tool=await value("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='Choose a photo to crop or rotate');if(!b)return null;const r=b.getBoundingClientRect();return {height:r.height,bottom:r.bottom,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b};})()");
    assert.ok(tool&&tool.height>=44&&tool.bottom<height&&tool.hit,'local editor CTA fold and hit target');
   }
   await shot(`${route==='/'?'home':route.replaceAll('/','_')}-${width}.png`);
   for(let i=0;i<state.sliders;i++){
    console.log('Checking',width,route,'slider',i);
    await poll(()=>value(`document.querySelectorAll('.photo-divider-handle')[${i}]?.dataset.ready==='true'`),'slider hydrated');
    await value(`document.querySelectorAll('.r9-comparison')[${i}].scrollIntoView({block:'center',behavior:'instant'})`);
    await poll(()=>value(`[...document.querySelectorAll('.r9-comparison')[${i}].querySelectorAll('img')].every(x=>x.complete&&x.naturalWidth>0)`),'images');
    const box=await value(`(()=>{const r=document.querySelectorAll('.r9-comparison')[${i}].getBoundingClientRect();const s=document.querySelectorAll('.photo-divider-handle')[${i}];return {x:r.x+r.width*Number(s.getAttribute('aria-valuenow'))/100,y:r.y+r.height/2,left:r.x,width:r.width}})()`);
    const target=box.left+box.width*.75;
    if(width<600){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x,y:box.y}]});await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:target,y:box.y}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:box.x,y:box.y});await send('Input.dispatchMouseEvent',{type:'mousePressed',x:box.x,y:box.y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:target,y:box.y,button:'left',buttons:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:target,y:box.y,button:'left',clickCount:1});}
    await poll(()=>value(`Math.abs(Number(document.querySelectorAll('.photo-divider-handle')[${i}].getAttribute('aria-valuenow'))-75)<=2`),'real drag');
    // Pointer-down focused the handle. Verify real keyboard without DOM event dispatch.
    for(const [key,code,num] of [['Home','Home',0],['End','End',100],['ArrowLeft','ArrowLeft',95]]){
     await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:key==='Home'?36:key==='End'?35:37});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code});
     await poll(()=>value(`Number(document.querySelectorAll('.photo-divider-handle')[${i}].getAttribute('aria-valuenow'))===${num}`),'keyboard');
    }
    await shot(`${route==='/'?'home':route.replaceAll('/','_')}-${width}-slider${i}.png`);
   }
   report.push({route,viewport:[width,height],...state,interaction:state.sliders?'real pointer/touch + Home/End/ArrowLeft verified':'not applicable'});
  }
 }
 assert.equal(exceptions.length,0,JSON.stringify(exceptions));assert.equal(consoleErrors.length,0,JSON.stringify(consoleErrors));
 const mutation=requests.filter(x=>/\/api\/(uploads|jobs|checkout|billing|auth\/google)/.test(x.url)&&x.method!=='GET');assert.deepEqual(mutation,[]);
 await writeFile(out+'/report.json',JSON.stringify({base,report,exceptions,consoleErrors,businessMutations:mutation},null,2));console.log(JSON.stringify({base,pages:report.length,exceptions:exceptions.length,output:out}));ws.close();
}finally{const closed=new Promise(r=>chrome.once('exit',r));chrome.kill('SIGTERM');await closed;await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
