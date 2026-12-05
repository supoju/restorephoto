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

test('R12 catalog is exact, public, versioned and old Stripe mappings fail closed', () => {
  assert.deepEqual(Object.values(R12_PLAN_CATALOG).map((p) => [p.amountCents,p.credits,p.standardCount]), [[299,150,30],[899,500,100],[599,375,75],[1499,1000,200]]);
  assert.equal(publicCatalog().plans.length, 4);
  const env = Object.fromEntries(Object.values(R12_PLAN_CATALOG).map((p, i) => [p.priceEnv, `price_${i}`]));
  const item = R12_PLAN_CATALOG.pack_small;
  const registry = { catalog_version:item.catalogVersion, plan:item.plan, spec_version:item.specVersion, price_id:'price_0', product_id:'prod_0', amount_cents:299,credits:150,currency:'usd',mode:'payment',recurring_interval:null,recurring_interval_count:null,livemode:0,active:1,verified_at:1,verification_source:'synthetic fixture' };
  assert.equal(verifiedR12Price({plan:'pack_small',priceId:'price_0',registry,env}), item);
  assert.equal(verifiedR12Price({plan:'pack_small',priceId:'price_legacy',registry:{...registry,price_id:'price_legacy'},env}), null);
  for (const malformed of [{ product_id: undefined }, { livemode: 1 }, { verification_source: '' }, { recurring_interval: 'month' }]) {
    assert.equal(verifiedR12Price({ plan:'pack_small', priceId:'price_0', registry:{...registry, ...malformed}, env }), null);
  }
});

test('R12 free policy has exact 30-day boundary and UTC day', () => {
  assert.equal(freeEligibility({kind:'google',next_eligible_at:1000},999).available,false);
  assert.equal(freeEligibility({kind:'google',next_eligible_at:1000},1000).available,true);
  assert.equal(FREE_CYCLE_SECONDS,2592000); assert.equal(utcDayStart(172801),172800);
});

test('R12 paid pixel debit uses inclusive longest-side boundaries and rejects oversized input', () => {
  const cases = [[512, 5], [513, 5], [1024, 5], [1025, 10], [1536, 10], [1537, 20], [2048, 20]];
  for (const [longest, expected] of cases) assert.equal(pixelDebit({ mode: 'paid', width: longest, height: 1 }), expected, `${longest}px boundary`);
  assert.equal(pixelDebit({ mode: 'free', width: 2048, height: 2048 }), 0);
  for (const invalid of [[0, 100], [-1, 100], [1.5, 100], [NaN, 100], [Infinity, 100]]) {
    assert.throws(() => pixelDebit({ mode: 'paid', width: invalid[0], height: invalid[1] }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
    assert.throws(() => pixelDebit({ mode: 'free', width: invalid[0], height: invalid[1] }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
  }
  assert.throws(() => pixelDebit({ mode: 'paid', width: 2049, height: 1 }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
});

test('R12 normalization safety budget is durable, atomic and fail-closed', async () => {
  const f = fixture(); await f.repo.ensureVisitor('v');
  const policy = { policyVersion: 'synthetic_normalizer_budget', maxAttemptsGlobal: 1, maxAttemptsPerPrincipalWindow: 2, windowSeconds: 3600, reserveUsdMicros: 3, maxReservedUsdMicrosTotal: 3 };
  assert.equal(await f.repo.claimNormalizationAttempt('v', policy), true);
  assert.equal(await f.repo.claimNormalizationAttempt('v', policy), false);
  assert.deepEqual(f.db.prepare("SELECT scope,action,attempts,reserved_usd_micros FROM safety_budget_counters WHERE action='normalize' ORDER BY scope").all().map((row) => ({ ...row })), [
    { scope: 'normalization_global', action: 'normalize', attempts: 1, reserved_usd_micros: 3 },
    { scope: 'normalization_principal:v', action: 'normalize', attempts: 1, reserved_usd_micros: 3 },
  ]);
  f.db.close();
});

test('R12 normalizer consumes a real local Pillow decode/resample with non-blank pixels and never silently resizes', async () => {
  const calls = []; const image = png(1025,512); const decoded = decodePng(image); assert.deepEqual(decoded,{width:1025,height:512});
  const base = pillowImagesBinding(); const images = { ...base, input: (stream) => { const transform = base.input(stream); return { transform: (options) => ({ output: () => ({ response: async () => { calls.push(options); return transform.transform(options).output({ format: 'image/png', anim: false }).response(); } }) }) }; } };
  await assert.rejects(normalizeImage({images,source:new Blob([image]).stream(),sourceBytes:image.byteLength,sourceMime:'image/png',targetLongSide:1024,resizeConsent:false}), (e) => e instanceof ImageNormalizationError && e.code==='NORMALIZATION_CONSENT_REQUIRED');
  const result = await normalizeImage({images,source:new Blob([image]).stream(),sourceBytes:image.byteLength,sourceMime:'image/png',targetLongSide:1024,resizeConsent:true});
  await assert.rejects(normalizeImage({images,source:new Blob([image]).stream(),sourceBytes:20000001,sourceMime:'image/png',targetLongSide:1024,resizeConsent:true}), (e) => e.code==='NORMALIZER_INPUT_LIMIT');
  const samples = rgbaSamples(result.bytes); assert.notDeepEqual(samples.slice(0,3), samples.slice(4,7), 'actual resample must preserve distinct source regions, not emit a blank fixture');
  assert.deepEqual(processingDimensions({width:512,height:512,targetLongSide:512}),{width:512,height:512});
});

test('R12 rejects malformed PNGs and blocks direct multipart bypasses before provider work', async () => {
  const f = fixture(); await f.repo.ensureVisitor('v');
  const malformed = png(2, 2).subarray(0, 24);
  const images = { info: async () => ({ width: 2, height: 2 }), input: () => ({ transform: () => ({ output: () => ({ response: async () => new Response(png(2, 2)) }) }) }) };
  await assert.rejects(normalizeImage({ images, source: new Blob([malformed]).stream(), sourceBytes: malformed.byteLength, sourceMime: 'image/png', targetLongSide: 512, resizeConsent: true }), (error) => error.code === 'UPLOAD_REJECTED');
  const header = new Uint8Array(13); const view = new DataView(header.buffer); view.setUint32(0, 2); view.setUint32(4, 2); header.set([8, 6, 0, 0, 0], 8);
  const bombChunks = [new Uint8Array([137,80,78,71,13,10,26,10]), pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(new Uint8Array(100000))), pngChunk('IEND', new Uint8Array())];
  const bomb = new Uint8Array(bombChunks.reduce((total, chunk) => total + chunk.length, 0)); let bombOffset = 0; for (const chunk of bombChunks) { bomb.set(chunk, bombOffset); bombOffset += chunk.length; }
  await assert.rejects(normalizeImage({ images, source: new Blob([bomb]).stream(), sourceBytes: bomb.byteLength, sourceMime: 'image/png', targetLongSide: 512, resizeConsent: true }), (error) => error.code === 'UPLOAD_REJECTED');
  const app = createApp({ store: f.repo, images });
  const form = new FormData(); form.set('file', new Blob([png(2, 2)], { type: 'image/png' }), 'fixture.png'); form.set('consent', 'true');
  const response = await app.fetch(new Request('https://local.test/api/uploads', { method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'r12-direct-multipart-001' }, body: form }));
  assert.equal(response.status, 409, await response.clone().text());
  assert.equal((await response.json()).error_code, 'QUOTE_REQUIRED');
  f.db.close();
});

test('R12 local Pillow adapter fully decodes static JPEG and WebP source fixtures before PNG normalization', async () => {
  const images = pillowImagesBinding();
  for (const [mime, format] of [['image/jpeg', 'JPEG'], ['image/webp', 'WEBP']]) {
    const image = pillowFixture(format);
    const result = await normalizeImage({ images, source: new Blob([image]).stream(), sourceBytes: image.byteLength, sourceMime: mime, targetLongSide: 512, resizeConsent: true });
    assert.deepEqual(result.processing, { width: 512, height: 256 });
    assert.notDeepEqual(rgbaSamples(result.bytes).slice(0, 3), rgbaSamples(result.bytes).slice(4, 7));
  }
});

test('R12 normalizer accepts an ordinary static RGB PNG source before canonical RGBA normalization', async () => {
  const image = pillowFixture('PNG');
  assert.equal(image[24], 8, 'fixture is 8-bit');
  assert.equal(image[25], 2, 'fixture is ordinary RGB rather than canonical RGBA');
  const result = await normalizeImage({ images: pillowImagesBinding(), source: new Blob([image]).stream(), sourceBytes: image.byteLength, sourceMime: 'image/png', targetLongSide: 512, resizeConsent: true });
  assert.deepEqual(result.original, { width: 640, height: 320 });
  assert.deepEqual(result.processing, { width: 512, height: 256 });
  assert.equal(result.bytes[25], 6, 'normalized provider input remains canonical RGBA');
});

test('R12 normalizer accepts a valid RGB PNG emitted by the production image transformer', async () => {
  const image = pillowFixture('PNG');
  const base = pillowImagesBinding();
  const images = {
    info: base.info,
    input: () => ({ transform: ({ width, height }) => ({ output: () => ({ response: async () => new Response(pillowFixture('PNG', width, height)) }) }) })
  };
  const result = await normalizeImage({ images, source: new Blob([image]).stream(), sourceBytes: image.byteLength, sourceMime: 'image/png', targetLongSide: 512, resizeConsent: true });
  assert.equal(result.bytes[25], 2, 'fixture reproduces the production transformer RGB output');
  assert.deepEqual(result.processing, { width: 512, height: 256 });
});

test('R12 normalizer awaits the production Images output promise before requesting its response', async () => {
  const image = pillowFixture('PNG');
  const base = pillowImagesBinding();
  const images = {
    info: base.info,
    input: () => ({ transform: ({ width, height }) => ({ output: async () => ({ response: () => new Response(pillowFixture('PNG', width, height)) }) }) })
  };
  const result = await normalizeImage({ images, source: new Blob([image]).stream(), sourceBytes: image.byteLength, sourceMime: 'image/png', targetLongSide: 512, resizeConsent: true });
  assert.deepEqual(result.processing, { width: 512, height: 256 });
});

test('R12 normalizer accepts a valid multi-scan progressive static JPEG', async () => {
  const image = pillowFixture('JPEG', 64, 32, { progressive: true });
  assert.deepEqual(pillow('info', image), [64, 32], 'fixture must be a valid decodable progressive JPEG');
  const result = await normalizeImage({ images: pillowImagesBinding(), source: new Blob([image]).stream(), sourceBytes: image.byteLength, sourceMime: 'image/jpeg', targetLongSide: 512, resizeConsent: true });
  assert.deepEqual(result.processing, { width: 64, height: 32 });
});

test('R12 WebP prepare accepts codec-specific dimensions and persists a normalized quote', async () => {
  const f = fixture();
  await f.repo.ensureVisitor('webp-owner');
  f.db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('webp-google','webp-owner','google','webp-subject',1,1,1)");
  const app = createApp({
    store: f.repo,
    images: pillowImagesBinding(),
    assets: { putNormalized: async (id) => `normalized/${id}.png`, deleteObject: async () => {} },
    now: () => 1000,
  });
  const bytes = pillowFixture('WEBP', 640, 320);
  const form = new FormData();
  form.set('file', new Blob([bytes], { type: 'image/webp' }), 'fixture.webp');
  form.set('consent', 'true'); form.set('mode', 'free'); form.set('entitlement_version', 'r12_20260911');
  form.set('target_long_side', '512'); form.set('resize_consent', 'true');
  const response = await app.fetch(new Request('https://local.test/api/uploads/prepare', {
    method: 'POST', headers: { cookie: '__Host-fpr_session=webp-owner', 'Idempotency-Key': 'r12-webp-prepare-0001' }, body: form,
  }));
  assert.equal(response.status, 201, await response.clone().text());
  const quote = await response.json();
  assert.deepEqual(quote.original, { width: 640, height: 320 });
  assert.deepEqual(quote.processing, { width: 512, height: 256 });
  assert.equal((await f.repo.getR12Quote(quote.quote_id, 'webp-owner')).state, 'ready');
  f.db.close();
});

test('R12 provider output requires complete decoded bytes at exactly committed 2x dimensions', async () => {
  const images = pillowImagesBinding();
  await assert.rejects(validateProviderOutput({ images, bytes: new Uint8Array([1,2,3]), expectedOutput:{width:1024,height:1024} }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
  await assert.rejects(validateProviderOutput({ images: { info: async () => ({ width: 1024, height: 1024 }) }, bytes: new Uint8Array([0xff,0xd8,0xff,0xd9]), expectedOutput:{width:1024,height:1024} }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
  await assert.rejects(validateProviderOutput({ images, bytes: png(1023,1024), expectedOutput:{width:1024,height:1024} }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
  const accepted = await validateProviderOutput({ images, bytes: png(1024,1024), expectedOutput:{width:1024,height:1024} });
  assert.equal(accepted.mime,'image/png');
  const canonical = await validateProviderOutput({ images, bytes: png(1366,1024), expectedOutput:{width:1024,height:768}, declaredMime:'image/png' });
  assert.equal(canonical.mime,'image/png');
  assert.deepEqual(pillow('info', canonical.bytes), [1024,768]);
  await assert.rejects(validateProviderOutput({ images, bytes: png(1366,900), expectedOutput:{width:1024,height:768} }), (error) => error instanceof ImageNormalizationError && error.code === 'UPLOAD_REJECTED');
});

test('R12 rejects truncated or animated JPEG/WebP containers before normalization', async () => {
  const validOutput = png(2, 2); let transforms = 0;
  const permissiveBinding = {
    info: async () => ({ width: 2, height: 2 }),
    input: () => ({ transform: () => ({ output: () => ({ response: async () => { transforms += 1; return new Response(validOutput); } }) }) }),
  };
  const truncatedJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02]);
  await assert.rejects(normalizeImage({ images: permissiveBinding, source: new Blob([truncatedJpeg]).stream(), sourceBytes: truncatedJpeg.byteLength, sourceMime: 'image/jpeg', targetLongSide: 512, resizeConsent: true }), (error) => error.code === 'UPLOAD_REJECTED');
  const animatedWebp = new Uint8Array(30); animatedWebp.set(new TextEncoder().encode('RIFF'), 0); new DataView(animatedWebp.buffer).setUint32(4, animatedWebp.length - 8, true); animatedWebp.set(new TextEncoder().encode('WEBPVP8X'), 8); new DataView(animatedWebp.buffer).setUint32(16, 10, true); animatedWebp[20] = 0x02;
  await assert.rejects(normalizeImage({ images: permissiveBinding, source: new Blob([animatedWebp]).stream(), sourceBytes: animatedWebp.byteLength, sourceMime: 'image/webp', targetLongSide: 512, resizeConsent: true }), (error) => error.code === 'UPLOAD_REJECTED');
  assert.equal(transforms, 0, 'malformed containers must not reach transform');
});

test('R12 rejects JPEGs with truncated scan headers or empty entropy before normalization', async () => {
  let transforms = 0;
  const permissiveBinding = {
    info: async () => ({ width: 2, height: 2 }),
    input: () => ({ transform: () => ({ output: () => ({ response: async () => { transforms += 1; return new Response(png(2, 2)); } }) }) }),
  };
  // SOF0 is structurally present, but SOS is truncated before its length.
  const truncatedScan = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x02, 0x00, 0x02, 0x01, 0x01, 0x11, 0x00, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]);
  await assert.rejects(normalizeImage({ images: permissiveBinding, source: new Blob([truncatedScan]).stream(), sourceBytes: truncatedScan.byteLength, sourceMime: 'image/jpeg', targetLongSide: 512, resizeConsent: true }), (error) => error.code === 'UPLOAD_REJECTED');
  // A complete SOS header followed immediately by EOI has no decodable scan.
  const emptyScan = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x02, 0x00, 0x02, 0x01, 0x01, 0x11, 0x00, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xff, 0xd9]);
  await assert.rejects(normalizeImage({ images: permissiveBinding, source: new Blob([emptyScan]).stream(), sourceBytes: emptyScan.byteLength, sourceMime: 'image/jpeg', targetLongSide: 512, resizeConsent: true }), (error) => error.code === 'UPLOAD_REJECTED');
  assert.equal(transforms, 0, 'invalid JPEG scan data must not reach transform');
});

test('R12 provider output enforces the normalized byte ceiling before decode', async () => {
  await assert.rejects(validateProviderOutput({ images: { info: async () => ({ width: 1, height: 1 }) }, bytes: new Uint8Array(20 * 1024 * 1024 + 1), expectedOutput: { width: 1, height: 1 } }), (error) => error.code === 'UPLOAD_REJECTED');
});

test('R12 actual SQLite free dispatch reserves one active job and settles daily success once', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q','v',1,'h','r12_20260911','r12_pixels_v1','free',512,'a','b','normalized/q.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'j',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='b',cost_credits=0,free_principal_id='p',waiting_expires_at=999999");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('j',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const scheduler = new R12Scheduler(repo,{now:()=>864100,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100}});
  const [a,b] = await Promise.all([scheduler.claimFree('j'),scheduler.claimFree('j')]); assert.equal([a,b].filter(Boolean).length,1);
  assert.equal(db.prepare('SELECT count(*) n FROM free_success_holds').get().n,1);
  assert.equal(await scheduler.settleFree('j',{resultKey:'result.png'}),true);
  assert.equal(db.prepare("SELECT state FROM jobs WHERE job_id='j'").get().state,'succeeded'); assert.equal(db.prepare('SELECT successes FROM free_daily_capacity').get().successes,1);
  db.close();
});

test('R12 free admission permits the 200th success hold but atomically rejects a 201st', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q','v',1,'h','r12_20260911','r12_pixels_v1','free',512,'a','b','normalized/q.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'j',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='b',cost_credits=0,free_principal_id='p',waiting_expires_at=999999");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('j',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  let now = 864100; const day = utcDayStart(now);
  const scheduler = new R12Scheduler(repo,{now:()=>now,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:300,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:1000,maxReservedUsdMicrosPerUtcDay:1000}});
  db.exec(`INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(${day},199)`);
  assert.ok(await scheduler.claimFree('j'), '199 settled successes leaves one final success hold');
  assert.equal(await scheduler.settleFree('j',{resultKey:'result.png'}),true);
  assert.equal(db.prepare(`SELECT successes FROM free_daily_capacity WHERE utc_day_start=${day}`).get().successes,200);
  now += 90;

  await repo.ensureVisitor('v2');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google2','v2','google','subject2',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p2','google','google2')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q2','v2',1,'h2','r12_20260911','r12_pixels_v1','free',512,'c','d','normalized/q2.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'j2',visitor_id:'v2',state:'queued',input_object_key:'normalized/q2.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q2',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='d',cost_credits=0,free_principal_id='p2',waiting_expires_at=999999 WHERE job_id='j2'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('j2',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  assert.equal(await scheduler.claimFree('j2'),null, 'a 201st unresolved success hold must not be admitted');
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='j2'").get().state,'pending');
  assert.equal(db.prepare("SELECT state FROM jobs WHERE job_id='j2'").get().state,'queued');
  db.close();
});

test('R12 free settlement creates and increments the UTC settlement-day capacity row atomically', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q','v',1,'h','r12_20260911','r12_pixels_v1','free',512,'a','b','normalized/q.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'j',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='b',cost_credits=0,free_principal_id='p',waiting_expires_at=999999");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('j',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  let now = 864100;
  const scheduler = new R12Scheduler(repo,{now:()=>now,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100}});
  assert.ok(await scheduler.claimFree('j'));
  now = 172801;
  assert.equal(await scheduler.settleFree('j',{resultKey:'result.png'}),true);
  assert.deepEqual(db.prepare('SELECT utc_day_start,successes FROM free_daily_capacity ORDER BY utc_day_start').all().map(({ utc_day_start, successes }) => ({ utc_day_start, successes })), [{utc_day_start:172800,successes:1},{utc_day_start:864000,successes:0}]);
  assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n,0);
  db.close();
});

test('R12 free dispatch fails closed when the durable USD ceiling would be exceeded', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q','v',1,'h','r12_20260911','r12_pixels_v1','free',512,'a','b','normalized/q.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'j',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='b',cost_credits=0,free_principal_id='p',waiting_expires_at=999999");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('j',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const scheduler = new R12Scheduler(repo,{now:()=>864100,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:9,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:8,maxReservedUsdMicrosPerUtcDay:8}});
  assert.equal(await scheduler.claimFree('j'),null);
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='j'").get().state,'pending');
  assert.equal(db.prepare('SELECT count(*) n FROM generation_attempts').get().n,0);
  assert.equal(db.prepare('SELECT active_free_job_id FROM restore_scheduler').get().active_free_job_id,null);
  db.close();
});

