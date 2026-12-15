// Read-only candidate preview: local UI and local catalog only. No production fallback.
import http from 'node:http';
import { createApp } from '../../worker/src/index.js';
const localCatalogApp=createApp();
http.createServer(async(req,res)=>{try{
 if(req.method!=='GET' && req.method!=='HEAD'){res.writeHead(405);res.end('Read-only preview');return;}
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/api/public-catalog'){const r=await localCatalogApp.fetch(new Request('https://local.test/api/public-catalog'));res.statusCode=r.status;res.setHeader('content-type','application/json');res.setHeader('cache-control','no-store');res.end(await r.text());return;}
 if(url.pathname==='/api'||url.pathname.startsWith('/api/')){res.writeHead(503,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({error_code:'PREVIEW_BACKEND_UNAVAILABLE'}));return;}
 const r=await fetch('http://127.0.0.1:5189'+url.pathname+url.search,{method:req.method,redirect:'manual'});
 res.statusCode=r.status;for(const k of ['content-type','x-robots-tag'])if(r.headers.has(k))res.setHeader(k,r.headers.get(k));res.setHeader('cache-control','no-store');res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){res.writeHead(502);res.end('Preview unavailable');}
}).listen(5190,'127.0.0.1',()=>console.log('Read-only candidate http://127.0.0.1:5190'));
