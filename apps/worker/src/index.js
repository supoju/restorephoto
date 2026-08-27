export { FalCodeFormerAdapter, FalAdapterError, createDeterministicMockTransport, mapFalError, mapFalState, FAL_CODEFORMER_INPUT_FIELDS } from './fal-codeformer.js';
import { FalCodeFormerAdapter } from './fal-codeformer.js';
import { D1Repository, STRIPE_PROCESSING_LEASE_SECONDS } from './store/d1.js';
import { enqueueJob } from './queue/producer.js';
import { R2PrivateStore } from './store/r2.js';
import { queue as queueHandler } from './queue/consumer.js';
import { createModerationAdapter, moderationReady, ModerationError } from './openai-moderation.js';
import { createGrantService, createFalHttpTransport, createFalOutputFetcher, createOpenAIModerationTransport, isStrongGrantSecret } from './runtime-adapters.js';
import { createStripeClient, StripeClientError, PLAN_CATALOG } from './stripe-client.js';
import { PHOTO_RETENTION_SECONDS, processRetentionSweep } from './retention.js';
export { D1Repository, STRIPE_PROCESSING_LEASE_SECONDS } from './store/d1.js';
export { R2PrivateStore } from './store/r2.js';
export { createSessionIssuer, verifySessionCookie, sessionCookieValue } from './session.js';
export { verifyTurnstile } from './turnstile.js';
export { createStripeClient, verifyStripeWebhookSignature, PLAN_CATALOG } from './stripe-client.js';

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
  SESSION_UNAVAILABLE: { http: 503, retryable: false, message_key: 'error.session_unavailable', debit: 'not_applicable' },
  DURABLE_ROUTE_UNAVAILABLE: { http: 503, retryable: true, message_key: 'error.durable_route_unavailable', debit: 'not_applicable' },
  PAYMENT_DISABLED: 'PAYMENT_DISABLED',
  WEBHOOK_SIGNATURE_INVALID: { http: 400, retryable: false, message_key: 'error.webhook_signature_invalid', debit: 'zero' },
  PAYMENT_PROVIDER_ERROR: { http: 502, retryable: true, message_key: 'error.payment_provider', debit: 'zero' },
  PAYMENT_CUSTOMER_REQUIRED: { http: 400, retryable: false, message_key: 'error.payment_customer_required', debit: 'zero' },
  STRIPE_LIVE_KEY_FORBIDDEN: { http: 503, retryable: false, message_key: 'error.payment_unavailable', debit: 'zero' }
};

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const states = new Set(['created','upload_validated','queued','processing','succeeded','failed','timed_out','moderation_rejected','blocked_at_output','downloaded','deleted','expired']);
const debitByTier = { sd: 5, hd: 10, hd_premium: 20 };

