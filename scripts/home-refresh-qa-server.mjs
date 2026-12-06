// LOCAL SYNTHETIC API ONLY. No upstream inference, Stripe requests, or production writes.
import http from 'node:http';
import {readFile,appendFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {extname,resolve} from 'node:path';
import {publicCatalog} from '../apps/worker/src/catalog.js';
const root=resolve(new URL('../apps/web/',import.meta.url).pathname);
const render=createRequire(import.meta.url)(root+'/dist/server.cjs').default;
const port=5296;let scenario='anonymous',job=null;
const log='/root/.hermes/cache/scratch/restorephoto-refresh-browser-requests.jsonl';
const mime={'.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,`http://127.0.0.1:${port}`);res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');
 const json=(body,status=200)=>{res.statusCode=status;res.setHeader('content-type','application/json');res.end(JSON.stringify(body));};
 if(url.pathname.startsWith('/__qa/')){const s=url.pathname.split('/').pop();if(!['free','paid','exhausted','anonymous'].includes(s))return json({},404);scenario=s;job=null;return json({fixture:true,scenario});}
 if(url.pathname.startsWith('/api/')){
  await appendFile(log,JSON.stringify({path:url.pathname,method:req.method,scenario,at:Date.now()})+'\n');
  if(url.pathname==='/api/auth/account')return json({authenticated:scenario!=='anonymous',name:'Local QA',email:'qa@example.invalid',fixture:true});
  if(url.pathname==='/api/safety-status')return json({guard_version:'r10-protective-v1',provider_submit_paused:false,checkout_paused:false,fixture:true});
  if(url.pathname==='/api/public-catalog')return json({...publicCatalog({checkoutAvailable:true,providerAvailable:true}),fixture:true});
  if(url.pathname==='/api/quota'){
   if(scenario==='anonymous')return json({error_code:'AUTH_REQUIRED'},401);
   return json({credits:scenario==='paid'?12:0,balances_by_version:[{catalog_version:'r12_20260911',spendable:scenario==='paid'?12:0}],free:{available:scenario==='free',state:scenario==='free'?'eligible':'cooldown',daily_state:'available',next_eligible_at:scenario==='exhausted'?Math.floor(Date.now()/1000)+86400:null},fixture:true});
  }
  if(url.pathname==='/api/jobs')return scenario==='anonymous'?json({error_code:'AUTH_REQUIRED'},401):json({jobs:job?[job]:[],fixture:true});
  if(url.pathname==='/api/uploads/prepare'&&req.method==='POST'){
   if(scenario==='anonymous')return json({error_code:'AUTH_REQUIRED'},401);
   if(scenario==='exhausted')return json({error_code:'INSUFFICIENT_CREDITS'},402);
   let chunks=[];for await(const chunk of req)chunks.push(chunk);const body=Buffer.concat(chunks).toString('latin1');
   const field=name=>body.match(new RegExp('name="'+name+'"\\r\\n\\r\\n([^\\r]+)'))?.[1];
   const mode=field('mode'),kind=field('restoration_type');
   if(!['face','old_photo'].includes(kind)||mode!==(scenario==='free'?'free':'paid'))return json({error_code:'QUOTE_MISMATCH',fixture:true},409);
   if(field('target_long_side')!=='4096'||field('consent')!=='true'||field('resize_consent')!=='true')return json({error_code:'LOCAL_QA_POLICY_MISMATCH',fixture:true},409);
   const width=1024,height=768;
   return json({quote_id:'quote_local_fixture',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode,restoration_type:kind,cost_credits:mode==='free'?0:kind==='old_photo'?4:1,processing:{width,height},expected_output:kind==='old_photo'?{width:4096,height:3072}:{width:2048,height:1536},resized:false,resize_consent:false,expires_at:Math.floor(Date.now()/1000)+900,retention_deadline_at:Math.floor(Date.now()/1000)+86400,fixture:true},201);
  }
  if(url.pathname==='/api/uploads'&&req.method==='POST'){
   job={job_id:'job_local_fixture',state:'succeeded',phase:'complete',mode:scenario==='free'?'free':'paid',cancelable:false,retryable:false,result_available:true,poll_after_ms:1000,error_code:null};return json({...job,fixture:true},202);
  }
  if(url.pathname==='/api/jobs/job_local_fixture'&&req.method==='GET')return json({...job,fixture:true});
  if(url.pathname.endsWith('/download')&&req.method==='POST')return json({url:`http://127.0.0.1:${port}/assets/old-photo-western/garden-family/after-960.webp`,expires_at:new Date(Date.now()+600000).toISOString(),debit_outcome:'zero',fixture:true});
  return json({error_code:'LOCAL_QA_NO_EXTERNAL_ACTION',fixture:true},503);
 }
 if(url.pathname.startsWith('/build/')||url.pathname.startsWith('/assets/')||['/favicon.ico','/sitemap.xml','/robots.txt','/llms.txt'].includes(url.pathname)){
  const file=resolve(root,'public'+decodeURIComponent(url.pathname));if(!file.startsWith(root+'/public/'))throw Error('path');try{const data=await readFile(file);res.setHeader('content-type',mime[extname(file)]||'application/octet-stream');res.end(data);}catch{res.statusCode=404;res.end('Not found');}return;
 }
 res.setHeader('content-type','text/html; charset=utf-8');res.end(render(url.pathname,{referrerChannel:'direct'}));
 }catch{res.statusCode=500;res.end('Local QA adapter error');}});
server.listen(port,'127.0.0.1',()=>console.log(`LOCAL SYNTHETIC QA http://127.0.0.1:${port}; no external model or payment actions`));
