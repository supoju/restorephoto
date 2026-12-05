import { RESTORATION_OFFERS, RESTORATION_PLAN_CATALOG, HISTORICAL_CREDIT_OFFERS, OFFER_VERSION, packExpirySeconds } from '../src/restoration-offers.js';
import { createStripeClient } from '../src/stripe-client.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { deflateSync, inflateSync } from 'node:zlib';
import { R12_PLAN_CATALOG, publicCatalog, verifiedR12Price } from '../src/catalog.js';
import { FREE_CYCLE_SECONDS, freeEligibility, utcDayStart } from '../src/store/free-policy.js';
import { ImageNormalizationError, normalizeImage, pixelDebit, processingDimensions, validateProviderOutput } from '../src/image-normalizer.js';
import { D1Repository } from '../src/store/d1.js';
import { FileObjectBucket, R2PrivateStore } from '../src/store/r2.js';
import { R12Scheduler } from '../src/queue/scheduler.js';
import { processQueueMessage, runJob } from '../src/queue/consumer.js';
import { createApp } from '../src/index.js';
import { processRetentionSweep } from '../src/retention.js';
import { StripeClientError, verifyR12StripeSnapshot, extractR12StripePackIdentity, extractR12StripeInvoiceIdentity } from '../src/stripe-client.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((f) => f.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  const binding = { prepare(sql) { return { bind(...args) { return { sql, args, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }; } }; }, async batch(statements) { db.exec('BEGIN'); try { const result = statements.map((s) => ({ meta: { changes: Number(db.prepare(s.sql).run(...s.args).changes) } })); db.exec('COMMIT'); return result; } catch (error) { db.exec('ROLLBACK'); throw error; } } };
  let now = 86400 * 10 + 100;
  return { db, repo: new D1Repository(binding, { now: () => now, randomUUID: () => 'id' + (++fixture.ids) }), now: (value) => { now = value; } };
}
fixture.ids = 0;

