export { FalCodeFormerAdapter, FalAdapterError, createDeterministicMockTransport, mapFalError, mapFalState, FAL_CODEFORMER_INPUT_FIELDS } from './fal-codeformer.js';

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_PIXELS = 16_777_216;
export const MAX_DIMENSION = 8192;
export const SIGNED_URL_TTL_SECONDS = 900;

export const ERROR_CODES = {
  INVALID_REQUEST: { http: 400, retryable: false, message_key: 'error.invalid_request', debit: 'zero' },
  UPLOAD_TOO_LARGE: { http: 413, retryable: false, message_key: 'error.upload_too_large', debit: 'zero' },
  UNSUPPORTED_MEDIA_TYPE: { http: 415, retryable: false, message_key: 'error.unsupported_media', debit: 'zero' },
  UPLOAD_REJECTED: { http: 422, retryable: false, message_key: 'error.upload_rejected', debit: 'zero' },
  NO_FACE_DETECTED: { http: 422, retryable: false, message_key: 'error.no_face_detected', debit: 'zero' },
  MODERATION_REJECTED: { http: 422, retryable: false, message_key: 'error.moderation_rejected', debit: 'zero' },
  PROVIDER_DISABLED_LICENSE_GATE: { http: 503, retryable: false, message_key: 'error.provider_unavailable', debit: 'zero' },
  PROVIDER_TIMEOUT: { http: 504, retryable: true, message_key: 'error.provider_timeout', debit: 'zero' },
  GENERATION_FAILED: { http: 502, retryable: true, message_key: 'error.generation_failed', debit: 'zero' },
  JOB_NOT_FOUND: { http: 404, retryable: false, message_key: 'error.not_found', debit: 'zero' },
  ASSET_EXPIRED: { http: 410, retryable: false, message_key: 'error.asset_expired', debit: 'zero' },
  RATE_LIMITED: { http: 429, retryable: true, message_key: 'error.rate_limited', debit: 'zero' },
  TRIAL_EXHAUSTED: { http: 402, retryable: false, message_key: 'error.trial_exhausted', debit: 'zero' },
  INSUFFICIENT_CREDITS: { http: 402, retryable: false, message_key: 'error.insufficient_credits', debit: 'zero' },
  IDEMPOTENCY_CONFLICT: { http: 409, retryable: false, message_key: 'error.idempotency_conflict', debit: 'zero' },
  AUTH_REQUIRED: { http: 401, retryable: false, message_key: 'error.auth_required', debit: 'not_applicable' },
  PAYMENT_DISABLED: 'PAYMENT_DISABLED'
};

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const states = new Set(['created','upload_validated','queued','processing','succeeded','failed','timed_out','moderation_rejected','blocked_at_output','downloaded','deleted','expired']);
const debitByTier = { sd: 5, hd: 10, hd_premium: 20 };

export class MemoryStore {
  constructor() { this.jobs = new Map(); this.objects = new Map(); this.transactions = []; this.settlements = new Map(); this.idempotency = new Map(); this.audit = []; this.visitors = new Map(); }
  forceSuccess(jobId, tier = 'sd') { const j = this.jobs.get(jobId); if (!j) throw new Error('missing job'); j.state = 'succeeded'; j.result_asset_id = `asset_${jobId.slice(4)}`; j.output_tier = tier; this.objects.set(j.result_asset_id, { owner: j.owner, kind: 'result' }); }
  settle(jobId) {
    const j = this.jobs.get(jobId); if (!j || j.state !== 'succeeded') return { debit_outcome: 'zero' };
    const previous = this.settlements.get(jobId); if (previous) return previous;
    const visitor = this.visitors.get(j.owner) || { free_trial_succeeded_total: 0, credits: 0 };
    let result;
    if (visitor.free_trial_succeeded_total < 1) { visitor.free_trial_succeeded_total += 1; result = { debit_outcome: 'trial_consumed', delta: 1, job_id: jobId }; }
    else if (visitor.credits >= debitByTier[j.output_tier]) { visitor.credits -= debitByTier[j.output_tier]; result = { debit_outcome: 'credits_debited', delta: -debitByTier[j.output_tier], job_id: jobId }; }
    else { result = { debit_outcome: 'zero', job_id: jobId }; }
    this.visitors.set(j.owner, visitor); this.settlements.set(jobId, result);
    if (result.debit_outcome !== 'zero') this.transactions.push({ ...result, idempotency_key: jobId, event: 'generation_succeeded' });
    return result;
  }
}