export class MemoryStore {
  constructor({ now = () => Math.floor(Date.now() / 1000), randomUUID = () => crypto.randomUUID() } = {}) { this.now = now; this.randomUUID = randomUUID; this.jobs = new Map(); this.objects = new Map(); this.transactions = []; this.settlements = new Map(); this.idempotency = new Map(); this.audit = []; this.visitors = new Map(); this.contacts = new Map(); this.stripeEvents = new Map(); this.subscriptions = new Map(); this.stripePaymentLinks = new Map(); }
  async saveContact(message) { this.contacts.set(message.id, message); this.audit.push({ event: 'contact_received', id: message.id, visitor_id: message.visitor_id }); }
  async getJob(jobId, visitorId) { const job = this.jobs.get(jobId); return job && (!visitorId || job.owner === visitorId || job.visitor_id === visitorId) ? job : null; }
  async saveJob(job) { job.retention_deadline_at ??= this.now() + PHOTO_RETENTION_SECONDS; this.jobs.set(job.job_id, job); return job; }
  async listDueRetentionJobs(now = this.now(), limit = 100) { return [...this.jobs.values()].filter((job) => job.retention_deadline_at <= now && !['deleted', 'expired'].includes(job.state)).sort((a, b) => a.retention_deadline_at - b.retention_deadline_at).slice(0, limit); }
  async deleteJob(jobOrId) {
    const retentionJob = typeof jobOrId === 'object' ? jobOrId : this.jobs.get(jobOrId);
    for (const key of [retentionJob?.input_object_key, retentionJob?.output_object_key].filter(Boolean)) this.objects.delete(key);
  }
  async markRetentionExpired(jobId, now = this.now()) { const job = this.jobs.get(jobId); if (!job || ['deleted', 'expired'].includes(job.state) || job.retention_deadline_at > now) return false; Object.assign(job, { state: 'expired', input_object_key: `deleted/${jobId}`, output_object_key: null, provider_request_id: null, provider_status_raw: null, error_code: 'ASSET_EXPIRED', debit_outcome: 'zero', retention_deleted_at: now, updated_at: now }); return true; }
  async updateJob(jobId, patch) { const job = this.jobs.get(jobId); if (job) Object.assign(job, patch); return job; }
  async transitionJob(jobId, from, to) { const job = this.jobs.get(jobId); if (!job || job.state !== from) return false; job.state = to; return true; }
  async getQuota(visitorId) { return this.visitors.get(visitorId) || { free_trial_succeeded_total: 0, credits: 0 }; }
  async checkContactRate(visitorId, windowSeconds = 60, limit = 5) { const now = Date.now(); const recent = (this.contactRate?.get(visitorId) || []).filter((ts) => now - ts < windowSeconds * 1000); if (recent.length >= limit) return false; this.contactRate ??= new Map(); this.contactRate.set(visitorId, [...recent, now]); return true; }
  async setIdempotency(key, method, path, body, status) { const value = { ...body }; Object.defineProperty(value, '_status', { value: status, enumerable: false }); this.idempotency.set(`${method}:${path}:${key}`, value); return value; }
  async claimIdempotency(key, method, path, body) { const found = this.idempotency.get(`${method}:${path}:${key}`); if (found) return { existing: found, inserted: false, status: found._status || 202 }; const pending = body || { pending: true }; this.idempotency.set(`${method}:${path}:${key}`, pending); return { existing: pending, inserted: true, status: 202 }; }
  async releaseIdempotency(key, method, path) { this.idempotency.delete(`${method}:${path}:${key}`); }
  async claimRetry(jobId, from, to) { const claimed = await this.transitionJob(jobId, from, to); if (!claimed) return false; const job = this.jobs?.get(jobId); if (job) job.retry_count = (job.retry_count || 0) + 1; return true; }
  async settleGeneration(jobId) { return this.settle(jobId); }
  async claimStripeEvent(event) {
    const current = this.stripeEvents.get(event.id);
    const now = this.now();
    if (current?.state === 'applied') return { state: 'applied' };
    if (current?.state === 'processing' && current.lease_expires_at > now) return { state: 'processing' };
    const attempt_count = (current?.attempt_count || 0) + 1;
    const claimToken = this.randomUUID();
    this.stripeEvents.set(event.id, { ...event, state: 'processing', result: null, processed_at: null, attempt_count, claim_token: claimToken, claimed_at: now, lease_expires_at: now + STRIPE_PROCESSING_LEASE_SECONDS });
    return { state: 'claimed', claimToken };
  }
  ownsStripeClaim(id, claimToken) { const event = this.stripeEvents.get(id); return Boolean(event && event.state === 'processing' && claimToken && event.claim_token === claimToken); }
  async finalizeStripeEvent(id, result, claimToken) {
    if (!this.ownsStripeClaim(id, claimToken)) return false;
    Object.assign(this.stripeEvents.get(id), { state: result, processed_at: this.now(), result, last_error_at: result === 'failed' ? this.now() : null, claim_token: null, lease_expires_at: null });
    return true;
  }
  async recordAudit(event, details = {}) { this.audit.push({ event, ...details }); }
  async getBillingCustomer(visitorId) { return this.subscriptions.get(visitorId) || null; }
  async applyStripeInvoice(event, identity, credits, claimToken) {
    if (!this.ownsStripeClaim(event.id, claimToken)) return false;
    const current = this.visitors.get(identity.visitorId);
    if (!current) return false;
    const existing = this.subscriptions.get(identity.visitorId);
    if (existing && (existing.customer_id !== identity.customerId || existing.subscription_id !== identity.subscriptionId)) return false;
    current.credits = credits;
    current.subscription_id = identity.subscriptionId;
    this.subscriptions.set(identity.visitorId, { customer_id: identity.customerId, subscription_id: identity.subscriptionId, price_id: identity.priceId, plan: identity.plan });
    for (const key of [identity.paymentIntentId, identity.chargeId].filter(Boolean)) this.stripePaymentLinks.set(key, { visitor_id: identity.visitorId, customer_id: identity.customerId, subscription_id: identity.subscriptionId });
    Object.assign(this.stripeEvents.get(event.id), { state: 'applied', processed_at: this.now(), result: 'applied', last_error_at: null, claim_token: null, lease_expires_at: null });
    return true;
  }
  async applyStripeRiskEvent(event, until, claimToken) {
    if (!this.ownsStripeClaim(event.id, claimToken)) return false;
    const object = event.data?.object || {};
    const charge = object.charge && typeof object.charge === 'object' ? object.charge : object;
    const paymentIntentId = (typeof charge.payment_intent === 'object' ? charge.payment_intent?.id : charge.payment_intent) || (typeof object.payment_intent === 'object' ? object.payment_intent?.id : object.payment_intent);
    const chargeId = (typeof object.charge === 'string' ? object.charge : charge.id) || object.id;
    const customerId = (typeof charge.customer === 'object' ? charge.customer?.id : charge.customer) || (typeof object.customer === 'object' ? object.customer?.id : object.customer);
    const link = this.stripePaymentLinks.get(paymentIntentId) || this.stripePaymentLinks.get(chargeId);
    if (!link || (customerId && link.customer_id !== customerId) || !this.visitors.has(link.visitor_id)) return false;
    if (chargeId) this.stripePaymentLinks.set(chargeId, link);
    this.visitors.get(link.visitor_id).cooldown_until = until;
    if (!this.audit.some((row) => row.event_id === event.id)) this.audit.push({ event: 'webhook', event_id: event.id, visitorId: link.visitor_id, type: event.type, action: event.type === 'charge.refunded' ? 'refund_freeze' : 'dispute_freeze' });
    Object.assign(this.stripeEvents.get(event.id), { state: 'applied', processed_at: this.now(), result: 'applied', last_error_at: null, claim_token: null, lease_expires_at: null });
    return true;
  }
  async freezeVisitor(visitorId, until) { if (!visitorId) return false; const current = this.visitors.get(visitorId) || { free_trial_succeeded_total: 0, credits: 0 }; current.cooldown_until = until; this.visitors.set(visitorId, current); return true; }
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

class OfflineStore extends MemoryStore {}

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }
function error(code, requestId = crypto.randomUUID(), details = {}) { const spec = ERROR_CODES[code] === 'PAYMENT_DISABLED' ? { http: 503, retryable: false, message_key: 'error.payment_disabled', debit: 'zero' } : ERROR_CODES[code]; return json({ error_code: code, http_status: spec?.http || 500, retryable: spec?.retryable ?? false, user_message_key: spec?.message_key || 'error.internal', debit_outcome: spec?.debit || 'zero', request_id: requestId, details }, spec?.http || 500); }
function session(request) { const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-fpr_session=([^;]+)/); return m?.[1] || null; }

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

