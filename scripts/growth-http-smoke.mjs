import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from '../apps/web/node_modules/jsdom/lib/api.js';
const root=new URL('../',import.meta.url).pathname;
const live=process.env.GROWTH_BASE;
const routes=['/','/examples/','/guides/','/restore-blurry-face-photo/','/restore-old-family-photos/','/guides/how-to-scan-old-photos/'];
const all=['/','/pricing/','/about/','/contact/','/privacy/','/terms/','/refund/','/cookies/','/faq/',...routes.slice(1),'/auth/complete/'];
const records=[];
for(const path of routes){
 let html,status=200,headers={};
 if(live){const res=await fetch(live+path);status=res.status;headers=Object.fromEntries(res.headers);html=await res.text();assert.equal(headers['x-robots-tag'],'index,follow');}
 else html=await readFile(root+'apps/web/dist-static'+path+'index.html','utf8');
 assert.equal(status,200);const dom=new JSDOM(html);const d=dom.window.document;
 assert.equal(d.querySelectorAll('h1').length,1);assert.equal(d.querySelector('link[rel=canonical]').href,'https://restorephoto.org'+path);
 assert.equal(d.querySelector('meta[name=robots]').content,live?'index,follow':'noindex,follow');
 const structured=[...d.querySelectorAll('script[type="application/ld+json"]')].map(s=>JSON.parse(s.textContent));assert.ok(structured.length>0);
 for(const a of d.querySelectorAll('a[href]')){const u=new URL(a.href,'https://restorephoto.org');if(u.origin==='https://restorephoto.org'&&!u.pathname.startsWith('/api/'))assert.ok(all.includes(u.pathname),'broken internal route '+u.pathname);}
 for(const img of d.querySelectorAll('.r9-comparison img')){
  assert.ok(img.alt);const file=await readFile(root+'apps/web/public'+img.getAttribute('src'));assert.ok(file.length>1000);
  if(live){const r=await fetch(live+img.getAttribute('src'));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/webp/);const bytes=Buffer.from(await r.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),createHash('sha256').update(file).digest('hex'));}
 }
 if(path==='/')assert.ok(d.querySelector('meta[name="msvalidate.01"]'));
 const body=d.body.cloneNode(true);body.querySelectorAll('script,style').forEach(e=>e.remove());
 assert.doesNotMatch(body.textContent,/TBD|TODO|noindex stub|preview release/i);
 records.push({path,status,title:d.title,h1:d.querySelector('h1').textContent,canonical:d.querySelector('link[rel=canonical]').href,images:d.querySelectorAll('.r9-comparison img').length});dom.window.close();
}
if(live){
 const xml=await(await fetch(live+'/sitemap.xml')).text();const dom=new JSDOM(xml,{contentType:'application/xml'});const urls=[...dom.window.document.querySelectorAll('loc')].map(n=>n.textContent);assert.equal(urls.length,14);for(const p of all.filter(p=>p!=='/auth/complete/'))assert.ok(urls.includes('https://restorephoto.org'+p));dom.window.close();
 for(const p of routes.slice(1)){
  const r=await fetch(live+p.slice(0,-1)+'?source=qa',{redirect:'manual'});assert.equal(r.status,308);assert.ok(r.headers.get('location').endsWith(p+'?source=qa'));assert.equal(r.headers.get('x-robots-tag'),null);
 }
 const nf=await fetch(live+'/growth-missing-page/');assert.equal(nf.status,404);assert.match(nf.headers.get('x-robots-tag'),/noindex/);
 const r=await fetch(live+'/api/healthz');assert.equal(r.status,200);
 for(const p of ['/build/client.js','/build/styles.css','/assets/clarity-consent.js']){
  const r=await fetch(live+p);assert.equal(r.status,200);const source=await readFile(root+'apps/web/public'+p);assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),createHash('sha256').update(source).digest('hex'),'runtime asset mismatch '+p);
 }
}
const output=process.env.GROWTH_OUT||'/tmp/restorephoto-growth-final';await mkdir(output,{recursive:true});await writeFile(output+'/'+(live?'live':'static')+'-verification.json',JSON.stringify({live:live||false,records},null,2));console.log(JSON.stringify({checked:records.length,live:!!live,passed:true}));