export class D1Repository { constructor(store = new MemoryStore()) { this.store = store; } }
export class R2PrivateStore { constructor(store = new MemoryStore()) { this.store = store; } }

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }
function error(code, requestId = crypto.randomUUID(), details = {}) { const spec = ERROR_CODES[code]; return json({ error_code: code, http_status: spec.http, retryable: spec.retryable, user_message_key: spec.message_key, debit_outcome: spec.debit, request_id: requestId, details }, spec.http); }
function session(request) { const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-fpr_session=([^;]+)/); return m?.[1] || null; }
function ownerOrError(request) { const owner = session(request); return owner ? { owner } : { response: error('AUTH_REQUIRED') }; }
function jobId() { return `job_${crypto.randomUUID().replaceAll('-', '')}`; }
function parseDimensions(bytes, mime) {
  if (mime === 'image/png' && bytes.length >= 24) return [new DataView(bytes.buffer, bytes.byteOffset).getUint32(16), new DataView(bytes.buffer, bytes.byteOffset).getUint32(20)];
  if (mime === 'image/webp' && bytes.length >= 30) return [bytes[24] | bytes[25] << 8 | bytes[26] << 16 | bytes[27] << 24, bytes[28] | bytes[29] << 8 | bytes[30] << 16 | bytes[31] << 24];
  if (mime === 'image/jpeg') { for (let i=2; i+9<bytes.length; i++) if (bytes[i]===0xff && bytes[i+1]>=0xc0 && bytes[i+1]<=0xc3) return [(bytes[i+7]<<8)|bytes[i+8], (bytes[i+5]<<8)|bytes[i+6]]; }
  return [0, 0];
}
function magic(bytes, mime) {
  if (mime === 'image/png') return bytes.slice(0,8).every((v,i)=>v===[137,80,78,71,13,10,26,10][i]);
  if (mime === 'image/jpeg') return bytes[0]===0xff && bytes[1]===0xd8;
  if (mime === 'image/webp') return new TextDecoder().decode(bytes.slice(0,4))==='RIFF' && new TextDecoder().decode(bytes.slice(8,12))==='WEBP';
  return false;
}
async function uploadFile(request) {
  const len = Number(request.headers.get('content-length') || 0); if (len > MAX_UPLOAD_BYTES) return { error: 'UPLOAD_TOO_LARGE' };
  let form; try { form = await request.formData(); } catch { return { error: 'INVALID_REQUEST' }; }
  const file = form.get('file'); if (!(file instanceof Blob)) return { error: 'INVALID_REQUEST' };
  if (file.size > MAX_UPLOAD_BYTES) return { error: 'UPLOAD_TOO_LARGE' };
  if (form.get('consent') !== 'true') return { error: 'INVALID_REQUEST' };
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return { error: 'UNSUPPORTED_MEDIA_TYPE' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!magic(bytes, file.type)) {
    const declared = ['image/jpeg','image/png','image/webp'].some((m) => magic(bytes, m));
    return { error: declared ? 'UNSUPPORTED_MEDIA_TYPE' : 'UPLOAD_REJECTED' };
  }
  const [width, height] = parseDimensions(bytes, file.type); if (!width || !height || width > MAX_DIMENSION || height > MAX_DIMENSION || width * height > MAX_PIXELS) return { error: 'UPLOAD_REJECTED' };
  return { file, width, height, mime: file.type };
}

