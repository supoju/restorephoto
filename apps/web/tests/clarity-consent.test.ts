/** @jest-environment node */
import {readFileSync} from 'node:fs';
const {JSDOM}=require('jsdom');
const code=readFileSync('public/assets/clarity-consent.js','utf8');
const sessions:any[]=[];
afterEach(()=>{sessions.splice(0).forEach(d=>d.window.close());});
async function setup({url='https://restorephoto.org/',choice=null as string|null,account=false as boolean|null,gpc=false}={}){
 const d=new JSDOM('<html><head><script></script></head><body><input type="file"></body></html>',{url,runScripts:'outside-only'});sessions.push(d);await new Promise(r=>d.window.document.addEventListener('DOMContentLoaded',r,{once:true}));if(choice)d.window.localStorage.setItem('restorephoto-clarity-consent-v2',choice);d.window.fetch=jest.fn(async()=>({ok:true,json:async()=>({authenticated:account})}));Object.defineProperty(d.window.navigator,'globalPrivacyControl',{value:gpc});d.window.eval(code);await new Promise(r=>setImmediate(r));return d.window;
}
const tags=(w:any)=>w.document.querySelectorAll('script[src^="https://www.clarity.ms/tag/"]');
test('no Microsoft request before consent; explicit accept starts once with exact ID, masking and ad denial',async()=>{const w=await setup();expect(tags(w)).toHaveLength(0);w.localStorage.setItem('restorephoto-clarity-consent-v2','granted');w.dispatchEvent(new w.Event('fpr:cookie-consent'));await new Promise(r=>setImmediate(r));expect(tags(w)).toHaveLength(1);expect(tags(w)[0].src).toBe('https://www.clarity.ms/tag/z0ovzaxork');expect(w.document.body.getAttribute('data-clarity-mask')).toBe('true');expect(Array.from(w.clarity.q[0])).toEqual(['consentv2',{ad_Storage:'denied',analytics_Storage:'granted'}]);});
test.each(['/auth/complete/','/contact/','/api/jobs/private','/pricing/?checkout=success','/unknown-private'])('excludes sensitive path %s',async p=>{const w=await setup({url:'https://restorephoto.org'+p,choice:'granted'});expect(tags(w)).toHaveLength(0);expect(w.fetch).not.toHaveBeenCalled();});
test.each([true,null])('signed-in or unverifiable account %s cannot start',async account=>{const w=await setup({choice:'granted',account});expect(tags(w)).toHaveLength(0);});
test('denial and Global Privacy Control prevent loading',async()=>{for(const args of [{choice:'denied'},{choice:'granted',gpc:true}]){const w=await setup(args);expect(tags(w)).toHaveLength(0);}});
test('withdrawal and photo selection stop collection',async()=>{for(const action of ['deny','file']){const w=await setup({choice:'granted'});expect(tags(w)).toHaveLength(1);if(action==='deny'){w.localStorage.setItem('restorephoto-clarity-consent-v2','denied');w.dispatchEvent(new w.Event('fpr:cookie-consent'));}else w.document.querySelector('input').dispatchEvent(new w.Event('change',{bubbles:true}));expect(Array.from(w.clarity.q[w.clarity.q.length-1])).toEqual(['stop']);}});
test('head contains one local consent initializer, while existing Plausible is retained',()=>{const s=readFileSync('src/entry-server.tsx','utf8');expect(s).toContain('defer data-project="z0ovzaxork" src="/assets/clarity-consent.js"');expect(s).toContain('${ANALYTICS_HEAD}');});