test('R12 durable free queue claims before one synthetic provider submission and settles immediately', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q','v',1,'h','r12_20260911','r12_pixels_v1','free',512,'a','b','normalized/q.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'j',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='b',cost_credits=0,free_principal_id='p',waiting_expires_at=999999");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('j',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const scheduler = new R12Scheduler(repo,{now:()=>864100,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100}});
  let submits = 0; let acked = 0; const source = png(512,512);
  const result = await processQueueMessage({body:{job_id:'j',visitor_id:'v'},ack:()=>{acked+=1;}},{R12_SCHEDULER:scheduler,REPOSITORY:repo,INPUT_BUCKET:{get:async()=>({arrayBuffer:async()=>source.buffer})},OUTPUT_BUCKET:{put:async()=>{},get:async()=>({})},OUTPUT_IMAGES:localImagesBinding(),MODERATION:{check:async()=>({flagged:false})},PROVIDER:{submit:async()=>{submits+=1;return {request_id:'synthetic_r12_request',state:'queued'};},status:async()=>({state:'succeeded',raw_status:'succeeded'}),result:async()=>({bytes:png(1024,1024)})},NOW:()=>0});
  assert.equal(result.state,'succeeded'); assert.equal(submits,1); assert.equal(acked,1);
  assert.equal(db.prepare("SELECT state FROM jobs WHERE job_id='j'").get().state,'succeeded');
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='j'").get().state,'delivered');
  assert.equal(db.prepare('SELECT successes FROM free_daily_capacity').get().successes,1);
  db.close();
});

test('R12 prepare/confirm uses normalized private bytes and atomically creates an outbox job', async () => {
  const f = fixture(); f.now(1000); await f.repo.ensureVisitor('v'); const written = new Map();
  f.db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs_r12','v','pack_small','price_r12','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  f.db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('lot_r12','cs_r12','v',1,999999,'pi_r12',299,'usd',150,150,0,0,0,0,0,'active',1)");
  f.db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='v'");
  const images = { info: async (stream) => { const bytes = await new Response(stream).bytes(); return { width:new DataView(bytes.buffer,bytes.byteOffset).getUint32(16), height:new DataView(bytes.buffer,bytes.byteOffset).getUint32(20) }; }, input: () => ({ transform: ({width,height}) => ({ output: () => ({ response: async () => new Response(png(width,height)) }) }) }) };
  const app = createApp({ store:f.repo,images,assets:{putNormalized:async (id,_owner,bytes) => { written.set(id,bytes); return `normalized/${id}.png`; },deleteObject:async()=>{}},queue:{send:async()=>{}},now:()=>1000000 });
  const form = new FormData(); form.set('file',new Blob([png(1025,512)],{type:'image/png'}),'fixture.png'); form.set('consent','true'); form.set('mode','paid'); form.set('entitlement_version','r12_20260911'); form.set('target_long_side','1024'); form.set('resize_consent','true');
  const prepared = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-prepare-idempotency-001'},body:form})); assert.equal(prepared.status,201); const quote = await prepared.json();
  assert.deepEqual(Object.keys(quote).sort(), ['catalog_version','cost_credits','created_at','expected_output','expires_at','mode','normalized_sha256','original','processing','quote_id','quote_version','resize_consent','resized','restoration_type','retention_deadline_at','spec_version','standard_equivalent']);
  assert.equal(quote.cost_credits,1); assert.equal(written.size,1); assert.equal((await f.repo.getR12Quote(quote.quote_id,'v')).state,'ready');
  const confirmed = await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-confirm-idempotency-001','content-type':'application/json'},body:JSON.stringify({quote_id:quote.quote_id,quote_version:1,confirm:true})})); assert.equal(confirmed.status,202); const confirmation = await confirmed.clone().json();
  assert.deepEqual(Object.keys(confirmation).sort(), ['cancelable','catalog_version','completed_at','cost_credits','created_at','debit_outcome','error_code','expected_output','job_id','mode','phase','poll_after_ms','processing','reconciliation_required','reservation_state','restoration_type','result_available','retention_deadline_at','retry_count','retryable','spec_version','state','waiting_expires_at']);
  assert.equal(confirmation.state, 'queued'); assert.equal(confirmation.phase, 'waiting'); assert.equal(confirmation.reservation_state, 'reserved'); assert.equal(confirmation.result_available, false);
  assert.equal(f.db.prepare('SELECT count(*) n FROM generation_outbox').get().n,1);
  const replayedConfirm = await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-confirm-idempotency-001','content-type':'application/json'},body:JSON.stringify({quote_id:quote.quote_id,quote_version:1,confirm:true})}));
  assert.equal(replayedConfirm.status,202); assert.deepEqual(await replayedConfirm.json(), await confirmed.clone().json()); assert.equal(f.db.prepare('SELECT count(*) n FROM jobs').get().n,1); assert.equal(f.db.prepare('SELECT count(*) n FROM generation_outbox').get().n,1);
  const secondForm = new FormData(); secondForm.set('file',new Blob([png(512,512)],{type:'image/png'}),'fixture.png'); secondForm.set('consent','true'); secondForm.set('mode','paid'); secondForm.set('entitlement_version','r12_20260911'); secondForm.set('target_long_side','1024'); secondForm.set('resize_consent','false');
  const secondPrepared = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-confirm-body-prepare-0002'},body:secondForm}));
  assert.equal(secondPrepared.status, 201);
  const secondQuote = await secondPrepared.json();
  const mismatchedReplay = await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-confirm-idempotency-001','content-type':'application/json'},body:JSON.stringify({quote_id:secondQuote.quote_id,quote_version:1,confirm:true})}));
  assert.equal(mismatchedReplay.status,409, 'an idempotency key cannot replay a different R12 confirmation body');
  assert.equal(f.db.prepare('SELECT count(*) n FROM jobs').get().n,1);
  assert.equal(f.db.prepare('SELECT count(*) n FROM generation_outbox').get().n,1);
  const duplicateConfirm = await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-confirm-idempotency-002','content-type':'application/json'},body:JSON.stringify({quote_id:quote.quote_id,quote_version:1,confirm:true})})); assert.equal(duplicateConfirm.status,402); assert.equal(f.db.prepare('SELECT count(*) n FROM jobs').get().n,1); assert.equal(f.db.prepare('SELECT count(*) n FROM generation_outbox').get().n,1);
  const resumed = []; const scheduler = new R12Scheduler(f.repo,{now:()=>1000,budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100},paidBudget:{policyVersion:'synthetic_paid_fixture',reserveUsdMicros:1,maxReservedUsdMicrosTotal:100,maxAttempts:10}});
  assert.deepEqual(await scheduler.recoverOutbox({enqueue:async (message)=>resumed.push(message)}),{scanned:1,enqueued:1,unavailable:false});
  assert.equal(resumed[0].job_id,confirmation.job_id);
  const results = new Map(); let submits = 0;
  const consumed = await processQueueMessage({ body: resumed[0], ack() {} }, {
    R12_SCHEDULER: scheduler, REPOSITORY: f.repo,
    GENERATION_POLICY: { maxGlobalSubmits: 10, maxVisitorSubmits: 10, windowSeconds: 3600, maxInputPixels: 16_777_216 },
    INPUT_BUCKET: { get: async () => ({ arrayBuffer: async () => written.get(quote.quote_id).buffer }) },
    OUTPUT_BUCKET: { put: async (key, bytes) => results.set(key, bytes), get: async (key) => results.has(key) ? {} : null },
    OUTPUT_IMAGES: images, MODERATION: { check: async () => ({ flagged: false }) },
    PROVIDER: { submit: async () => { submits += 1; return { request_id: 'r12-actual-request', state: 'queued' }; }, status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }), result: async () => ({ bytes: png(2048,1024) }) },
  });
  assert.equal(consumed.state, 'succeeded'); assert.equal(submits, 1);
  const succeeded = await app.fetch(new Request(`https://local.test/api/jobs/${confirmation.job_id}`, { headers: { cookie: '__Host-fpr_session=v' } }));
  assert.equal(succeeded.status, 200, await succeeded.clone().text());
  const jobEnvelope = await succeeded.json();
  assert.deepEqual(Object.keys(jobEnvelope).sort(), ['cancelable','catalog_version','completed_at','cost_credits','created_at','debit_outcome','error_code','expected_output','job_id','mode','phase','poll_after_ms','processing','reconciliation_required','reservation_state','restoration_type','result_available','retention_deadline_at','retry_count','retryable','spec_version','state','waiting_expires_at']);
  assert.equal(jobEnvelope.state, 'succeeded'); assert.equal(jobEnvelope.phase, 'complete'); assert.equal(jobEnvelope.reservation_state, 'settled'); assert.equal(jobEnvelope.result_available, true);
  const sameKeyRetry = await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-confirm-idempotency-001','content-type':'application/json'},body:JSON.stringify({quote_id:quote.quote_id,quote_version:1,confirm:true})}));
  assert.equal(sameKeyRetry.status, 202); assert.deepEqual(await sameKeyRetry.json(), confirmation, 'a same-key HTTP retry after settlement is read-only');
  assert.equal(f.db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(confirmation.job_id).n, 1);
  assert.equal(f.db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(confirmation.job_id).state, 'delivered');
  assert.deepEqual({ ...f.db.prepare("SELECT status,submission_started FROM generation_reservations WHERE job_id=?").get(confirmation.job_id) }, { status: 'settled', submission_started: 1 });
  assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='lot_r12'").get() }, { credits_remaining: 149, credits_used: 1, credits_job_reserved: 0 });
  f.db.close();
});

test('R12 same confirmation key replays its original receipt while a real paid consumer is pending or reconciling, without another submit, attempt, outbox, settlement, or hold release', async () => {
  const f = fixture(); f.now(1000); const { repo, db } = f; await repo.ensureVisitor('pending-owner');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('pending-cs','pending-owner','pack_small','pending-price','payment','r12_20260911','r12_pixels_v1',299,5,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('pending-lot','pending-cs','pending-owner',1,999999,'pending-pi',299,'usd',5,5,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=5 WHERE visitor_id='pending-owner'");
  const written = new Map();
  const images = { info: async (stream) => { const bytes = await new Response(stream).bytes(); return { width:new DataView(bytes.buffer,bytes.byteOffset).getUint32(16), height:new DataView(bytes.buffer,bytes.byteOffset).getUint32(20) }; }, input: () => ({ transform: ({width,height}) => ({ output: () => ({ response: async () => new Response(png(width,height)) }) }) }) };
  const app = createApp({ store:repo, images, assets:{putNormalized:async(id,_owner,bytes)=>{written.set(id,bytes);return `normalized/${id}.png`;},deleteObject:async()=>{}}, queue:{send:async()=>{}}, now:()=>1000000 });
  const form = new FormData(); form.set('file',new Blob([png(512,512)],{type:'image/png'}),'fixture.png'); form.set('consent','true'); form.set('mode','paid'); form.set('entitlement_version','r12_20260911'); form.set('target_long_side','1024'); form.set('resize_consent','false');
  const prepared = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=pending-owner','Idempotency-Key':'r12-pending-prepare-key-0001'},body:form}));
  assert.equal(prepared.status,201); const quote = await prepared.json();
  const confirmationBody = {quote_id:quote.quote_id,quote_version:1,confirm:true};
  const confirmRequest = () => new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=pending-owner','Idempotency-Key':'r12-pending-confirm-key-0001','content-type':'application/json'},body:JSON.stringify(confirmationBody)});
  const confirmed = await app.fetch(confirmRequest()); assert.equal(confirmed.status,202); const original = await confirmed.json();
  let clock = 0; let submits = 0; let replayDuringPending = null; let getDuringPending = null;
  const scheduler = new R12Scheduler(repo,{now:()=>1000,randomUUID:()=>crypto.randomUUID(),paidBudget:{policyVersion:'pending-fixture',reserveUsdMicros:1,maxReservedUsdMicrosTotal:100,maxAttempts:10}});
  const env = {
    R12_SCHEDULER:scheduler, REPOSITORY:repo, GENERATION_POLICY:{maxGlobalSubmits:10,maxVisitorSubmits:10,windowSeconds:3600,maxInputPixels:16_777_216},
    INPUT_BUCKET:{get:async()=>({arrayBuffer:async()=>written.get(quote.quote_id).buffer})}, MODERATION:{check:async()=>({flagged:false})},
    PROVIDER:{ submit:async()=>{submits+=1;return {request_id:'pending-provider-request',state:'queued'};}, status:async()=>{
      if (!replayDuringPending) {
        const replay = await app.fetch(confirmRequest()); assert.equal(replay.status,202); replayDuringPending = await replay.json();
        const current = await app.fetch(new Request(`https://local.test/api/jobs/${original.job_id}`,{headers:{cookie:'__Host-fpr_session=pending-owner'}})); assert.equal(current.status,200); getDuringPending = await current.json();
      }
      return {state:'queued',raw_status:'queued'};
    }, result:async()=>({bytes:png(1024,1024)})}, NOW:()=>clock, SLEEP:async()=>{clock+=120000;},
  };
  const unknown = await processQueueMessage({body:{job_id:original.job_id,visitor_id:'pending-owner'},ack(){}},env);
  assert.deepEqual(replayDuringPending,original,'HTTP replay is the original confirmation response, not a current-state overwrite');
  assert.deepEqual({state:getDuringPending.state,phase:getDuringPending.phase},{state:'processing',phase:'restoring'},'GET exposes the current provider-pending envelope');
  assert.equal(unknown.error_code,'GENERATION_OUTCOME_UNKNOWN'); assert.equal(submits,1);
  const replayAfterUnknown = await app.fetch(confirmRequest()); assert.equal(replayAfterUnknown.status,202); assert.deepEqual(await replayAfterUnknown.json(),original);
  const redelivery = await processQueueMessage({body:{job_id:original.job_id,visitor_id:'pending-owner'},ack(){}},env);
  assert.equal(redelivery.error_code,'GENERATION_OUTCOME_UNKNOWN');
  assert.equal(submits,1); assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(original.job_id).n,1);
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(original.job_id).state,'delivered');
  assert.deepEqual({ ...db.prepare("SELECT status,submission_started FROM generation_reservations WHERE job_id=?").get(original.job_id) },{status:'unknown',submission_started:1});
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='pending-lot'").get() },{credits_remaining:5,credits_used:0,credits_job_reserved:1});
  assert.equal(db.prepare("SELECT count(*) AS n FROM credit_transactions WHERE job_id=?").get(original.job_id).n,0);
  db.close();
});

test('R12 prepare rejects unknown multipart fields and replays the same quote for an idempotent key', async () => {
  const f = fixture(); f.now(1000); await f.repo.ensureVisitor('v'); const written = new Map();
  const images = { info: async (stream) => { const bytes = await new Response(stream).arrayBuffer(); return { width:new DataView(bytes).getUint32(16), height:new DataView(bytes).getUint32(20) }; }, input: () => ({ transform: ({width,height}) => ({ output: () => ({ response: async () => new Response(png(width,height)) }) }) }) };
  const app = createApp({ store:f.repo,images,assets:{putNormalized:async (id,_owner,bytes) => { written.set(id,bytes); return `normalized/${id}.png`; },deleteObject:async()=>{}},now:()=>1000000 });
  const extra = new FormData(); extra.set('file',new Blob([png(512,512)],{type:'image/png'}),'fixture.png'); extra.set('consent','true'); extra.set('mode','paid'); extra.set('entitlement_version','r12_20260911'); extra.set('target_long_side','1024'); extra.set('resize_consent','false'); extra.set('unexpected','reject-me');
  const rejected = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-extra-field-0001'},body:extra}));
  assert.equal(rejected.status,400); assert.equal((await rejected.json()).error_code,'INVALID_REQUEST'); assert.equal(written.size,0);
  const makeForm = () => { const form = new FormData(); form.set('file',new Blob([png(512,512)],{type:'image/png'}),'fixture.png'); form.set('consent','true'); form.set('mode','paid'); form.set('entitlement_version','r12_20260911'); form.set('target_long_side','1024'); form.set('resize_consent','false'); return form; };
  const headers = { cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-prepare-replay-0001' };
  const first = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers,body:makeForm()}));
  const firstBody = await first.json();
  const second = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers,body:makeForm()}));
  assert.equal(first.status,201); assert.equal(second.status,201); assert.deepEqual(await second.json(),firstBody);
  assert.equal(written.size,1); assert.equal(f.db.prepare('SELECT count(*) AS n FROM restoration_quotes').get().n,1);
  f.db.close();
});

test('R12 prepare rejects non-enumerated multipart values before normalization, quote, or object writes', async () => {
  for (const scenario of [
    { name: 'resize consent', changes: { resize_consent: 'banana' } },
    { name: 'target representation', changes: { target_long_side: '5.12e2' } },
    { name: 'free legacy cross-version', changes: { entitlement_version: 'legacy_r11' } },
  ]) {
    const f = fixture();
    try {
      await f.repo.ensureVisitor('strict-prepare-owner');
      f.db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('strict-prepare-google','strict-prepare-owner','google','strict-prepare-subject',1,1,1)");
      let normalizedWrites = 0;
      const app = createApp({
        store: f.repo,
        images: localImagesBinding(),
        assets: { putNormalized: async () => { normalizedWrites += 1; return 'normalized/unreachable.png'; }, deleteObject: async () => {} },
        now: () => 1_000_000,
      });
      const form = new FormData();
      form.set('file', new Blob([png(64, 32)], { type: 'image/png' }), 'fixture.png');
      for (const [key, value] of Object.entries({ consent:'true', mode:'free', entitlement_version:'r12_20260911', target_long_side:'512', resize_consent:'false', ...scenario.changes })) form.set(key, value);
      const response = await app.fetch(new Request('https://local.test/api/uploads/prepare', {
        method: 'POST', headers: { cookie:'__Host-fpr_session=strict-prepare-owner', 'Idempotency-Key':`r12-strict-prepare-${scenario.name}-0001` }, body: form,
      }));
      assert.equal(response.status, 400, scenario.name);
      assert.equal((await response.json()).error_code, 'INVALID_REQUEST');
      assert.equal(normalizedWrites, 0, `${scenario.name} must not normalize or write an object`);
      assert.equal(f.db.prepare('SELECT count(*) AS n FROM restoration_quotes').get().n, 0, `${scenario.name} must not create a quote`);
    } finally { f.db.close(); }
  }
});

test('R12 prepare strict-wire matrix rejects raw multipart names, nested values, duplicate members, and mode/version/target combinations before any write', async () => {
  const cases = [
    { name: 'unknown field', append: (form) => form.append('unexpected', 'x') },
    { name: 'nested field name', append: (form) => form.append('mode[value]', 'paid') },
    { name: 'nested target value', append: (form) => form.append('target_long_side', JSON.stringify({ value: 512 })) },
    { name: 'file typed scalar', append: (form) => form.set('file', 'not-a-file') },
    { name: 'boolean typed file', append: (form) => form.set('resize_consent', new Blob(['false'], { type: 'text/plain' }), 'false.txt') },
    { name: 'duplicate mode', append: (form) => form.append('mode', 'paid') },
    { name: 'free paid target', append: (form) => form.set('target_long_side', '1024') },
    { name: 'paid free target', append: (form) => { form.set('mode', 'paid'); form.set('target_long_side', '512'); } },
  ];
  for (const scenario of cases) {
    const f = fixture();
    try {
      await f.repo.ensureVisitor('strict-wire-owner');
      f.db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('strict-wire-google','strict-wire-owner','google','strict-wire-subject',1,1,1)");
      let normalizedWrites = 0;
      const app = createApp({
        store: f.repo,
        images: localImagesBinding(),
        assets: { putNormalized: async () => { normalizedWrites += 1; return 'normalized/unreachable.png'; }, deleteObject: async () => {} },
        now: () => 1_000_000,
      });
      const form = new FormData();
      form.set('file', new Blob([png(64, 32)], { type: 'image/png' }), 'fixture.png');
      form.set('consent', 'true'); form.set('mode', 'free'); form.set('entitlement_version', 'r12_20260911');
      form.set('target_long_side', '512'); form.set('resize_consent', 'false');
      scenario.append(form);
      const response = await app.fetch(new Request('https://local.test/api/uploads/prepare', {
        method: 'POST', headers: { cookie: '__Host-fpr_session=strict-wire-owner', 'Idempotency-Key': `r12-strict-wire-${scenario.name.padEnd(20, 'x').slice(0, 20)}` }, body: form,
      }));
      assert.equal(response.status, 400, scenario.name);
      assert.equal((await response.json()).error_code, 'INVALID_REQUEST', scenario.name);
      assert.equal(normalizedWrites, 0, `${scenario.name} must not write a normalized object`);
      assert.equal(f.db.prepare('SELECT count(*) AS n FROM restoration_quotes').get().n, 0, `${scenario.name} must not create a quote`);
    } finally { f.db.close(); }
  }
});