export function createApp({ store = new MemoryStore(), providerEnabled = false, paymentEnabled = false, stripeClient, sessionSecret = '', ipHashSecret = sessionSecret, turnstileSecret = '', allowAnonymousNoTurnstile = false, turnstileTransport, now = () => Date.now(), queue, bindings = {}, assets, moderation } = {}) {
  async function fetch(request) {
    const rid = request.headers.get('x-request-id') || crypto.randomUUID();
    const url = new URL(request.url); const path = url.pathname.replace(/^\/api/, '');
    if (request.method === 'GET' && (url.pathname === '/healthz' || url.pathname === '/api/healthz')) return json({ ok: true });
    if (request.method === 'GET' && (url.pathname === '/readyz' || url.pathname === '/api/readyz')) {
      const ready = bindings.d1 !== false && bindings.r2_input !== false && bindings.r2_output !== false && bindings.queue !== false && bindings.moderation !== false && (bindings.d1 || store instanceof MemoryStore);
      return ready ? json({ ok: true }) : json({ ok: false }, 503);
    }
    if (request.method === 'POST' && path === '/session/start') {
      if (!sessionSecret || !ipHashSecret) return error('SESSION_UNAVAILABLE', rid, { reason: 'session_secrets_unconfigured' });
      const body = request.headers.get('content-type')?.includes('application/json') ? await request.json().catch(() => ({})) : {};
      if (turnstileSecret) {
        try { await (await import('./turnstile.js')).verifyTurnstile({ token: body['cf-turnstile-token'], secret: turnstileSecret, remoteip: request.headers.get('CF-Connecting-IP') || undefined, transport: turnstileTransport }); }
        catch { return error('AUTH_REQUIRED', rid, { reason: 'turnstile_rejected' }); }
      } else if (allowAnonymousNoTurnstile !== true) return error('SESSION_UNAVAILABLE', rid, { reason: 'turnstile_unconfigured' });
      const issuer = (await import('./session.js')).createSessionIssuer({ sessionSecret, ipHashSecret });
      const issued = await issuer.issue({ ip: request.headers.get('CF-Connecting-IP') || '', userAgent: request.headers.get('User-Agent') || '' });
      if (typeof store.ensureVisitor === 'function') {
        try { await store.ensureVisitor(issued.visitor_id); } catch { return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'visitor_persistence_failed' }); }
      }
      return new Response(JSON.stringify({ visitor_id: issued.visitor_id, session_expires_at: new Date(issued.expires_at).toISOString(), turnstile_required: Boolean(turnstileSecret) }), { status: 200, headers: { ...JSON_HEADERS, 'set-cookie': issued.cookie } });
    }
    if (request.method === 'POST' && path === '/billing/webhook') {
      const signature = request.headers.get('Stripe-Signature');
      const rawBody = await request.text();
      if (!stripeClient?.verifyWebhook) return error('WEBHOOK_SIGNATURE_INVALID', rid);
      let event;
      try { event = await stripeClient.verifyWebhook(rawBody, signature, { now: () => Math.floor(now() / 1000) }); }
      catch { return error('WEBHOOK_SIGNATURE_INVALID', rid); }
      if (!event?.id || typeof event.type !== 'string') return error('WEBHOOK_SIGNATURE_INVALID', rid);
      const claim = await store.claimStripeEvent?.(event);
      const claimState = typeof claim === 'string' ? claim : claim?.state;
      const claimToken = typeof claim === 'object' ? claim?.claimToken : undefined;
      if (claim === false || claimState === 'applied') return json({ received: true, duplicate: true });
      if (claimState === 'processing') return error('PAYMENT_PROVIDER_ERROR', rid, { reason: 'webhook_event_processing' });
      try {
        if (event.type === 'invoice.paid') {
          const identity = stripeClient.invoiceIdentity?.(event);
          if (!identity || await store.applyStripeInvoice?.(event, identity, PLAN_CATALOG[identity.plan].credits, claimToken) !== true) throw new Error('invoice_not_applied');
          return json({ received: true });
        }
        if (event.livemode !== false) throw new Error('live_event_forbidden');
        if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
          const until = event.type === 'charge.refunded' ? Math.floor(now() / 1000) + 86400 : null;
          if (await store.applyStripeRiskEvent?.(event, until, claimToken) !== true) throw new Error('risk_event_not_applied');
          return json({ received: true });
        }
        if (await store.finalizeStripeEvent?.(event.id, 'applied', claimToken) !== true) throw new Error('event_not_finalized');
        return json({ received: true });
      } catch {
        await store.finalizeStripeEvent?.(event.id, 'failed', claimToken);
        return error('PAYMENT_PROVIDER_ERROR', rid);
      }
    }
    const rawSession = session(request);
    const verified = sessionSecret ? await (await import('./session.js')).verifySessionCookie(rawSession, sessionSecret, now()) : null;
    const owner = verified?.visitor_id || (!sessionSecret ? rawSession : null);
    if (!owner) return error('AUTH_REQUIRED', rid);
    const renewal = verified ? (await (await import('./session.js')).createSessionIssuer({ sessionSecret, ipHashSecret, now }).issue({ visitorId: verified.visitor_id })).cookie : null;
    if (request.method === 'POST' && path === '/billing/checkout') {
      if (!paymentEnabled || !stripeClient?.paymentEnabled) return error('PAYMENT_DISABLED', rid);
      const key = request.headers.get('Idempotency-Key');
      if (!key || key.length < 16 || key.length > 128) return error('INVALID_REQUEST', rid);
      const body = await request.json().catch(() => null);
      if (!body || body.mode !== 'subscription' || typeof body.price_id !== 'string' || !PLAN_CATALOG[body.price_id]) return error('INVALID_REQUEST', rid);
      const prior = await store.claimIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout', null);
      if (prior && !prior.inserted) return prior.existing?.pending ? error('IDEMPOTENCY_CONFLICT', rid) : json(prior.existing, prior.status || 200);
      try {
        const result = await stripeClient.createCheckoutSession({ plan: body.price_id, visitorId: owner, idempotencyKey: key });
        await store.setIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout', result, 200);
        return json(result);
      } catch (failure) {
        await store.releaseIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout');
        return error(failure instanceof StripeClientError ? failure.code : 'PAYMENT_PROVIDER_ERROR', rid);
      }
    }
    if (request.method === 'POST' && path === '/billing/portal') {
      if (!paymentEnabled || !stripeClient?.paymentEnabled) return error('PAYMENT_DISABLED', rid);
      const key = request.headers.get('Idempotency-Key');
      if (!key || key.length < 16 || key.length > 128) return error('INVALID_REQUEST', rid);
      const customerId = (await store.getBillingCustomer?.(owner))?.customer_id;
      if (!customerId) return error('PAYMENT_CUSTOMER_REQUIRED', rid);
      try { return json(await stripeClient.createPortalSession({ customerId, idempotencyKey: key })); }
      catch (failure) { return error(failure instanceof StripeClientError ? failure.code : 'PAYMENT_PROVIDER_ERROR', rid); }
    }
    if (request.method === 'GET' && path === '/quota') {
      if (typeof store.getQuota !== 'function') return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'quota_repository_not_integrated' });
      const v = await store.getQuota(owner).catch(() => null); if (!v) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'quota_repository_unavailable' }); return new Response(JSON.stringify({ source: 'visitor_ip_pseudonym', trial: { free_trial_succeeded_total: v.free_trial_succeeded_total || 0, available: (v.free_trial_succeeded_total || 0) < 1 }, payment_status: 'not_activated', credits: v.credits ?? v.credits_balance ?? 0 }), { status: 200, headers: { ...JSON_HEADERS, ...(renewal ? { 'set-cookie': renewal } : {}) } });
    }
    if (request.method === 'POST' && path === '/contact') {
      const key = request.headers.get('Idempotency-Key');
      const type = request.headers.get('content-type') || '';
      if (!type.includes('application/json') || Number(request.headers.get('content-length') || 0) > 16 * 1024) return error('INVALID_REQUEST', rid);
      const body = await request.json().catch(() => null);
      const allowed = ['topic', 'name', 'email', 'message', 'confirm'];
      if (!body || Object.keys(body).some((k) => !allowed.includes(k)) || !['Support','Refund','Deletion','Abuse','Copyright_Privacy'].includes(body.topic) || typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || body.email.length > 254 || typeof body.message !== 'string' || body.message.length < 1 || body.message.length > 2000 || body.confirm !== true) return error('INVALID_REQUEST', rid);
      if (key && typeof store.claimIdempotency === 'function') { const prior = await store.claimIdempotency(`${owner}:contact:${key}`, 'POST', '/contact', null); if (!prior.inserted) { if (prior.existing?.pending) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'request_in_progress' }); return json(prior.existing, prior.status || 202); } }
      else if (key && store.idempotency?.has(`${owner}:contact:${key}`)) return json(store.idempotency.get(`${owner}:contact:${key}`), 202);
      if (typeof store.checkContactRate === 'function' && !(await store.checkContactRate(owner))) { await store.releaseIdempotency?.(`${owner}:contact:${key}`, 'POST', '/contact'); return error('RATE_LIMITED', rid); }
      const id = crypto.randomUUID(); const response = { request_id: id };
      try { if (typeof store.saveContact === 'function') await store.saveContact({ id, visitor_id: owner, topic: body.topic, name: typeof body.name === 'string' ? body.name.slice(0, 120) : null, email: body.email, message: body.message }); } catch (failure) { await store.releaseIdempotency?.(`${owner}:contact:${key}`, 'POST', '/contact'); return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'contact_persistence_failed' }); }
      if (key && typeof store.setIdempotency === 'function') { try { await store.setIdempotency(`${owner}:contact:${key}`, 'POST', '/contact', response, 202); } catch { await store.releaseIdempotency?.(`${owner}:contact:${key}`, 'POST', '/contact'); return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'contact_idempotency_finalize_failed' }); } }
      if (key && store.idempotency) store.idempotency.set(`${owner}:contact:${key}`, response);
      return json(response, 202);
    }
    const durable = typeof store.getJob === 'function' && !(store.jobs instanceof Map);
    if (!durable && !(store.jobs instanceof Map)) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'job_repository_not_integrated' });
    if (request.method === 'POST' && path === '/uploads') {
      const key = request.headers.get('Idempotency-Key'); if (key && store.idempotency?.has(`${owner}:${key}`)) return json(store.idempotency.get(`${owner}:${key}`), 202);
      const parsed = await uploadFile(request); if (parsed.error) return error(parsed.error, rid);
      if (key && durable && typeof store.claimIdempotency === 'function') { const prior = await store.claimIdempotency(`${owner}:upload:${key}`, 'POST', '/uploads', null); if (!prior.inserted) { if (prior.existing?.pending) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'request_in_progress' }); return json(prior.existing, prior.status || 202); } }
      const id = jobId(); const j = { job_id: id, owner, visitor_id: owner, state: 'queued', debit_outcome: 'zero', retry_count: 0, retention_deadline_at: Math.floor(now() / 1000) + PHOTO_RETENTION_SECONDS, output_tier: 'sd', input: { mime: parsed.mime, width: parsed.width, height: parsed.height }, input_mime: parsed.mime, input_width: parsed.width, input_height: parsed.height, input_object_key: `fpr_input/${id}.${parsed.mime.split('/')[1]}`, analytics: { referrer_host: (()=>{try{return new URL(request.headers.get('referer')||'').hostname||null}catch{return null}})() } };
      if (durable) {
        if (!assets?.putInput) { await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads'); return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'input_r2_unavailable' }); }
        if (!moderationReady(moderation)) { await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads'); return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'moderation_unavailable' }); }
        const bytes = new Uint8Array(await parsed.file.arrayBuffer());
        try {
          const verdict = await moderation.check({ image: bytes, mime: parsed.mime, phase: 'input' });
          if (!verdict || verdict.flagged !== false) throw new ModerationError('moderation_rejected');
          j.input_moderation_passed_at = Math.floor(now() / 1000);
        } catch (failure) {
          await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads');
          return failure instanceof ModerationError && failure.code === 'moderation_rejected'
            ? error('MODERATION_REJECTED', rid)
            : error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'moderation_unavailable' });
        }
        try {
          j.input_object_key = await assets.putInput(id, owner, bytes, parsed.mime);
          await store.saveJob(j);
        } catch {
          try { await assets.deleteObject?.(j.input_object_key); } catch {}
          await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads');
          return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'job_persistence_failed' });
        }
        if (providerEnabled) {
          try { await enqueueJob({ queue, job: j }); }
          catch {
            j.state = 'failed'; j.error_code = 'QUEUE_UNAVAILABLE'; j.debit_outcome = 'zero';
            try { await store.updateJob(id, { state: j.state, error_code: j.error_code, debit_outcome: 'zero' }); }
            catch { await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads'); return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'failed_state_persistence_failed' }); }
          }
        } else { j.state = 'blocked_at_output'; j.error_code = 'PROVIDER_DISABLED_LICENSE_GATE'; await store.updateJob(id, { state: j.state, error_code: j.error_code }); }
        if (key && typeof store.setIdempotency === 'function') await store.setIdempotency(`${owner}:upload:${key}`, 'POST', '/uploads', { job_id: id, state: j.state, poll_after_ms: 1000 }, 202);
        return json({ job_id: id, state: j.state, poll_after_ms: 1000 }, 202);
      }
      store.jobs.set(id, j); store.objects.set(`input_${id}`, { owner, kind: 'input' });
      if (!providerEnabled) { j.state = 'blocked_at_output'; j.error_code = 'PROVIDER_DISABLED_LICENSE_GATE'; }
      if (providerEnabled && queue) { try { await enqueueJob({ queue, job: j }); } catch { j.state = 'failed'; j.error_code = 'GENERATION_FAILED'; } }
      const accepted = { job_id: id, state: 'queued', poll_after_ms: 1000 }; if (key) store.idempotency.set(`${owner}:${key}`, accepted); return json(accepted, 202);
    }
    const jm = path.match(/^\/jobs\/([^/]+)(?:\/(retry|download))?$/);
    if (jm) {
      const [, id, action] = jm; const j = durable ? await store.getJob(id, owner) : store.jobs.get(id); if (!j || (j.owner && j.owner !== owner) || (j.visitor_id && j.visitor_id !== owner)) return error('JOB_NOT_FOUND', rid);
      if (!action && request.method === 'GET') { const e = j.error_code ? { error_code: j.error_code, http_status: 503, retryable: false, user_message_key: 'error.provider_unavailable', debit_outcome: 'zero', request_id: rid, details: {} } : undefined; return json({ job_id: id, state: j.state, debit_outcome: j.debit_outcome || store.settlements?.get(id)?.debit_outcome || 'zero', retryable: ['failed','timed_out'].includes(j.state), ...(e ? { error: e } : {}) }); }
      if (!action && request.method === 'DELETE') { if (durable) { await assets?.deleteJob?.(id); await store.deleteJobCascade?.(id, owner); } else { for (const k of [...store.objects.keys()]) if (k.endsWith(id.slice(4)) || k === `input_${id}`) store.objects.delete(k); j.state = 'deleted'; store.jobs.delete(id); store.audit.push({ reason: 'deletion', job_id: id, owner }); } return new Response(null, { status: 202 }); }
      if (action === 'retry' && request.method === 'POST') { if (!['failed','timed_out'].includes(j.state) || j.retry_count >= 1) return error('IDEMPOTENCY_CONFLICT', rid); const target = providerEnabled ? 'queued' : 'blocked_at_output'; if (durable) { const claimed = typeof store.claimRetry === 'function' ? await store.claimRetry(id, j.state, target) : await store.transitionJob(id, j.state, target); if (!claimed) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'retry_already_claimed' }); } j.retry_count += 1; j.state = target; if (durable) { if (typeof store.claimRetry !== 'function') await store.updateJob(id, { retry_count: j.retry_count }); if (j.state === 'queued') { try { await enqueueJob({ queue, job: j }); } catch { await store.updateJob(id, { state: 'failed', error_code: 'QUEUE_UNAVAILABLE', debit_outcome: 'zero' }); j.state = 'failed'; j.error_code = 'QUEUE_UNAVAILABLE'; } } } return json({ job_id: id, state: j.state, poll_after_ms: 1000 }, 202); }
      if (action === 'download' && request.method === 'POST') {
        if (j.state !== 'succeeded' || (!j.result_asset_id && !j.output_object_key)) return error(j.state === 'expired' ? 'ASSET_EXPIRED' : 'JOB_NOT_FOUND', rid);
        if (durable) { try { const grant = await assets.createDownloadGrant(j.output_object_key, owner); if (!grant.url) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'download_signer_unavailable' }); return json(grant); } catch { return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'asset_unavailable' }); } }
        const expires = new Date(now() + SIGNED_URL_TTL_SECONDS * 1000).toISOString(); return json({ asset_id: j.result_asset_id, url: null, expires_at: expires, debit_outcome: 'zero', error_code: 'DOWNLOAD_SIGNER_UNAVAILABLE' });
      }
    }
    return error('INVALID_REQUEST', rid);
  }
  return { fetch, store, paymentEnabled, providerEnabled };
}

