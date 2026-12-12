// No real upload or model requests. Opt-in --live sends clearly marked test events only.
// npm install --prefix /tmp/restorephoto-browser playwright-core (test runner only)
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'/tmp/restorephoto-browser/node_modules/playwright-core/index.mjs');
const live=process.argv.includes('--live');
const output=new URL('../../../docs/photo-flow-evidence/',import.meta.url);await mkdir(output,{recursive:true});
const sdk=await(await fetch('https://plausible.shipsolo.io/js/pa-lCvv98N5Qz2jlddHZwQQq.js')).text();
const result=await build({stdin:{contents:`import React from 'react';import{createRoot}from'react-dom/client';import{UploadTool}from'./src/components/UploadTool';import{AnalyticsConsent}from'./src/components/AnalyticsConsent';import{ANALYTICS_HEAD}from'./src/lib/analytics-head';import{trackEvent}from'./src/lib/analytics';window.harness={ANALYTICS_HEAD,trackEvent};window.mountConsent=()=>createRoot(document.getElementById('consent')).render(<AnalyticsConsent/>);window.mountFixture=()=>{const q={quote_id:'private-quote',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',processing:{width:512,height:256},expected_output:{width:1024,height:512},cost_credits:0,standard_equivalent:0,resized:false,resize_consent:false};const j={job_id:'private-job',state:'succeeded',phase:'complete',mode:'free',poll_after_ms:250,result_available:true};const json=(b,s=200)=>Promise.resolve(new Response(JSON.stringify(b),{status:s}));let api=async(i)=>{if(i==='/api/jobs')return json({jobs:sessionStorage.getItem('fixture-completed')?[j]:[]});if(i==='/api/quota')return json({credits:0,free:{state:'available'},balances_by_version:[]});if(i==='/api/uploads/prepare')return json(q,201);if(i==='/api/uploads'){sessionStorage.setItem('fixture-completed','true');return json({...j,state:'queued',phase:'waiting'},202);}if(i.endsWith('/download'))return json({url:'/private-result.png'});if(i==='/api/jobs/'+j.job_id)return json(j);throw Error('unexpected fixture API');};createRoot(document.getElementById('app')).render(<UploadTool apiFetcher={api}/>);};`,resolveDir:process.cwd(),sourcefile:'photo-flow-harness.tsx',loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',define:{'process.env.NODE_ENV':'"production"','process.env.GA4_MEASUREMENT_ID':'""','process.env.GA4_ENHANCED_MEASUREMENT_DISABLED':'"false"'},plugins:[{name:'fixture-guard',setup(b){b.onResolve({filter:/service-guard$/},()=>({path:'fixture',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export const COMMERCIAL_RELEASE_APPROVED=true;export function useServiceGuard(){return {guard:{provider_submit_paused:false}};}'}));}}]});
const received=[];const server=createServer(async(req,res)=>{let body='';for await(const c of req)body+=c;received.push(JSON.parse(body));res.writeHead(202,{'access-control-allow-origin':'*'});res.end('{}');});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({...(live?{userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'}:{})});const page=await context.newPage();const sent=[],acks=[];
 page.on('request',r=>{if(r.url().endsWith('/api/event')&&r.method()==='POST')sent.push(JSON.parse(r.postData()));});
 page.on('response',r=>{if(r.url().endsWith('/api/event'))acks.push(r.status());});
 await page.route('https://restorephoto.org/**',async route=>{const path=new URL(route.request().url()).pathname;if(path==='/harness.js')return route.fulfill({contentType:'application/javascript',body:result.outputFiles[0].text});if(path==='/private-result.png')return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6x8AAAAASUVORK5CYII=','base64')});if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div><div id="consent"></div><script src="/harness.js"></script>'});throw Error('Unmocked product URL '+path);});
 await page.route('https://plausible.shipsolo.io/js/**',r=>r.fulfill({contentType:'application/javascript',body:sdk}));
 if(!live)await page.route('https://plausible.shipsolo.io/api/event',async route=>{const response=await route.fetch({url:`http://127.0.0.1:${server.address().port}/collect`});await route.fulfill({response});});
 // Without explicit marking, even a production hostname running under automation is silent.
 await page.goto('https://restorephoto.org/');await page.waitForFunction(()=>window.harness);
 await page.evaluate(()=>{const head=window.harness.ANALYTICS_HEAD;const script=document.createElement('script');script.src='https://plausible.shipsolo.io/js/pa-lCvv98N5Qz2jlddHZwQQq.js';document.head.appendChild(script);const inline=head.match(/<script>\s*([\s\S]*?)<\/script>/)[1];(0,eval)(inline);});
 await page.waitForFunction(()=>window.plausible?.l);await page.waitForTimeout(350);assert.equal(sent.length,0,'unmarked automation must not send');
 // Fresh context prevents double SDK initialization and tags all events incl pageview.
 await page.goto('https://restorephoto.org/',{referer:'https://www.google.com/search?q=private-fixture-query'});await page.waitForFunction(()=>window.harness);
 await page.evaluate(()=>{window.__fprAnalyticsTest=true;window.__plausible=true;localStorage.setItem('restorephoto-ga4-consent-v2','granted');localStorage.setItem('restorephoto-cookie-choice-v2','saved');const h=window.harness.ANALYTICS_HEAD;(0,eval)(h.match(/<script>\s*([\s\S]*?)<\/script>/)[1]);const s=document.createElement('script');s.src='https://plausible.shipsolo.io/js/pa-lCvv98N5Qz2jlddHZwQQq.js';document.head.appendChild(s);});
 await page.waitForFunction(()=>window.plausible?.l);
 assert.equal(await page.evaluate(()=>{const attempted=window.harness.trackEvent('tool_complete',{},'complete:legacy');window.plausible('tool_complete',{props:{test_mode:'true'}});return attempted;}),false);
 await page.waitForTimeout(350);assert.equal(sent.filter(e=>!['pageview','engagement'].includes(e.n)).length,0,'legacy GA permission cannot authorize either layer');
 await page.evaluate(()=>window.mountConsent());await page.getByRole('button',{name:'Cookie settings',exact:true}).click();
 const choice=page.getByRole('checkbox',{name:/Visits and tool events.*Plausible/});assert.equal(await choice.isChecked(),false);await choice.check();await page.getByRole('button',{name:'Save preferences',exact:true}).click();
 await page.evaluate(()=>window.mountFixture());
 await page.getByTestId('upload-input').setInputFiles({name:'private-fixture.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6x8AAAAASUVORK5CYII=','base64')});
 await page.getByTestId('upload-consent').check();await page.getByTestId('upload-cta').click();await page.getByRole('button',{name:'Confirm restoration'}).click();await page.getByRole('img',{name:'Restored photo',exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('img[alt="Restored photo"]')?.naturalWidth>0);
 await page.evaluate(()=>{window.open=()=>null;});
 await page.getByRole('button',{name:'Download result',exact:true}).click();await page.getByRole('button',{name:'Download result',exact:true}).click();
 for(let i=0;i<100&&acks.length<sent.length;i++)await page.waitForTimeout(100);
 assert.ok(acks.length>=sent.length,'all pre-reload requests must finish before navigating: '+JSON.stringify({sent:sent.length,acks}));
 // A real document reload keeps only sessionStorage and the mock server's persisted job.
 await page.reload();await page.waitForFunction(()=>window.harness);
 await page.evaluate(()=>{window.__fprAnalyticsTest=true;window.__plausible=true;window.open=()=>null;const h=window.harness.ANALYTICS_HEAD;(0,eval)(h.match(/<script>\s*([\s\S]*?)<\/script>/)[1]);const s=document.createElement('script');s.src='https://plausible.shipsolo.io/js/pa-lCvv98N5Qz2jlddHZwQQq.js';document.head.appendChild(s);});
 await page.waitForFunction(()=>window.plausible?.l);await page.evaluate(()=>window.mountFixture());
 await page.getByRole('button',{name:'Check restoration status',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('img[alt="Restored photo"]')?.naturalWidth>0);
 await page.getByRole('button',{name:'Download result',exact:true}).click();
 // Check actual transform on failure properties, not just application invocation.
 await page.evaluate(()=>window.harness.trackEvent('tool_error',{stage:'processing',reason:'provider_error',filename:'private-fixture.png',job_id:'private-job',error_message:'private raw error'},'failed:private-failure'));
 // Exercise the shared SDK allowlist independently of the application filter.
 await page.evaluate(()=>{
  const privateProps={filename:'private-fixture.png',image_url:'/private-result.png',task_id:'private-job',account_id:'private-account',error_message:'private raw error'};
  window.plausible('home_result_displayed',{props:{...privateProps,reason:'network_error'}});
  window.plausible('home_result_not_displayed',{props:{...privateProps,reason:'image_load_failed'}});
  window.plausible('home_result_not_displayed',{props:{reason:'private raw error'}});
 });
 await page.waitForFunction(()=>window.plausible.l);await page.waitForTimeout(2000);
 const beforeBlocked=sent.filter(e=>!['pageview','engagement'].includes(e.n)).length;
 assert.equal(await page.evaluate(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});const attempt=window.harness.trackEvent('tool_complete',{},'complete:gpc');window.plausible('tool_complete',{props:{test_mode:'true'}});return attempt;}),false);
 await page.waitForTimeout(350);assert.equal(sent.filter(e=>!['pageview','engagement'].includes(e.n)).length,beforeBlocked,'GPC blocks application and direct SDK events');
 await page.evaluate(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});window.mountConsent();});await page.getByRole('button',{name:'Cookie settings',exact:true}).click();await page.getByRole('button',{name:'Essential only',exact:true}).click();
 assert.equal(await page.evaluate(()=>{const attempt=window.harness.trackEvent('tool_complete',{},'complete:withdrawn');window.plausible('tool_complete',{props:{test_mode:'true'}});return attempt;}),false);
 await page.waitForTimeout(350);assert.equal(sent.filter(e=>!['pageview','engagement'].includes(e.n)).length,beforeBlocked,'withdrawal blocks application and queued/direct SDK events');
 const business=sent.filter(e=>!['pageview','engagement'].includes(e.n));const counts=Object.fromEntries([...new Set(business.map(e=>e.n))].map(n=>[n,business.filter(e=>e.n===n).length]));
 for(const name of ['tool_start','photo_upload_success','tool_submit','tool_complete','result_download','tool_error'])assert.equal(counts[name],1,name);
 for(const e of sent){assert.equal(e.p.test_mode,'true');assert.equal(e.r,'https://www.google.com','coarse search attribution is retained without query/path');}
 assert.ok(sent.some(e=>e.n==='pageview'&&new URL(e.u).pathname==='/'),'existing pageview identifies a homepage visit');
 assert.equal(new URL(business.find(e=>e.n==='tool_submit').u).pathname,'/','existing submission is attributed to the homepage');
 assert.deepEqual(business.find(e=>e.n==='tool_error').p,{test_mode:'true',stage:'processing',reason:'provider_error'});
 assert.equal(counts.home_result_displayed,1);
 assert.deepEqual(business.find(e=>e.n==='home_result_displayed').p,{test_mode:'true'});
 const undisplayed=business.filter(e=>e.n==='home_result_not_displayed');
 assert.equal(undisplayed.length,2);
 assert.ok(undisplayed.some(e=>e.p.reason==='image_load_failed'));
 for(const e of undisplayed)assert.deepEqual(e.p,e.p.reason==='image_load_failed'?{test_mode:'true',reason:'image_load_failed'}:{test_mode:'true'});
 assert.equal(undisplayed.filter(e=>!Object.hasOwn(e.p,'reason')).length,1);
 assert.ok(!JSON.stringify(sent).match(/private|filename|job_id|quote_id|token|error_message/));assert.ok(acks.length>=sent.length&&acks.every(s=>s===202),'ingest responses: '+JSON.stringify({sent:sent.length,acks}));
 if(!live)assert.deepEqual(received,sent);
 const evidence={mode:live?'explicit-test-marked-live-ingest':'local-http-collector',sdkSha256:createHash('sha256').update(sdk).digest('hex'),counts,events:sent,responseStatuses:acks,collectorReceived:live?undefined:received,unmarkedAutomationRequests:0,legacyConsentBusinessEvents:0,gpcBusinessEvents:0,withdrawnBusinessEvents:0,explicitConsentViaSettings:true,realDocumentReloadRecovery:true,paidInferenceCalls:0};
 await writeFile(new URL(live?'live-wire.json':'fixture-wire.json',output),JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence,null,2));await context.close();
}finally{await browser.close();await new Promise(r=>server.close(r));}