test('R12 prepare isolates legacy paid sentinel instead of reinterpreting it as a pixel quote', async () => {
  const f = fixture(); await f.repo.ensureVisitor('v');
  let normalized = 0;
  const app = createApp({
    store: f.repo,
    images: { info: async () => { normalized += 1; return { width: 512, height: 512 }; }, input: () => { normalized += 1; return null; } },
    assets: { putNormalized: async () => { normalized += 1; return 'normalized/legacy.png'; } },
    now: () => 1000,
  });
  const form = new FormData();
  form.set('file', new Blob([png(512, 512)], { type: 'image/png' }), 'fixture.png');
  form.set('consent', 'true'); form.set('mode', 'paid'); form.set('entitlement_version', 'legacy_r11');
  form.set('target_long_side', 'legacy'); form.set('resize_consent', 'false');
  const response = await app.fetch(new Request('https://local.test/api/uploads/prepare', {
    method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': 'r12-legacy-review-0001' }, body: form,
  }));
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error_code, 'LEGACY_SPEC_REVIEW_REQUIRED');
  assert.equal(normalized, 0);
  f.db.close();
});

test('R12 paid prepare and confirm with zero exact-version balance reject before quote, job, reservation, outbox, or attempt creation', async () => {
  const f = fixture(); f.now(1000); await f.repo.ensureVisitor('v'); const written = new Map();
  const images = { info: async (stream) => { const bytes = await new Response(stream).bytes(); return { width:new DataView(bytes.buffer,bytes.byteOffset).getUint32(16), height:new DataView(bytes.buffer,bytes.byteOffset).getUint32(20) }; }, input: () => ({ transform: ({width,height}) => ({ output: () => ({ response: async () => new Response(png(width,height)) }) }) }) };
  const app = createApp({ store:f.repo,images,assets:{putNormalized:async (id,_owner,bytes) => { written.set(id,bytes); return `normalized/${id}.png`; },deleteObject:async()=>{}},normalizationBudget:{policyVersion:'zero-balance-fixture',maxAttemptsGlobal:10,maxAttemptsPerPrincipalWindow:10,windowSeconds:3600,reserveUsdMicros:1,maxReservedUsdMicrosTotal:10},now:()=>1000000 });
  const form = new FormData(); form.set('file',new Blob([png(512,512)],{type:'image/png'}),'fixture.png'); form.set('consent','true'); form.set('mode','paid'); form.set('entitlement_version','r12_20260911'); form.set('target_long_side','1024'); form.set('resize_consent','false');
  const prepared = await app.fetch(new Request('https://local.test/api/uploads/prepare',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-zero-prepare-0001'},body:form}));
  assert.equal(prepared.status,402); assert.equal((await prepared.json()).error_code,'INSUFFICIENT_CREDITS');
  assert.equal(written.size,0);
  assert.equal(f.db.prepare('SELECT count(*) n FROM restoration_quotes').get().n,0);
  assert.equal(f.db.prepare('SELECT count(*) n FROM generation_reservations').get().n,0);
  assert.equal(f.db.prepare('SELECT count(*) n FROM generation_attempts').get().n,0);
  assert.equal(f.db.prepare('SELECT count(*) n FROM jobs').get().n,0); assert.equal(f.db.prepare('SELECT count(*) n FROM generation_outbox').get().n,0);
  f.db.close();
});

test('R12 expiry deletes assets without erasing an externally submitted provider audit id', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  await repo.saveJob({ job_id: 'expired_r12', visitor_id: 'v', state: 'processing', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 512, input_height: 512, provider_request_id: 'synthetic_provider_request', retention_deadline_at: 1 });
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='reconciling',provider_request_id='synthetic_provider_request',error_code='GENERATION_OUTCOME_UNKNOWN' WHERE job_id='expired_r12'");
  assert.equal(await repo.markRetentionExpired('expired_r12', 2), true);
  const expired = await repo.getJob('expired_r12', 'v');
  assert.equal(expired.state, 'expired');
  assert.equal(expired.provider_request_id, 'synthetic_provider_request');
  assert.equal(expired.error_code, 'GENERATION_OUTCOME_UNKNOWN');
  f.db.close();
});

test('R12 paid durable outbox recovery works with only the explicit paid budget', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  await repo.saveJob({ job_id: 'paid_recovery', visitor_id: 'v', state: 'queued', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 1024, input_height: 512, retention_deadline_at: 999999 });
  db.exec("UPDATE jobs SET phase='waiting',cost_credits=5 WHERE job_id='paid_recovery'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('paid_recovery',0,'paid',0,999999,'pending')");
  const resumed = [];
  const scheduler = new R12Scheduler(repo, { now: () => 1000, paidBudget: { policyVersion: 'synthetic_paid_fixture', reserveUsdMicros: 1, maxReservedUsdMicrosTotal: 100, maxAttempts: 10 } });
  assert.deepEqual(await scheduler.recoverOutbox({ enqueue: async (message) => resumed.push(message) }), { scanned: 1, enqueued: 1, unavailable: false });
  assert.deepEqual(resumed.map((message) => message.job_id), ['paid_recovery']);
  f.db.close();
});

test('R12 expired paid claim cannot strand the singleton provider slot', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  await repo.saveJob({ job_id: 'paid_expired_claim', visitor_id: 'v', state: 'queued', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 1024, input_height: 512, retention_deadline_at: 999999 });
  db.exec("UPDATE jobs SET phase='waiting',cost_credits=5,catalog_version='r12_20260911',spec_version='r12_pixels_v1',normalized_sha256='hash' WHERE job_id='paid_expired_claim'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('paid_expired_claim',0,'paid',0,999,'pending')");
  const scheduler = new R12Scheduler(repo, { now: () => 1000, paidBudget: { policyVersion: 'synthetic_paid_fixture', reserveUsdMicros: 1, maxReservedUsdMicrosTotal: 100, maxAttempts: 10 } });
  assert.equal(await scheduler.claimPaid('paid_expired_claim'), null);
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid_expired_claim'").get().state, 'pending');
  assert.equal(db.prepare('SELECT count(*) AS n FROM generation_attempts').get().n, 0);
  assert.equal(db.prepare('SELECT active_provider_job_id FROM restore_scheduler').get().active_provider_job_id, null);
  f.db.close();
});

test('R12 scheduler gives an eligible durable free job a turn after four paid claims', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('free_q','v',1,'free','r12_20260911','r12_pixels_v1','free',512,'a','freehash','normalized/free.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed'),('paid_q','v',1,'paid','r12_20260911','r12_pixels_v1','paid',1024,'c','paidhash','normalized/paid.png',1024,512,1024,512,1,5,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'free_j',visitor_id:'v',state:'queued',input_object_key:'normalized/free.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  await repo.saveJob({job_id:'paid_j',visitor_id:'v',state:'queued',input_object_key:'normalized/paid.png',input_mime:'image/png',input_width:1024,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='free_q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='freehash',cost_credits=0,free_principal_id='p',waiting_expires_at=999999 WHERE job_id='free_j'");
  db.exec("UPDATE jobs SET quote_id='paid_q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='paidhash',cost_credits=5,waiting_expires_at=999999 WHERE job_id='paid_j'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('free_j',0,'free',0,999999,'pending'),('paid_j',0,'paid',0,999999,'pending')");
  db.exec('UPDATE restore_scheduler SET waiting_free_count=1,paid_burst=4');
  const scheduler = new R12Scheduler(repo,{now:()=>1000,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100},paidBudget:{policyVersion:'synthetic_paid_fixture',reserveUsdMicros:1,maxReservedUsdMicrosTotal:100,maxAttempts:10}});
  assert.equal(await scheduler.claimPaid('paid_j'),null);
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid_j'").get().state,'pending');
  assert.ok(await scheduler.claimFree('free_j'));
  assert.equal(db.prepare('SELECT paid_burst FROM restore_scheduler').get().paid_burst,0);
  db.close();
});

async function seedPaidRoutingFixture(f, suffix) {
  const { repo, db } = f; const paidOwner = `paid-routing-${suffix}`; const freeOwner = `free-routing-${suffix}`;
  await repo.ensureVisitor(paidOwner); await repo.ensureVisitor(freeOwner);
  db.exec(`
    INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('routing-session-${suffix}','${paidOwner}','pack_small','routing-price-${suffix}','payment','r12_20260911','r12_pixels_v1',299,5,'usd',1);
    INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('routing-lot-${suffix}','routing-session-${suffix}','${paidOwner}',1,999999,'routing-pi-${suffix}',299,'usd',5,5,0,0,0,0,0,'active',1);
    UPDATE visitors SET credits_balance=5 WHERE visitor_id='${paidOwner}';
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('routing-paid-q-${suffix}','${paidOwner}',1,'routing-paid-hash-${suffix}','r12_20260911','r12_pixels_v1','paid',1024,'routing-paid-raw-${suffix}','routing-paid-normalized-${suffix}','normalized/routing-paid-${suffix}.png',1024,512,1024,512,1,5,0,'fixture',1,999999,999999,'ready');
    INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('routing-google-${suffix}','${freeOwner}','google','routing-subject-${suffix}',1,1,1);
    INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('routing-free-principal-${suffix}','google','routing-google-${suffix}');
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('routing-free-q-${suffix}','${freeOwner}',1,'routing-free-hash-${suffix}','r12_20260911','r12_pixels_v1','free',512,'routing-free-raw-${suffix}','routing-free-normalized-${suffix}','normalized/routing-free-${suffix}.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','routing-free-job-${suffix}');
  `);
  assert.ok(await repo.consumeR12Quote(`routing-paid-q-${suffix}`, paidOwner, { job_id:`routing-paid-job-${suffix}`, retention_deadline_at:999999, waiting_expires_at:999999 }));
  await repo.saveJob({ job_id:`routing-free-job-${suffix}`, visitor_id:freeOwner, state:'queued', input_object_key:`normalized/routing-free-${suffix}.png`, input_mime:'image/png', input_width:512, input_height:512, retention_deadline_at:999999 });
  db.exec(`
    UPDATE jobs SET quote_id='routing-free-q-${suffix}',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='routing-free-normalized-${suffix}',cost_credits=0,free_principal_id='routing-free-principal-${suffix}',waiting_expires_at=999999 WHERE job_id='routing-free-job-${suffix}';
    INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('routing-free-job-${suffix}',0,'free',0,999999,'pending');
    UPDATE restore_scheduler SET waiting_free_count=1,paid_burst=4;
  `);
  return { paidOwner, paidJob:`routing-paid-job-${suffix}`, freeJob:`routing-free-job-${suffix}` };
}

test('R12 free admission takes its UTC day, TTL, and cooldown decisions from one mutation clock', async () => {
  const budget = { policyVersion:'free-mutation-clock-budget', freeReserveUsdMicros:1, maxFreeAttemptsPerUtcDay:100, maxFreeAttemptsPerPrincipalWindow:2, principalWindowSeconds:3600, maxReservedUsdMicrosTotal:100, maxReservedUsdMicrosPerUtcDay:100 };
  for (const scenario of [
    { name:'cooldown-ends', readNow:999, mutationNow:1000, prepare(f) { f.db.exec("UPDATE free_principals SET next_eligible_at=1000 WHERE principal_id='routing-free-principal-cooldown-ends'"); }, expected:true },
    { name:'utc-day-resets', readNow:86399, mutationNow:86400, prepare(f, seeded) { f.db.exec("INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('free_global',0,'provider',100,100)"); }, expected:true },
    { name:'waiting-ttl-expires', readNow:864100, mutationNow:864101, prepare(f, seeded) { f.db.exec(`UPDATE generation_outbox SET expires_at=864101 WHERE job_id='${seeded.freeJob}'`); }, expected:false },
  ]) {
    const f = fixture(); const seeded = await seedPaidRoutingFixture(f, scenario.name);
    try {
      scenario.prepare(f, seeded);
      let calls = 0;
      const scheduler = new R12Scheduler(f.repo, { now:() => (calls++ === 0 ? scenario.readNow : scenario.mutationNow), randomUUID:()=>crypto.randomUUID(), budget });
      assert.equal(Boolean(await scheduler.claimFree(seeded.freeJob)), scenario.expected, scenario.name);
      assert.equal(f.db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(seeded.freeJob).n, scenario.expected ? 1 : 0, `${scenario.name} must create exactly its expected durable attempt count`);
      assert.equal(f.db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(seeded.freeJob).state, scenario.expected ? 'claimed' : 'pending');
      assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE visitor_id=?").get(seeded.paidOwner) }, { credits_remaining:5, credits_used:0, credits_job_reserved:5 }, 'a free admission boundary must conserve unrelated paid consumer reservations');
      if (scenario.expected) assert.equal(f.db.prepare("SELECT attempts FROM safety_budget_counters WHERE scope='free_global' AND window_start=? AND action='provider'").get(scenario.mutationNow - (scenario.mutationNow % 86400)).attempts, 1, `${scenario.name} must reserve only the mutation-day free budget`);
      else assert.equal(f.db.prepare("SELECT count(*) AS n FROM safety_budget_counters WHERE action='provider'").get().n, 0, 'rejected TTL work must not reserve any provider budget');
    } finally { f.db.close(); }
  }
});

test('R12 paid/free fairness uses the same mutation clock for eligible and unavailable cross-window free work', async () => {
  const freeBudget = { policyVersion:'paid-free-mutation-clock-budget', freeReserveUsdMicros:1, maxFreeAttemptsPerUtcDay:100, maxFreeAttemptsPerPrincipalWindow:2, principalWindowSeconds:3600, maxReservedUsdMicrosTotal:100, maxReservedUsdMicrosPerUtcDay:100 };
  const paidBudget = { policyVersion:'paid-mutation-clock-budget', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 };
  for (const scenario of [
    { name:'cooldown-eligible-at-mutation', readNow:999, mutationNow:1000, prepare(f) { f.db.exec("UPDATE free_principals SET next_eligible_at=1000"); }, paidExpected:false },
    { name:'utc-day-eligible-at-mutation', readNow:86399, mutationNow:86400, prepare(f) { f.db.exec("INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(0,200)"); }, paidExpected:false },
    { name:'ttl-unavailable-at-mutation', readNow:864100, mutationNow:864101, prepare(f, seeded) { f.db.exec(`UPDATE generation_outbox SET expires_at=864101 WHERE job_id='${seeded.freeJob}'`); }, paidExpected:true },
  ]) {
    const f = fixture(); const seeded = await seedPaidRoutingFixture(f, `paid-${scenario.name}`);
    try {
      f.db.exec('UPDATE restore_scheduler SET paid_burst=4'); scenario.prepare(f, seeded);
      let calls = 0;
      const scheduler = new R12Scheduler(f.repo, { now:() => (calls++ === 0 ? scenario.readNow : scenario.mutationNow), randomUUID:()=>crypto.randomUUID(), budget:freeBudget, paidBudget });
      const paid = await scheduler.claimPaid(seeded.paidJob);
      assert.equal(Boolean(paid), scenario.paidExpected, scenario.name);
      assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE visitor_id=?").get(seeded.paidOwner) }, { credits_remaining:5, credits_used:0, credits_job_reserved:5 }, 'a fairness decision must conserve the real consumer reservation before dispatch outcome is known');
      if (scenario.paidExpected) {
        assert.equal(f.db.prepare("SELECT attempts FROM safety_budget_counters WHERE scope='restore_total' AND window_start=0 AND action='provider'").get().attempts, 1, 'unavailable free work permits exactly one paid provider budget reservation');
      } else {
        assert.equal(f.db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(seeded.paidJob).n, 0, 'an eligible free row rejects the fifth paid claim before a durable attempt');
        assert.ok(await scheduler.claimFree(seeded.freeJob), 'the rejected fifth paid claim leaves the eligible free job serviceable');
      }
    } finally { f.db.close(); }
  }
});

