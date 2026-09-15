import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { JSDOM } from '../node_modules/jsdom/lib/api.js';
import { publicCatalog } from '../../worker/src/catalog.js';
import { FREE_CYCLE_SECONDS, freeEligibility } from '../../worker/src/store/free-policy.js';
import assert from 'node:assert/strict';
const routes=['','pricing','about','faq','terms','privacy','refund','contact','cookies','auth/complete'];
const catalog=publicCatalog();
assert.equal(FREE_CYCLE_SECONDS,30*24*60*60);
assert.equal(freeEligibility({kind:'google'},100).available,true);
assert.equal(freeEligibility({kind:'anonymous'},100).available,false);
const out='../../docs/qa/pricing-simple';mkdirSync(out,{recursive:true});const result=[];
for(const route of routes){
 const source=readFileSync(`dist-static/${route?route+'/':''}index.html`,'utf8');const doc=new JSDOM(source).window.document;doc.querySelectorAll('script,style').forEach(e=>e.remove());
 const text=doc.body.textContent;
 assert.equal(doc.querySelectorAll('h1').length,1);
 assert(!/\bcredits?\b|pixels? (?:cost|billing)|restoration card/i.test(text),route+' internal billing wording');
 assert(!/\$4\.99|\$7\.99|\$19\.99|\$49\.99|\$99\.99|\$8\.99|Save 17%|one-time free|no signup|no login|noindex stub/i.test(text),route+' stale fact');
 assert.equal(doc.querySelector('link[rel=canonical]').href,`https://restorephoto.org/${route?route+'/':''}`);
 if(['','pricing','faq','terms','privacy','refund'].includes(route)) for(const p of catalog.plans){assert(text.includes('$'+(p.amount_cents/100).toFixed(2)),route+' price '+p.plan);assert(text.includes(String(p.restorations)),route+' count '+p.plan);}
 if(['about','faq'].includes(route)){assert(text.includes('30 days after a successful result is made available'));assert(text.includes('512 pixels'));assert(text.includes('Sign in with Google'));}
 if(route==='pricing'){assert.equal(doc.querySelectorAll('.pricing-simple-card').length,5);assert.equal(doc.querySelectorAll('[role=tab]').length,0);assert(!/credits|pixels|forensic|immigration|Checkout and restoration are temporarily unavailable/i.test(text));}
 if(!route){assert.equal((text.match(/AI restoration may reconstruct missing details and may not perfectly reproduce the original photo\./g)||[]).length,1);assert(!/forensic|immigration|identity preservation|best-effort|Honest limits|bytes|MiB|pixels|processing adapter/i.test(text));assert(text.includes('30 days after your successful result becomes available'));assert(text.includes('JPG, PNG or WebP · Max 20 MB'));assert.equal(doc.querySelectorAll('.archival-faq-item').length,5);}
 const response=await fetch(`https://restorephoto.org/${route?route+'/':''}`);const live=new JSDOM(await response.text()).window.document;live.querySelectorAll('script,style').forEach(e=>e.remove());
 result.push({route:'/'+route,status:response.status,candidateH1:doc.querySelector('h1').textContent,liveH1:live.querySelector('h1')?.textContent,candidateWarnings:(text.match(/forensic|immigration|identity preservation|best-effort|Honest limits/gi)||[]).length,liveWarnings:(live.body.textContent.match(/forensic|immigration|identity preservation|best-effort|Honest limits/gi)||[]).length});
}
writeFileSync(out+'/all-route-facts.json',JSON.stringify({catalog,freeCycleSeconds:FREE_CYCLE_SECONDS,result},null,2));console.log(JSON.stringify(result,null,2));