export function createApp({ store = new MemoryStore(), providerEnabled = false, paymentEnabled = false } = {}) {
  async function fetch(request) {
    const rid = request.headers.get('x-request-id') || crypto.randomUUID();
    const auth = ownerOrError(request); if (auth.response) return auth.response;
    const { owner } = auth; const url = new URL(request.url); const path = url.pathname.replace(/^\/api/, '');
    if (request.method === 'GET' && path === '/quota') {
      const v = store.visitors.get(owner) || { free_trial_succeeded_total: 0, credits: 0 }; return json({ source: 'visitor_ip_pseudonym', trial: { free_trial_succeeded_total: v.free_trial_succeeded_total, available: v.free_trial_succeeded_total < 1 }, payment_status: 'not_activated', credits: v.credits });
    }
    if (request.method === 'POST' && path === '/uploads') {
      const key = request.headers.get('Idempotency-Key'); if (key && store.idempotency.has(`${owner}:${key}`)) return json(store.idempotency.get(`${owner}:${key}`), 202);
      const parsed = await uploadFile(request); if (parsed.error) return error(parsed.error, rid);
      const id = jobId(); const j = { job_id: id, owner, state: 'queued', debit_outcome: 'zero', retry_count: 0, input: { mime: parsed.mime, width: parsed.width, height: parsed.height }, analytics: { referrer_host: (()=>{try{return new URL(request.headers.get('referer')||'').hostname||null}catch{return null}})() } }; store.jobs.set(id, j); store.objects.set(`input_${id}`, { owner, kind: 'input' });
      // Provider/payment are explicit local gates; no network adapter is reachable by default.
      if (!providerEnabled) { j.state = 'blocked_at_output'; j.error_code = 'PROVIDER_DISABLED_LICENSE_GATE'; }
      const accepted = { job_id: id, state: 'queued', poll_after_ms: 1000 }; if (key) store.idempotency.set(`${owner}:${key}`, accepted); return json(accepted, 202);
    }
    const jm = path.match(/^\/jobs\/([^/]+)(?:\/(retry|download))?$/);
    if (jm) {
      const [, id, action] = jm; const j = store.jobs.get(id); if (!j || j.owner !== owner) return error('JOB_NOT_FOUND', rid);
      if (!action && request.method === 'GET') { const e = j.error_code ? { error_code: j.error_code, http_status: 503, retryable: false, user_message_key: 'error.provider_unavailable', debit_outcome: 'zero', request_id: rid, details: {} } : undefined; return json({ job_id: id, state: j.state, debit_outcome: store.settlements.get(id)?.debit_outcome || 'zero', retryable: ['failed','timed_out'].includes(j.state), ...(e ? { error: e } : {}) }); }
      if (!action && request.method === 'DELETE') { for (const k of [...store.objects.keys()]) if (k.endsWith(id.slice(4)) || k === `input_${id}`) store.objects.delete(k); j.state = 'deleted'; store.jobs.delete(id); store.audit.push({ reason: 'deletion', job_id: id, owner }); return new Response(null, { status: 202 }); }
      if (action === 'retry' && request.method === 'POST') { if (!['failed','timed_out'].includes(j.state) || j.retry_count >= 1) return error('IDEMPOTENCY_CONFLICT', rid); j.retry_count += 1; j.state = providerEnabled ? 'queued' : 'blocked_at_output'; return json({ job_id: id, state: j.state, poll_after_ms: 1000 }, 202); }
      if (action === 'download' && request.method === 'POST') { if (j.state !== 'succeeded' || !j.result_asset_id) return error(j.state === 'expired' ? 'ASSET_EXPIRED' : 'JOB_NOT_FOUND', rid); const expires = new Date(Date.now() + SIGNED_URL_TTL_SECONDS * 1000).toISOString(); return json({ asset_id: j.result_asset_id, url: `https://local.invalid/fake/${j.result_asset_id}?grant=non-production`, expires_at: expires, debit_outcome: 'zero' }); }
    }
    return error('INVALID_REQUEST', rid);
  }
  return { fetch, store, paymentEnabled, providerEnabled };
}

const defaultApp = createApp({ providerEnabled: false, paymentEnabled: false });
export default { fetch: (request, env, ctx) => defaultApp.fetch(request) };