test('R12 paid real consumer bypasses a free candidate that is unavailable by capacity or any free-only budget', async () => {
  const fullFreeBudget = { policyVersion:'routing-free-budget', freeReserveUsdMicros:1, maxFreeAttemptsPerUtcDay:100, maxFreeAttemptsPerPrincipalWindow:2, principalWindowSeconds:3600, maxReservedUsdMicrosTotal:100, maxReservedUsdMicrosPerUtcDay:100 };
  const paidBudget = { policyVersion:'routing-paid-budget', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 };
  for (const scenario of [
    { name:'capacity', freeBudget:fullFreeBudget, exhaustCapacity:true },
    { name:'missing-budget', freeBudget:null, exhaustCapacity:false },
    { name:'free-attempt-budget', freeBudget:fullFreeBudget, exhaustCapacity:false, exhaustFreeAttemptBudget:true },
    { name:'free-usd-budget', freeBudget:fullFreeBudget, exhaustCapacity:false, exhaustFreeUsdBudget:true },
    { name:'principal-window-budget', freeBudget:fullFreeBudget, exhaustCapacity:false, exhaustPrincipalBudget:true },
    { name:'free-held', freeBudget:fullFreeBudget, exhaustCapacity:false, freeHeld:true },
    { name:'free-cooldown', freeBudget:fullFreeBudget, exhaustCapacity:false, freeCooldown:true },
    { name:'shared-total-budget', freeBudget:fullFreeBudget, exhaustCapacity:false, exhaustSharedTotalBudget:true },
  ]) {
    const f = fixture(); const seeded = await seedPaidRoutingFixture(f, scenario.name);
    try {
      if (scenario.exhaustCapacity) f.db.exec(`INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(${utcDayStart(864100)},200)`);
      if (scenario.exhaustFreeAttemptBudget) f.db.exec(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('free_global',${utcDayStart(864100)},'provider',100,1)`);
      if (scenario.exhaustFreeUsdBudget) f.db.exec(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('free_global',${utcDayStart(864100)},'provider',1,100)`);
      if (scenario.exhaustPrincipalBudget) f.db.exec(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('free_principal:routing-free-principal-${scenario.name}',864000,'provider',2,2)`);
      if (scenario.freeHeld) {
        await f.repo.saveJob({ job_id:'routing-free-holder', visitor_id:`free-routing-${scenario.name}`, state:'processing', input_object_key:'normalized/holder.png', input_mime:'image/png', input_width:512, input_height:512, retention_deadline_at:999999 });
        f.db.exec(`UPDATE jobs SET free_principal_id='routing-free-principal-${scenario.name}',phase='dispatching' WHERE job_id='routing-free-holder'`);
      }
      if (scenario.freeCooldown) f.db.exec('UPDATE restore_scheduler SET next_dispatch_at=864190');
      if (scenario.exhaustSharedTotalBudget) f.db.exec("INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('restore_total',0,'provider',1,100)");
      const scheduler = new R12Scheduler(f.repo, { now:()=>864100, randomUUID:()=>crypto.randomUUID(), budget:scenario.freeBudget, paidBudget });
      let submits = 0;
      const result = await processQueueMessage({ body:{job_id:seeded.paidJob,visitor_id:seeded.paidOwner}, ack() {} }, {
        R12_SCHEDULER:scheduler, REPOSITORY:f.repo,
        GENERATION_POLICY:{ maxGlobalSubmits:10, maxVisitorSubmits:10, windowSeconds:3600, maxInputPixels:16_777_216 },
        INPUT_BUCKET:{ get:async()=>({ arrayBuffer:async()=>png(1024,512).buffer }) },
        OUTPUT_BUCKET:{ put:async()=>{}, get:async()=>({}) }, OUTPUT_IMAGES:localImagesBinding(),
        MODERATION:{ check:async()=>({flagged:false}) },
        PROVIDER:{ submit:async()=>{ submits += 1; return {request_id:`routing-request-${scenario.name}`,state:'queued'}; }, status:async()=>({state:'succeeded',raw_status:'succeeded'}), result:async()=>({bytes:png(2048,1024)}) },
      });
      if (scenario.exhaustSharedTotalBudget) {
        assert.equal(result.state, 'waiting', 'the shared total reserve is a paid admission gate, not a free-only fairness condition');
        assert.equal(submits, 0);
        assert.deepEqual({ ...f.db.prepare('SELECT state,phase,debit_outcome FROM jobs WHERE job_id=?').get(seeded.paidJob) }, { state:'queued', phase:'waiting', debit_outcome:'zero' });
        assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE visitor_id=?").get(seeded.paidOwner) }, { credits_remaining:5, credits_used:0, credits_job_reserved:5 }, 'the blocked shared-budget claim must conserve the existing paid reservation');
      } else {
        assert.equal(result.state,'succeeded', `${scenario.name} free unavailability must not block the actual paid consumer`);
        assert.equal(submits,1);
        assert.deepEqual({ ...f.db.prepare('SELECT state,phase,debit_outcome FROM jobs WHERE job_id=?').get(seeded.paidJob) }, { state:'succeeded', phase:'complete', debit_outcome:'credits_debited' });
      }
      assert.deepEqual({ ...f.db.prepare('SELECT state FROM jobs WHERE job_id=?').get(seeded.freeJob) }, { state:'queued' }, 'unavailable free work remains durable and does not contaminate paid state');
      assert.equal(f.db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(seeded.freeJob).state, 'pending');
    } finally { f.db.close(); }
  }
});

test('R12 paid/free fairness re-evaluates the principal budget window at mutation time and conserves durable reservations', async () => {
  const freeBudget = { policyVersion:'cross-window-free-budget', freeReserveUsdMicros:1, maxFreeAttemptsPerUtcDay:100, maxFreeAttemptsPerPrincipalWindow:2, principalWindowSeconds:3600, maxReservedUsdMicrosTotal:100, maxReservedUsdMicrosPerUtcDay:100 };
  const paidBudget = { policyVersion:'cross-window-paid-budget', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 };
  const readNow = 867599;
  const mutationNow = 867600;
  for (const scenario of [
    { name:'old-window-full-new-window-eligible', oldAttempts:2, newAttempts:0, paidExpected:false },
    { name:'old-window-empty-new-window-full', oldAttempts:0, newAttempts:2, paidExpected:true },
  ]) {
    const f = fixture();
    const seeded = await seedPaidRoutingFixture(f, `cross-window-${scenario.name}`);
    try {
      const principalScope = `free_principal:routing-free-principal-cross-window-${scenario.name}`;
      const oldWindow = Math.floor(readNow / freeBudget.principalWindowSeconds) * freeBudget.principalWindowSeconds;
      const newWindow = Math.floor(mutationNow / freeBudget.principalWindowSeconds) * freeBudget.principalWindowSeconds;
      if (scenario.oldAttempts) f.db.exec(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('${principalScope}',${oldWindow},'provider',${scenario.oldAttempts},${scenario.oldAttempts})`);
      if (scenario.newAttempts) f.db.exec(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) VALUES('${principalScope}',${newWindow},'provider',${scenario.newAttempts},${scenario.newAttempts})`);
      let calls = 0;
      const scheduler = new R12Scheduler(f.repo, {
        now: () => (calls++ === 0 ? readNow : mutationNow),
        randomUUID: () => crypto.randomUUID(), budget:freeBudget, paidBudget,
      });
      const paidClaim = await scheduler.claimPaid(seeded.paidJob);
      assert.equal(Boolean(paidClaim), scenario.paidExpected, scenario.name);
      assert.equal(f.db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(seeded.paidJob).n, scenario.paidExpected ? 1 : 0);
      assert.equal(f.db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(seeded.paidJob).state, scenario.paidExpected ? 'claimed' : 'pending');
      assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE visitor_id=?").get(seeded.paidOwner) }, { credits_remaining:5, credits_used:0, credits_job_reserved:5 }, 'fairness yield must not consume or release the durable paid reservation');
      if (!scenario.paidExpected) {
        assert.ok(await scheduler.claimFree(seeded.freeJob), 'the fifth paid claim must yield to a free job that is eligible in the mutation window');
        assert.equal(f.db.prepare(`SELECT attempts FROM safety_budget_counters WHERE scope='${principalScope}' AND window_start=${newWindow} AND action='provider'`).get().attempts, 1);
      } else {
        assert.equal(f.db.prepare("SELECT attempts FROM safety_budget_counters WHERE scope='restore_total' AND window_start=0 AND action='provider'").get().attempts, 1, 'actual paid claim reserves exactly one provider budget unit');
      }
    } finally { f.db.close(); }
  }
});

test('R12 paid claim rechecks quote retention at the mutation boundary', async () => {
  const f = fixture();
  const seeded = await seedPaidRoutingFixture(f, 'paid-retention-boundary');
  try {
    f.db.exec(`UPDATE generation_outbox SET expires_at=1000001 WHERE job_id='${seeded.paidJob}'`);
    let calls = 0;
    const scheduler = new R12Scheduler(f.repo, {
      now: () => (calls++ === 0 ? 999998 : 999999),
      randomUUID: () => crypto.randomUUID(),
      paidBudget: { policyVersion:'paid-retention-boundary-budget', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 },
    });
    assert.equal(await scheduler.claimPaid(seeded.paidJob), null);
    assert.equal(f.db.prepare("SELECT state FROM generation_outbox WHERE job_id=?").get(seeded.paidJob).state, 'pending');
    assert.equal(f.db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(seeded.paidJob).n, 0);
    assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE visitor_id=?").get(seeded.paidOwner) }, { credits_remaining:5, credits_used:0, credits_job_reserved:5 });
  } finally { f.db.close(); }
});

test('R12 paid fairness does not yield to a legacy free principal that freeEligibility rejects', async () => {
  const f = fixture();
  const seeded = await seedPaidRoutingFixture(f, 'legacy-free-unavailable');
  try {
    f.db.exec("UPDATE free_principals SET kind='legacy_once',google_identity_id=NULL,legacy_once_used=1 WHERE principal_id='routing-free-principal-legacy-free-unavailable'");
    const scheduler = new R12Scheduler(f.repo, {
      now: () => 864100,
      randomUUID: () => crypto.randomUUID(),
      budget: { policyVersion:'legacy-fairness-free-budget', freeReserveUsdMicros:1, maxFreeAttemptsPerUtcDay:100, maxFreeAttemptsPerPrincipalWindow:2, principalWindowSeconds:3600, maxReservedUsdMicrosTotal:100, maxReservedUsdMicrosPerUtcDay:100 },
      paidBudget: { policyVersion:'legacy-fairness-paid-budget', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 },
    });
    assert.equal(await scheduler.claimFree(seeded.freeJob), null, 'the legacy principal is not serviceable');
    assert.ok(await scheduler.claimPaid(seeded.paidJob), 'the unavailable legacy row must not consume the fifth-paid fairness turn');
    assert.equal(f.db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id=?").get(seeded.paidJob).n, 1);
    assert.deepEqual({ ...f.db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE visitor_id=?").get(seeded.paidOwner) }, { credits_remaining:5, credits_used:0, credits_job_reserved:5 });
  } finally { f.db.close(); }
});

test('R12 paid real consumer does not yield to a free row that lost its durable waiting-slot admission', async () => {
  const f = fixture(); const seeded = await seedPaidRoutingFixture(f, 'waiting-slot-lost');
  const freeBudget = { policyVersion:'routing-free-budget', freeReserveUsdMicros:1, maxFreeAttemptsPerUtcDay:100, maxFreeAttemptsPerPrincipalWindow:2, principalWindowSeconds:3600, maxReservedUsdMicrosTotal:100, maxReservedUsdMicrosPerUtcDay:100 };
  const paidBudget = { policyVersion:'routing-paid-budget', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 };
  try {
    // A stale/free-cancel winner can leave a pending delivery wakeup behind after
    // it has already decremented this shared scheduler counter. claimFree's CAS
    // will reject it, so fairness must not turn that non-serviceable row into an
    // indefinite paid wait once the burst is at its four-job limit.
    f.db.exec('UPDATE restore_scheduler SET waiting_free_count=0,paid_burst=4');
    const scheduler = new R12Scheduler(f.repo, { now:()=>864100, randomUUID:()=>crypto.randomUUID(), budget:freeBudget, paidBudget });
    let submits = 0;
    const result = await processQueueMessage({ body:{job_id:seeded.paidJob,visitor_id:seeded.paidOwner}, ack() {} }, {
      R12_SCHEDULER:scheduler, REPOSITORY:f.repo,
      GENERATION_POLICY:{ maxGlobalSubmits:10, maxVisitorSubmits:10, windowSeconds:3600, maxInputPixels:16_777_216 },
      INPUT_BUCKET:{ get:async()=>({ arrayBuffer:async()=>png(1024,512).buffer }) },
      OUTPUT_BUCKET:{ put:async()=>{}, get:async()=>({}) }, OUTPUT_IMAGES:localImagesBinding(),
      MODERATION:{ check:async()=>({flagged:false}) },
      PROVIDER:{ submit:async()=>{ submits += 1; return {request_id:'waiting-slot-lost-request',state:'queued'}; }, status:async()=>({state:'succeeded',raw_status:'succeeded'}), result:async()=>({bytes:png(2048,1024)}) },
    });
    assert.equal(result.state, 'succeeded');
    assert.equal(submits, 1);
    assert.deepEqual({ ...f.db.prepare('SELECT state,phase,debit_outcome FROM jobs WHERE job_id=?').get(seeded.paidJob) }, { state:'succeeded', phase:'complete', debit_outcome:'credits_debited' });
    assert.deepEqual({ ...f.db.prepare('SELECT state FROM generation_outbox WHERE job_id=?').get(seeded.freeJob) }, { state:'pending' });
  } finally { f.db.close(); }
});

test('R12 paid dispatch is not throttled by the free-only 90-second cooldown', async () => {
  const f = fixture(); const { repo, db } = f; f.now(1000); await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('paid-cooldown-cs','buyer','pack_small','price_paid_cooldown','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('paid-cooldown-lot','paid-cooldown-cs','buyer',1,999999,'paid-cooldown-pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('paid-cooldown-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','paid-cooldown-hash','normalized/paid-cooldown-q.png',1024,512,1024,512,1,5,0,'fixture',1,2000,2000,'ready')");
  assert.ok(await repo.consumeR12Quote('paid-cooldown-q', 'buyer', { job_id: 'paid-cooldown-job', retention_deadline_at: 2000, waiting_expires_at: 2000 }));
  db.exec('UPDATE restore_scheduler SET next_dispatch_at=1090 WHERE singleton_id=1');
  const scheduler = new R12Scheduler(repo, { now: () => 1000, randomUUID: () => crypto.randomUUID(), paidBudget: { policyVersion: 'synthetic_paid_cooldown', reserveUsdMicros: 1, maxReservedUsdMicrosTotal: 100, maxAttempts: 10 } });

  assert.ok(await scheduler.claimPaid('paid-cooldown-job'));
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-cooldown-job'").get().state, 'claimed');
  assert.equal(db.prepare('SELECT next_dispatch_at FROM restore_scheduler WHERE singleton_id=1').get().next_dispatch_at, 1090);
  f.db.close();
});

test('R12 paid dispatch rejects a mixed-version allocation before claiming the provider slot', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  await repo.saveJob({ job_id: 'mixed-version-job', visitor_id: 'buyer', state: 'queued', input_object_key: 'normalized/mixed.png', input_mime: 'image/png', input_width: 1024, input_height: 512, retention_deadline_at: 999999 });
  db.exec("UPDATE jobs SET phase='waiting',cost_credits=5,catalog_version='r12_20260911',spec_version='r12_pixels_v1' WHERE job_id='mixed-version-job'");
  db.exec("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,created_at,catalog_version,spec_version,attempt_no) VALUES('mixed-version-job','buyer','credits',5,'reserved',0,1,'r12_20260911','r12_pixels_v1',0)");
  db.exec("INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('mixed-version-job','pack','legacy-lot',5,'legacy_r11','legacy_preserved')");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('mixed-version-job',0,'paid',0,999999,'pending')");
  const scheduler = new R12Scheduler(repo, { now: () => 1000, paidBudget: { policyVersion: 'synthetic_paid_fixture', reserveUsdMicros: 1, maxReservedUsdMicrosTotal: 100, maxAttempts: 10 } });
  assert.equal(await scheduler.claimPaid('mixed-version-job'), null);
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='mixed-version-job'").get().state, 'pending');
  assert.equal(db.prepare('SELECT count(*) AS n FROM generation_attempts').get().n, 0);
  f.db.close();
});

test('R12 job recovery list returns only the requesting owner and never provider audit fields', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v'); await repo.ensureVisitor('other');
  await repo.saveJob({ job_id: 'listed', visitor_id: 'v', state: 'queued', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 512, input_height: 256, retention_deadline_at: 999999 });
  await repo.saveJob({ job_id: 'foreign', visitor_id: 'other', state: 'queued', input_object_key: 'normalized/other.png', input_mime: 'image/png', input_width: 512, input_height: 256, retention_deadline_at: 999999 });
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0,waiting_expires_at=999999,provider_request_id='private_request' WHERE job_id IN ('listed','foreign')");
  const app = createApp({ store: repo, now: () => 1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs', { headers: { cookie: '__Host-fpr_session=v' } }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.jobs.length, 1);
  assert.equal(body.jobs[0].job_id, 'listed');
  assert.equal(body.jobs[0].phase, 'waiting');
  assert.equal('provider_request_id' in body.jobs[0], false);
  f.db.close();
});

test('R12 single-job recovery returns the strict R12 job envelope without provider audit fields', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  await repo.saveJob({ job_id: 'single-r12', visitor_id: 'v', state: 'queued', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 512, input_height: 256, retention_deadline_at: 999999 });
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0,waiting_expires_at=999999,provider_request_id='private_request' WHERE job_id='single-r12'");
  const app = createApp({ store: repo, now: () => 1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs/single-r12', { headers: { cookie: '__Host-fpr_session=v' } }));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.job_id, 'single-r12');
  assert.equal(body.phase, 'waiting');
  assert.equal(body.catalog_version, 'r12_20260911');
  assert.equal(body.spec_version, 'r12_pixels_v1');
  assert.equal('provider_request_id' in body, false);
  f.db.close();
});

test('R12 job recovery rejects query parameters outside the frozen active filter', async () => {
  const f = fixture(); const { repo } = f; await repo.ensureVisitor('v');
  const app = createApp({ store: repo, now: () => 1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs?active=true&cursor=forbidden', {
    headers: { cookie: '__Host-fpr_session=v' },
  }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error_code, 'INVALID_REQUEST');
  f.db.close();
});

test('R12 strict wire rejects uncontracted query and JSON keys at every R12 read and job-action entry', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  await repo.saveJob({ job_id: 'strict-r12-job', visitor_id: 'v', state: 'succeeded', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 512, input_height: 256, retention_deadline_at: 999999, output_object_key: 'result.png' });
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='complete',cost_credits=5,completed_at=1 WHERE job_id='strict-r12-job'");
  const app = createApp({ store: repo, now: () => 1000 });
  const headers = { cookie: '__Host-fpr_session=v' };
  for (const path of ['/api/catalog?unknown=1', '/api/quota?unknown=1', '/api/jobs/strict-r12-job?unknown=1']) {
    const response = await app.fetch(new Request(`https://local.test${path}`, { headers }));
    assert.equal(response.status, 400, path);
    assert.equal((await response.json()).error_code, 'INVALID_REQUEST');
  }
  const download = await app.fetch(new Request('https://local.test/api/jobs/strict-r12-job/download', {
    method: 'POST', headers: { ...headers, 'content-type': 'application/json', 'Idempotency-Key': 'r12-download-strict-key-0001' }, body: JSON.stringify({ unexpected: true }),
  }));
  assert.equal(download.status, 400);
  assert.equal((await download.json()).error_code, 'INVALID_REQUEST');
  f.db.close();
});

test('R12 quota persists an unknown legacy-success anchor once and never treats session refresh as a new free chance', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('legacy');
  db.exec("UPDATE visitors SET free_trial_succeeded_total=1 WHERE visitor_id='legacy'");
  db.exec("INSERT INTO free_principals(principal_id,kind,legacy_once_used) VALUES('legacy_principal','legacy_once',1)");
  db.exec("INSERT INTO free_identity_aliases(visitor_id,principal_id,linked_at) VALUES('legacy','legacy_principal',1)");
  const first = await repo.r12FreeQuota('legacy', 1000);
  assert.equal(first.state, 'legacy_time_unknown');
  assert.equal(first.available, false);
  assert.equal(first.next_eligible_at, 1000 + 2592000);
  const second = await repo.r12FreeQuota('legacy', 999999);
  assert.equal(second.next_eligible_at, first.next_eligible_at, 'later reads must not reset the conservative migration anchor');
  assert.equal(db.prepare("SELECT count(*) AS n FROM free_principals WHERE kind='legacy_once'").get().n, 1);
  db.close();
});

test('R12 quota uses the strict version-isolated wire contract and private cache policy', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('principal','google','google')");
  const app = createApp({ store: repo, now: () => 1000 });
  const response = await app.fetch(new Request('https://local.test/api/quota', { headers: { cookie: '__Host-fpr_session=v' } }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const body = await response.json();
  assert.equal(body.server_time, 1);
  assert.equal(body.trial.available, body.free.available);
  assert.deepEqual(body.balances_by_version.map((entry) => entry.catalog_version), ['legacy_r11', 'r12_20260911']);
  assert.ok(body.balances_by_version.every((entry) => Object.keys(entry).sort().join(',') === 'catalog_version,pack_available,spendable,subscription_available'));
  assert.equal(body.credits, body.balances_by_version.reduce((sum, entry) => sum + entry.spendable, 0));
  assert.equal(body.source, 'account_principal');
  db.close();
});

test('R12 verified Google alias converts one legacy preview without issuing a second opportunity', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('anon'); await repo.ensureVisitor('account');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','account','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,last_success_at,next_eligible_at,legacy_once_used) VALUES('legacy','legacy_once',100,2592100,1)");
  db.exec("INSERT INTO free_identity_aliases(visitor_id,principal_id,linked_at) VALUES('anon','legacy',1)");
  assert.equal(await repo.mergeR12FreeIdentity({ anonymousVisitorId:'anon', accountVisitorId:'account', identityId:'google', now:200 }), true);
  const principal = db.prepare("SELECT kind,google_identity_id,last_success_at,next_eligible_at,legacy_once_used FROM free_principals WHERE principal_id='legacy'").get();
  assert.deepEqual({ ...principal }, { kind:'google', google_identity_id:'google', last_success_at:100, next_eligible_at:2592100, legacy_once_used:1 });
  const quota = await repo.r12FreeQuota('account', 200);
  assert.equal(quota.available, false);
  assert.equal(quota.next_eligible_at, 2592100);
  db.close();
});