function crc32(bytes) { let crc = 0xffffffff; for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); } return (crc ^ 0xffffffff) >>> 0; }
function pngChunk(type, data) { const output = new Uint8Array(12 + data.length); new DataView(output.buffer).setUint32(0, data.length); output.set(new TextEncoder().encode(type),4); output.set(data,8); new DataView(output.buffer).setUint32(8 + data.length, crc32(output.subarray(4,8 + data.length))); return output; }
function png(width, height) { const header = new Uint8Array(13); const view = new DataView(header.buffer); view.setUint32(0,width); view.setUint32(4,height); header.set([8,6,0,0,0],8); const scanlines = new Uint8Array(height * (1 + width * 4)); for (let row = 0; row < height; row += 1) { const start = row * (1 + width * 4); scanlines[start] = 0; for (let col = 0; col < width; col += 1) { const pixel = start + 1 + col * 4; scanlines[pixel] = col < width / 2 ? 230 : 20; scanlines[pixel + 1] = row < height / 2 ? 30 : 210; scanlines[pixel + 2] = (col + row) % 251; scanlines[pixel + 3] = 255; } } const chunks = [new Uint8Array([137,80,78,71,13,10,26,10]),pngChunk('IHDR',header),pngChunk('IDAT',deflateSync(scanlines)),pngChunk('IEND',new Uint8Array())]; const size = chunks.reduce((n,chunk) => n + chunk.length,0); const output = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { output.set(chunk,offset); offset += chunk.length; } return output; }
function decodePng(bytes) { const signature = [137,80,78,71,13,10,26,10]; assert.deepEqual([...bytes.subarray(0,8)],signature,'fixture must be a complete PNG'); let offset = 8; let width; let height; const compressed = []; while (offset < bytes.length) { const length = new DataView(bytes.buffer,bytes.byteOffset + offset).getUint32(0); const type = new TextDecoder().decode(bytes.subarray(offset + 4,offset + 8)); const data = bytes.subarray(offset + 8,offset + 8 + length); assert.equal(new DataView(bytes.buffer,bytes.byteOffset + offset + 8 + length).getUint32(0),crc32(bytes.subarray(offset + 4,offset + 8 + length)),'fixture PNG CRC'); if (type === 'IHDR') { width = new DataView(data.buffer,data.byteOffset).getUint32(0); height = new DataView(data.buffer,data.byteOffset).getUint32(4); assert.deepEqual([...data.subarray(8)], [8,6,0,0,0]); } if (type === 'IDAT') compressed.push(data); if (type === 'IEND') break; offset += 12 + length; } const rows = inflateSync(Buffer.concat(compressed.map((chunk) => Buffer.from(chunk)))); assert.equal(rows.length,height * (1 + width * 4),'fixture PNG rows fully decode'); for (let row = 0; row < height; row += 1) assert.equal(rows[row * (1 + width * 4)],0,'fixture PNG uses decoded RGBA rows'); return { width, height }; }
function localImagesBinding() { return { info: async (stream) => decodePng(new Uint8Array(await new Response(stream).arrayBuffer())), input: () => ({ transform: ({width,height}) => ({ output: () => ({ response: async () => new Response(png(width,height)) }) }) }) }; }
// This is a local-only test adapter, not a Cloudflare Images parity claim. It
// invokes the installed open-source Pillow decoder/resampler against real bytes
// so an empty synthetic PNG can never satisfy the R12 content assertion.
function pillow(command, bytes, width, height) {
  const script = command === 'info'
    ? "from PIL import Image,ImageOps; import sys; im=ImageOps.exif_transpose(Image.open(sys.stdin.buffer)); im.load(); print(f'{im.width} {im.height}')"
    : "from PIL import Image,ImageOps; import sys; im=ImageOps.exif_transpose(Image.open(sys.stdin.buffer)); im.load(); im.convert('RGBA').resize((int(sys.argv[1]),int(sys.argv[2])),Image.Resampling.LANCZOS).save(sys.stdout.buffer,'PNG')";
  const result = spawnSync('python3', command === 'info' ? ['-c', script] : ['-c', script, String(width), String(height)], { input: Buffer.from(bytes), encoding: command === 'info' ? 'utf8' : undefined });
  assert.equal(result.status, 0, `Pillow local adapter failed: ${result.stderr || ''}`);
  return command === 'info' ? result.stdout.trim().split(' ').map(Number) : new Uint8Array(result.stdout);
}
function pillowImagesBinding() { return { info: async (stream) => { const [width, height] = pillow('info', new Uint8Array(await new Response(stream).arrayBuffer())); return { width, height }; }, input: (stream) => { const original = new Response(stream).arrayBuffer().then((buffer) => new Uint8Array(buffer)); return { transform: ({ width, height }) => ({ output: () => ({ response: async () => new Response(pillow('transform', await original, width, height)) }) }) }; } }; }
function rgbaSamples(bytes) { const script = "from PIL import Image; import sys; im=Image.open(sys.stdin.buffer).convert('RGBA'); print(*im.getpixel((im.width//4,im.height//4)),*im.getpixel((3*im.width//4,3*im.height//4)))"; const result = spawnSync('python3', ['-c', script], { input: Buffer.from(bytes), encoding: 'utf8' }); assert.equal(result.status,0,result.stderr); return result.stdout.trim().split(' ').map(Number); }
function pillowFixture(format, width = 640, height = 320, { progressive = false } = {}) { const script = "from PIL import Image; import sys; im=Image.new('RGB',(int(sys.argv[2]),int(sys.argv[3]))); p=im.load(); [ [p.__setitem__((x,y),(230 if x < im.width//2 else 20,30 if y < im.height//2 else 210,(x+y)%251)) for x in range(im.width)] for y in range(im.height) ]; im.save(sys.stdout.buffer,sys.argv[1],progressive=sys.argv[4]=='true')"; const result = spawnSync('python3', ['-c', script, format, String(width), String(height), String(progressive)], { encoding: undefined }); assert.equal(result.status,0,result.stderr?.toString()); return new Uint8Array(result.stdout); }