export { queueHandler as queue };

function runtimeComponents(env, { fetchImpl = globalThis.fetch, repository } = {}, origin = env?.PUBLIC_ORIGIN) {
  const store = repository || (env?.fpr_db ? new D1Repository(env.fpr_db) : new OfflineStore());
  const hasPrivateRuntime = Boolean(env?.fpr_input && env?.fpr_output && env?.fpr_jobs && isStrongGrantSecret(env?.PRIVATE_GRANT_HMAC_SECRET) && origin);
  const grants = hasPrivateRuntime ? createGrantService({ secret: env.PRIVATE_GRANT_HMAC_SECRET, origin, input: env.fpr_input, output: env.fpr_output }) : undefined;
  const moderationTransport = env?.moderation_live === 'true' && env?.real_api_spend === 'true' && env?.OPENAI_MODERATION_KEY
    ? createOpenAIModerationTransport({ apiKey: env.OPENAI_MODERATION_KEY, fetchImpl }) : undefined;
  const moderation = moderationTransport ? createModerationAdapter({ apiKey: env.OPENAI_MODERATION_KEY, transport: moderationTransport }) : undefined;
  const providerReady = env?.provider_live === 'true' && env?.real_api_spend === 'true' && env?.licensed_hosted_boundary_accepted === 'true' && new URL(origin || 'http://invalid.local').protocol === 'https:'
    && Boolean(env?.FAL_KEY) && Boolean(env?.fpr_db || repository) && hasPrivateRuntime && moderationReady(moderation) && typeof fetchImpl === 'function';
  const provider = providerReady ? new FalCodeFormerAdapter({ transport: createFalHttpTransport({ fetchImpl }), key: env.FAL_KEY }) : undefined;
  const outputFetcher = providerReady ? createFalOutputFetcher({ fetchImpl, allowedHosts: String(env?.FAL_RESULT_HOSTS || 'fal.media').split(',').map((host) => host.trim()).filter(Boolean) }) : undefined;
  const inputSigner = grants ? { sign: (args) => grants.sign({ ...args, purpose: 'provider-input' }) } : undefined;
  const downloadSigner = grants ? { sign: (args) => grants.sign({ ...args, purpose: 'browser-output' }) } : undefined;
  const assets = env?.fpr_input && env?.fpr_output ? new R2PrivateStore({ input: env.fpr_input, output: env.fpr_output, signer: downloadSigner }) : undefined;
  let stripe;
  try {
    stripe = createStripeClient({
      apiKey: env?.STRIPE_API_KEY || '', webhookSecret: env?.STRIPE_WEBHOOK_SECRET || '',
      paymentEnabled: env?.payment_enabled === 'true', liveMode: env?.stripe_live_mode === 'true', webhookLive: env?.stripe_webhook_live === 'true',
      origin, priceIds: {
        starter_monthly: env?.STRIPE_PRICE_STARTER_MONTHLY, standard_monthly: env?.STRIPE_PRICE_STANDARD_MONTHLY, family_monthly: env?.STRIPE_PRICE_FAMILY_MONTHLY,
        starter_annual: env?.STRIPE_PRICE_STARTER_ANNUAL, standard_annual: env?.STRIPE_PRICE_STANDARD_ANNUAL, family_annual: env?.STRIPE_PRICE_FAMILY_ANNUAL,
      }, transport: fetchImpl,
    });
  } catch { stripe = undefined; }
  return { store, grants, moderation, provider, outputFetcher, inputSigner, assets, stripe };
}

