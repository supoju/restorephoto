// Read-only candidate preview: local UI, anonymous GETs to the actual API; never forward cookies or mutations.
import http from 'node:http';
import { createApp } from '../../worker/src/index.js';
const localCatalogApp=createApp();
http.createServer(async(req,res)=>{try{
 if(req.method!=='GET' && req.method!=='HEAD'){res.writeHead(405);res.end('Read-only preview');return;}
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/api/public-catalog'){const r=await localCatalogApp.fetch(new Request('https://local.test/api/public-catalog'));res.setHeader('content-type','application/json');res.setHeader('cache-control','no-store');res.end(await r.text());return;}
 const base=url.pathname.startsWith('/api/')?'https://restorephoto.org':'http://127.0.0.1:5189';
 const r=await fetch(base+url.pathname+url.search,{method:req.method,redirect:'manual'});
 res.statusCode=r.status;for(const k of ['content-type','location','x-robots-tag'])if(r.headers.has(k))res.setHeader(k,r.headers.get(k));res.setHeader('cache-control','no-store');res.end(Buffer.from(await r.arrayBuffer()));
 }catch(e){res.writeHead(502);res.end('Preview unavailable');}
}).listen(5190,'127.0.0.1',()=>console.log('Read-only candidate http://127.0.0.1:5190'));