const offerEnv=Object.fromEntries(RESTORATION_OFFERS.map(p=>[p.priceEnv,`price_${p.plan}`]));
function registry(p){return {catalog_version:p.catalogVersion,spec_version:p.specVersion,plan:p.plan,price_id:offerEnv[p.priceEnv],product_id:`prod_${p.plan}`,currency:'usd',amount_cents:p.amountCents,credits:p.credits,mode:p.mode,recurring_interval:p.recurringInterval,recurring_interval_count:p.recurringIntervalCount,livemode:0,active:1,verified_at:1,verification_source:'local synthetic test'};}
function stripe(calls=[]){return createStripeClient({apiKey:'sk_test_local_fixture',webhookSecret:'whsec_local_fixture',origin:'https://local.test',priceIds:offerEnv,registryLookup:async plan=>registry(RESTORATION_PLAN_CATALOG[plan]),transport:async(url,init)=>{calls.push({url,params:new URLSearchParams(init.body)});return new Response(JSON.stringify({id:'cs_local_'+calls.length,url:'https://checkout.stripe.com/local-synthetic'}));}});}
test('new offers are exactly owner-approved and old catalog entries stay immutable',()=>{
 assert.deepEqual(RESTORATION_OFFERS.map(p=>[p.amountCents,p.restorations,p.credits]),[[599,120,120],[999,240,240],[299,24,24],[699,64,64]]);
 assert.equal(publicCatalog().offer_version,OFFER_VERSION);assert.equal(publicCatalog().plans.length,4);
 assert.deepEqual(Object.values(R12_PLAN_CATALOG).map(p=>p.amountCents),[299,899,599,1499]);
});
test('12 calendar month expiry clamps leap day, while historical purchase keeps 365-day rule',()=>{
 const start=Date.UTC(2024,1,29,12)/1000;assert.equal(packExpirySeconds(start,'restore_family'),Date.UTC(2025,1,28,12)/1000);
 const beforeLeap=Date.UTC(2023,2,1)/1000;assert.equal(packExpirySeconds(beforeLeap,'restore_family'),Date.UTC(2024,2,1)/1000);assert.equal(packExpirySeconds(beforeLeap,'pack_family'),beforeLeap+365*86400);
});
test('public offer discovery is anonymous, exact and fail-closed until all registry prices verify',async()=>{
 const held=createApp();const r=await held.fetch(new Request('https://local.test/api/public-catalog'));assert.equal(r.status,200);assert.equal((await r.json()).checkout_available,false);
 const active=createApp({providerEnabled:true,paymentEnabled:true,protectiveGuard:{checkout_paused:false,provider_submit_paused:false},stripeClient:stripe()});
 const b=await(await active.fetch(new Request('https://local.test/api/public-catalog'))).json();assert.equal(b.checkout_available,true);assert.equal(b.plans.length,4);
});
test('new checkout identity never falls back to an old price, and old offers stop accepting new orders after rollout',async()=>{
 const calls=[],c=stripe(calls);assert.equal(await c.currentCatalogReady(),true);
 for(const p of RESTORATION_OFFERS){await c.createCheckoutSession({plan:p.plan,visitorId:'v',catalogVersion:'r12_20260911',idempotencyKey:'local-idempotency-'+p.plan});const body=calls.at(-1).params;assert.equal(body.get('line_items[0][price]'),offerEnv[p.priceEnv]);assert.equal(body.get('mode'),p.mode);assert.equal(body.get('metadata[plan]'),p.plan);}
 const n=calls.length;await assert.rejects(c.createCheckoutSession({plan:'pack_small',visitorId:'v',catalogVersion:'r12_20260911'}),e=>e.code==='CATALOG_UNAVAILABLE');assert.equal(calls.length,n);
 const bad={...registry(RESTORATION_OFFERS[1]),credits:500};assert.equal(verifiedR12Price({plan:'restore_family',priceId:offerEnv.STRIPE_PRICE_RESTORE_FAMILY,registry:bad,env:offerEnv}),null);
});
for(const p of RESTORATION_OFFERS)test(`real SQLite grant and ordinary photo consumption: ${p.name}`,async()=>{
 const f=fixture(),v='buyer';await f.repo.ensureVisitor(v);const reg=registry(p);
 const checkout={sessionId:'cs_'+p.plan,visitorId:v,plan:p.plan,priceId:reg.price_id,mode:p.mode,catalogVersion:p.catalogVersion,specVersion:p.specVersion,amountCents:p.amountCents,credits:p.credits,currency:'usd'};
 await f.repo.recordStripeCheckoutSession({session_id:checkout.sessionId},checkout);
 const meta={visitor_id:v,plan:p.plan,price_id:reg.price_id,catalog_version:p.catalogVersion,spec_version:p.specVersion};
 const price={id:reg.price_id,product:reg.product_id,currency:'usd',unit_amount:p.amountCents,livemode:false,...(p.mode==='subscription'?{recurring:{interval:'month',interval_count:1}}:{})};
 const object=p.mode==='payment'?{id:checkout.sessionId,mode:'payment',payment_status:'paid',payment_intent:'pi_'+p.plan,customer:'cus_'+p.plan,metadata:meta,line_items:{data:[{quantity:1,price}]}}:{id:'in_'+p.plan,customer:'cus_'+p.plan,payment_intent:'pi_'+p.plan,subscription:'sub_'+p.plan,period_start:800000,period_end:3500000,parent:{subscription_details:{subscription:'sub_'+p.plan,metadata:meta}},lines:{data:[{quantity:1,price}]}};
 const event={id:'evt_'+p.plan,type:p.mode==='payment'?'checkout.session.completed':'invoice.paid',livemode:false,data:{object}};
 const claim=await f.repo.claimStripeEvent(event);const identity=p.mode==='payment'?extractR12StripePackIdentity(event,checkout,reg,{env:offerEnv}):extractR12StripeInvoiceIdentity(event,checkout,reg,{env:offerEnv});
 assert.equal(await(p.mode==='payment'?f.repo.applyR12StripePack(event,identity,claim.claimToken):f.repo.applyR12StripeInvoice(event,identity,claim.claimToken)),true);
 assert.equal(f.db.prepare('SELECT credits_balance FROM visitors WHERE visitor_id=?').get(v).credits_balance,p.credits);
 if(p.mode==='subscription')assert.equal((await f.repo.getBillingCustomer(v)).customer_id,'cus_'+p.plan);
 const quotaResponse=await createApp({store:f.repo,now:()=>864100000}).fetch(new Request('https://local.test/api/quota',{headers:{cookie:'__Host-fpr_session=buyer'}}));
 const quota=await quotaResponse.json();assert.equal(quota.paid_plans[0].credits_available,p.credits);assert.equal(quota.paid_plans[0].credits_granted,p.credits);assert.equal(quota.paid_plans[0].credits_reserved,0);assert.equal(quota.paid_plans[0].name,p.name);assert.equal(quota.paid_plans[0].restorations_available,p.restorations);assert.equal(quota.paid_plans[0].restorations_granted,p.restorations);assert.equal(quota.paid_plans[0].restorations_used,0);assert.equal(quota.paid_plans[0].kind,p.mode==='payment'?'one_time':'monthly');assert.ok(quota.paid_plans[0].expires_at>864100);assert.equal(quota.payment_status,'active');assert.equal(quotaResponse.headers.get('cache-control'),'private, no-store');
 const app=createApp({store:f.repo,images:localImagesBinding(),assets:{putNormalized:async id=>'normalized/'+id,deleteObject:async()=>{}},queue:{send:async()=>{}},now:()=>864100000});
 const prepare=async(target)=>{const form=new FormData();form.set('file',new Blob([png(100,80)],{type:'image/png'}),'local.png');for(const [key,value]of Object.entries({consent:'true',mode:'paid',entitlement_version:'r12_20260911',target_long_side:String(target),resize_consent:'true'}))form.set(key,value);return app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=buyer','Idempotency-Key':'test-prepare-'+p.plan+'-'+target},body:form}));};
 assert.equal((await prepare(1536)).status,400,'new money cannot enter old multi-credit size tiers');
 const response=await prepare(1024);assert.equal(response.status,201,await response.clone().text());const quote=await response.json();assert.equal(quote.cost_credits,1);assert.equal(quote.standard_equivalent,1);
 const confirm=await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=buyer','Idempotency-Key':'test-confirm-'+p.plan,'content-type':'application/json'},body:JSON.stringify({quote_id:quote.quote_id,quote_version:1,confirm:true})}));assert.equal(confirm.status,202,await confirm.clone().text());const job=await confirm.json();
 assert.equal(f.db.prepare('SELECT credits_balance FROM visitors WHERE visitor_id=?').get(v).credits_balance,p.credits,'not charged on confirmation');
 await f.repo.completeGeneration(job.job_id,{output_object_key:'output/local.png'});await f.repo.completeGeneration(job.job_id,{output_object_key:'output/local.png'});
 assert.equal(f.db.prepare('SELECT credits_balance FROM visitors WHERE visitor_id=?').get(v).credits_balance,p.credits-1,'exactly one restoration; repeat settlement cannot double-charge');assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM credit_transactions').get().n,1);
 f.db.close();
});


for(const p of RESTORATION_OFFERS.filter(p=>p.mode==='subscription')) test(`confirmed invoice only, idempotent renewal, no rollover and cancellation expiry: ${p.plan}`,async()=>{
 const f=fixture(),v='subscriber';await f.repo.ensureVisitor(v);const reg=registry(p);
 const checkout={sessionId:'cs_cycle',visitorId:v,plan:p.plan,priceId:reg.price_id,mode:p.mode,catalogVersion:p.catalogVersion,specVersion:p.specVersion,amountCents:p.amountCents,credits:p.credits,currency:'usd'};
 await f.repo.recordStripeCheckoutSession({session_id:checkout.sessionId},checkout);
 assert.equal((await f.repo.getQuota(v)).credits_balance,0,'checkout never grants subscription credits');
 const meta={visitor_id:v,plan:p.plan,price_id:reg.price_id,catalog_version:p.catalogVersion,spec_version:p.specVersion};
 const price={id:reg.price_id,product:reg.product_id,currency:'usd',unit_amount:p.amountCents,livemode:false,recurring:{interval:'month',interval_count:1}};
 const event=(id,invoice,start,end)=>({id,type:'invoice.paid',livemode:false,data:{object:{id:invoice,customer:'cus_cycle',payment_intent:'pi_'+invoice,subscription:'sub_cycle',period_start:start,period_end:end,parent:{subscription_details:{subscription:'sub_cycle',metadata:meta}},lines:{data:[{quantity:1,price}]}}}});
 const grant=async e=>{const c=await f.repo.claimStripeEvent(e);if(!c.claimToken)return false;const identity=extractR12StripeInvoiceIdentity(e,checkout,reg,{env:offerEnv});return f.repo.applyR12StripeInvoice(e,identity,c.claimToken);};
 const first=event('evt_cycle1','in_cycle1',800000,3500000);
 assert.throws(()=>extractR12StripeInvoiceIdentity({...first,type:'invoice.payment_failed'},checkout,reg,{env:offerEnv}));
 assert.equal(await grant(first),true);assert.equal(await grant(first),false);
 assert.equal(await grant({...first,id:'evt_duplicate_invoice'}),false);
 assert.equal((await f.repo.getQuota(v)).credits_balance,p.credits);
 f.db.exec("UPDATE r12_subscriptions SET status='canceled' WHERE subscription_id='sub_cycle'");
 assert.equal((await f.repo.getQuota(v)).credits_balance,p.credits,'canceling renewal preserves paid current period');
 f.now(3500000);assert.equal((await f.repo.getQuota(v)).credits_balance,0,'expires at exact current-period boundary');
 const renewal=event('evt_cycle2','in_cycle2',3500000,6100000);assert.equal(await grant(renewal),true);
 assert.equal((await f.repo.getQuota(v)).credits_balance,p.credits,'unused prior-period balance is not rolled over');
 assert.equal(f.db.prepare('SELECT count(*) AS n FROM r12_subscription_credit_periods').get().n,2);
 assert.equal(f.db.prepare("SELECT credits_remaining FROM r12_subscription_credit_periods WHERE invoice_id='in_cycle1'").get().credits_remaining,p.credits,'immutable historical period retained');
 assert.equal(await grant({...first,id:'evt_stale_period'}),false);
 assert.equal(f.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');f.db.close();
});
test('historical credit offers remain immutable and distinct from new public slugs',()=>{
 assert.equal(OFFER_VERSION,'shared_monthly_20261205');
 assert.deepEqual(HISTORICAL_CREDIT_OFFERS.map(p=>[p.plan,p.amountCents,p.credits,p.offerVersion]),[['credits_starter',299,25,'credits_20261130'],['credits_family',599,60,'credits_20261130'],['credits_archive',999,120,'credits_20261130']]);
 const historicalEnv={...offerEnv,...Object.fromEntries(HISTORICAL_CREDIT_OFFERS.map(p=>[p.priceEnv,`price_${p.plan}`]))};
 for(const p of HISTORICAL_CREDIT_OFFERS){assert.equal(verifiedR12Price({plan:p.plan,priceId:historicalEnv[p.priceEnv],registry:{...registry(p),price_id:historicalEnv[p.priceEnv]},env:historicalEnv})?.credits,p.credits);}

 for(const p of RESTORATION_OFFERS){assert.ok(p.plan.endsWith('_20261205'));assert.ok(p.priceEnv.endsWith('_20261205'));}
 const monthly=RESTORATION_OFFERS.filter(p=>p.mode==='subscription'),packs=RESTORATION_OFFERS.filter(p=>p.mode==='payment');
 assert.ok(monthly[1].credits/monthly[1].amountCents>monthly[0].credits/monthly[0].amountCents);
 for(const pack of packs)for(const sub of monthly)assert.ok(pack.amountCents/pack.credits>sub.amountCents/sub.credits);
 const start=Date.UTC(2023,2,1)/1000;for(const p of packs)assert.equal(packExpirySeconds(start,p.plan),Date.UTC(2024,2,1)/1000);
});


test('ambiguous subscription transport keeps pending idempotency and blocks another key before Stripe',async()=>{
 const f=fixture();let submits=0;const client={paymentEnabled:true,simpleOffersConfigured:true,createCheckoutSession:async()=>{submits++;throw Error('synthetic transport outcome unknown');}};
 const app=createApp({store:f.repo,paymentEnabled:true,stripeClient:client,protectiveGuard:{checkout_paused:false,provider_submit_paused:false},sessionSecret:'synthetic-session-only-'.repeat(3),ipHashSecret:'synthetic-ip-only-'.repeat(3),allowAnonymousNoTurnstile:true});
 const session=await app.fetch(new Request('https://local.test/api/session/start',{method:'POST'}));assert.equal(session.status,200,await session.clone().text());
 const cookie=session.headers.get('set-cookie').split(';')[0];
 const post=key=>app.fetch(new Request('https://local.test/api/billing/checkout',{method:'POST',headers:{cookie,'content-type':'application/json','Idempotency-Key':key},body:JSON.stringify({plan:RESTORATION_OFFERS[0].plan,catalog_version:'r12_20260911'})}));
 assert.equal((await post('unknown-subscription-key-0001')).status,502);
 const replay=await post('unknown-subscription-key-0001');assert.equal(replay.status,409);assert.equal((await replay.json()).error_code,'IDEMPOTENCY_CONFLICT');
 const other=await post('unknown-subscription-key-0002');assert.equal(other.status,409);assert.equal((await other.json()).error_code,'SUBSCRIPTION_CHECKOUT_BLOCKED');assert.equal(submits,1);
 assert.equal(f.db.prepare('SELECT count(*) AS n FROM subscription_checkout_guards').get().n,1);f.db.close();
});


test('new registry cohorts enforce recurring mode on actual provider Price snapshots',()=>{
 for(const p of RESTORATION_OFFERS){const reg=registry(p),checkout={sessionId:'cs_modes',visitorId:'buyer',plan:p.plan,priceId:reg.price_id,catalogVersion:p.catalogVersion,specVersion:p.specVersion};
 const metadata={visitor_id:'buyer',plan:p.plan,price_id:reg.price_id,catalog_version:p.catalogVersion,spec_version:p.specVersion};
 const price={id:reg.price_id,product:reg.product_id,currency:'usd',unit_amount:p.amountCents,livemode:false,...(p.mode==='subscription'?{recurring:{interval:'month',interval_count:1}}:{})};
 const event={livemode:false,data:{object:{mode:p.mode,payment_status:'paid',metadata,line_items:{data:[{quantity:1,price}]}}}};
 assert.equal(verifyR12StripeSnapshot({event,checkout,registry:reg,env:offerEnv}).credits,p.credits);
 for(const recurring of [{interval:'year',interval_count:1},{interval:'month',interval_count:2}]){const bad=structuredClone(event);bad.data.object.line_items.data[0].price.recurring=recurring;assert.throws(()=>verifyR12StripeSnapshot({event:bad,checkout,registry:reg,env:offerEnv}));}
 const badRegistry={...reg,recurring_interval:p.mode==='subscription'?null:'month'};assert.equal(verifiedR12Price({plan:p.plan,priceId:reg.price_id,registry:badRegistry,env:offerEnv}),null);
 }
});

test('HTTP purchase API binds all four new offers, rejects retired orders and client amount injection before transport',async()=>{
 const f=fixture();await f.repo.ensureVisitor('buyer');const calls=[];const app=createApp({store:f.repo,paymentEnabled:true,stripeClient:stripe(calls),protectiveGuard:{checkout_paused:false,provider_submit_paused:false}});
 const post=body=>app.fetch(new Request('https://local.test/api/billing/checkout',{method:'POST',headers:{cookie:'__Host-fpr_session=buyer','content-type':'application/json','Idempotency-Key':'offer-api-idempotency-'+body.plan},body:JSON.stringify(body)}));
 for(const p of RESTORATION_OFFERS){f.db.exec('DELETE FROM subscription_checkout_guards; DELETE FROM r12_checkout_sessions;');const r=await post({plan:p.plan,catalog_version:'r12_20260911'});assert.equal(r.status,200,await r.clone().text());const receipt=await r.json();const row=await f.repo.getStripeCheckoutSession(receipt.session_id);assert.equal(row.credits,p.credits);assert.equal(row.amountCents,p.amountCents);assert.equal(row.mode,p.mode);if(p.mode==='subscription'){const before=calls.length;const duplicate=await post({plan:p.plan,catalog_version:'r12_20260911'});assert.equal(duplicate.status,200,'same idempotency key replays the original session');assert.equal((await duplicate.json()).session_id,receipt.session_id);assert.equal(calls.length,before,'no second renewable checkout reaches Stripe');}}
 const n=calls.length;assert.equal((await post({plan:'pack_small',catalog_version:'r12_20260911'})).status,400);assert.equal((await post({plan:'restore_family',catalog_version:'r12_20260911',amount_cents:1})).status,400);assert.equal(calls.length,n);
 f.db.close();
});