export function createCloudflareRuntime(env = {}, dependencies = {}) {
  const initial = runtimeComponents(env, dependencies);
  return {
    providerEnabled: Boolean(initial.provider),
    async fetch(request, _env = env, ctx) {
      const components = env.PUBLIC_ORIGIN ? initial : runtimeComponents(env, dependencies, new URL(request.url).origin);
      if (new URL(request.url).pathname.startsWith('/api/private-grants/')) return components.grants ? components.grants.fetch(request) : new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
      const app = createApp({ store: components.store, assets: components.assets, moderation: components.moderation, queue: env.fpr_jobs, providerEnabled: Boolean(components.provider), paymentEnabled: Boolean(components.stripe?.paymentEnabled), stripeClient: components.stripe, sessionSecret: env.SESSION_SECRET || '', ipHashSecret: env.IP_HASH_HMAC_SECRET || '', turnstileSecret: env.TURNSTILE_SECRET_KEY || '', bindings: { d1: Boolean(env.fpr_db || dependencies.repository), r2_input: Boolean(env.fpr_input), r2_output: Boolean(env.fpr_output), queue: Boolean(env.fpr_jobs), moderation: moderationReady(components.moderation) }, allowAnonymousNoTurnstile: env.accounts_allow_anonymous_no_turnstile === true || env.accounts_allow_anonymous_no_turnstile === 'true' });
      return app.fetch(request, env, ctx);
    },
    async queue(batch, _env = env, ctx) {
      const components = initial;
      return queueHandler(batch, { REPOSITORY: components.store, INPUT_BUCKET: env.fpr_input, OUTPUT_BUCKET: env.fpr_output, INPUT_SIGNER: components.inputSigner, OUTPUT_FETCHER: components.outputFetcher, MODERATION: components.moderation, PROVIDER: components.provider, PROVIDER_POLL_INTERVAL_MS: env.PROVIDER_POLL_INTERVAL_MS, PROVIDER_POLL_DEADLINE_MS: env.PROVIDER_POLL_DEADLINE_MS, NOW: dependencies.now, SLEEP: dependencies.sleep }, ctx);
    },
    async scheduled(controller, _env = env, ctx) {
      const components = initial;
      const work = processRetentionSweep({ repository: components.store, assets: components.assets, now: Math.floor((dependencies.now?.() ?? Date.now()) / 1000) });
      return ctx?.waitUntil ? ctx.waitUntil(work) : work;
    },
  };
}

export default {
  fetch: (request, env, ctx) => createCloudflareRuntime(env).fetch(request, env, ctx),
  queue: (batch, env, ctx) => createCloudflareRuntime(env).queue(batch, env, ctx),
  scheduled: (controller, env, ctx) => createCloudflareRuntime(env).scheduled(controller, env, ctx),
};