test('R12 Stripe snapshot rejects legacy 1499 price reuse and validates persisted product/line-item fields', () => {
  const env = Object.fromEntries(Object.values(R12_PLAN_CATALOG).map((item, index) => [item.priceEnv, `price_r12_${index}`]));
  env.STRIPE_PRICE_R12_SUB_STANDARD_MONTHLY = 'price_r12_standard';
  const registry = { catalog_version:'r12_20260911', plan:'sub_standard_monthly', spec_version:'r12_pixels_v1', price_id:'price_r12_standard', product_id:'prod_r12_standard', currency:'usd', amount_cents:1499, credits:1000, mode:'subscription', recurring_interval:'month', recurring_interval_count:1, livemode:0, active:1, verified_at:1, verification_source:'synthetic_fixture_only' };
  const checkout = { visitorId:'v', plan:'sub_standard_monthly', priceId:'price_r12_standard', catalogVersion:'r12_20260911', specVersion:'r12_pixels_v1' };
  const event = { livemode:false, data:{ object:{ mode:'subscription', payment_status:'paid', metadata:{visitor_id:'v',plan:'sub_standard_monthly',price_id:'price_r12_standard',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1'}, line_items:{data:[{quantity:1,price:{id:'price_r12_standard',product:'prod_r12_standard',currency:'usd',unit_amount:1499,livemode:false,recurring:{interval:'month',interval_count:1}}}]}}}};
  assert.equal(verifyR12StripeSnapshot({ event, checkout, registry, env }).credits, 1000);
  assert.throws(() => verifyR12StripeSnapshot({ event, checkout:{...checkout,priceId:'price_legacy_1499'}, registry:{...registry,price_id:'price_legacy_1499'}, env }), StripeClientError);
  assert.throws(() => verifyR12StripeSnapshot({ event:{...event,data:{object:{...event.data.object,line_items:{data:[{quantity:2,price:event.data.object.line_items.data[0].price}]}}}}, checkout, registry, env }), StripeClientError);
});

test('R12 Stripe snapshot applies live-mode registry matching instead of defaulting to test mode', () => {
  const env = Object.fromEntries(Object.values(R12_PLAN_CATALOG).map((item, index) => [item.priceEnv, `price_live_${index}`]));
  const registry = { catalog_version:'r12_20260911', plan:'pack_small', spec_version:'r12_pixels_v1', price_id:'price_live_0', product_id:'prod_live_pack', currency:'usd', amount_cents:299, credits:150, mode:'payment', recurring_interval:null, recurring_interval_count:null, livemode:1, active:1, verified_at:1, verification_source:'synthetic_fixture_only' };
  const checkout = { visitorId:'v', plan:'pack_small', priceId:'price_live_0', catalogVersion:'r12_20260911', specVersion:'r12_pixels_v1' };
  const event = { livemode:true, data:{ object:{ mode:'payment', payment_status:'paid', metadata:{visitor_id:'v',plan:'pack_small',price_id:'price_live_0',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1'}, line_items:{data:[{quantity:1,price:{id:'price_live_0',product:'prod_live_pack',currency:'usd',unit_amount:299,livemode:true}}]} } } };
  assert.equal(verifyR12StripeSnapshot({ event, checkout, registry, env, liveMode:true }).credits, 150);
  assert.throws(() => verifyR12StripeSnapshot({ event, checkout, registry:{...registry,livemode:0}, env, liveMode:true }), StripeClientError);
});

test('R12 redelivery after a durable claim never submits a second provider request', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('q','v',1,'h','r12_20260911','r12_pixels_v1','free',512,'a','b','normalized/q.png',512,512,512,512,1,0,0,'test',1,999999,999999,'consumed')");
  await repo.saveJob({job_id:'redeliver',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',normalized_sha256='b',cost_credits=0,free_principal_id='p',waiting_expires_at=999999");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('redeliver',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const scheduler = new R12Scheduler(repo,{now:()=>864100,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100}});
  let submits = 0; const env = { R12_SCHEDULER:scheduler, REPOSITORY:repo, INPUT_BUCKET:{get:async()=>({arrayBuffer:async()=>png(512,512).buffer})}, MODERATION:{check:async()=>({flagged:false})}, PROVIDER:{submit:async()=>{submits += 1; throw new Error('ambiguous');},status:async()=>({state:'queued'}),result:async()=>({bytes:png(1024,1024)})}, NOW:()=>0 };
  const first = await processQueueMessage({body:{job_id:'redeliver',visitor_id:'v'},ack(){},}, env);
  const second = await processQueueMessage({body:{job_id:'redeliver',visitor_id:'v'},ack(){},}, env);
  assert.equal(first.error_code,'GENERATION_OUTCOME_UNKNOWN'); assert.equal(second.error_code,'GENERATION_OUTCOME_UNKNOWN'); assert.equal(submits,1);
  assert.equal(db.prepare("SELECT state FROM generation_attempts WHERE job_id='redeliver'").get().state,'unknown');
  db.close();
});

test('R12 waiting expiry marks the outbox terminal and decrements the durable free waiting count', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  await repo.saveJob({job_id:'expire_wait',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:10});
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0,free_principal_id='p',waiting_expires_at=10");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('expire_wait',0,'free',0,10,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  assert.equal(await repo.markRetentionExpired('expire_wait',10),true);
  assert.equal(db.prepare("SELECT state FROM jobs WHERE job_id='expire_wait'").get().state,'expired');
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='expire_wait'").get().state,'expired');
  assert.equal(db.prepare('SELECT waiting_free_count FROM restore_scheduler').get().waiting_free_count,0);
  db.close();
});

test('R12 cancel endpoint atomically cancels an unsubmitted free wait and releases its durable queue slot', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  await repo.saveJob({job_id:'cancel_wait',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0,free_principal_id='p',waiting_expires_at=999999 WHERE job_id='cancel_wait'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('cancel_wait',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const app = createApp({ store: repo, now: () => 1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs/cancel_wait/cancel', { method:'POST', headers:{ cookie:'__Host-fpr_session=v', 'Idempotency-Key':'r12-cancel-wait-0001', 'content-type':'application/json' }, body:'{}' }));
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal((await response.json()).state, 'canceled');
  assert.deepEqual({ ...db.prepare("SELECT state FROM generation_outbox WHERE job_id='cancel_wait'").get() }, { state:'canceled' });
  assert.equal(db.prepare('SELECT waiting_free_count FROM restore_scheduler').get().waiting_free_count, 0);
  f.db.close();
});

test('R12 cancel replays its durable terminal receipt for the same owner and idempotency key', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v'); await repo.ensureVisitor('other');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  await repo.saveJob({job_id:'cancel-replay',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0,free_principal_id='p',waiting_expires_at=999999 WHERE job_id='cancel-replay'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('cancel-replay',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const app = createApp({ store:repo, now:()=>1000 });
  const request = (owner, key) => new Request('https://local.test/api/jobs/cancel-replay/cancel', { method:'POST', headers:{cookie:`__Host-fpr_session=${owner}`,'Idempotency-Key':key,'content-type':'application/json'},body:'{}' });
  const key = 'r12-cancel-replay-key-0001';
  const first = await app.fetch(request('v',key)); const firstBody = await first.json();
  const replay = await app.fetch(request('v',key));
  assert.equal(first.status,200);
  assert.equal(replay.status,200,await replay.clone().text());
  assert.deepEqual(await replay.json(),firstBody);
  assert.equal((await app.fetch(request('v','r12-cancel-other-key-0001'))).status,409);
  assert.equal((await app.fetch(request('other',key))).status,404);
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='cancel-replay'").get().state,'canceled');
  assert.equal(db.prepare('SELECT waiting_free_count FROM restore_scheduler').get().waiting_free_count,0);
  f.db.close();
});

test('R12 delete durably tombstones a submitted free job before object cleanup without releasing its reconciliation hold', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('delete-q','v',1,'raw','r12_20260911','r12_pixels_v1','free',512,'raw','normalized','normalized/delete-q.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','delete-submitted')");
  await repo.saveJob({job_id:'delete-submitted',visitor_id:'v',state:'processing',input_object_key:'normalized/delete-q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999,provider_request_id:'req_delete'});
  db.exec("UPDATE jobs SET quote_id='delete-q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='restoring',normalized_sha256='normalized',cost_credits=0,free_principal_id='p',waiting_expires_at=999999,provider_status_raw='processing' WHERE job_id='delete-submitted'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state,dispatch_token) VALUES('delete-submitted',0,'free',0,999999,'delivered','delete-token')");
  db.exec("INSERT INTO generation_attempts(attempt_id,job_id,attempt_no,principal_id,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,provider_request_id,state,reserved_usd_micros,budget_policy_version) VALUES('attempt-delete','delete-submitted',0,'p','r12_20260911','r12_pixels_v1','normalized','delete-token',1,61,'req_delete','submitted',1,'synthetic')");
  db.exec("INSERT INTO free_success_holds(job_id,attempt_id,principal_id,reserved_at) VALUES('delete-submitted','attempt-delete','p',1)");
  db.exec("UPDATE restore_scheduler SET active_provider_job_id='delete-submitted',active_free_job_id='delete-submitted'");
  const deleted = []; const app = createApp({ store:repo, assets:{deleteJob:async(job)=>deleted.push(job.job_id)}, now:()=>1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs/delete-submitted',{method:'DELETE',headers:{cookie:'__Host-fpr_session=v'}}));
  assert.equal(response.status,202);
  assert.deepEqual(deleted,['delete-submitted']);
  assert.deepEqual({ ...db.prepare("SELECT state,phase,provider_request_id,delete_requested_at FROM jobs WHERE job_id='delete-submitted'").get() }, {state:'deleted',phase:'terminal',provider_request_id:'req_delete',delete_requested_at:864100});
  assert.equal(db.prepare("SELECT active_free_job_id FROM restore_scheduler").get().active_free_job_id,'delete-submitted');
  assert.equal(db.prepare("SELECT count(*) AS n FROM free_success_holds WHERE job_id='delete-submitted'").get().n,1);
  f.db.close();
});

test('R12 delete releases an unsubmitted free wait before terminal tombstoning it', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  await repo.saveJob({job_id:'delete-waiting',visitor_id:'v',state:'queued',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='waiting',cost_credits=0,free_principal_id='p',waiting_expires_at=999999 WHERE job_id='delete-waiting'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('delete-waiting',0,'free',0,999999,'pending')"); db.exec('UPDATE restore_scheduler SET waiting_free_count=1');
  const app = createApp({ store:repo, assets:{deleteJob:async()=>{}}, now:()=>1000 });
  assert.equal((await app.fetch(new Request('https://local.test/api/jobs/delete-waiting',{method:'DELETE',headers:{cookie:'__Host-fpr_session=v'}}))).status,202);
  assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='delete-waiting'").get() }, {state:'deleted',phase:'terminal'});
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='delete-waiting'").get().state,'canceled');
  assert.equal(db.prepare('SELECT waiting_free_count FROM restore_scheduler').get().waiting_free_count,0);
  f.db.close();
});

test('R12 completion observes a concurrent privacy tombstone and removes the just-written result instead of reviving it', async () => {
  const deleted = [];
  const job = { job_id: 'delete-after-put', visitor_id: 'v', state: 'processing', catalog_version: 'r12_20260911', spec_version: 'r12_pixels_v1', provider_request_id: 'request', input_object_key: 'normalized/q.png', input_mime: 'image/png', input_width: 512, input_height: 512, fidelity: 0.5, upscale_factor: 2, face_upscale: 0, seed: 0 };
  const result = await runJob(job, {
    REPOSITORY: { validateReservation: async () => true, getJob: async () => ({ ...job, state: 'deleted', phase: 'terminal' }), updateJob: async () => true },
    INPUT_BUCKET: { get: async () => ({ arrayBuffer: async () => png(512, 512).buffer }) },
    OUTPUT_BUCKET: { put: async () => {}, get: async () => ({}), delete: async (key) => deleted.push(key) },
    OUTPUT_IMAGES: localImagesBinding(),
    MODERATION: { check: async () => ({ flagged: false }) },
    PROVIDER: { submit: async () => { throw new Error('must resume existing request'); }, status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }), result: async () => ({ bytes: png(1024, 1024) }) },
  });
  assert.equal(result.held, true, JSON.stringify(result));
  assert.equal(result.state, 'deleted');
  assert.deepEqual(deleted, ['fpr_output/result_delete-after-put.png']);
});

test('R12 cancel endpoint releases only the reserved R12 paid lot before dispatch', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('r12_lot','cs','buyer',1,999999,'pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('paid-cancel-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','normalized','normalized/paid-cancel-q.png',1024,512,1024,512,1,5,0,'fixture',1,999999,999999,'ready')");
  assert.ok(await repo.consumeR12Quote('paid-cancel-q','buyer',{ job_id:'paid-cancel-job', retention_deadline_at:999999, waiting_expires_at:999999 }));
  const app = createApp({ store: repo, now: () => 1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs/paid-cancel-job/cancel', { method:'POST', headers:{ cookie:'__Host-fpr_session=buyer', 'Idempotency-Key':'r12-cancel-paid-0001', 'content-type':'application/json' }, body:'{}' }));
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal((await response.json()).state, 'canceled');
  assert.deepEqual({ ...db.prepare("SELECT status FROM generation_reservations WHERE job_id='paid-cancel-job'").get() }, { status:'released' });
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='r12_lot'").get() }, { credits_remaining:150,credits_used:0,credits_job_reserved:0 });
  assert.deepEqual({ ...db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-cancel-job'").get() }, { state:'canceled' });
  f.db.close();
});

test('R12 retry requeues a verified failed free job as a new durable outbox attempt without legacy reservation state', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  await repo.saveJob({job_id:'retry_free',visitor_id:'v',state:'failed',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='terminal',cost_credits=0,free_principal_id='p',waiting_expires_at=999999,error_code='GENERATION_FAILED' WHERE job_id='retry_free'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('retry_free',0,'free',0,999999,'delivered')");
  const app = createApp({ store:repo, providerEnabled:true, queue:{send:async()=>{}}, now:()=>1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs/retry_free/retry', { method:'POST', headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'r12-retry-free-0001','content-type':'application/json'},body:'{}' }));
  assert.equal(response.status,202,await response.clone().text());
  assert.deepEqual({ ...db.prepare("SELECT state,phase,retry_count FROM jobs WHERE job_id='retry_free'").get() }, { state:'queued',phase:'waiting',retry_count:1 });
  assert.deepEqual({ ...db.prepare("SELECT class,state FROM generation_outbox WHERE job_id='retry_free' AND attempt_no=1").get() }, { class:'free',state:'pending' });
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_reservations WHERE job_id='retry_free'").get().n,0);
  f.db.close();
});

test('R12 retry replays its durable accepted receipt after a lost response without a second outbox attempt', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('v'); await repo.ensureVisitor('other');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  await repo.saveJob({job_id:'retry-replay',visitor_id:'v',state:'failed',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='terminal',cost_credits=0,free_principal_id='p',waiting_expires_at=999999,error_code='GENERATION_FAILED' WHERE job_id='retry-replay'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('retry-replay',0,'free',0,999999,'delivered')");
  const app = createApp({ store:repo, queue:{send:async()=>{}}, now:()=>1000 });
  const request = (owner,key) => new Request('https://local.test/api/jobs/retry-replay/retry',{method:'POST',headers:{cookie:`__Host-fpr_session=${owner}`,'Idempotency-Key':key,'content-type':'application/json'},body:'{}'});
  const key = 'r12-retry-replay-key-0001';
  const first = await app.fetch(request('v',key)); const firstBody = await first.json();
  const replay = await app.fetch(request('v',key));
  assert.equal(first.status,202);
  assert.equal(replay.status,202,await replay.clone().text());
  assert.deepEqual(await replay.json(),firstBody);
  assert.equal((await app.fetch(request('v','r12-retry-other-key-0001'))).status,409);
  assert.equal((await app.fetch(request('other',key))).status,404);
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE job_id='retry-replay'").get().n,2);
  assert.equal(db.prepare("SELECT retry_count FROM jobs WHERE job_id='retry-replay'").get().retry_count,1);
  // A lost client response can be retried after the durable worker has already
  // claimed or completed the retried job. The original retry key remains a
  // receipt lookup; it must not become a conflict or create another attempt.
  db.exec("UPDATE jobs SET state='processing',phase='restoring' WHERE job_id='retry-replay'");
  const afterDispatch = await app.fetch(request('v', key));
  assert.equal(afterDispatch.status, 202, await afterDispatch.clone().text());
  assert.deepEqual(await afterDispatch.json(), { ...firstBody, state:'processing', phase:'restoring', cancelable:false, retryable:false });
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE job_id='retry-replay'").get().n,2);
  db.exec("UPDATE jobs SET state='succeeded',phase='complete',completed_at=1001,output_object_key='fpr_output/retry-replay.png' WHERE job_id='retry-replay'");
  const afterSuccess = await app.fetch(request('v', key));
  assert.equal(afterSuccess.status, 202, await afterSuccess.clone().text());
  // A durable retry receipt is a lookup token, not a frozen job snapshot.
  // Once the retried job settles, its strict R12 response must expose the
  // terminal ledger fact required by the wire contract.
  assert.deepEqual(await afterSuccess.json(), { ...firstBody, state:'succeeded', phase:'complete', reservation_state:'settled', cancelable:false, retryable:false, completed_at:1001, result_available:true });
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE job_id='retry-replay'").get().n,2);
  f.db.close();
});

test('R12 retry receipt reads the current settled envelope after the real consumer completes attempt one', async () => {
  const f = fixture(); f.now(1000); const { repo, db } = f; await repo.ensureVisitor('v');
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('google','v','google','subject',1,1,1)");
  db.exec("INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES('p','google','google')");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('retry-consumer-q','v',1,'q','r12_20260911','r12_pixels_v1','free',512,'raw','normalized','normalized/q.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','retry-consumer')");
  await repo.saveJob({job_id:'retry-consumer',visitor_id:'v',state:'failed',input_object_key:'normalized/q.png',input_mime:'image/png',input_width:512,input_height:512,input_moderation_passed_at:1,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='retry-consumer-q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='terminal',normalized_sha256='normalized',cost_credits=0,free_principal_id='p',waiting_expires_at=999999,error_code='GENERATION_FAILED' WHERE job_id='retry-consumer'");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('retry-consumer',0,'free',0,999999,'delivered')");
  const app = createApp({ store:repo, queue:{send:async()=>{}}, now:()=>1000 });
  const key = 'r12-retry-consumer-key-0001';
  const request = () => new Request('https://local.test/api/jobs/retry-consumer/retry',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':key,'content-type':'application/json'},body:'{}'});
  assert.equal((await app.fetch(request())).status,202);
  const objects = new Map([['normalized/q.png',png(512,512)]]);
  const scheduler = new R12Scheduler(repo,{now:()=>1000,randomUUID:()=>crypto.randomUUID(),budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:2,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100}});
  const result = await processQueueMessage({body:{job_id:'retry-consumer',visitor_id:'v'},ack:()=>{}},{
    R12_SCHEDULER:scheduler, REPOSITORY:repo,
    INPUT_BUCKET:{get:async(key)=>objects.has(key)?{arrayBuffer:async()=>objects.get(key).buffer}:null},
    OUTPUT_BUCKET:{put:async(key,bytes)=>objects.set(key,new Uint8Array(bytes)),get:async(key)=>objects.has(key)?{}:null},
    OUTPUT_IMAGES:localImagesBinding(), MODERATION:{check:async()=>({flagged:false})},
    PROVIDER:{submit:async()=>({request_id:'retry-consumer-provider',state:'queued'}),status:async()=>({state:'succeeded',raw_status:'succeeded'}),result:async()=>({bytes:png(1024,1024)})}, NOW:()=>1000,
  });
  assert.equal(result.state,'succeeded');
  const replay = await app.fetch(request());
  assert.equal(replay.status,202,await replay.clone().text());
  assert.deepEqual(await replay.json(),{
    job_id:'retry-consumer',restoration_type:'face',state:'succeeded',phase:'complete',mode:'free',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',
    processing:{width:512,height:512},expected_output:{width:1024,height:1024},cost_credits:0,reservation_state:'settled',debit_outcome:'trial_consumed',retry_count:1,
    retryable:false,cancelable:false,poll_after_ms:1000,created_at:1000,retention_deadline_at:999999,waiting_expires_at:999999,completed_at:1000,result_available:true,reconciliation_required:false,error_code:null,
  });
  assert.deepEqual({ ...db.prepare("SELECT debit_outcome FROM jobs WHERE job_id='retry-consumer'").get() }, { debit_outcome:'trial_consumed' });
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_outbox WHERE job_id='retry-consumer'").get().n,2);
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='retry-consumer'").get().n,1);
  f.db.close();
});

test('R12 retry re-reserves the original paid R12 lot and emits attempt one without mixing legacy credits', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('r12_lot','cs','buyer',1,999999,'pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('retry-paid-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','normalized','normalized/retry-paid-q.png',1024,512,1024,512,1,5,0,'fixture',1,999999,999999,'consumed','retry_paid')");
  await repo.saveJob({job_id:'retry_paid',visitor_id:'buyer',state:'failed',input_object_key:'normalized/retry-paid-q.png',input_mime:'image/png',input_width:1024,input_height:512,retention_deadline_at:999999});
  db.exec("UPDATE jobs SET quote_id='retry-paid-q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='terminal',cost_credits=5,retry_count=0,error_code='GENERATION_FAILED' WHERE job_id='retry_paid'");
  db.exec("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,created_at,catalog_version,spec_version,attempt_no) VALUES('retry_paid','buyer','credits',5,'released',0,1,'r12_20260911','r12_pixels_v1',0)");
  db.exec("INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('retry_paid','r12_pack','r12_lot',5,'r12_20260911','r12_pixels_v1')");
  db.exec("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('retry_paid',0,'paid',0,999999,'delivered')");
  const app = createApp({ store:repo, providerEnabled:true, queue:{send:async()=>{}}, now:()=>1000 });
  const response = await app.fetch(new Request('https://local.test/api/jobs/retry_paid/retry', { method:'POST', headers:{cookie:'__Host-fpr_session=buyer','Idempotency-Key':'r12-retry-paid-0001','content-type':'application/json'},body:'{}' }));
  assert.equal(response.status,202,await response.clone().text());
  assert.deepEqual({ ...db.prepare("SELECT state,phase,retry_count FROM jobs WHERE job_id='retry_paid'").get() }, { state:'queued',phase:'waiting',retry_count:1 });
  assert.deepEqual({ ...db.prepare("SELECT status,attempt_no FROM generation_reservations WHERE job_id='retry_paid'").get() }, { status:'reserved',attempt_no:1 });
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='r12_lot'").get().credits_job_reserved,5);
  assert.deepEqual({ ...db.prepare("SELECT class,state FROM generation_outbox WHERE job_id='retry_paid' AND attempt_no=1").get() }, { class:'paid',state:'pending' });
  f.db.close();
});

test('R12 versioned checkout persists the subscription snapshot and reads only its verified registry row', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO catalog_price_registry(catalog_version,plan,spec_version,price_id,product_id,currency,amount_cents,credits,mode,recurring_interval,recurring_interval_count,livemode,active,verified_at,verification_source) VALUES('r12_20260911','sub_starter_monthly','r12_pixels_v1','price_r12_starter','prod_r12_starter','usd',599,375,'subscription','month',1,0,1,1,'synthetic_fixture_only')");
  const registry = await repo.getR12PriceRegistry('sub_starter_monthly');
  assert.equal(registry.price_id, 'price_r12_starter');
  assert.equal(await repo.recordStripeCheckoutSession({ session_id:'cs_r12_sub', checkout_url:'https://checkout.invalid/r12' }, {
    visitorId:'buyer', plan:'sub_starter_monthly', priceId:'price_r12_starter', mode:'subscription', catalogVersion:'r12_20260911', specVersion:'r12_pixels_v1', amountCents:599, credits:375, currency:'usd',
  }), true);
  assert.deepEqual(await repo.getStripeCheckoutSession('cs_r12_sub'), {
    sessionId:'cs_r12_sub', visitorId:'buyer', plan:'sub_starter_monthly', priceId:'price_r12_starter', mode:'subscription', catalogVersion:'r12_20260911', specVersion:'r12_pixels_v1', amountCents:599, credits:375, currency:'usd',
  });
  f.db.close();
});

test('R12 synthetic webhook grants use registry line items and persist versioned lots and periods', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  const env = Object.fromEntries(Object.values(R12_PLAN_CATALOG).map((item, index) => [item.priceEnv, `price_r12_${index}`]));
  const packRegistry = { catalog_version:'r12_20260911',plan:'pack_small',spec_version:'r12_pixels_v1',price_id:'price_r12_0',product_id:'prod_pack',currency:'usd',amount_cents:299,credits:150,mode:'payment',recurring_interval:null,recurring_interval_count:null,livemode:0,active:1,verified_at:1,verification_source:'synthetic_fixture_only' };
  const subRegistry = { catalog_version:'r12_20260911',plan:'sub_starter_monthly',spec_version:'r12_pixels_v1',price_id:'price_r12_2',product_id:'prod_sub',currency:'usd',amount_cents:599,credits:375,mode:'subscription',recurring_interval:'month',recurring_interval_count:1,livemode:0,active:1,verified_at:1,verification_source:'synthetic_fixture_only' };
  const packCheckout = { sessionId:'cs_pack',visitorId:'buyer',plan:'pack_small',priceId:'price_r12_0',mode:'payment',catalogVersion:'r12_20260911',specVersion:'r12_pixels_v1',amountCents:299,credits:150,currency:'usd' };
  const subCheckout = { sessionId:'cs_sub',visitorId:'buyer',plan:'sub_starter_monthly',priceId:'price_r12_2',mode:'subscription',catalogVersion:'r12_20260911',specVersion:'r12_pixels_v1',amountCents:599,credits:375,currency:'usd' };
  assert.equal(await repo.recordStripeCheckoutSession({session_id:'cs_pack'},packCheckout),true); assert.equal(await repo.recordStripeCheckoutSession({session_id:'cs_sub'},subCheckout),true);
  const packEvent = { id:'evt_r12_pack',type:'checkout.session.completed',livemode:false,data:{object:{id:'cs_pack',mode:'payment',payment_status:'paid',payment_intent:'pi_pack',customer:'cus_pack',metadata:{visitor_id:'buyer',plan:'pack_small',price_id:'price_r12_0',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1'},line_items:{data:[{quantity:1,price:{id:'price_r12_0',product:'prod_pack',currency:'usd',unit_amount:299,livemode:false}}]}}}};
  const packClaim = await repo.claimStripeEvent(packEvent); const packIdentity = extractR12StripePackIdentity(packEvent,packCheckout,packRegistry,{env});
  assert.equal(await repo.applyR12StripePack(packEvent,packIdentity,packClaim.claimToken),true);
  assert.equal(db.prepare("SELECT credits_remaining FROM r12_pack_credit_lots WHERE session_id='cs_pack'").get().credits_remaining,150);
  const invoiceEvent = { id:'evt_r12_invoice',type:'invoice.paid',livemode:false,data:{object:{id:'in_r12',customer:'cus_sub',subscription:'sub_r12',period_start:100,period_end:200,payment_intent:'pi_sub',parent:{subscription_details:{subscription:'sub_r12',metadata:{visitor_id:'buyer',plan:'sub_starter_monthly',price_id:'price_r12_2',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1'}}},lines:{data:[{quantity:1,price:{id:'price_r12_2',product:'prod_sub',currency:'usd',unit_amount:599,livemode:false,recurring:{interval:'month',interval_count:1}}}]}}}};
  const invoiceIdentity = extractR12StripeInvoiceIdentity(invoiceEvent,subCheckout,subRegistry,{env}); assert.equal(invoiceIdentity.credits,375);
  const invoiceClaim = await repo.claimStripeEvent(invoiceEvent);
  assert.equal(await repo.applyR12StripeInvoice(invoiceEvent,invoiceIdentity,invoiceClaim.claimToken),true);
  assert.equal(db.prepare("SELECT credits_remaining FROM r12_subscription_credit_periods WHERE invoice_id='in_r12'").get().credits_remaining,375);
  assert.equal(db.prepare("SELECT count(*) AS n FROM r12_subscription_credit_periods WHERE subscription_id='sub_r12'").get().n,1);
  const renewalEvent = { ...invoiceEvent, id:'evt_r12_renewal', data:{ object:{ ...invoiceEvent.data.object, id:'in_r12_renewal', period_start:200, period_end:300, payment_intent:'pi_sub_renewal' } } };
  const renewalIdentity = extractR12StripeInvoiceIdentity(renewalEvent,subCheckout,subRegistry,{env});
  const renewalClaim = await repo.claimStripeEvent(renewalEvent);
  assert.equal(await repo.applyR12StripeInvoice(renewalEvent,renewalIdentity,renewalClaim.claimToken),true);
  assert.equal(db.prepare("SELECT count(*) AS n FROM r12_subscription_credit_periods WHERE subscription_id='sub_r12'").get().n,2);
  const olderEvent = { ...invoiceEvent, id:'evt_r12_older', data:{ object:{ ...invoiceEvent.data.object, id:'in_r12_older', period_start:150, period_end:250, payment_intent:'pi_sub_older' } } };
  const olderIdentity = extractR12StripeInvoiceIdentity(olderEvent,subCheckout,subRegistry,{env});
  const olderClaim = await repo.claimStripeEvent(olderEvent);
  assert.equal(await repo.applyR12StripeInvoice(olderEvent,olderIdentity,olderClaim.claimToken),false, 'older or overlapping renewal must not mint a grant');
  assert.equal(db.prepare("SELECT count(*) AS n FROM r12_subscription_credit_periods WHERE subscription_id='sub_r12'").get().n,2);
  assert.equal(await repo.applyR12StripeInvoice(invoiceEvent,invoiceIdentity,invoiceClaim.claimToken),false, 'replayed terminal event cannot grant a second period');
  assert.throws(() => extractR12StripePackIdentity({...packEvent,data:{object:{...packEvent.data.object,line_items:{data:[{quantity:2,price:packEvent.data.object.line_items.data[0].price}]}}}},packCheckout,packRegistry,{env}),StripeClientError);
  f.db.close();
});

test('R12 pack allocation is atomically reserved, submitted, settled and never debits a legacy lot', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('r12_lot','cs','buyer',1,999999,'pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('paid-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','normalized','normalized/paid-q.png',1024,512,1024,512,1,5,0,'fixture',1,999999,999999,'ready')");
  const job = await repo.consumeR12Quote('paid-q','buyer',{ job_id:'paid-r12-job', retention_deadline_at:999999, waiting_expires_at:999999 });
  assert.ok(job);
  assert.deepEqual({ ...db.prepare("SELECT source,credits FROM generation_allocations WHERE job_id='paid-r12-job'").get() }, { source:'r12_pack', credits:5 });
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='r12_lot'").get().credits_job_reserved,5);
  assert.equal(await repo.claimProviderSubmission('paid-r12-job',{maxGlobalSubmits:10,maxVisitorSubmits:10,windowSeconds:3600,maxInputPixels:16777216}),true);
  await repo.updateJob('paid-r12-job',{state:'processing'});
  await repo.completeGeneration('paid-r12-job',{output_object_key:'fpr_output/result.png'});
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='r12_lot'").get() }, { credits_remaining:145,credits_used:5,credits_job_reserved:0 });
  assert.equal(db.prepare("SELECT count(*) AS n FROM pack_credit_lots").get().n,0);
  assert.equal(db.prepare("SELECT credits_balance FROM visitors WHERE visitor_id='buyer'").get().credits_balance,145);
  f.db.close();
});

test('R12 reserved pack credits release on a confirmed failure and expired R12 lots cannot admit a fresh provider submit', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('r12_lot','cs','buyer',1,999999,'pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('paid-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','normalized','normalized/paid-q.png',1024,512,1024,512,1,5,0,'fixture',1,999999,999999,'ready')");
  assert.ok(await repo.consumeR12Quote('paid-q','buyer',{ job_id:'released-r12-job', retention_deadline_at:999999, waiting_expires_at:999999 }));
  assert.equal(await repo.releaseGeneration('released-r12-job',{confirmed:true}),true);
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='r12_lot'").get().credits_job_reserved,0);
  db.exec("UPDATE r12_pack_credit_lots SET expires_at=1 WHERE lot_id='r12_lot'");
  assert.equal(await repo.claimProviderSubmission('released-r12-job',{maxGlobalSubmits:10,maxVisitorSubmits:10,windowSeconds:3600,maxInputPixels:16777216}),false);
  f.db.close();
});

test('R12 paid waiting expiry atomically expires its durable outbox and releases the exact R12 allocation once', async () => {
  const f = fixture(); const { repo, db } = f; f.now(1000); await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('expiry-cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('expiry-lot','expiry-cs','buyer',1,999999,'expiry-pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('expiry-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','normalized','normalized/expiry-q.png',1024,512,1024,512,1,5,0,'fixture',1,1999,1999,'ready')");
  assert.ok(await repo.consumeR12Quote('expiry-q','buyer',{ job_id:'expiry-paid-job', retention_deadline_at:1999, waiting_expires_at:1999 }));
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='expiry-lot'").get().credits_job_reserved, 5);

  assert.equal(await repo.expireR12WaitingOutboxJob('expiry-paid-job', 0, 2000), true);
  assert.equal(await repo.expireR12WaitingOutboxJob('expiry-paid-job', 0, 2000), false, 'a repeated sweep cannot release twice');
  assert.deepEqual({ ...db.prepare("SELECT state,phase,error_code FROM jobs WHERE job_id='expiry-paid-job'").get() }, { state:'expired', phase:'terminal', error_code:'QUEUE_EXPIRED' });
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='expiry-paid-job' AND attempt_no=0").get().state, 'expired');
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='expiry-paid-job'").get().status, 'released');
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='expiry-lot'").get() }, { credits_remaining:150, credits_used:0, credits_job_reserved:0 });

  f.db.close();
});

test('R12 paid waiting expiry releases only its R12 subscription-period reservation', async () => {
  const f = fixture(); const { repo, db } = f; f.now(1000); await repo.ensureVisitor('subscriber');
  db.exec("INSERT INTO r12_subscriptions(subscription_id,visitor_id,customer_id,price_id,plan,catalog_version,spec_version,status,current_period_start,current_period_end,created_at,updated_at) VALUES('expiry-sub','subscriber','cus','price','sub_starter_monthly','r12_20260911','r12_pixels_v1','active',1,999999,1,1)");
  db.exec("INSERT INTO r12_subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining,credits_used,credits_job_reserved,catalog_version,spec_version,created_at) VALUES('expiry-period','expiry-invoice','expiry-sub','subscriber',1,999999,375,375,0,0,'r12_20260911','r12_pixels_v1',1)");
  db.exec("UPDATE visitors SET credits_balance=375 WHERE visitor_id='subscriber'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('expiry-sub-q','subscriber',1,'q','r12_20260911','r12_pixels_v1','paid',1536,'raw','normalized','normalized/expiry-sub-q.png',1536,512,1536,512,1,10,0,'fixture',1,1999,1999,'ready')");
  assert.ok(await repo.consumeR12Quote('expiry-sub-q','subscriber',{ job_id:'expiry-sub-job', retention_deadline_at:1999, waiting_expires_at:1999 }));
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='expiry-period'").get().credits_job_reserved, 10);
  assert.equal(await repo.expireR12WaitingOutboxJob('expiry-sub-job', 0, 2000), true);
  assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='expiry-sub-job'").get() }, { state:'expired', phase:'terminal' });
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='expiry-sub-job'").get().status, 'released');
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='expiry-period'").get() }, { credits_remaining:375, credits_used:0, credits_job_reserved:0 });
  f.db.close();
});

test('R12 expiry loses to a paid dispatch and never releases an externally ambiguous reservation', async () => {
  const f = fixture(); const { repo, db } = f; f.now(1000); await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('dispatch-expiry-cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('dispatch-expiry-lot','dispatch-expiry-cs','buyer',1,999999,'dispatch-expiry-pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('dispatch-expiry-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','dispatch-expiry-hash','normalized/dispatch-expiry-q.png',1024,512,1024,512,1,5,0,'fixture',1,2000,2000,'ready')");
  assert.ok(await repo.consumeR12Quote('dispatch-expiry-q','buyer',{ job_id:'dispatch-expiry-job', retention_deadline_at:2000, waiting_expires_at:2000 }));
  const scheduler = new R12Scheduler(repo, { now: () => 1999, randomUUID: () => crypto.randomUUID(), paidBudget: { policyVersion:'synthetic_paid_expiry', reserveUsdMicros:1, maxReservedUsdMicrosTotal:100, maxAttempts:10 } });
  assert.ok(await scheduler.claimPaid('dispatch-expiry-job'));
  assert.equal(await repo.expireR12WaitingOutboxJob('dispatch-expiry-job', 0, 2000), false);
  assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='dispatch-expiry-job'").get() }, { state:'processing', phase:'dispatching' });
  assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='dispatch-expiry-job'").get().state, 'claimed');
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='dispatch-expiry-job'").get().status, 'reserved');
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='dispatch-expiry-lot'").get().credits_job_reserved, 5);
  db.exec("UPDATE generation_reservations SET status='unknown',submission_started=1 WHERE job_id='dispatch-expiry-job'");
  assert.equal(await repo.markRetentionExpired('dispatch-expiry-job', 2001), true);
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='dispatch-expiry-job'").get().status, 'unknown');
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='dispatch-expiry-lot'").get().credits_job_reserved, 5);
  f.db.close();
});

test('R12 file SQLite expiry returns false when the product scheduler dispatch wins after expiry preflight', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-expiry-race-`);
  const databasePath = `${directory}/r12.sqlite`;
  const db = new DatabaseSync(databasePath);
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  const binding = {
    prepare(sql) { return { bind(...args) { return { sql, args, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }; } }; },
    async batch(statements) { db.exec('BEGIN'); try { const results = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } })); db.exec('COMMIT'); return results; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  };
  let now = 1000;
  const repo = new D1Repository(binding, { now: () => now, randomUUID: () => 'race-id' });
  try {
    await repo.ensureVisitor('buyer');
    db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('race-cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
    db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('race-lot','race-cs','buyer',1,999999,'race-pi',299,'usd',150,150,0,0,0,0,0,'active',1)");
    db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
    db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('race-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','race-hash','normalized/race-q.png',1024,512,1024,512,1,5,0,'fixture',1,1999,1999,'ready')");
    assert.ok(await repo.consumeR12Quote('race-q', 'buyer', { job_id:'race-job', retention_deadline_at:1999, waiting_expires_at:1999 }));
    now = 2000;
    const atomic = repo.atomic.bind(repo);
    let dispatched = false;
    repo.atomic = async (statements) => {
      if (!dispatched) {
        dispatched = true;
        const child = spawnSync(process.execPath, [new URL('./r12-file-sqlite-race-child.mjs', import.meta.url).pathname, databasePath, 'race-job', 'race-dispatch-token', '1998'], { encoding:'utf8' });
        assert.equal(child.status, 0, child.stderr);
      }
      return atomic(statements);
    };
    assert.equal(await repo.expireR12WaitingOutboxJob('race-job', 0, 2000), false);
    assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='race-job'").get() }, { state:'processing', phase:'dispatching' });
    assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='race-job'").get().state, 'claimed');
    assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='race-job'").get().status, 'reserved');
    assert.equal(db.prepare("SELECT submission_started FROM generation_reservations WHERE job_id='race-job'").get().submission_started, 0, 'durable scheduler claim occurs before the provider submission claim');
    assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='race-lot'").get().credits_job_reserved, 5);
  } finally {
    db.close();
    rmSync(directory, { recursive:true, force:true });
  }
});

test('R12 active subscription-period allocation settles its own versioned period without touching a pack', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('subscriber');
  db.exec("INSERT INTO r12_subscriptions(subscription_id,visitor_id,customer_id,price_id,plan,catalog_version,spec_version,status,current_period_start,current_period_end,created_at,updated_at) VALUES('sub','subscriber','cus','price','sub_starter_monthly','r12_20260911','r12_pixels_v1','active',1,999999,1,1)");
  db.exec("INSERT INTO r12_subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining,credits_used,credits_job_reserved,catalog_version,spec_version,created_at) VALUES('period','inv','sub','subscriber',1,999999,375,375,0,0,'r12_20260911','r12_pixels_v1',1)");
  db.exec("UPDATE visitors SET credits_balance=375 WHERE visitor_id='subscriber'");
  db.exec("INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state) VALUES('sub-q','subscriber',1,'q','r12_20260911','r12_pixels_v1','paid',1536,'raw','normalized','normalized/sub-q.png',1536,512,1536,512,1,10,0,'fixture',1,999999,999999,'ready')");
  assert.ok(await repo.consumeR12Quote('sub-q','subscriber',{ job_id:'subscription-r12-job', retention_deadline_at:999999, waiting_expires_at:999999 }));
  assert.equal(db.prepare("SELECT source FROM generation_allocations WHERE job_id='subscription-r12-job'").get().source,'r12_subscription');
  assert.equal(await repo.claimProviderSubmission('subscription-r12-job',{maxGlobalSubmits:10,maxVisitorSubmits:10,windowSeconds:3600,maxInputPixels:16777216}),true);
  await repo.updateJob('subscription-r12-job',{state:'processing'});
  await repo.completeGeneration('subscription-r12-job',{output_object_key:'fpr_output/subscription.png'});
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='period'").get() }, { credits_remaining:365,credits_used:10,credits_job_reserved:0 });
  assert.equal(db.prepare("SELECT credits_balance FROM visitors WHERE visitor_id='subscriber'").get().credits_balance,365);
  f.db.close();
});

test('R12 legacy migration anchor is enforced by durable admission, not only quota reads', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('legacy');
  db.exec("INSERT INTO free_principals(principal_id,kind,legacy_time_anchor_at,legacy_once_used) VALUES('legacy_anchor','legacy_once',1000,1)");
  assert.equal(await repo.r12FreeEligible('legacy_anchor', 1000 + FREE_CYCLE_SECONDS - 1), false);
  assert.equal(await repo.r12FreeEligible('legacy_anchor', 1000 + FREE_CYCLE_SECONDS), false, 'a consumed anonymous preview must bind Google rather than renew itself');
  db.close();
});

test('R12 new anonymous visitor cannot mint a legacy_once principal, while a migration-provisioned unused preview remains one-time', async () => {
  const f = fixture(); const { repo, db } = f;
  await repo.ensureVisitor('new-anonymous');
  const newQuota = await repo.r12FreeQuota('new-anonymous', 1000);
  assert.deepEqual({ state:newQuota.state, available:newQuota.available, identity_kind:newQuota.identity_kind }, { state:'account_required', available:false, identity_kind:'anonymous' });
  assert.equal(db.prepare("SELECT count(*) AS n FROM free_principals WHERE principal_id='legacy_new-anonymous'").get().n, 0);

  await repo.ensureVisitor('old-anonymous');
  db.exec("INSERT INTO free_principals(principal_id,kind,legacy_once_used) VALUES('legacy_old-anonymous','legacy_once',0)");
  db.exec("INSERT INTO free_identity_aliases(visitor_id,principal_id,linked_at) VALUES('old-anonymous','legacy_old-anonymous',1)");
  assert.equal((await repo.r12FreeQuota('old-anonymous', 1000)).available, true);
  db.exec("UPDATE free_principals SET legacy_once_used=1,last_success_at=1000,next_eligible_at=2593000 WHERE principal_id='legacy_old-anonymous'");
  assert.equal((await repo.r12FreeQuota('old-anonymous', 2593000)).available, false, 'the consumed preview cannot become a second anonymous cycle');
  f.db.close();
});

test('R12 invoice webhook can recover its persisted subscription checkout without checkout-session metadata', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs_sub_recovered','buyer','sub_starter_monthly','price_r12_sub','subscription','r12_20260911','r12_pixels_v1',599,375,'usd',10)");
  const checkout = await repo.findR12SubscriptionCheckout({ visitorId:'buyer', plan:'sub_starter_monthly', priceId:'price_r12_sub' });
  assert.equal(checkout.sessionId, 'cs_sub_recovered');
  assert.equal(checkout.catalogVersion, 'r12_20260911');
  f.db.close();
});

test('R12 pack refund and dispute stay in the R12 source ledger with trusted receipts and conservation', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('buyer');
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs_refund','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('r12_lot_refund','cs_refund','buyer',1,999999,'pi_r12_refund',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES('evt_purchase','checkout.session.completed',1,'applied',1)");
  db.exec("INSERT INTO r12_stripe_pack_purchases(session_id,visitor_id,plan,price_id,credits_granted,customer_id,payment_intent_id,stripe_event_id,created_at) VALUES('cs_refund','buyer','pack_small','price',150,'cus_refund','pi_r12_refund','evt_purchase',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='buyer'");
  const reserved = await repo.reserveRefund('r12_lot_refund','buyer','refund_r12','refund-key');
  assert.deepEqual({ lotId:reserved.lotId, paymentIntentId:reserved.paymentIntentId, refundableCredits:reserved.refundableCredits, amountMinor:reserved.amountMinor, idempotencyKey:reserved.idempotencyKey, isR12:reserved.isR12 }, { lotId:'r12_lot_refund', paymentIntentId:'pi_r12_refund', refundableCredits:150, amountMinor:299, idempotencyKey:'refund-key', isR12:true });
  assert.equal(await repo.claimRefundSubmission('refund_r12','buyer'), true);
  assert.equal(await repo.finalizeRefund('refund_r12','re_r12_refund','succeeded'), true);
  assert.deepEqual({ ...db.prepare("SELECT credits_remaining,credits_used,credits_refunded,credits_reserved,credits_job_reserved,refunded_minor,status FROM r12_pack_credit_lots WHERE lot_id='r12_lot_refund'").get() }, { credits_remaining:0, credits_used:0, credits_refunded:150, credits_reserved:0, credits_job_reserved:0, refunded_minor:299, status:'refunded' });
  assert.equal(db.prepare("SELECT count(*) AS n FROM pack_refund_requests").get().n, 0, 'legacy refund tables must remain untouched');
  assert.equal(db.prepare("SELECT credits_balance FROM visitors WHERE visitor_id='buyer'").get().credits_balance, 0);

  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs_dispute','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('r12_lot_dispute','cs_dispute','buyer',1,999999,'pi_r12_dispute',299,'usd',150,150,0,0,0,0,0,'active',1)");
  db.exec("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count,claim_token) VALUES('evt_purchase_dispute','checkout.session.completed',1,'applied',1,NULL),('evt_dispute','charge.dispute.created',2,'processing',1,'claim')");
  db.exec("INSERT INTO r12_stripe_pack_purchases(session_id,visitor_id,plan,price_id,credits_granted,customer_id,payment_intent_id,stripe_event_id,created_at) VALUES('cs_dispute','buyer','pack_small','price',150,'cus_dispute','pi_r12_dispute','evt_purchase_dispute',1)");
  const event = { id:'evt_dispute', type:'charge.dispute.created', data:{ object:{ id:'ch_dispute', payment_intent:'pi_r12_dispute', customer:'cus_dispute' } } };
  assert.equal(await repo.applyStripeRiskEvent(event, null, 'claim'), true);
  assert.equal(db.prepare("SELECT status FROM r12_pack_credit_lots WHERE lot_id='r12_lot_dispute'").get().status, 'disputed');
  assert.equal(db.prepare("SELECT billing_risk_blocked FROM visitors WHERE visitor_id='buyer'").get().billing_risk_blocked, 1);
  f.db.close();
});

test('R12 migration rebuilds jobs for canceled without losing populated ledger, reservation, or audit references', () => {
  const db = new DatabaseSync(':memory:');
  const migrationUrl = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(migrationUrl).filter((file) => file.endsWith('.sql') && file < '0011_r12_versioned_processing.sql').sort()) {
    db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
  }
  db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,credits_balance,created_at,updated_at)
      VALUES('migration-owner',1,1,5,1,1);
    INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at)
      VALUES('migration-checkout','migration-owner','pack_small','price_legacy','payment',1);
    INSERT INTO pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,notice_candidate_at,created_at)
      VALUES('migration-lot','migration-checkout','migration-owner',1,999999,'pi_migration',499,'usd',5,5,0,0,0,0,0,'active',1,1);
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,provider_request_id,provider_status_raw,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at)
      VALUES('migration-job','migration-owner','processing','fpr_input/migration.png','sd',0.5,2,0,0,'image/png',512,512,1,'provider_migration','IN_PROGRESS','zero',0,999999,1,1);
    INSERT INTO audit_events(visitor_id,job_id,event,details,actor,created_at)
      VALUES('migration-owner','migration-job','generation_started','{}','system',1);
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at)
      VALUES('migration-credit','migration-owner','succeeded','fpr_input/credit.png','sd',0.5,2,0,0,'image/png',512,512,1,'credits_debited',0,999999,1,1);
    INSERT INTO credit_transactions(job_id,visitor_id,event,delta_credits,tier,source,created_at)
      VALUES('migration-credit','migration-owner','generation_succeeded',-5,'sd','pack',1);
    INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at)
      VALUES('migration-job','migration-owner','credits',5,'unknown',1,'provider_migration',1);
    INSERT INTO credit_debit_lots(job_id,lot_id,visitor_id,credits,source,created_at)
      VALUES('migration-job','migration-lot','migration-owner',5,'pack',1);
    INSERT INTO generation_allocations(job_id,source,lot_id,credits)
      VALUES('migration-job','pack','migration-lot',5);
  `);

  db.exec('BEGIN');
  try {
    db.exec(readFileSync(new URL('../migrations/0011_r12_versioned_processing.sql', import.meta.url), 'utf8'));
    assert.equal(db.prepare("UPDATE jobs SET state='canceled' WHERE job_id='migration-job'").run().changes, 1);
    assert.deepEqual({ ...db.prepare("SELECT state,provider_request_id,provider_status_raw,input_object_key FROM jobs WHERE job_id='migration-job'").get() }, {
      state: 'canceled', provider_request_id: 'provider_migration', provider_status_raw: 'IN_PROGRESS', input_object_key: 'fpr_input/migration.png',
    });
    assert.equal(db.prepare("SELECT count(*) AS n FROM audit_events WHERE job_id='migration-job'").get().n, 1);
    assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='migration-job'").get().status, 'unknown');
    assert.equal(db.prepare("SELECT provider_request_id FROM generation_reservations WHERE job_id='migration-job'").get().provider_request_id, 'provider_migration');
    assert.equal(db.prepare("SELECT credits FROM credit_debit_lots WHERE job_id='migration-job'").get().credits, 5);
    assert.equal(db.prepare("SELECT credits FROM generation_allocations WHERE job_id='migration-job'").get().credits, 5);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    db.exec('ROLLBACK');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  assert.equal(db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='jobs'").get().sql.includes("'canceled'"), false);
  db.close();
});

test('R12 migration persists only a coarse referrer host without retaining the raw referrer', async () => {
  const f = fixture();
  await f.repo.ensureVisitor('referrer-owner');
  const job = await f.repo.saveJob({
    job_id: 'referrer-job', visitor_id: 'referrer-owner', state: 'queued',
    input_object_key: 'fpr_input/referrer.png', input_mime: 'image/png',
    input_width: 512, input_height: 512, referrer_host: 'example.test',
    analytics: { referrer_host: 'example.test', raw: 'https://example.test/private?token=redacted' },
    retention_deadline_at: 999999,
  });
  assert.equal(job.referrer_host, 'example.test');
  assert.equal(f.db.prepare("SELECT count(*) AS n FROM pragma_table_info('jobs') WHERE name='referrer_host'").get().n, 1);
  assert.equal(f.db.prepare("SELECT referrer_host FROM jobs WHERE job_id='referrer-job'").get().referrer_host, 'example.test');
  assert.equal(f.db.prepare("SELECT count(*) AS n FROM pragma_table_info('jobs') WHERE name='referrer_url' OR name='referrer_query'").get().n, 0);
  f.db.close();
});

test('R12 actual SQLite retention tombstone survives an R2 cleanup failure and a closed/reopened repository retries persisted object keys', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-retention-restart-`); const databasePath = `${directory}/r12.sqlite`;
  const bindingFor = (db) => ({
    prepare(sql) { return { bind(...args) { return { sql, args, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }; } }; },
    async batch(statements) { db.exec('BEGIN'); try { const result = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } })); db.exec('COMMIT'); return result; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  });
  let db = new DatabaseSync(databasePath);
  try {
    for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'first-process' });
    await repo.ensureVisitor('retention-owner');
    await repo.saveJob({ job_id: 'retention-restart', visitor_id: 'retention-owner', state: 'succeeded', input_object_key: 'fpr_input/uncommon-retention-source.bin', output_object_key: 'fpr_output/uncommon-retention-result.bin', input_mime: 'image/png', input_width: 512, input_height: 512, retention_deadline_at: 1 });
    const first = await processRetentionSweep({ repository: repo, assets: { async deleteJob() { throw new Error('synthetic R2 cleanup failure'); } }, now: 100 });
    assert.deepEqual(first, { scanned: 1, expired: 0, failed: 1 });
    assert.deepEqual({ ...db.prepare("SELECT state,input_object_key,output_object_key,retention_input_object_key,retention_output_object_key,retention_deleted_at FROM jobs WHERE job_id='retention-restart'").get() }, { state: 'expired', input_object_key: 'deleted/retention-restart', output_object_key: null, retention_input_object_key: 'fpr_input/uncommon-retention-source.bin', retention_output_object_key: 'fpr_output/uncommon-retention-result.bin', retention_deleted_at: null });

    db.close();
    db = new DatabaseSync(databasePath);
    const restarted = new D1Repository(bindingFor(db), { now: () => 101, randomUUID: () => 'second-process' });
    const deleted = [];
    const second = await processRetentionSweep({ repository: restarted, assets: { async deleteJob(current) { deleted.push([current.input_object_key, current.output_object_key]); } }, now: 101 });
    assert.deepEqual(second, { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(deleted, [['fpr_input/uncommon-retention-source.bin', 'fpr_output/uncommon-retention-result.bin']]);
    assert.equal(db.prepare("SELECT retention_deleted_at FROM jobs WHERE job_id='retention-restart'").get().retention_deleted_at, 101);
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: { async deleteJob() { throw new Error('duplicate cleanup must not run'); } }, now: 102 }), { scanned: 0, expired: 0, failed: 0 });
  } finally { db.close(); rmSync(directory, { recursive:true, force:true }); }
});

test('R12 explicit DELETE tombstone persists exact output cleanup keys across an R2 failure and closed/reopened SQLite', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-delete-restart-`); const databasePath = `${directory}/r12.sqlite`;
  const bindingFor = (db) => ({
    prepare(sql) { return { bind(...args) { return { sql, args, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }) }; } }; },
    async batch(statements) { db.exec('BEGIN'); try { const result = statements.map((statement) => ({ meta: { changes: Number(db.prepare(statement.sql).run(...statement.args).changes) } })); db.exec('COMMIT'); return result; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  });
  let db = new DatabaseSync(databasePath);
  try {
    for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
    const repo = new D1Repository(bindingFor(db), { now: () => 100, randomUUID: () => 'delete-first-process' });
    await repo.ensureVisitor('delete-retention-owner');
    await repo.saveJob({ job_id: 'delete-retention-restart', visitor_id: 'delete-retention-owner', state: 'succeeded', input_object_key: 'fpr_input/delete-source.uncommon', output_object_key: 'fpr_output/delete-result.custom', input_mime: 'image/png', input_width: 512, input_height: 512, retention_deadline_at: 999 });
    assert.equal((await repo.tombstoneR12Job('delete-retention-restart', 'delete-retention-owner')).state, 'deleted');
    assert.deepEqual({ ...db.prepare("SELECT retention_input_object_key,retention_output_object_key,retention_deleted_at FROM jobs WHERE job_id='delete-retention-restart'").get() }, { retention_input_object_key: 'fpr_input/delete-source.uncommon', retention_output_object_key: 'fpr_output/delete-result.custom', retention_deleted_at: null });
    assert.deepEqual(await processRetentionSweep({ repository: repo, assets: { async deleteJob() { throw new Error('synthetic R2 cleanup failure'); } }, now: 100 }), { scanned: 1, expired: 0, failed: 1 });
    assert.equal(db.prepare("SELECT retention_deleted_at FROM jobs WHERE job_id='delete-retention-restart'").get().retention_deleted_at, null);

    db.close();
    db = new DatabaseSync(databasePath);
    const restarted = new D1Repository(bindingFor(db), { now: () => 101, randomUUID: () => 'delete-second-process' }); const deleted = [];
    assert.deepEqual(await processRetentionSweep({ repository: restarted, assets: { async deleteJob(current) { deleted.push([current.input_object_key, current.output_object_key]); } }, now: 101 }), { scanned: 1, expired: 1, failed: 0 });
    assert.deepEqual(deleted, [['fpr_input/delete-source.uncommon', 'fpr_output/delete-result.custom']]);
    assert.equal(db.prepare("SELECT retention_deleted_at FROM jobs WHERE job_id='delete-retention-restart'").get().retention_deleted_at, 101);
  } finally { db.close(); rmSync(directory, { recursive:true, force:true }); }
});

test('R12 actual consumer observes a committed privacy tombstone after result write and removes the late output', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('owner');
  await repo.saveJob({ job_id:'late-result', visitor_id:'owner', state:'processing', input_object_key:'normalized/late-result.png', input_mime:'image/png', input_width:512, input_height:512, provider_request_id:'request_late', retention_deadline_at:999999 });
  db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='restoring',provider_request_id='request_late' WHERE job_id='late-result'");
  db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('late-result-checkout','owner','pack_small','price_late','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1)");
  db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('late-result-lot','late-result-checkout','owner',1,999999,'pi_late',299,'usd',150,150,0,0,5,0,0,'active',1)");
  db.exec("UPDATE visitors SET credits_balance=150 WHERE visitor_id='owner'");
  db.exec("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at,catalog_version,spec_version) VALUES('late-result','owner','credits',5,'reserved',1,'request_late',1,'r12_20260911','r12_pixels_v1')");
  db.exec("INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('late-result','r12_pack','late-result-lot',5,'r12_20260911','r12_pixels_v1')");
  assert.equal(await repo.validateReservation('late-result'), true);
  const deleted = [];
  const result = await processQueueMessage({ body:{job_id:'late-result',visitor_id:'owner'}, ack() {} }, {
    REPOSITORY: repo,
    INPUT_BUCKET:{ get:async()=>({arrayBuffer:async()=>png(512,512).buffer}) },
    OUTPUT_BUCKET:{ put:async()=>{ await repo.tombstoneR12Job('late-result','owner'); }, get:async()=>({}), delete:async(key)=>deleted.push(key) },
    OUTPUT_IMAGES:localImagesBinding(), MODERATION:{ check:async()=>({flagged:false}) },
    PROVIDER:{ submit:async()=>{ throw new Error('existing request must only resume'); }, status:async()=>({state:'succeeded',raw_status:'succeeded'}), result:async()=>({bytes:png(1024,1024)}) },
  });
  assert.deepEqual(result, { held:true, state:'deleted', error_code:'ASSET_EXPIRED' });
  assert.deepEqual(deleted, ['fpr_output/result_late-result.png']);
  assert.deepEqual({ ...db.prepare("SELECT state,phase,output_object_key FROM jobs WHERE job_id='late-result'").get() }, { state:'deleted',phase:'terminal',output_object_key:null });
  assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='late-result'").get().status,'reserved');
  f.db.close();
});

test('R12 output settlement refuses a write that cannot be read back from private R2', async () => {
  const job = {
    job_id: 'r12-output-readback', visitor_id: 'owner', state: 'processing',
    catalog_version: 'r12_20260911', spec_version: 'r12_pixels_v1', provider_request_id: 'request',
    input_object_key: 'normalized/r12-output-readback.png', input_mime: 'image/png',
    input_width: 512, input_height: 512, fidelity: 0.5, upscale_factor: 2, face_upscale: 0, seed: 0,
  };
  await assert.rejects(runJob(job, {
    REPOSITORY: { validateReservation: async () => true, getJob: async () => job, updateJob: async () => true },
    INPUT_BUCKET: { get: async () => ({ arrayBuffer: async () => png(512, 512).buffer }) },
    OUTPUT_BUCKET: { put: async () => {}, get: async () => null },
    OUTPUT_IMAGES: localImagesBinding(),
    MODERATION: { check: async () => ({ flagged: false }) },
    PROVIDER: { submit: async () => { throw new Error('existing provider request must resume'); }, status: async () => ({ state: 'succeeded', raw_status: 'succeeded' }), result: async () => ({ bytes: png(1024, 1024) }) },
  }), (error) => error?.code === 'R2_UNAVAILABLE');
});

test('R12 file SQLite free dispatch admits exactly one concurrent provider slot', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-free-slot-`); const databasePath = `${directory}/r12.sqlite`; const db = new DatabaseSync(databasePath);
  try {
    for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
    db.exec(`INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at) VALUES ('free-a',1,1,1,1),('free-b',1,1,1,1);
      INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES ('google-a','free-a','google','subject-a',1,1,1),('google-b','free-b','google','subject-b',1,1,1);
      INSERT INTO free_principals(principal_id,kind,google_identity_id) VALUES ('principal-a','google','google-a'),('principal-b','google','google-b');
      INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES
        ('free-q-a','free-a',1,'q','r12_20260911','r12_pixels_v1','free',512,'raw-a','hash-a','normalized/free-a.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','free-job-a'),
        ('free-q-b','free-b',1,'q','r12_20260911','r12_pixels_v1','free',512,'raw-b','hash-b','normalized/free-b.png',512,512,512,512,1,0,0,'fixture',1,999999,999999,'consumed','free-job-b');
      INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at) VALUES
        ('free-job-a','free-a','queued','normalized/free-a.png','sd',0.5,2,0,0,'image/png',512,512,0,'zero',0,999999,1,1,'free-q-a','r12_20260911','r12_pixels_v1','waiting','hash-a','normalized/free-a.png',0,'principal-a',999999),
        ('free-job-b','free-b','queued','normalized/free-b.png','sd',0.5,2,0,0,'image/png',512,512,0,'zero',0,999999,1,1,'free-q-b','r12_20260911','r12_pixels_v1','waiting','hash-b','normalized/free-b.png',0,'principal-b',999999);
      INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES ('free-job-a',0,'free',0,999999,'pending'),('free-job-b',0,'free',0,999999,'pending');
      UPDATE restore_scheduler SET waiting_free_count=2 WHERE singleton_id=1;`);
    const child = new URL('./r12-file-sqlite-race-child.mjs', import.meta.url).pathname;
    const readyA = `${directory}/ready-a`; const readyB = `${directory}/ready-b`; const gate = `${directory}/go`;
    const first = spawn(process.execPath, [child, databasePath, 'free-job-a', 'free-token-a', '1000', 'free', readyA, gate], { encoding: 'utf8' });
    const second = spawn(process.execPath, [child, databasePath, 'free-job-b', 'free-token-b', '1000', 'free', readyB, gate], { encoding: 'utf8' });
    const collectExit = (childProcess) => new Promise((resolve) => {
      let stderr = ''; let stdout = '';
      childProcess.stderr.on('data', (chunk) => { stderr += chunk; });
      childProcess.stdout.on('data', (chunk) => { stdout += chunk; });
      childProcess.once('exit', (status, signal) => resolve({ status, signal, stderr, stdout }));
    });
    const firstExit = collectExit(first); const secondExit = collectExit(second);
    const waitFor = async (condition, message) => {
      const deadline = Date.now() + 2_000;
      while (!condition()) {
        if (Date.now() >= deadline) throw new Error(message);
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
    };
    await waitFor(() => existsSync(readyA) && existsSync(readyB), 'both independent SQLite processes must reach the shared race barrier');
    writeFileSync(gate, 'go');
    const [firstResult, secondResult] = await Promise.all([firstExit, secondExit]);
    const winners = [firstResult, secondResult].filter((result) => result.status === 0);
    const losers = [firstResult, secondResult].filter((result) => result.status !== 0);
    assert.equal(winners.length, 1, 'exactly one simultaneously released process must win the durable singleton race');
    assert.equal(losers.length, 1, 'the other process must make a business-level claim-lost decision');
    assert.match(losers[0].stderr, /product scheduler claim lost/, 'the loser must not be hidden SQLITE_BUSY/process-crash noise');
    assert.doesNotMatch(losers[0].stderr, /SQLITE_BUSY|database is locked/i);
    const schedulerState = { ...db.prepare('SELECT active_free_job_id,active_provider_job_id,next_dispatch_at,waiting_free_count FROM restore_scheduler WHERE singleton_id=1').get() };
    assert.ok(['free-job-a', 'free-job-b'].includes(schedulerState.active_free_job_id), 'the durable winner may be either process after simultaneous release');
    assert.equal(schedulerState.active_provider_job_id, schedulerState.active_free_job_id);
    assert.equal(schedulerState.next_dispatch_at, 1090);
    assert.equal(schedulerState.waiting_free_count, 1);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE state='claimed'").get().n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM free_success_holds').get().n, 1);
  } finally { db.close(); rmSync(directory, { recursive:true, force:true }); }
});

test('R12 paid expiry worker atomically releases versioned pack and subscription reservations before provider dispatch', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-paid-expiry-`); const databasePath = `${directory}/r12.sqlite`; const db = new DatabaseSync(databasePath);
  try {
    for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));
    db.exec(`
      INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,credits_balance,created_at,updated_at) VALUES('buyer',1,1,15,1,1);
      INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('pack-session','buyer','pack_small','price_pack','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1);
      INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('pack-lot','pack-session','buyer',1,999999,'pi_pack',299,'usd',150,10,140,0,5,0,0,'active',1);
      INSERT INTO r12_subscriptions(subscription_id,visitor_id,customer_id,price_id,plan,catalog_version,spec_version,status,current_period_start,current_period_end,created_at,updated_at) VALUES('sub','buyer','customer','price_sub','sub_starter_monthly','r12_20260911','r12_pixels_v1','active',1,999999,1,1);
      INSERT INTO r12_subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining,credits_used,credits_job_reserved,catalog_version,spec_version,created_at) VALUES('period','invoice','sub','buyer',1,999999,375,10,365,5,'r12_20260911','r12_pixels_v1',1);
      INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('quote','buyer',1,'quote','r12_20260911','r12_pixels_v1','paid',1536,'raw','normalized','normalized/quote.png',1536,512,1536,512,1,10,0,'fixture',1,999999,1000,'consumed','paid-job');
      INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,waiting_expires_at) VALUES('paid-job','buyer','queued','normalized/quote.png','hd',0.5,2,0,0,'image/png',1536,512,0,'zero',0,1000,1,1,'quote','r12_20260911','r12_pixels_v1','waiting','normalized','normalized/quote.png',10,1000);
      INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,created_at,catalog_version,spec_version,attempt_no) VALUES('paid-job','buyer','credits',10,'reserved',0,1,'r12_20260911','r12_pixels_v1',0);
      INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('paid-job','r12_pack','pack-lot',5,'r12_20260911','r12_pixels_v1'),('paid-job','r12_subscription','period',5,'r12_20260911','r12_pixels_v1');
      INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('paid-job',0,'paid',0,1000,'pending');
    `);
    const child = new URL('./r12-file-sqlite-race-child.mjs', import.meta.url).pathname;
    const expiry = spawn(process.execPath, [child, databasePath, 'paid-job', 'expiry-token', '1000', 'expire-paid'], { encoding: 'utf8' });
    const result = await new Promise((resolve) => expiry.once('exit', (status, signal) => resolve({ status, signal })));
    assert.deepEqual(result, { status: 0, signal: null }, 'the isolated expiry worker must perform the real repository transition');
    assert.deepEqual({ ...db.prepare("SELECT state,phase FROM jobs WHERE job_id='paid-job'").get() }, { state:'expired', phase:'terminal' });
    assert.equal(db.prepare("SELECT state FROM generation_outbox WHERE job_id='paid-job'").get().state, 'expired');
    assert.equal(db.prepare("SELECT status FROM generation_reservations WHERE job_id='paid-job'").get().status, 'released');
    assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='pack-lot'").get().credits_job_reserved, 0);
    assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_subscription_credit_periods WHERE period_id='period'").get().credits_job_reserved, 0);
    assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='paid-job'").get().n, 0, 'expiry-first must never create a provider attempt');
  } finally { db.close(); rmSync(directory, { recursive:true, force:true }); }
});

test('R12 paid dispatch losing an expiry race cannot reserve a provider budget without an attempt', async () => {
  const f = fixture(); const { repo, db } = f; f.now(1000); await repo.ensureVisitor('buyer');
  db.exec(`
    INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('race-expiry-cs','buyer','pack_small','price','payment','r12_20260911','r12_pixels_v1',299,150,'usd',1);
    INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('race-expiry-lot','race-expiry-cs','buyer',1,999999,'race-expiry-pi',299,'usd',150,150,0,0,5,0,0,'active',1);
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('race-expiry-q','buyer',1,'q','r12_20260911','r12_pixels_v1','paid',1024,'raw','hash','normalized/race-expiry.png',1024,512,1024,512,1,5,0,'fixture',1,999999,999999,'consumed','race-expiry-job');
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,waiting_expires_at) VALUES('race-expiry-job','buyer','queued','normalized/race-expiry.png','sd',0.5,2,0,0,'image/png',1024,512,0,'zero',0,999999,1,1,'race-expiry-q','r12_20260911','r12_pixels_v1','waiting','hash','normalized/race-expiry.png',5,999);
    INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,created_at,catalog_version,spec_version,attempt_no) VALUES('race-expiry-job','buyer','credits',5,'reserved',0,1,'r12_20260911','r12_pixels_v1',0);
    INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('race-expiry-job','r12_pack','race-expiry-lot',5,'r12_20260911','r12_pixels_v1');
    INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES('race-expiry-job',0,'paid',0,999,'pending');
  `);
  const atomic = repo.atomic.bind(repo); let expiryWon = false;
  repo.atomic = async (statements) => {
    if (!expiryWon) { expiryWon = true; assert.equal(await repo.expireR12WaitingOutboxJob('race-expiry-job', 0, 1000), true); }
    return atomic(statements);
  };
  const scheduler = new R12Scheduler(repo, { now: () => 1000, randomUUID: () => crypto.randomUUID(), paidBudget: { policyVersion:'synthetic_paid_race', reserveUsdMicros:7, maxReservedUsdMicrosTotal:100, maxAttempts:10 } });
  assert.equal(await scheduler.claimPaid('race-expiry-job'), null);
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='race-expiry-job'").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM safety_budget_counters WHERE action='provider'").get().n, 0, 'a losing dispatch must not burn a provider safety budget');
  assert.equal(db.prepare("SELECT credits_job_reserved FROM r12_pack_credit_lots WHERE lot_id='race-expiry-lot'").get().credits_job_reserved, 0);
  f.db.close();
});

test('R12 mutation routes reject a non-printable idempotency key before quote or job mutation', async () => {
  const f = fixture(); const { repo } = f;
  const app = createApp({ store: repo, images: localImagesBinding(), assets: { putNormalized: async () => 'normalized/unreachable.png' }, now: () => 1_000_000 });
  await repo.ensureVisitor('v');
  const form = new FormData();
  form.set('file', new File([png(512, 512)], 'photo.png', { type: 'image/png' }));
  form.set('consent', 'true'); form.set('mode', 'paid');
  form.set('entitlement_version', 'r12_20260911'); form.set('target_long_side', '1024'); form.set('resize_consent', 'false');
  const response = await app.fetch(new Request('https://local.test/api/uploads/prepare', {
    method: 'POST', headers: { cookie: '__Host-fpr_session=v', 'Idempotency-Key': `r12-valid-prefix-${String.fromCharCode(1)}` }, body: form,
  }));
  assert.equal(response.status, 400, await response.text());
  assert.equal((await repo.rows('SELECT quote_id FROM restoration_quotes')).length, 0);
  f.db.close();
});

test('R12 stateful local object store survives consumer restart and late-write cleanup', async () => {
  const directory = mkdtempSync(`${tmpdir()}/fpr-r12-stateful-`); const inputRoot = `${directory}/input`; const outputRoot = `${directory}/output`;
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('stateful-owner');
  try {
    await repo.saveJob({ job_id:'stateful-late', visitor_id:'stateful-owner', state:'processing', input_object_key:'normalized/stateful-late.png', input_mime:'image/png', input_width:512, input_height:512, provider_request_id:'request-stateful', retention_deadline_at:999999 });
    db.exec("UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='restoring' WHERE job_id='stateful-late'");
    db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('stateful-session','stateful-owner','pack_small','price-stateful','payment','r12_20260911','r12_pixels_v1',299,5,'usd',1)");
    db.exec("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('stateful-lot','stateful-session','stateful-owner',1,999999,'pi-stateful',299,'usd',5,5,0,0,5,0,0,'active',1)");
    db.exec("UPDATE visitors SET credits_balance=5 WHERE visitor_id='stateful-owner'");
    db.exec("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at,catalog_version,spec_version) VALUES('stateful-late','stateful-owner','credits',5,'reserved',1,'request-stateful',1,'r12_20260911','r12_pixels_v1')");
    db.exec("INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('stateful-late','r12_pack','stateful-lot',5,'r12_20260911','r12_pixels_v1')");
    assert.equal((await repo.getJob('stateful-late','stateful-owner')).provider_request_id, 'request-stateful');
    await new FileObjectBucket(inputRoot).put('normalized/stateful-late.png', png(512,512), { httpMetadata:{contentType:'image/png'} });
    const input = new FileObjectBucket(inputRoot); const output = new FileObjectBucket(outputRoot);
    const consumerRepository = Object.assign(Object.create(repo), { validateReservation: async () => true });
    const result = await processQueueMessage({ body:{job_id:'stateful-late',visitor_id:'stateful-owner'}, ack() {} }, {
      REPOSITORY: consumerRepository, INPUT_BUCKET: input, OUTPUT_BUCKET: output, OUTPUT_IMAGES: localImagesBinding(),
      MODERATION:{ check:async()=>({flagged:false}) },
      PROVIDER:{ submit:async()=>{ throw new Error('existing request must resume'); }, status:async()=>({state:'succeeded',raw_status:'succeeded'}), result:async()=>({bytes:png(1024,1024)}) },
    });
    assert.deepEqual(result, { state:'succeeded', output_object_key:'fpr_output/result_stateful-late.png' });
    assert.ok(await new FileObjectBucket(outputRoot).get('fpr_output/result_stateful-late.png'));
    db.exec("UPDATE jobs SET state='deleted',phase='terminal',debit_outcome='zero',retention_input_object_key=input_object_key,retention_output_object_key='fpr_output/result_stateful-late.png',output_object_key=NULL,retention_deleted_at=NULL WHERE job_id='stateful-late'");
    const restartedAssets = new R2PrivateStore({ input:new FileObjectBucket(inputRoot), output:new FileObjectBucket(outputRoot) });
    await restartedAssets.deleteJob(await repo.getJob('stateful-late','stateful-owner'));
    assert.equal(await new FileObjectBucket(outputRoot).get('fpr_output/result_stateful-late.png'), null);
    assert.equal(db.prepare("SELECT state FROM jobs WHERE job_id='stateful-late'").get().state, 'deleted');
  } finally { db.close(); rmSync(directory, { recursive:true, force:true }); }
});

test('R12 actual consumer rejects a valid zero-credit image without the durable free claim', async () => {
  let providerCalls = 0; let transitioned = 0;
  const job = { job_id:'zero-credit-no-claim', visitor_id:'owner', state:'queued', phase:'waiting', catalog_version:'r12_20260911', spec_version:'r12_pixels_v1', cost_credits:0 };
  const result = await processQueueMessage({ body:{job_id:job.job_id,visitor_id:job.visitor_id}, ack() {} }, {
    REPOSITORY:{ getJob:async()=>job, transitionJob:async()=>{ transitioned += 1; return true; } },
    PROVIDER:{ submit:async()=>{ providerCalls += 1; return {request_id:'must-not-submit'}; }, status:async()=>({state:'failed'}), result:async()=>({}) },
  });
  assert.deepEqual(result, { held:true, state:'queued', error_code:'ENTITLEMENT_OR_BUDGET_UNAVAILABLE' });
  assert.equal(providerCalls, 0); assert.equal(transitioned, 0); assert.equal(job.state, 'queued');
});

test('R12 consumer resumes a persisted provider request then treats the completed retry as a duplicate', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('retry-owner');
  db.exec(`
    INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('retry-session','retry-owner','pack_small','retry-price','payment','r12_20260911','r12_pixels_v1',299,5,'usd',1);
    INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,credits_refunded,status,created_at) VALUES('retry-lot','retry-session','retry-owner',1,999999,'retry-pi',299,'usd',5,5,0,0,5,0,0,'active',1);
    UPDATE visitors SET credits_balance=5 WHERE visitor_id='retry-owner';
    INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,job_id) VALUES('retry-quote','retry-owner',1,'retry-hash','r12_20260911','r12_pixels_v1','paid',512,'raw','normalized','normalized/retry.png',512,512,512,512,1,5,0,'fixture',1,999999,999999,'consumed','retry-job');
    INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,provider_request_id,waiting_expires_at) VALUES('retry-job','retry-owner','processing','normalized/retry.png','sd',0.5,2,0,0,'image/png',512,512,1,'zero',0,999999,1,1,'retry-quote','r12_20260911','r12_pixels_v1','restoring','normalized','normalized/retry.png',5,'persisted-request',999999);
    INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,submission_started,provider_request_id,created_at,catalog_version,spec_version,attempt_no) VALUES('retry-job','retry-owner','credits',5,'reserved',1,'persisted-request',1,'r12_20260911','r12_pixels_v1',0);
    INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) VALUES('retry-job','r12_pack','retry-lot',5,'r12_20260911','r12_pixels_v1');
  `);
  let submits = 0; let statuses = 0;
  const env = { REPOSITORY: repo, INPUT_BUCKET: { get: async () => ({ arrayBuffer: async () => png(512,512).buffer }) }, OUTPUT_BUCKET: { put: async () => {}, get: async () => ({}) }, OUTPUT_IMAGES: localImagesBinding(), MODERATION: { check: async () => ({ flagged:false }) }, PROVIDER: { submit: async () => { submits += 1; throw new Error('persisted request must not submit again'); }, status: async (requestId) => { statuses += 1; assert.equal(requestId,'persisted-request'); return { state:'succeeded', raw_status:'succeeded' }; }, result: async () => ({ bytes:png(1024,1024) }) } };
  const first = await processQueueMessage({ body:{job_id:'retry-job',visitor_id:'retry-owner'}, ack() {} }, env);
  const second = await processQueueMessage({ body:{job_id:'retry-job',visitor_id:'retry-owner'}, ack() {} }, env);
  assert.equal(first.state,'succeeded'); assert.deepEqual(second,{duplicate:true,state:'succeeded'});
  assert.equal(submits,0); assert.equal(statuses,1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM generation_attempts WHERE job_id='retry-job'").get().n,0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM r12_pack_credit_lots WHERE lot_id='retry-lot' AND credits_job_reserved=0 AND credits_used=5").get().n,1);
  f.db.close();
});

test('R12 recovery wakes a provider-submitted free job and settles an unknown attempt without resubmitting', async () => {
  const f = fixture(); const { repo, db } = f; await repo.ensureVisitor('reconcile-owner');
  await repo.saveJob({ job_id:'reconcile-job', visitor_id:'reconcile-owner', state:'processing', input_object_key:'normalized/reconcile.png', input_mime:'image/png', input_width:512, input_height:512, retention_deadline_at:999999 });
  db.exec(`
    INSERT INTO free_principals(principal_id,kind,legacy_once_used) VALUES('reconcile-principal','legacy_once',0);
    UPDATE jobs SET catalog_version='r12_20260911',spec_version='r12_pixels_v1',phase='reconciling',normalized_sha256='reconcile-sha',normalized_object_key='normalized/reconcile.png',cost_credits=0,free_principal_id='reconcile-principal',provider_request_id='persisted-free-request',provider_status_raw='IN_QUEUE' WHERE job_id='reconcile-job';
    INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state,dispatch_token) VALUES('reconcile-job',0,'free',1,999999,'delivered','reconcile-token');
    INSERT INTO generation_attempts(attempt_id,job_id,attempt_no,principal_id,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,provider_request_id,state,terminal_observed_at,reserved_usd_micros,budget_policy_version) VALUES('reconcile-attempt','reconcile-job',0,'reconcile-principal','r12_20260911','r12_pixels_v1','reconcile-sha','reconcile-token',1,2,'persisted-free-request','unknown',2,1,'synthetic_fixture_only');
    INSERT INTO free_success_holds(job_id,attempt_id,principal_id,reserved_at) VALUES('reconcile-job','reconcile-attempt','reconcile-principal',1);
    UPDATE restore_scheduler SET active_provider_job_id='reconcile-job',active_free_job_id='reconcile-job';
  `);
  const scheduler = new R12Scheduler(repo,{now:()=>1000,budget:{policyVersion:'synthetic_fixture_only',freeReserveUsdMicros:1,maxFreeAttemptsPerUtcDay:100,maxFreeAttemptsPerPrincipalWindow:3,principalWindowSeconds:3600,maxReservedUsdMicrosTotal:100,maxReservedUsdMicrosPerUtcDay:100}});
  const wakeups=[];
  assert.deepEqual(await scheduler.recoverReconciliation({enqueue:async message=>wakeups.push(message)}),{scanned:1,enqueued:1});
  let submits=0;
  const result = await processQueueMessage({body:wakeups[0],ack(){}},{
    R12_SCHEDULER:scheduler, REPOSITORY:repo,
    INPUT_BUCKET:{get:async()=>({arrayBuffer:async()=>png(512,512).buffer})},
    OUTPUT_BUCKET:{put:async()=>{},get:async()=>({})}, OUTPUT_IMAGES:localImagesBinding(),
    MODERATION:{check:async()=>({flagged:false})},
    PROVIDER:{submit:async()=>{submits+=1; throw new Error('must not resubmit');},status:async id=>{assert.equal(id,'persisted-free-request');return {state:'succeeded',raw_status:'COMPLETED'};},result:async()=>({bytes:png(1024,1024)})},
  });
  assert.equal(result.state,'succeeded'); assert.equal(submits,0);
  assert.ok(Number(db.prepare("SELECT input_moderation_passed_at FROM jobs WHERE job_id='reconcile-job'").get().input_moderation_passed_at) > 0, 'a passed input moderation verdict must be persisted before provider reconciliation');
  assert.equal(db.prepare("SELECT state FROM generation_attempts WHERE attempt_id='reconcile-attempt'").get().state,'succeeded');
  assert.equal(db.prepare("SELECT state FROM jobs WHERE job_id='reconcile-job'").get().state,'succeeded');
  db.close();
});
