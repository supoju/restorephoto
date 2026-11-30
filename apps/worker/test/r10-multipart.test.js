import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp,MAX_UPLOAD_BYTES} from '../src/index.js';
async function request(size,{length='actual',extra=0}={}) {
  const bytes=new Uint8Array(size);
  bytes.set([137,80,78,71,13,10,26,10]); bytes[19]=1; bytes[23]=1;
  const form=new FormData(); form.set('file',new Blob([bytes],{type:'image/png'}),'fixture.png'); form.set('consent','true');
  if(extra) form.set('padding','x'.repeat(extra));
  const serialized=new Request('https://local.test/api/uploads',{method:'POST',body:form});
  const body=await serialized.arrayBuffer(); const headers=new Headers(serialized.headers); headers.set('cookie','__Host-fpr_session=fixture');headers.set('Idempotency-Key',`fixture-${size}-${length}-${extra}`);
  if(length!=='missing') headers.set('content-length',length==='actual'?String(body.byteLength):String(length));
  return new Request(serialized.url,{method:'POST',headers,body});
}
test('R10 F1 serialized multipart 20MiB +/-1 respects file size independently of finite framing overhead',async()=>{
  for(const delta of [-1,0,1]) {
    const app=createApp();const response=await app.fetch(await request(MAX_UPLOAD_BYTES+delta));
    assert.equal(response.status,delta<=0?202:413,`delta=${delta}`);
  }
});
test('R10 F1 missing/forged Content-Length cannot bypass streaming total cap',async()=>{
  for(const length of ['missing',1]) {
    const response=await createApp().fetch(await request(MAX_UPLOAD_BYTES,{length,extra:65537}));
    assert.equal(response.status,413);
  }
  assert.equal((await createApp().fetch(await request(64,{length:'missing'}))).status,202);
  assert.equal((await createApp().fetch(await request(64,{length:999999999}))).status,413);
});
