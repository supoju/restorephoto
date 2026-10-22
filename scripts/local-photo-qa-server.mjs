// Independent local-only frontend QA adapter. API replies are explicitly synthetic fixtures,
// NOT model/backend/production evidence. Non-GET requests are rejected and recorded.
import http from 'node:http';
import {readFile,appendFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {extname,resolve} from 'node:path';
const root=process.env.QA_ROOT||new URL('../apps/web/',import.meta.url).pathname.replace(/\/$/,'');
const render=createRequire(import.meta.url)(root+'/dist/server.cjs').default;
const fixtureLog='/tmp/restorephoto-local-qa-api-requests.jsonl';
const mime={'.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{
const url=new URL(req.url,'http://127.0.0.1:5286');
if(url.pathname.startsWith('/api/')){
 await appendFile(fixtureLog,JSON.stringify({path:url.pathname,method:req.method,at:Date.now()})+'\n');
 res.setHeader('content-type','application/json');res.setHeader('cache-control','no-store');
 if(req.method!=='GET'){res.statusCode=409;res.end(JSON.stringify({error_code:'LOCAL_QA_NO_BUSINESS_WRITES',fixture:true}));return;}
 const auth=url.pathname==='/api/auth/account';
 const safety=url.pathname==='/api/safety-status';
 const quota=url.pathname==='/api/quota';
 if(auth)res.end(JSON.stringify({authenticated:false,fixture:true}));
 else if(safety)res.end(JSON.stringify({guard_version:'r10-protective-v1',provider_submit_paused:false,checkout_paused:false,fixture:true}));
 else if(quota){res.statusCode=401;res.end(JSON.stringify({error_code:'AUTH_REQUIRED',fixture:true}));}
 else if(url.pathname==='/api/jobs'){res.statusCode=401;res.end(JSON.stringify({error_code:'AUTH_REQUIRED',fixture:true}));}
 else {res.statusCode=404;res.end(JSON.stringify({error_code:'UNDECLARED_QA_ENDPOINT',fixture:true}));}return;
}
if(url.pathname.startsWith('/build/')||url.pathname.startsWith('/assets/')||url.pathname.startsWith('/og/')||['/favicon.ico','/sitemap.xml','/robots.txt','/llms.txt'].includes(url.pathname)){
 const file=resolve(root,'public'+decodeURIComponent(url.pathname));if(!file.startsWith(root+'/public/'))throw Error('bad path');
 try{const b=await readFile(file);res.setHeader('content-type',mime[extname(file)]||'application/octet-stream');res.setHeader('cache-control','no-store');res.end(b);}catch{res.statusCode=404;res.end('Not found');}return;
}
const html=render(url.pathname,{referrerChannel:'direct'});res.statusCode=html.includes('<title>404')?404:200;res.setHeader('content-type','text/html; charset=utf-8');res.setHeader('x-robots-tag','noindex,follow');res.setHeader('cache-control','no-store');res.end(html);
}catch(e){res.statusCode=500;res.end('Local QA adapter error');console.error(e);}});
server.listen(5286,'127.0.0.1',()=>console.log('Local synthetic-API QA adapter ready on 127.0.0.1:5286 root='+root));
