import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp,MAX_UPLOAD_BYTES} from '../src/index.js';
async function request(size,{length='actual',extra=0}={}) {
  const bytes=new Uint8Array(size);
  bytes.set([137,80,78,71,13,10,26,10]); bytes[19]=1; bytes[23]=1;
  const form=new FormData(); form.set('file',new Blob([bytes],{type:'image/png'}),'fixture.png');
  if(extra) form.set('padding','x'.repeat(extra));
  const serialized=new Request('https://local.test/api/uploads',{method:'POST',body:form});
  const body=await serialized.arrayBuffer(); const headers=new Headers(serialized.headers); headers.set('cookie','__Host-fpr_session=fixture');headers.set('Idempotency-Key',`fixture-${size}-${length}-${extra}`);
  if(length!=='missing') headers.set('content-length',length==='actual'?String(body.byteLength):String(length));
  return new Request(serialized.url,{method:'POST',headers,body});
}
test('prepare without a rights field still enforces session, resize choice and Google eligibility before normalization',async()=>{
  const app=createApp({images:{},assets:{putNormalized:async()=>{throw Error('unexpected storage');}}});
  app.store.saveR12Quote=async()=>{throw Error('unexpected quote');};
  const prepare=async({session=true,resize=true,extra=false}={})=>{
    const form=await (await request(64)).formData();
    assert.equal(form.has('consent'),false);
    form.set('mode','free');form.set('restoration_type','old_photo');
    form.set('entitlement_version','r12_20260911');form.set('target_long_side','4096');
    if(resize)form.set('resize_consent','false');
    if(extra)form.set('unexpected','field');
    const headers={'Idempotency-Key':'prepare-no-rights-0001'};
    if(session)headers.cookie='__Host-fpr_session=fixture';
    const response=await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers,body:form}));
    return response.json();
  };
  assert.equal((await prepare({session:false})).error_code,'AUTH_REQUIRED');
  assert.equal((await prepare({resize:false})).error_code,'INVALID_REQUEST');
  assert.equal((await prepare({extra:true})).error_code,'INVALID_REQUEST');
  assert.equal((await prepare()).error_code,'ACCOUNT_REQUIRED');
  assert.equal(app.store.jobs.size,0);
  assert.equal(app.store.transactions.length,0);
});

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
