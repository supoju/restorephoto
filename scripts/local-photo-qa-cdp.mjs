import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
export async function browser(out){
 const base=process.env.QA_BASE||'http://127.0.0.1:5286';const origin=new URL(base).origin;
 await mkdir(out,{recursive:true});const profile=await mkdtemp('/tmp/restorephoto-independent-chrome-');
 const cp=spawn('/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(fn,label){for(let i=0;i<120;i++){try{if(await fn())return;}catch{}await delay(100);}throw Error('Timeout '+label);}
 let port;await until(async()=>{port=Number((await readFile(profile+'/DevToolsActivePort','utf8')).split('\n')[0]);return port>0;},'chrome');
 const tab=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 let seq=0;const pending=new Map(),requests=[],exceptions=[],errors=[];
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 ws.addEventListener('message',async({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(Error(m.error.message)):p?.resolve(m.result);return;}
 if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);
 if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value||a.description).join(' '));
 if(m.method==='Network.requestWillBeSent')requests.push({url:m.params.request.url,method:m.params.request.method,postData:m.params.request.postData});
 if(m.method==='Fetch.requestPaused'){try{const p=m.params,u=new URL(p.request.url);if((u.origin===origin&&p.request.method==='GET')||u.protocol==='blob:'||u.protocol==='data:')await send('Fetch.continueRequest',{requestId:p.requestId});else if(u.origin===origin)await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:409,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({error_code:'QA_READ_ONLY_BLOCKED_WRITE'})).toString('base64')});else await send('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/javascript'}],body:Buffer.from('/* Independent QA: external network disabled. */').toString('base64')});}catch(e){if(!String(e).includes('Invalid InterceptionId'))errors.push('QA interception: '+e);}}
 });
 for(const method of ['Page.enable','Runtime.enable','Network.enable'])await send(method);
 await send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 const value=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const viewport=async(width,height)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});await send('Emulation.setTouchEmulationEnabled',{enabled:width<600});};
 const navigate=async(path)=>{const old=await value('performance.timeOrigin');await send('Page.navigate',{url:base+path});await until(()=>value(`performance.timeOrigin!==${old} && document.readyState==='complete' && !!document.querySelector('h1')`),'new document '+path);await value('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');};
 const shot=async(name)=>{const r=await send('Page.captureScreenshot',{format:'png'});await writeFile(out+'/'+name,Buffer.from(r.data,'base64'));};
 const click=async selector=>{await value(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center',behavior:'instant'})`);const p=await value(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect();if(!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('click occluded');return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});};
 const files=async(selector,files)=>{const doc=await send('DOM.getDocument');const {nodeId}=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector});if(!nodeId)throw Error('Missing input '+selector);await send('DOM.setFileInputFiles',{nodeId,files});};
 const close=async()=>{ws.close();const ended=new Promise(r=>cp.once('exit',r));cp.kill('SIGTERM');await ended;await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});};
 return {send,value,until,viewport,navigate,shot,click,files,requests,exceptions,errors,close};
}
