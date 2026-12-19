import { ALL_CREDIT_PLAN_CATALOG, RESTORATION_PLAN_CATALOG, PAID_PROCESSING_LONG_SIDE, RESTORATION_CREDIT_COST, WHOLE_PHOTO_CREDIT_COST } from './restoration-offers.js';
export { FalCodeFormerAdapter, FalAdapterError, createDeterministicMockTransport, mapFalError, mapFalState, FAL_CODEFORMER_INPUT_FIELDS } from './fal-codeformer.js';
import { FalCodeFormerAdapter } from './fal-codeformer.js';
import { D1Repository, STRIPE_PROCESSING_LEASE_SECONDS } from './store/d1.js';
import { handleSiteEvents } from './site-events.js';
import { enqueueJob } from './queue/producer.js';
import { protectiveGuard as runtimeProtectiveGuard } from './protective-guard.js';
import { R2PrivateStore } from './store/r2.js';
import { queue as queueHandler } from './queue/consumer.js';
import { createModerationAdapter, moderationReady, ModerationError } from './openai-moderation.js';
import { createGrantService, createFalHttpTransport, createFalOutputFetcher, createOpenAIModerationTransport, isStrongGrantSecret } from './runtime-adapters.js';
import { createStripeClient, StripeClientError, PLAN_CATALOG } from './stripe-client.js';
import { expectedJobOutput, ORIGINAL_4096_POLICY, MAX_PROCESSING_LONG_SIDE, faceUpscaleFactor } from './resolution-policy.js';
import { padPhotoInput4096, photoNativeGeometry } from './old-photo-geometry.js';
import { publicCatalog, ALL_R12_PLAN_CATALOG as R12_PLAN_CATALOG } from './catalog.js';
import { normalizeImage, ImageNormalizationError, pixelDebit } from './image-normalizer.js';
import { padPhotoInput } from './old-photo-geometry.js';
import { R12Scheduler } from './queue/scheduler.js';
import { PHOTO_RETENTION_SECONDS, processRetentionSweep, processOAuthTransactionCleanup } from './retention.js';
import { authorizationUrl, createOAuthTransaction, createGoogleJwksResolver, googleAccountContract, googleOAuthReady, googleOAuthConfig, stateDigest, verifyGoogleIdToken, verifyGoogleIdTokenClaims, decryptOAuthVerifier, encryptOAuthVerifier } from './google-oauth.js';
export { D1Repository, STRIPE_PROCESSING_LEASE_SECONDS } from './store/d1.js';
export { R2PrivateStore } from './store/r2.js';
export { createSessionIssuer, verifySessionCookie, sessionCookieValue } from './session.js';
export { verifyTurnstile } from './turnstile.js';
export { createStripeClient, verifyStripeWebhookSignature, PLAN_CATALOG, extractStripePackIdentity } from './stripe-client.js';
export * from './google-oauth.js';

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_PIXELS = 16_777_216;
export const MAX_DIMENSION = 8192;
export const SIGNED_URL_TTL_SECONDS = 900;

// POST and GET receipts share the same financial proof requirements. Never
// substitute the requested amount for an absent actual provider amount.
function verifiedRefundReceipt(receipt, reservation, expectedId = null) {
  return typeof receipt?.refund_id === 'string' && /^re_[A-Za-z0-9_]+$/.test(receipt.refund_id)
    && (!expectedId || receipt.refund_id === expectedId)
    && receipt.payment_intent_id === reservation.paymentIntentId
    && Number.isSafeInteger(receipt.amount_minor) && receipt.amount_minor > 0
    && receipt.amount_minor === reservation.amountMinor
    && ['succeeded','failed','pending'].includes(receipt.status);
}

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
  NEW_CHECKOUT_PAUSED: { http: 503, retryable: false, message_key: 'error.new_checkout_paused', debit: 'not_applicable' },
  NEW_PROVIDER_SUBMIT_PAUSED: { http: 503, retryable: false, message_key: 'error.new_provider_submit_paused', debit: 'not_applicable' },
  WEBHOOK_SIGNATURE_INVALID: { http: 400, retryable: false, message_key: 'error.webhook_signature_invalid', debit: 'zero' },
  PAYMENT_PROVIDER_ERROR: { http: 502, retryable: true, message_key: 'error.payment_provider', debit: 'zero' },
  PAYMENT_CUSTOMER_REQUIRED: { http: 400, retryable: false, message_key: 'error.payment_customer_required', debit: 'zero' },
  STRIPE_LIVE_KEY_FORBIDDEN: { http: 503, retryable: false, message_key: 'error.payment_unavailable', debit: 'zero' }
  ,NORMALIZATION_CONSENT_REQUIRED: { http: 422, retryable: false, message_key: 'error.normalization_consent_required', debit: 'zero' }
  ,NORMALIZER_INPUT_LIMIT: { http: 422, retryable: false, message_key: 'error.normalizer_input_limit', debit: 'zero' }
  ,NORMALIZATION_UNAVAILABLE: { http: 503, retryable: false, message_key: 'error.normalization_unavailable', debit: 'zero' }
  ,QUOTE_REQUIRED: { http: 409, retryable: false, message_key: 'error.quote_required', debit: 'zero' }
  ,QUOTE_EXPIRED: { http: 410, retryable: false, message_key: 'error.quote_expired', debit: 'zero' }
  ,QUOTE_MISMATCH: { http: 409, retryable: false, message_key: 'error.quote_mismatch', debit: 'zero' }
  ,ACCOUNT_REQUIRED: { http: 401, retryable: false, message_key: 'error.account_required', debit: 'zero' }
  ,JOB_NOT_CANCELABLE: { http: 409, retryable: false, message_key: 'error.job_not_cancelable', debit: 'not_applicable' }
  ,FREE_QUEUE_FULL: { http: 429, retryable: false, message_key: 'error.free_queue_full', debit: 'zero' }
  ,FREE_DAILY_CAPACITY_EXHAUSTED: { http: 429, retryable: false, message_key: 'error.free_daily_capacity_exhausted', debit: 'zero' }
  ,SAFETY_BUDGET_UNAVAILABLE: { http: 503, retryable: false, message_key: 'error.safety_budget_unavailable', debit: 'not_applicable' }
  ,SUBSCRIPTION_CHECKOUT_BLOCKED: { http: 409, retryable: false, message_key: 'error.subscription_checkout_blocked', debit: 'not_applicable' }
  ,CATALOG_UNAVAILABLE: { http: 503, retryable: false, message_key: 'error.catalog_unavailable', debit: 'not_applicable' }
  ,LEGACY_SPEC_REVIEW_REQUIRED: { http: 409, retryable: false, message_key: 'error.legacy_spec_review_required', debit: 'zero' }
};

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const states = new Set(['created','upload_validated','queued','processing','succeeded','failed','timed_out','moderation_rejected','blocked_at_output','downloaded','deleted','expired']);
const debitByTier = { sd: 5, hd: 10, hd_premium: 20 };
export const PACK_EXPIRY_SECONDS = 365 * 24 * 60 * 60;
export function prorateRefundMinor(amountPaidMinor, refundableCredits, grantedCredits) {
  if (![amountPaidMinor, refundableCredits, grantedCredits].every(Number.isSafeInteger) || amountPaidMinor < 0 || refundableCredits < 0 || grantedCredits <= 0 || refundableCredits > grantedCredits) return 0;
  return Math.floor((amountPaidMinor * refundableCredits) / grantedCredits);
}

export class MemoryStore {
  constructor({ now = () => Math.floor(Date.now() / 1000), randomUUID = () => crypto.randomUUID(), oauthTransactionSecret = '' } = {}) { this.now = now; this.randomUUID = randomUUID; this.oauthTransactionSecret = oauthTransactionSecret; this.jobs = new Map(); this.objects = new Map(); this.transactions = []; this.settlements = new Map(); this.idempotency = new Map(); this.r12Idempotency = new Map(); this.audit = []; this.visitors = new Map(); this.contacts = new Map(); this.stripeEvents = new Map(); this.subscriptions = new Map(); this.stripePaymentLinks = new Map(); this.stripeCheckoutSessions = new Map(); this.stripePackPurchases = new Map(); this.packLots = new Map(); this.refundRequests = new Map(); this.oauthTransactions = new Map(); this.accountIdentities = new Map(); }
  async saveOAuthTransaction(transaction, secret = this.oauthTransactionSecret) { if (this.oauthTransactions.has(transaction.stateDigest)) return false; const codeVerifierCiphertext = await encryptOAuthVerifier(transaction, secret); this.oauthTransactions.set(transaction.stateDigest, { transactionId: transaction.transactionId, provider: 'google', stateDigest: transaction.stateDigest, codeVerifierCiphertext, visitorId: transaction.visitorId, sessionBinding: transaction.sessionBinding, redirectUri: transaction.redirectUri, expiresAt: transaction.expiresAt, createdAt: transaction.createdAt }); return true; }
  async consumeOAuthTransaction(stateDigest, now = this.now(), secret = this.oauthTransactionSecret) { const transaction = this.oauthTransactions.get(stateDigest); if (!transaction || transaction.consumedAt || transaction.expiresAt <= now) return null; transaction.consumedAt = now; const codeVerifier = await decryptOAuthVerifier(transaction, secret); return codeVerifier ? { ...transaction, codeVerifier } : null; }
  async cleanupOAuthTransactions(now = this.now(), limit = 100) { const doomed = [...this.oauthTransactions.entries()].filter(([, transaction]) => transaction.expiresAt <= now || transaction.consumedAt).sort(([, a], [, b]) => a.expiresAt - b.expiresAt).slice(0, Math.max(1, Math.min(100, limit))); for (const [key] of doomed) this.oauthTransactions.delete(key); return doomed.length; }
  async linkGoogleIdentity(identity, visitorId, now = this.now()) { const key = `google:${identity.subject}`; const existing = this.accountIdentities.get(key); const value = existing || { identityId: this.randomUUID(), provider: 'google', subject: identity.subject, visitorId, email: identity.email, emailVerified: true, profileName: identity.profileName, createdAt: now }; this.accountIdentities.set(key, value); if (!existing) this.audit.push({ event: 'google_identity_linked', visitor_id: visitorId, identity_id: value.identityId, created_at: now }); return value; }
  async getGoogleIdentityForVisitor(visitorId) { return [...this.accountIdentities.values()].find((identity) => identity.provider === 'google' && identity.visitorId === visitorId) || null; }
  async saveContact(message) { this.contacts.set(message.id, message); this.audit.push({ event: 'contact_received', id: message.id, visitor_id: message.visitor_id }); }
  async getJob(jobId, visitorId) { const job = this.jobs.get(jobId); return job && (!visitorId || job.owner === visitorId || job.visitor_id === visitorId) ? job : null; }
  async saveJob(job) { job.retention_deadline_at ??= this.now() + PHOTO_RETENTION_SECONDS; this.jobs.set(job.job_id, job); return job; }
  async listDueRetentionJobs(now = this.now(), limit = 100) { return [...this.jobs.values()].filter((job) => (job.retention_deadline_at <= now && !['deleted', 'expired'].includes(job.state)) || (['deleted', 'expired'].includes(job.state) && job.retention_deleted_at == null)).sort((a, b) => a.retention_deadline_at - b.retention_deadline_at).slice(0, limit); }
  async deleteJob(jobOrId) {
    const retentionJob = typeof jobOrId === 'object' ? jobOrId : this.jobs.get(jobOrId);
    for (const key of [retentionJob?.input_object_key, retentionJob?.output_object_key].filter(Boolean)) this.objects.delete(key);
  }
  async markRetentionExpired(jobId, now = this.now()) { const job = this.jobs.get(jobId); if (!job || ['deleted', 'expired'].includes(job.state) || job.retention_deadline_at > now) return false; Object.assign(job, { state: 'expired', retention_input_object_key: job.input_object_key, retention_output_object_key: job.output_object_key, input_object_key: `deleted/${jobId}`, output_object_key: null, provider_request_id: null, provider_status_raw: null, error_code: 'ASSET_EXPIRED', debit_outcome: 'zero', retention_deleted_at: null, updated_at: now }); return true; }
  async markRetentionCleanupComplete(jobId, now = this.now()) { const job = this.jobs.get(jobId); if (!job || !['deleted', 'expired'].includes(job.state) || job.retention_deleted_at != null) return false; job.retention_deleted_at = now; job.updated_at = now; return true; }
  async updateJob(jobIdOrEnvelope, patch = null) {
    // Preserve the D1 repository's legacy (id, patch) and current envelope
    // forms. This store backs local contract tests and must not mask a caller
    // compatibility regression that production D1 would reject.
    const jobId = typeof jobIdOrEnvelope === 'string' ? jobIdOrEnvelope : jobIdOrEnvelope?.job_id;
    const changes = patch ?? (typeof jobIdOrEnvelope === 'object' ? jobIdOrEnvelope : null);
    const job = this.jobs.get(jobId);
    // Keep the in-memory compatibility store aligned with D1: privacy
    // tombstones are terminal and a late consumer write must never reopen one.
    if (!job || ['deleted', 'expired'].includes(job.state)) return job;
    if (!changes || typeof changes !== 'object') return job;
    Object.assign(job, changes);
    return job;
  }
  async transitionJob(jobId, from, to) { const job = this.jobs.get(jobId); if (!job || job.state !== from) return false; job.state = to; return true; }
  async getQuota(visitorId) { return this.visitors.get(visitorId) || { free_trial_succeeded_total: 0, credits: 0 }; }
  async checkContactRate(visitorId, windowSeconds = 60, limit = 5) { const now = Date.now(); const recent = (this.contactRate?.get(visitorId) || []).filter((ts) => now - ts < windowSeconds * 1000); if (recent.length >= limit) return false; this.contactRate ??= new Map(); this.contactRate.set(visitorId, [...recent, now]); return true; }
  async setIdempotency(key, method, path, body, status) { const value = { ...body }; Object.defineProperty(value, '_status', { value: status, enumerable: false }); const storageKey = `${method}:${path}:${key}`; this.idempotency.set(storageKey, value); const r12 = this.r12Idempotency.get(storageKey); if (r12) { r12.response = value; r12.status = status; } return value; }
  async claimIdempotency(key, method, path, body) { const found = this.idempotency.get(`${method}:${path}:${key}`); if (found) return { existing: found, inserted: false, status: found._status || 202 }; const pending = body || { pending: true }; this.idempotency.set(`${method}:${path}:${key}`, pending); return { existing: pending, inserted: true, status: 202 }; }
  async claimR12Idempotency({ key, method, path, ownerId, bodySha256, catalogVersion = 'r12_20260911', specVersion = 'r12_pixels_v1', status = 202 } = {}) {
    const storageKey = `${method}:${path}:${key}`;
    const current = this.r12Idempotency.get(storageKey);
    if (current) {
      if (current.ownerId !== ownerId || current.bodySha256 !== bodySha256 || current.catalogVersion !== catalogVersion || current.specVersion !== specVersion) return { conflict: true };
      return { existing: current.response, inserted: false, status: current.status };
    }
    const response = { pending: true };
    this.r12Idempotency.set(storageKey, { ownerId, bodySha256, catalogVersion, specVersion, response, status });
    this.idempotency.set(storageKey, response);
    return { existing: response, inserted: true, status };
  }
  async releaseIdempotency(key, method, path) { const storageKey = `${method}:${path}:${key}`; this.idempotency.delete(storageKey); this.r12Idempotency.delete(storageKey); }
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
  async recordStripeCheckoutSession(session, identity) {
    if (!session?.session_id || !identity?.visitorId || !identity?.plan || !identity?.priceId || identity?.mode !== 'payment') return false;
    const existing = this.stripeCheckoutSessions.get(session.session_id);
    if (existing && (existing.visitorId !== identity.visitorId || existing.plan !== identity.plan || existing.priceId !== identity.priceId || existing.mode !== identity.mode)) return false;
    this.stripeCheckoutSessions.set(session.session_id, { sessionId: session.session_id, visitorId: identity.visitorId, plan: identity.plan, priceId: identity.priceId, mode: identity.mode });
    return true;
  }
  async getStripeCheckoutSession(sessionId) { return this.stripeCheckoutSessions.get(sessionId) || null; }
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
  async applyStripePack(event, identity, claimToken) {
    if (!this.ownsStripeClaim(event.id, claimToken) || !identity?.sessionId || this.stripePackPurchases.has(identity.sessionId)) return false;
    const checkout = this.stripeCheckoutSessions.get(identity.sessionId);
    const visitor = this.visitors.get(identity.visitorId);
    if (!checkout || !visitor || checkout.visitorId !== identity.visitorId || checkout.plan !== identity.plan || checkout.priceId !== identity.priceId || checkout.mode !== 'payment') return false;
    visitor.credits = (visitor.credits || 0) + identity.credits;
    this.stripePackPurchases.set(identity.sessionId, { ...identity, eventId: event.id });
    const grantedAt = this.now();
    this.packLots.set(identity.sessionId, { lotId: `lot_${identity.sessionId}`, sessionId: identity.sessionId, visitorId: identity.visitorId, grantedAt, expiresAt: grantedAt + PACK_EXPIRY_SECONDS, paymentIntentId: identity.paymentIntentId, amountPaidMinor: identity.amountPaidMinor, currency: identity.currency || 'usd', creditsGranted: identity.credits, creditsRemaining: identity.credits, creditsUsed: 0, creditsReserved: 0, refundedMinor: 0, status: 'active' });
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
    else if (visitor.credits >= debitByTier[j.output_tier]) {
      const cost = debitByTier[j.output_tier]; let remaining = cost;
      const lots = [...this.packLots.values()].filter((lot) => lot.visitorId === j.owner && lot.status === 'active' && lot.expiresAt > this.now() && lot.creditsRemaining > lot.creditsReserved).sort((a, b) => a.expiresAt - b.expiresAt || a.grantedAt - b.grantedAt || a.lotId.localeCompare(b.lotId));
      for (const lot of lots) { const take = Math.min(remaining, lot.creditsRemaining - lot.creditsReserved); lot.creditsRemaining -= take; lot.creditsUsed += take; remaining -= take; this.transactions.push({ job_id: jobId, lot_id: lot.lotId, delta: -take, event: 'generation_succeeded', source: 'pack' }); if (!remaining) break; }
      if (remaining) { visitor.credits -= remaining; this.transactions.push({ job_id: jobId, delta: -remaining, event: 'generation_succeeded', source: 'subscription' }); }
      visitor.credits -= cost - remaining;
      result = { debit_outcome: 'credits_debited', delta: -cost, job_id: jobId, lots: cost - remaining };
    }
    else { result = { debit_outcome: 'zero', job_id: jobId }; }
    this.visitors.set(j.owner, visitor); this.settlements.set(jobId, result);
    if (result.debit_outcome !== 'zero') this.transactions.push({ ...result, idempotency_key: jobId, event: 'generation_succeeded' });
    return result;
  }
  expirePackLots(now = this.now()) { let count = 0; for (const lot of this.packLots.values()) if (lot.status === 'active' && lot.expiresAt <= now) { lot.status = 'expired'; count += 1; } return count; }
  refundQuote(lotId, visitorId) { const lot = this.packLots.get(lotId); if (!lot || lot.visitorId !== visitorId || lot.status !== 'active' || lot.creditsReserved) return null; const amountMinor = prorateRefundMinor(lot.amountPaidMinor, lot.creditsRemaining, lot.creditsGranted); return { lotId, refundableCredits: lot.creditsRemaining, amountMinor, paymentIntentId: lot.paymentIntentId }; }
  reserveRefund(lotId, visitorId, refundId) { const quote = this.refundQuote(lotId, visitorId); if (!quote || quote.amountMinor <= 0) return null; const lot = this.packLots.get(lotId); lot.creditsReserved = quote.refundableCredits; lot.status = 'refund_pending'; const request = { refundId, ...quote, status: 'reserved' }; this.refundRequests.set(refundId, request); return request; }
  finalizeRefund(refundId, stripeRefundId, status = 'succeeded') { const request = this.refundRequests.get(refundId); if (!request) return false; const lot = this.packLots.get(request.lotId); if (status === 'succeeded') { lot.refundedMinor += request.amountMinor; lot.creditsRemaining -= request.refundableCredits; lot.creditsReserved = 0; lot.status = 'refunded'; request.status = 'succeeded'; request.stripeRefundId = stripeRefundId; } else { lot.creditsReserved = 0; lot.status = 'active'; request.status = 'failed'; } return true; }
}

class OfflineStore extends MemoryStore {}

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }
function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
async function r12BodySha256(body) {
  const bytes = new TextEncoder().encode(canonicalJson(body));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((value) => value.toString(16).padStart(2, '0')).join('');
}
function validR12IdempotencyKey(value) { return typeof value === 'string' && /^[\x20-\x7e]{16,128}$/.test(value); }
function error(code, requestId = crypto.randomUUID(), details = {}) { const spec = ERROR_CODES[code] === 'PAYMENT_DISABLED' ? { http: 503, retryable: false, message_key: 'error.payment_disabled', debit: 'zero' } : ERROR_CODES[code]; return json({ error_code: code, http_status: spec?.http || 500, retryable: spec?.retryable ?? false, user_message_key: spec?.message_key || 'error.internal', debit_outcome: spec?.debit || 'zero', request_id: requestId, details }, spec?.http || 500); }

// Job rows may contain historical adapter codes. Never reflect arbitrary
// exception strings or provider payloads into the owner-visible status API.
const publicJobCodes = new Set([
  'GENERATION_FAILED', 'GENERATION_OUTCOME_UNKNOWN', 'PROVIDER_TIMEOUT',
  'MODERATION_REJECTED', 'PROVIDER_DISABLED_LICENSE_GATE', 'INVALID_REQUEST',
  'INSUFFICIENT_CREDITS', 'TRIAL_EXHAUSTED', 'ASSET_EXPIRED', 'NO_FACE_DETECTED',
  'ENTITLEMENT_UNAVAILABLE', 'ENTITLEMENT_OR_BUDGET_UNAVAILABLE', 'QUEUE_UNAVAILABLE',
  'R2_UNAVAILABLE', 'D1_UNAVAILABLE', 'MODERATION_UNAVAILABLE', 'OUTPUT_INVALID',
  'OUTPUT_VALIDATION_UNAVAILABLE', 'SAFETY_BUDGET_UNAVAILABLE', 'NEW_PROVIDER_SUBMIT_PAUSED',
]);
function publicJobError(job) {
  if (job.state === 'processing' && (job.phase === 'reconciling' || job.reservation_state === 'unknown' || job.error_code === 'GENERATION_OUTCOME_UNKNOWN')) return 'GENERATION_OUTCOME_UNKNOWN';
  if (publicJobCodes.has(job.error_code)) return job.error_code;
  if (job.state === 'moderation_rejected') return 'MODERATION_REJECTED';
  if (job.state === 'timed_out') return 'PROVIDER_TIMEOUT';
  if (job.state === 'failed') return 'GENERATION_FAILED';
  return null;
}

function r12JobResponse(job) {
  const code = publicJobError(job);
  // A single-job read can lack the reservation join even after the consumer
  // stored an ambiguous submission or poll. This is an observation, not a
  // financial transition: leave the actual reservation field untouched.
  const unresolved = job.state === 'processing' && code === 'GENERATION_OUTCOME_UNKNOWN';
  const phase = unresolved ? 'reconciling' : job.phase || (job.state === 'succeeded' ? 'complete' : ['failed','timed_out','moderation_rejected','blocked_at_output','canceled','deleted','expired'].includes(job.state) ? 'terminal' : job.state === 'queued' ? 'waiting' : 'restoring');
  // Single-job reads do not join the reservation table. Derive only the
  // terminal outcomes that are unambiguous from the job state; never invent a
  // processing/unknown reservation (that distinction is financial evidence).
  const reservation = job.reservation_state ?? (job.state === 'succeeded' ? 'settled' : ['failed','timed_out','moderation_rejected','blocked_at_output','canceled'].includes(job.state) ? 'released' : null);
  const reconciliation = reservation === 'unknown' || phase === 'reconciling';
  const response = {
    job_id: job.job_id, restoration_type: job.restoration_type || 'face', state: job.state, phase, mode: Number(job.cost_credits) === 0 ? 'free' : 'paid',
    catalog_version: job.catalog_version || 'legacy_r11', spec_version: job.spec_version || 'legacy_preserved',
    processing: { width: Number(job.input_width), height: Number(job.input_height) }, expected_output: expectedJobOutput(job), ...(job.processing_policy===ORIGINAL_4096_POLICY ? {processing_policy:ORIGINAL_4096_POLICY,...(job.restoration_type==='face'?{upscale_factor:faceUpscaleFactor(job)}:{})} : {}),
    cost_credits: Number(job.cost_credits) || 0, reservation_state: reservation, debit_outcome: job.debit_outcome || 'zero', retry_count: Number(job.retry_count) || 0,
    retryable: ['failed','timed_out'].includes(job.state) && Number(job.retry_count) < 1 && !reconciliation,
    cancelable: job.state === 'queued' && phase === 'waiting' && !reconciliation, poll_after_ms: 1000,
    created_at: Number(job.created_at) || 0, retention_deadline_at: Number(job.retention_deadline_at) || 0,
    waiting_expires_at: job.waiting_expires_at ?? null, completed_at: job.completed_at ?? null,
    result_available: job.state === 'succeeded' && Boolean(job.output_object_key), reconciliation_required: reconciliation, error_code: code,
  };
  // Keep malformed/corrupt durable rows from leaking a recursively invalid
  // strict-wire envelope. This is deliberately local and fail-closed: callers
  // return a durable-route error rather than emitting NaN/null dimensions or a
  // state/phase combination that the client could mistake for success.
  const dimensions = (value) => value && Number.isSafeInteger(value.width) && value.width > 0 && Number.isSafeInteger(value.height) && value.height > 0;
  const valid = response.job_id && ['queued','processing','succeeded','failed','timed_out','moderation_rejected','blocked_at_output','canceled','deleted','expired'].includes(response.state)
    && ['waiting','dispatching','restoring','reconciling','complete','terminal'].includes(response.phase)
    && dimensions(response.processing) && dimensions(response.expected_output)
    && (job.processing_policy === ORIGINAL_4096_POLICY || (response.expected_output.width === response.processing.width * 2 && response.expected_output.height === response.processing.height * 2))
    && Number.isSafeInteger(response.cost_credits) && response.cost_credits >= 0
    && Number.isSafeInteger(response.retry_count) && response.retry_count >= 0 && response.retry_count <= 1
    && Number.isSafeInteger(response.created_at) && response.created_at >= 0
    && Number.isSafeInteger(response.retention_deadline_at) && response.retention_deadline_at >= 0
    && (response.waiting_expires_at === null || (Number.isSafeInteger(response.waiting_expires_at) && response.waiting_expires_at >= 0))
    && (response.completed_at === null || (Number.isSafeInteger(response.completed_at) && response.completed_at >= 0))
    && (response.state !== 'succeeded' || (response.phase === 'complete' && response.reservation_state === 'settled' && response.result_available && response.completed_at !== null))
    && (response.phase !== 'reconciling' || (response.state === 'processing' && response.reconciliation_required && !response.retryable && !response.cancelable));
  return valid ? response : null;
}
function session(request) { const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-fpr_session=([^;]+)/); return m?.[1] || null; }

function jobId() { return `job_${crypto.randomUUID().replaceAll('-', '')}`; }
function parseDimensions(bytes, mime) {
  if (mime === 'image/png' && bytes.length >= 24) return [new DataView(bytes.buffer, bytes.byteOffset).getUint32(16), new DataView(bytes.buffer, bytes.byteOffset).getUint32(20)];
  if (mime === 'image/webp') {
    // WebP dimensions are codec-specific; the RIFF canvas is not a pair of
    // four-byte integers at a fixed offset. Read the first bounded image
    // chunk so valid VP8X/VP8/VP8L files are not rejected before the strict
    // Images decoder gets a chance to validate them.
    if (bytes.length < 20) return [0, 0];
    const chunk = new TextDecoder().decode(bytes.subarray(12, 16));
    const chunkSize = bytes[16] | bytes[17] << 8 | bytes[18] << 16 | bytes[19] << 24;
    if (20 + chunkSize > bytes.length) return [0, 0];
    if (chunk === 'VP8X' && chunkSize >= 10) {
      return [1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16), 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16)];
    }
    if (chunk === 'VP8 ' && chunkSize >= 10 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return [(bytes[26] | bytes[27] << 8) & 0x3fff, (bytes[28] | bytes[29] << 8) & 0x3fff];
    }
    if (chunk === 'VP8L' && chunkSize >= 5 && bytes[20] === 0x2f) {
      const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
      return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
    }
  }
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
  // File bytes and multipart framing have separate limits. Content-Length is
  // only an early rejection hint; count the stream even when it is absent/false.
  const totalLimit = MAX_UPLOAD_BYTES + 64 * 1024;
  const declared = request.headers.get('content-length');
  if (declared !== null && !/^\d+$/.test(declared)) return { error: 'INVALID_REQUEST' };
  if (Number(declared) > totalLimit) return { error: 'UPLOAD_TOO_LARGE' };
  let form;
  const reader = request.body?.getReader();
  if (!reader) return { error: 'INVALID_REQUEST' };
  try {
    const chunks = []; let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > totalLimit) { await reader.cancel(); return { error: 'UPLOAD_TOO_LARGE' }; }
      chunks.push(value);
    }
    form = await new Response(new Blob(chunks), { headers: { 'content-type': request.headers.get('content-type') || '' } }).formData();
  } catch { return { error: 'INVALID_REQUEST' }; }
  finally { reader.releaseLock(); }
  const file = form.get('file'); if (!(file instanceof Blob)) return { error: 'INVALID_REQUEST' };
  if (file.size > MAX_UPLOAD_BYTES) return { error: 'UPLOAD_TOO_LARGE' };
  // Older clients may still send an explicit refusal. Never require an
  // attestation from current clients or infer one when the field is absent.
  if (form.has('consent') && (form.getAll('consent').length !== 1 || form.get('consent') !== 'true')) return { error: 'INVALID_REQUEST' };
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return { error: 'UNSUPPORTED_MEDIA_TYPE' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!magic(bytes, file.type)) {
    const declared = ['image/jpeg','image/png','image/webp'].some((m) => magic(bytes, m));
    return { error: declared ? 'UNSUPPORTED_MEDIA_TYPE' : 'UPLOAD_REJECTED' };
  }
  const originalPolicy=form.get('target_long_side')==='4096';
  const [width, height] = parseDimensions(bytes, file.type); if (!width || !height || width > (originalPolicy?32768:MAX_DIMENSION) || height > (originalPolicy?32768:MAX_DIMENSION) || width * height > (originalPolicy?67108864:MAX_PIXELS)) return { error: 'UPLOAD_REJECTED' };
  return { file, width, height, mime: file.type, form };
}

export function createApp({ store = new MemoryStore(), providerEnabled = false, paymentEnabled = false, checkoutEnabled = paymentEnabled, protectiveGuard, stripeClient, sessionSecret = '', ipHashSecret = sessionSecret, turnstileSecret = '', allowAnonymousNoTurnstile = false, turnstileTransport, now = () => Date.now(), queue, bindings = {}, assets, images, moderation, normalizationBudget = null, operatingPolicy, requiredProcessingPolicy, googleEnv = {}, googleTokenTransport, googleJwksTransport, googleIdTokenVerifier } = {}) {
  const googleJwksResolver = createGoogleJwksResolver({ transport: googleJwksTransport || globalThis.fetch, now: () => now() });
  const cookieValue = (request, name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`))?.[1] || null;
  };
  const returnTargetCookie = (request) => {
    const value = cookieValue(request, '__Host-fpr_return_to');
    try { return value ? decodeURIComponent(value) : null; } catch { return null; }
  };
  const scopedOAuthFlowCookie = (request, state) => {
    if (typeof state === 'string' && /^[A-Za-z0-9_-]{20,256}$/.test(state)) {
      const name = `__Host-fpr_oauth_${state}`;
      const value = cookieValue(request, name);
      if (value) {
        const separator = value.indexOf('.');
        if (separator >= 0) {
          try { return { binding: value.slice(0, separator) || null, returnTarget: decodeURIComponent(value.slice(separator + 1)), cookieName: name }; } catch { return null; }
        }
      }
    }
    const legacyBinding = cookieValue(request, '__Host-fpr_oauth');
    const legacyReturnTarget = returnTargetCookie(request);
    return legacyBinding || legacyReturnTarget ? { binding: legacyBinding, returnTarget: legacyReturnTarget, cookieName: legacyBinding ? '__Host-fpr_oauth' : null } : null;
  };
  const safeReturnTarget = (candidate, origin) => {
    if (typeof candidate !== 'string' || !candidate.startsWith('/') || candidate.startsWith('//') || candidate.length > 2048) return '/';
    try {
      const target = new URL(candidate, origin);
      if (target.origin !== origin) return '/';
      // Both /auth/* and /api/auth/* execute authentication routes. Inspect
      // decoded path variants too, without rewriting a legitimate return URL.
      // Bound decoding and fail closed on malformed or excessively nested input.
      let pathname = target.pathname;
      for (let depth = 0; depth < 4 && pathname.includes('%'); depth++) pathname = decodeURIComponent(pathname);
      if (pathname.includes('%')) return '/';
      const normalized = new URL(pathname, origin);
      if (normalized.origin !== origin || /^\/(?:api\/)?auth(?:\/|$)/.test(normalized.pathname)) return '/';
      return `${target.pathname}${target.search}${target.hash}`;
    } catch { return '/'; }
  };
  const clearReturnTargetCookie = '__Host-fpr_return_to=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
  async function fetch(request) {
    const rid = request.headers.get('x-request-id') || crypto.randomUUID();
    const url = new URL(request.url); const path = url.pathname.replace(/^\/api/, '');
    // Measurement is public and independent of the business repository. Only
    // an explicit event binding may receive events or rate-counter writes.
    if (url.pathname === '/api/_site/events') {
      const db = bindings.DB;
      const eventStore = typeof db?.prepare === 'function' ? new D1Repository(db) : null;
      return handleSiteEvents(request, { store: eventStore, ipHashSecret, now, publicOrigin: googleEnv.PUBLIC_ORIGIN });
    }
    if (request.method === 'GET' && (url.pathname === '/healthz' || url.pathname === '/api/healthz')) return json({ ok: true });
    if (request.method === 'GET' && url.pathname === '/api/public-catalog') {
      const budgetAvailable = operatingPolicy === undefined || Boolean(operatingPolicy && await store.operatingSalesAvailable?.(operatingPolicy,24));
      const providerAvailable = Boolean(budgetAvailable && providerEnabled && protectiveGuard?.provider_submit_paused === false);
      const checkoutAvailable = Boolean(providerAvailable && protectiveGuard?.checkout_paused === false && checkoutEnabled && paymentEnabled && stripeClient?.paymentEnabled && await stripeClient.currentCatalogReady?.());
      return json(publicCatalog({ checkoutAvailable, providerAvailable }));
    }

    if (request.method === 'GET' && (url.pathname === '/readyz' || url.pathname === '/api/readyz')) {
      const ready = bindings.d1 !== false && bindings.r2_input !== false && bindings.r2_output !== false && bindings.queue !== false && bindings.moderation !== false && (bindings.d1 || store instanceof MemoryStore);
      return ready ? json({ ok: true }) : json({ ok: false }, 503);
    }
    const oauthSession = session(request);
    if (request.method === 'GET' && path === '/auth/google/bootstrap-config') {
      if (!googleOAuthReady(googleEnv) || typeof googleEnv.TURNSTILE_SITE_KEY !== 'string' || !googleEnv.TURNSTILE_SITE_KEY) return error('SESSION_UNAVAILABLE', rid, { reason: 'turnstile_site_key_unconfigured' });
      return json({ turnstile_site_key: googleEnv.TURNSTILE_SITE_KEY });
    }
    if (request.method === 'GET' && path === '/auth/google/begin') {
      if (!googleOAuthReady(googleEnv)) return error('AUTH_REQUIRED', rid, { reason: 'google_oauth_disabled_or_unconfigured' });
      // __Host cookies cannot cross www/apex. Start on the registered callback
      // origin before persisting a transaction; never broaden the cookie domain.
      if (url.hostname === 'www.restorephoto.org') {
        const target = new URL('/api/auth/google/begin', googleOAuthConfig(googleEnv).redirectUri);
        target.search = url.search;
        return new Response(null, { status: 302, headers: { location: target.toString(), 'cache-control': 'no-store' } });
      }
      const returnTarget = safeReturnTarget(url.searchParams.get('return_to'), url.origin);
      const verified = sessionSecret ? await (await import('./session.js')).verifySessionCookie(oauthSession, sessionSecret, now()) : null;
      let visitorId = verified?.visitor_id;
      // Bind each flow independently of the renewable app session cookie.
      const binding = crypto.randomUUID();
      const sessionBinding = `oauth:${binding}`;
      if (!verified) {
        if (!sessionSecret || !ipHashSecret) return error('SESSION_UNAVAILABLE', rid, { reason: 'session_secrets_unconfigured' });
        const issued = await (await import('./session.js')).createSessionIssuer({ sessionSecret, ipHashSecret, now }).issue({ ip: request.headers.get('CF-Connecting-IP') || '', userAgent: request.headers.get('User-Agent') || '' });
        visitorId = issued.visitor_id;
        try { await store.ensureVisitor?.(visitorId); } catch { return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'visitor_persistence_failed' }); }
      }
      const transaction = await createOAuthTransaction({ visitorId, sessionBinding, env: googleEnv, now: Math.floor(now() / 1000) });
      if (!transaction || await store.saveOAuthTransaction?.(transaction, googleEnv.GOOGLE_OAUTH_TRANSACTION_SECRET) !== true) return error('SESSION_UNAVAILABLE', rid, { reason: 'oauth_transaction_unavailable' });
      const headers = new Headers({ location: authorizationUrl(transaction, googleEnv), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
      headers.append('set-cookie', `__Host-fpr_oauth_${transaction.state}=${binding}.${encodeURIComponent(returnTarget)}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
      return new Response(null, { status: 302, headers });
    }
    if (request.method === 'GET' && path === '/auth/google/callback') {
      const verified = sessionSecret ? await (await import('./session.js')).verifySessionCookie(oauthSession, sessionSecret, now()) : null;
      const state = url.searchParams.get('state'); const code = url.searchParams.get('code');
      const flow = scopedOAuthFlowCookie(request, state);
      const flowBinding = flow?.binding || null;
      const returnTarget = safeReturnTarget(flow?.returnTarget, url.origin);
      const callbackFailure = (reason) => {
        const headers = new Headers({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' });
        if (flow?.cookieName) headers.append('set-cookie', `${flow.cookieName}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
        if (!request.headers.get('accept')?.includes('text/html')) {
          const response = error('AUTH_REQUIRED', rid, { reason });
          for (const [key, value] of headers) response.headers.set(key, value);
          return response;
        }
        headers.set('content-type', 'text/html; charset=utf-8');
        headers.set('content-security-policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
        return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign-in not completed</title><h1>Sign-in not completed</h1><p>No new sign-in was completed. You can safely try again.</p><p><a href="/api/auth/google/begin?return_to=${encodeURIComponent(returnTarget)}">Try Google sign-in again</a></p><p><a href="/">Return home</a></p></html>`, { status: 401, headers });
      };
      if (!googleOAuthReady(googleEnv)) return callbackFailure('google_oauth_disabled_or_unconfigured');
      const sessionBinding = flowBinding ? `oauth:${flowBinding}` : (verified ? `session:${oauthSession}` : null);
      const legacySessionBinding = verified ? oauthSession : null;
      if (!state || !sessionBinding) return callbackFailure('oauth_callback_invalid');
      const transaction = await store.consumeOAuthTransaction?.(await stateDigest(state, googleEnv), Math.floor(now() / 1000), googleEnv.GOOGLE_OAUTH_TRANSACTION_SECRET);
      if (!transaction || (transaction.sessionBinding !== sessionBinding && transaction.sessionBinding !== legacySessionBinding) || (!flowBinding && verified && transaction.visitorId !== verified.visitor_id)) return callbackFailure('oauth_state_mismatch_or_replay');
      if (!code || url.searchParams.has('error')) {
        transaction.codeVerifier = undefined;
        return callbackFailure('oauth_callback_invalid');
      }
      let identity = null;
      try {
        const config = googleOAuthConfig(googleEnv);
        let token;
        try { token = await (googleTokenTransport || (async () => { const body = new URLSearchParams({ code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri, grant_type: 'authorization_code', code_verifier: transaction.codeVerifier }); const response = await globalThis.fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body }); return response.json(); }))(); }
        finally { transaction.codeVerifier = undefined; }
        if (!token?.id_token) throw new Error('id_token_missing');
        identity = googleIdTokenVerifier
          ? await verifyGoogleIdTokenClaims(await googleIdTokenVerifier(token.id_token, config.clientId), { clientId: config.clientId, nonce: transaction.stateDigest, now: Math.floor(now() / 1000) })
          : await verifyGoogleIdToken(token.id_token, { clientId: config.clientId, nonce: transaction.stateDigest, now: Math.floor(now() / 1000), resolveJwks: googleJwksResolver });
      } catch { identity = null; }
      if (!identity) return callbackFailure('id_token_verification_failed');
      const linked = await store.linkGoogleIdentity?.(identity, transaction.visitorId, Math.floor(now() / 1000));
      if (!linked) return callbackFailure('identity_already_linked');
      // Link the session-scoped visitor to the durable verified free principal
      // in the same D1 repository. This never uses email/IP as identity proof;
      // competing principals are conservatively put into reconciliation.
      if (await store.mergeR12FreeIdentity?.({ anonymousVisitorId: transaction.visitorId, accountVisitorId: linked.visitorId, identityId: linked.identityId, now: Math.floor(now() / 1000) }) === false) return callbackFailure('free_identity_reconciliation_unavailable');
      // A Google provider subject is an exact, verified account identity. If it
      // already belongs to an account, replace the temporary fresh-browser
      // visitor session with a session for that account instead of rejecting a
      // returning user. This never merges accounts by email.
      const accountSession = await (await import('./session.js')).createSessionIssuer({ sessionSecret, ipHashSecret, now }).issue({ visitorId: linked.visitorId });
      const headers = new Headers({ location: new URL(returnTarget, url).toString(), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
      headers.append('set-cookie', accountSession.cookie);
      if (flow?.cookieName) headers.append('set-cookie', `${flow.cookieName}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
      headers.append('set-cookie', clearReturnTargetCookie);
      return new Response(null, { status: 302, headers });
    }
    if (request.method === 'POST' && path === '/auth/logout') return new Response(null, { status: 204, headers: { 'set-cookie': '__Host-fpr_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax', 'cache-control': 'no-store' } });
    if (request.method === 'GET' && path === '/auth/account') {
      const accountSession = sessionSecret ? await (await import('./session.js')).verifySessionCookie(oauthSession, sessionSecret, now()) : null;
      const identity = accountSession ? await store.getGoogleIdentityForVisitor?.(accountSession.visitor_id) : null;
      const response = json(googleAccountContract({ authenticated: Boolean(identity), identity }));
      response.headers.set('cache-control', 'private, no-store');
      return response;
    }
    if (request.method === 'POST' && path === '/session/start') {
      if (!sessionSecret || !ipHashSecret) return error('SESSION_UNAVAILABLE', rid, { reason: 'session_secrets_unconfigured' });
      const body = request.headers.get('content-type')?.includes('application/json') ? await request.json().catch(() => ({})) : {};
      if (turnstileSecret) {
        try { await (await import('./turnstile.js')).verifyTurnstile({ token: body['cf-turnstile-token'], secret: turnstileSecret, remoteip: request.headers.get('CF-Connecting-IP') || undefined, transport: turnstileTransport }); }
        catch { return error('AUTH_REQUIRED', rid, { reason: 'turnstile_rejected' }); }
      } else if (allowAnonymousNoTurnstile !== true) return error('SESSION_UNAVAILABLE', rid, { reason: 'turnstile_unconfigured' });
      const issuer = (await import('./session.js')).createSessionIssuer({ sessionSecret, ipHashSecret, now });
      const issued = await issuer.issue({ ip: request.headers.get('CF-Connecting-IP') || '', userAgent: request.headers.get('User-Agent') || '' });
      if (typeof store.ensureVisitor === 'function') {
        try { await store.ensureVisitor(issued.visitor_id); } catch { return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'visitor_persistence_failed' }); }
      }
      return new Response(JSON.stringify({ visitor_id: issued.visitor_id, session_expires_at: new Date(issued.expires_at).toISOString(), turnstile_required: Boolean(turnstileSecret) }), { status: 200, headers: { ...JSON_HEADERS, 'set-cookie': issued.cookie } });
    }
    if (request.method === 'POST' && path === '/billing/webhook') {
      if (!paymentEnabled) return error('PAYMENT_DISABLED', rid);
      const signature = request.headers.get('Stripe-Signature');
      const rawBody = await request.text();
      if (!stripeClient?.verifyWebhook) return error('WEBHOOK_SIGNATURE_INVALID', rid);
      let event;
      try { event = await stripeClient.verifyWebhook(rawBody, signature, { now: () => Math.floor(now() / 1000) }); }
      catch { return error('WEBHOOK_SIGNATURE_INVALID', rid); }
      if (!event?.id || typeof event.type !== 'string') return error('WEBHOOK_SIGNATURE_INVALID', rid);
      // Reject cross-mode events before claiming or mutating durable state.
      if (typeof stripeClient.isExpectedEventMode === 'function' && !stripeClient.isExpectedEventMode(event)) return error('PAYMENT_PROVIDER_ERROR', rid, { reason: 'webhook_mode_mismatch' });
      const claim = await store.claimStripeEvent?.(event);
      const claimState = typeof claim === 'string' ? claim : claim?.state;
      const claimToken = typeof claim === 'object' ? claim?.claimToken : undefined;
      if (claim === false || claimState === 'applied') return json({ received: true, duplicate: true });
      if (claimState === 'processing') return error('PAYMENT_PROVIDER_ERROR', rid, { reason: 'webhook_event_processing' });
      try {
        if (event.type === 'invoice.paid') {
          const invoiceMetadata = event.data?.object?.parent?.subscription_details?.metadata || event.data?.object?.subscription_details?.metadata || {};
          const checkoutSessionId = invoiceMetadata.checkout_session_id;
          const checkout = typeof checkoutSessionId === 'string'
            ? await store.getStripeCheckoutSession?.(checkoutSessionId)
            : await store.findR12SubscriptionCheckout?.({ visitorId: invoiceMetadata.visitor_id, plan: invoiceMetadata.plan, priceId: invoiceMetadata.price_id });
          const identity = checkout?.catalogVersion === 'r12_20260911'
            ? await stripeClient.r12InvoiceIdentity?.(event, checkout)
            : stripeClient.invoiceIdentity?.(event);
          const applied = checkout?.catalogVersion === 'r12_20260911'
            ? await store.applyR12StripeInvoice?.(event, identity, claimToken)
            : await store.applyStripeInvoice?.(event, identity, identity.credits ?? PLAN_CATALOG[identity.plan].credits, claimToken);
          if (!identity || applied !== true) throw new Error('invoice_not_applied');
          return json({ received: true });
        }
        if (event.type === 'checkout.session.completed') {
          const sessionId = event.data?.object?.id;
          const checkout = typeof sessionId === 'string' ? await store.getStripeCheckoutSession?.(sessionId) : null;
          // Subscription entitlements are granted only by invoice.paid, never
          // by the accompanying checkout completion notification.
          if (checkout?.catalogVersion === 'r12_20260911' && event.data.object.mode === 'subscription') {
            const metadata = event.data.object.metadata || {};
            if (R12_PLAN_CATALOG[checkout.plan]?.mode !== 'subscription' || metadata.catalog_version !== checkout.catalogVersion || metadata.plan !== checkout.plan || metadata.visitor_id !== checkout.visitorId || metadata.price_id !== checkout.priceId) throw new Error('subscription_checkout_mismatch');
            if (await store.finalizeStripeEvent?.(event.id, 'applied', claimToken) !== true) throw new Error('event_not_finalized');
            return json({ received: true });
          }
          const identity = checkout?.catalogVersion === 'r12_20260911'
            ? await stripeClient.r12PackIdentity?.(event, checkout)
            : stripeClient.packIdentity?.(event, checkout);
          const applyPack = checkout?.catalogVersion === 'r12_20260911' ? store.applyR12StripePack : store.applyStripePack;
          if (!identity || await applyPack?.call(store, event, identity, claimToken) !== true) throw new Error('pack_not_applied');
          return json({ received: true });
        }
        if (!stripeClient.isExpectedEventMode?.(event)) throw new Error('live_event_forbidden');
        if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
          const until = event.type === 'charge.refunded' ? Math.floor(now() / 1000) + 86400 : null;
          if (await store.applyStripeRiskEvent?.(event, until, claimToken) !== true) throw new Error('risk_event_not_applied');
          return json({ received: true });
        }
        if (await store.finalizeStripeEvent?.(event.id, 'applied', claimToken) !== true) throw new Error('event_not_finalized');
        return json({ received: true });
      } catch (failure) {
        const reason = /^(stripe_[a-z_]+(?:_\d{3})?|PAYMENT_PROVIDER_ERROR|pack_not_applied|invoice_not_applied)$/.test(failure?.message || '') ? failure.message : 'settlement_failed';
        console.error('billing_webhook_failed', { type: event.type, reason });
        await store.finalizeStripeEvent?.(event.id, 'failed', claimToken);
        return error('PAYMENT_PROVIDER_ERROR', rid);
      }
    }
    const rawSession = session(request);
    const verified = sessionSecret ? await (await import('./session.js')).verifySessionCookie(rawSession, sessionSecret, now()) : null;
    const owner = verified?.visitor_id || (!sessionSecret ? rawSession : null);
    if (!owner) return error('AUTH_REQUIRED', rid);
    const renewal = verified ? (await (await import('./session.js')).createSessionIssuer({ sessionSecret, ipHashSecret, now }).issue({ visitorId: verified.visitor_id })).cookie : null;
    if (request.method === 'GET' && path === '/catalog') {
      if (url.search) return error('INVALID_REQUEST', rid);
      return json(publicCatalog({ checkoutAvailable: false, providerAvailable: false }));
    }
    if (request.method === 'POST' && path === '/billing/checkout') {
      if (protectiveGuard?.checkout_paused) return error('NEW_CHECKOUT_PAUSED', rid);
      // Check before idempotency lookup: a cached payable URL is still a sale.
      if (!checkoutEnabled || !paymentEnabled || !stripeClient?.paymentEnabled) return error('PAYMENT_DISABLED', rid);
      if (operatingPolicy !== undefined && (!operatingPolicy || !await store.operatingSalesAvailable?.(operatingPolicy,1))) return error('NEW_CHECKOUT_PAUSED',rid);
      const key = request.headers.get('Idempotency-Key');
      if (!key || key.length < 16 || key.length > 128) return error('INVALID_REQUEST', rid);
      const body = await request.json().catch(() => null);
      // A browser selects only an allowlisted plan and, for the new registry
      // path, its immutable catalog version.  Never silently ignore a
      // client-controlled amount, credits, price id, or billing mode.
      const fields = body && typeof body === 'object' && !Array.isArray(body) ? Object.keys(body) : [];
      const r12Checkout = body?.catalog_version === 'r12_20260911';
      const validCheckoutShape = (fields.length === 1 && fields[0] === 'plan')
        || (fields.length === 2 && fields.includes('plan') && fields.includes('catalog_version') && r12Checkout);
      if (!validCheckoutShape || typeof body.plan !== 'string' || !(r12Checkout ? R12_PLAN_CATALOG[body.plan] : PLAN_CATALOG[body.plan]) || (stripeClient.simpleOffersConfigured && (!r12Checkout || !RESTORATION_PLAN_CATALOG[body.plan]))) return error('INVALID_REQUEST', rid);
      const prior = await store.claimIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout', null);
      if (prior && !prior.inserted) return prior.existing?.pending ? error('IDEMPOTENCY_CONFLICT', rid) : json(prior.existing, prior.status || 200);
      const newSubscription = r12Checkout && RESTORATION_PLAN_CATALOG[body.plan]?.mode === 'subscription';
      if (newSubscription && !(await store.claimSubscriptionCheckout?.(owner, key, body.plan))) {
        const reconciled = await store.reconcileSubscriptionCheckout?.(owner, stripeClient);
        if (!reconciled || !(await store.claimSubscriptionCheckout?.(owner, key, body.plan))) {
          await store.releaseIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout');
          return error('SUBSCRIPTION_CHECKOUT_BLOCKED', rid, { management_path: '/api/billing/portal' });
        }
      }
      const fundedCatalog=r12Checkout ? R12_PLAN_CATALOG[body.plan] : PLAN_CATALOG[body.plan];
      if (operatingPolicy !== undefined && !await store.claimOperatingCheckout?.(owner,key,body.plan,fundedCatalog.credits,operatingPolicy)) {
        if(newSubscription)await store.releaseUnsubmittedSubscriptionCheckout?.(owner,key);
        await store.releaseIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout');
        return error('NEW_CHECKOUT_PAUSED',rid);
      }
      try {
        const catalogVersion = body.catalog_version || 'legacy_r11';
        const result = await stripeClient.createCheckoutSession({ plan: body.plan, visitorId: owner, idempotencyKey: key, catalogVersion });
        if (operatingPolicy !== undefined && await store.bindOperatingCheckout?.(owner,key,result.session_id) !== true) throw new Error('checkout_funding_binding_failed');
        if (newSubscription && await store.bindSubscriptionCheckoutSession?.(owner, key, result.session_id) !== true) throw new Error('subscription_session_binding_failed');
        const catalog = catalogVersion === 'r12_20260911' ? R12_PLAN_CATALOG[body.plan] : PLAN_CATALOG[body.plan];
        if ((catalogVersion === 'r12_20260911' || catalog.mode === 'payment') && await store.recordStripeCheckoutSession?.(result, { visitorId: owner, plan: body.plan, priceId: stripeClient.priceIdForPlan?.(body.plan, catalogVersion), mode: catalog.mode, catalogVersion, ...(catalogVersion === 'r12_20260911' ? { specVersion: catalog.specVersion, amountCents: catalog.amountCents, credits: catalog.credits, currency: 'usd' } : {}) }) !== true) throw new Error('checkout_persistence_failed');
        await store.setIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout', result, 200);
        return json(result);
      } catch (failure) {
        // A subscription provider outcome may be unknown. Preserve both the
        // pending idempotency receipt and owner guard until reconciliation.
        if (!newSubscription) await store.releaseIdempotency?.(`${owner}:checkout:${key}`, 'POST', '/billing/checkout');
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
    if (request.method === 'POST' && path === '/billing/refund') {
      if (!paymentEnabled || !stripeClient?.paymentEnabled) return error('PAYMENT_DISABLED', rid);
      const key = request.headers.get('Idempotency-Key');
      if (!key || key.length < 16 || key.length > 128) return error('INVALID_REQUEST', rid);
      const body = await request.json().catch(() => null);
      if (!body || typeof body.lot_id !== 'string' || Object.keys(body).length !== 1) return error('INVALID_REQUEST', rid);
      const refundId = `${owner}:refund:${key}`;
      const existing = typeof store.getRefundRequest === 'function' ? await store.getRefundRequest(refundId,owner) : store.refundRequests?.get(refundId);
      if (existing && existing.lotId !== body.lot_id) return error('INVALID_REQUEST',rid);
      // Unknown without an external ID requires reconciliation, not another POST.
      if (existing && existing.status !== 'reserved') {
        if (['pending','unknown'].includes(existing.status) && existing.stripeRefundId && typeof stripeClient.retrieveRefund==='function') {
          try {
            const receipt=await stripeClient.retrieveRefund(existing.stripeRefundId);
            if(verifiedRefundReceipt(receipt,existing,existing.stripeRefundId)) {
              if(await store.finalizeRefund(refundId,receipt.refund_id,receipt.status)) existing.status=receipt.status;
            }
          } catch { /* Keep the reservation and durable ID for a later verified read. */ }
        }
        return json({ refund_id: existing.stripeRefundId || refundId, status: existing.status, amount_minor: existing.amountMinor }, existing.status==='succeeded'?200:202);
      }
      const reserved = existing || await store.reserveRefund?.(body.lot_id, owner, refundId);
      if (!reserved) return error('INVALID_REQUEST', rid, { reason: 'refund_not_eligible' });
      if (typeof store.claimRefundSubmission !== 'function' || !await store.claimRefundSubmission(refundId,owner)) return json({refund_id:refundId,status:'unknown',amount_minor:reserved.amountMinor},202);
      let result;
      try {
        result = await stripeClient.createRefund({ paymentIntentId: reserved.paymentIntentId, amountMinor: reserved.amountMinor, idempotencyKey: reserved.idempotencyKey || refundId });
        // Persist external ID before financial finalization. Failure never frees funds.
        await store.finalizeRefund(refundId,result.refund_id,'unknown');
        const status = verifiedRefundReceipt(result,reserved) ? result.status : 'unknown';
        const finalized = await store.finalizeRefund(refundId, result.refund_id, status);
        if (!finalized) throw new Error('refund_reconciliation_required');
        return json({ refund_id: result.refund_id, status, amount_minor: reserved.amountMinor }, 202);
      } catch (failure) {
        try { await store.finalizeRefund?.(refundId, result?.refund_id || null, 'unknown'); } catch {}
        return json({refund_id:result?.refund_id || refundId,status:'unknown',amount_minor:reserved.amountMinor},202);
      }
    }
    if (request.method === 'GET' && path === '/quota') {
      if (url.search) return error('INVALID_REQUEST', rid);
      if (typeof store.getQuota !== 'function') return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'quota_repository_not_integrated' });
      const v = await store.getQuota(owner).catch(() => null);
      if (!v) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'quota_repository_unavailable' });
      const free = typeof store.r12FreeQuota === 'function' ? await store.r12FreeQuota(owner, Math.floor(now() / 1000)).catch(() => null) : null;
      const balances = Array.isArray(v.balances_by_version) ? v.balances_by_version : [
        { catalog_version: 'legacy_r11', pack_available: 0, subscription_available: 0, spendable: 0 },
        { catalog_version: 'r12_20260911', pack_available: 0, subscription_available: 0, spendable: 0 },
      ];
      const source = free?.identity_kind === 'google' ? 'account_principal'
        : free?.identity_kind === 'legacy_once' ? 'legacy_visitor' : 'anonymous_identity';
      const freeWire = free ? {
        policy_version: 'r12_rolling30_v1', state: free.state, available: Boolean(free.available),
        identity_kind: free.identity_kind, last_success_at: free.last_success_at ?? null,
        next_eligible_at: free.next_eligible_at ?? null, daily_state: free.daily_state,
        daily_resets_at: free.daily_resets_at, held_job_id: free.held_job_id ?? null,
      } : {
        // Pre-R12 local fixtures deliberately lack the new free-policy tables.
        // Preserve their historical read-only quota contract without granting a
        // new R12 free admission; a migrated repository always supplies free.
        policy_version: 'r12_rolling30_v1', state: 'account_required', available: false,
        identity_kind: 'anonymous', last_success_at: null, next_eligible_at: null,
        daily_state: 'unavailable', daily_resets_at: Math.floor(now() / 1000 / 86400) * 86400 + 86400,
        held_job_id: null,
      };
      const credits = balances.reduce((total, entry) => total + entry.spendable, 0);
      return new Response(JSON.stringify({ source, trial: { free_trial_succeeded_total: v.free_trial_succeeded_total || 0, available: freeWire.available }, free: freeWire, payment_status: (v.paid_plans || []).some(plan => plan.restorations_available > 0) ? 'active' : 'not_activated', paid_plans: v.paid_plans || [], credits, balances_by_version: balances, reconciliation_required: Boolean(v.reconciliation_required || free?.reconciliation_required), historical_credits_balance:v.historical_credits_balance ?? 0, pack_available:balances[0].pack_available, subscription_available:balances[0].subscription_available, server_time: Math.floor(now() / 1000) }), { status: 200, headers: { ...JSON_HEADERS, 'cache-control': 'private, no-store', ...(renewal ? { 'set-cookie': renewal } : {}) } });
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
    if (request.method === 'GET' && path === '/jobs') {
      const query = [...new URL(request.url).searchParams.entries()];
      if (query.length > 1 || (query.length === 1 && (query[0][0] !== 'active' || query[0][1] !== 'true'))) return error('INVALID_REQUEST', rid);
      const active = query.length === 1 ? 'true' : null;
      if (typeof store.listR12Jobs !== 'function') return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'r12_job_recovery_unavailable' });
      const jobs = await store.listR12Jobs(owner, { active: active === 'true', limit: 20 }).catch(() => null);
      if (!jobs) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'r12_job_recovery_unavailable' });
      const envelopes = jobs.map(r12JobResponse);
      if (envelopes.some((envelope) => envelope === null)) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'invalid_r12_job_envelope' });
      return json({ jobs: envelopes, server_time: Math.floor(now() / 1000) });
    }
    if (request.method === 'POST' && path === '/uploads/prepare') {
      const key = request.headers.get('Idempotency-Key');
      if (!validR12IdempotencyKey(key) || !assets?.putNormalized || !images || typeof store.saveR12Quote !== 'function') return error('INVALID_REQUEST', rid);
      const parsed = await uploadFile(request); if (parsed.error) return error(parsed.error, rid);
      const mode = parsed.form.get('mode'); const version = parsed.form.get('entitlement_version'); const rawTarget = parsed.form.get('target_long_side'); const rawResizeConsent = parsed.form.get('resize_consent'); const resizeConsent = rawResizeConsent === 'true';
      const restorationType = parsed.form.get('restoration_type') ?? 'face';
      if(requiredProcessingPolicy===ORIGINAL_4096_POLICY && version==='r12_20260911' && rawTarget!=='4096')return error('INVALID_REQUEST',rid,{required_target_long_side:4096,processing_policy:ORIGINAL_4096_POLICY});
      if (!['face','old_photo'].includes(restorationType) || parsed.form.getAll('restoration_type').length > 1 || (restorationType === 'old_photo' && rawTarget !== '4096' && !((mode === 'paid' && rawTarget === '1024') || (mode === 'free' && rawTarget === '512')))) return error('INVALID_REQUEST', rid);
      const allowedPrepareFields = new Set(['file', 'consent', 'mode', 'entitlement_version', 'target_long_side', 'resize_consent', 'restoration_type']);
      const historicalSizeAllowed = mode === 'paid' && ['1536','2048'].includes(rawTarget) && Boolean(await store.hasHistoricalProcessingBalance?.(owner));
      const originalPolicy=rawTarget==='4096' && version==='r12_20260911' && ['free','paid'].includes(mode);
      const exactPrepareCombination = originalPolicy || (mode === 'free' && version === 'r12_20260911' && rawTarget === '512')
        || (mode === 'paid' && version === 'r12_20260911' && (rawTarget === String(PAID_PROCESSING_LONG_SIDE) || historicalSizeAllowed))
        || (mode === 'paid' && version === 'legacy_r11' && rawTarget === 'legacy');
      if ([...parsed.form.keys()].some((field) => !allowedPrepareFields.has(field)) || parsed.form.getAll('file').length !== 1 || parsed.form.getAll('mode').length !== 1 || parsed.form.getAll('entitlement_version').length !== 1 || parsed.form.getAll('target_long_side').length !== 1 || parsed.form.getAll('resize_consent').length !== 1 || !['true','false'].includes(rawResizeConsent) || !exactPrepareCombination) return error('INVALID_REQUEST', rid);
      // Legacy paid jobs retain their historical spec and cannot be safely
      // inferred from the R12 pixel contract. Do not normalize them as R12 or
      // silently reinterpret the sentinel target as a new resolution tier.
      if (mode === 'paid' && version === 'legacy_r11' && rawTarget === 'legacy') return error('LEGACY_SPEC_REVIEW_REQUIRED', rid);
      const target = Number(rawTarget); if (!originalPolicy && (!Number.isInteger(target) || (mode === 'free' ? target !== 512 : (version !== 'r12_20260911' || (target !== PAID_PROCESSING_LONG_SIDE && !historicalSizeAllowed))))) return error('QUOTE_MISMATCH', rid);
      if (mode === 'free' && !(await store.getGoogleIdentityForVisitor?.(owner))) return error('ACCOUNT_REQUIRED', rid);
      // A paid R12 prepare must not normalize/store a quote that cannot ever be
      // confirmed. This is deliberately a pre-idempotency, pre-budget read:
      // zero exact-version balance creates no quote, normalizer reservation, or
      // future generation reservation/attempt. Confirm retains its atomic
      // exact-cost check to cover balance changes after a valid prepare.
      if (mode === 'paid' && normalizationBudget && typeof store.hasR12SpendableBalance === 'function' && !(await store.hasR12SpendableBalance(owner))) return error('INSUFFICIENT_CREDITS', rid);
      // Read the bounded multipart payload before claiming idempotency or the
      // normalization budget. Replays must return the original quote without
      // consuming another safety attempt, while a changed file/field set must
      // conflict with the original key rather than replaying its quote.
      const bytes = new Uint8Array(await parsed.file.arrayBuffer());
      const requestHash = await r12BodySha256({
        file_sha256: [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((value) => value.toString(16).padStart(2, '0')).join(''),
        mode, entitlement_version: version, restoration_type: restorationType,
        target_long_side: rawTarget, resize_consent: parsed.form.get('resize_consent'),
      });
      const quoteId = `quote_${crypto.randomUUID().replaceAll('-', '')}`;
      const idempotencyKey = `${owner}:prepare:${key}`;
      if (typeof store.claimR12Idempotency === 'function') {
        const prior = await store.claimR12Idempotency({ key: idempotencyKey, method: 'POST', path: '/uploads/prepare', ownerId: owner, bodySha256: requestHash, status: 201 });
        if (prior?.conflict) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'idempotency_binding_conflict' });
        if (prior && !prior.inserted) return prior.existing?.pending ? error('IDEMPOTENCY_CONFLICT', rid, { reason: 'request_in_progress' }) : json(prior.existing, prior.status || 201);
      } else if (typeof store.claimIdempotency === 'function') {
        const prior = await store.claimIdempotency(idempotencyKey, 'POST', '/uploads/prepare', null, 201);
        if (!prior.inserted) return prior.existing?.pending ? error('IDEMPOTENCY_CONFLICT', rid, { reason: 'request_in_progress' }) : json(prior.existing, prior.status || 201);
      }
      if (bindings.d1 && typeof store.claimNormalizationAttempt === 'function' && !(await store.claimNormalizationAttempt(owner, normalizationBudget || {}))) {
        await store.releaseIdempotency?.(idempotencyKey, 'POST', '/uploads/prepare');
        return error('SAFETY_BUDGET_UNAVAILABLE', rid);
      }
      let normalized;
      try {
        normalized = await normalizeImage({ images, source: new Blob([bytes]).stream(), sourceBytes: bytes.byteLength, sourceMime: parsed.mime, targetLongSide: target, resizeConsent });
        if (restorationType === 'old_photo') {
          normalized.bytes = originalPolicy ? (await padPhotoInput4096(images,normalized.bytes,normalized.processing.width,normalized.processing.height)).bytes : padPhotoInput(normalized.bytes, normalized.processing.width, normalized.processing.height).bytes;
          if(originalPolicy){const g=photoNativeGeometry(normalized.processing.width,normalized.processing.height);normalized.expected_output={width:g.outputWidth,height:g.outputHeight};}
          normalized.normalized_sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', normalized.bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
        }
      }
      catch (failure) { await store.releaseIdempotency?.(idempotencyKey, 'POST', '/uploads/prepare'); return error(failure instanceof ImageNormalizationError ? failure.code : 'UPLOAD_REJECTED', rid, failure?.details || {}); }
      const nowSeconds = Math.floor(now() / 1000); const originalHash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((value) => value.toString(16).padStart(2,'0')).join('');
      const cost = mode === 'free' ? 0 : historicalSizeAllowed ? pixelDebit({ mode, ...normalized.processing }) : restorationType === 'old_photo' ? WHOLE_PHOTO_CREDIT_COST : RESTORATION_CREDIT_COST;
      try {
        const objectKey = await assets.putNormalized(quoteId, owner, normalized.bytes);
        const quote = { quote_id: quoteId, quote_version: 1, ...(originalPolicy ? {processing_policy:ORIGINAL_4096_POLICY,...(restorationType==='face'?{upscale_factor:faceUpscaleFactor({processing_policy:ORIGINAL_4096_POLICY,input_width:normalized.processing.width,input_height:normalized.processing.height})}:{})} : {}), catalog_version: 'r12_20260911', spec_version: 'r12_pixels_v1', mode, restoration_type: restorationType, original: normalized.original, processing: normalized.processing, expected_output: normalized.expected_output, normalized_sha256: normalized.normalized_sha256, cost_credits: cost, standard_equivalent: historicalSizeAllowed ? cost / 5 : cost, resized: normalized.resized, resize_consent: resizeConsent, created_at: nowSeconds, expires_at: nowSeconds + 900, retention_deadline_at: nowSeconds + PHOTO_RETENTION_SECONDS };
        const saved = await store.saveR12Quote({ ...quote, visitor_id: owner, request_hash: originalHash, original_sha256: originalHash, normalized_object_key: objectKey, source_width: normalized.original.width, source_height: normalized.original.height, input_width: normalized.processing.width, input_height: normalized.processing.height, input_bytes: normalized.bytes.byteLength, target_long_side: target });
        if (!saved) { await assets.deleteObject?.(objectKey); await store.releaseIdempotency?.(idempotencyKey, 'POST', '/uploads/prepare'); return error('DURABLE_ROUTE_UNAVAILABLE', rid); }
        await store.setIdempotency?.(idempotencyKey, 'POST', '/uploads/prepare', quote, 201);
        return json(quote, 201);
      } catch { await store.releaseIdempotency?.(idempotencyKey, 'POST', '/uploads/prepare'); return error('DURABLE_ROUTE_UNAVAILABLE', rid); }
    }
    if (request.method === 'POST' && path === '/uploads' && request.headers.get('content-type')?.includes('application/json')) {
      const key = request.headers.get('Idempotency-Key'); const body = await request.json().catch(() => null);
      if (!validR12IdempotencyKey(key) || !body || Object.keys(body).length !== 3 || typeof body.quote_id !== 'string' || body.quote_version !== 1 || body.confirm !== true || typeof store.consumeR12Quote !== 'function') return error('QUOTE_REQUIRED', rid);
      const idempotencyKey = `${owner}:confirm:${key}`;
      // Confirmation is a state-changing admission operation. Claim before
      // consuming the quote so a retried request replays the original job
      // envelope instead of observing the already-consumed quote as an
      // insufficient-credit failure. The owner-prefixed key keeps the durable
      // compatibility API while binding the result to the authenticated owner.
      if (typeof store.claimR12Idempotency === 'function') {
        const prior = await store.claimR12Idempotency({ key: idempotencyKey, method: 'POST', path: '/uploads', ownerId: owner, bodySha256: await r12BodySha256(body) });
        if (prior?.conflict) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'idempotency_binding_conflict' });
        if (prior && !prior.inserted) return prior.existing?.pending ? error('IDEMPOTENCY_CONFLICT', rid, { reason: 'request_in_progress' }) : json(prior.existing, prior.status || 202);
      } else if (typeof store.claimIdempotency === 'function') {
        // Pre-R12 repositories remain read-compatible only. A migrated worker
        // must supply the strict owner/body-bound primitive above.
        return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'r12_idempotency_binding_unavailable' });
      }
      const quote = await store.getR12Quote?.(body.quote_id,owner); if (!quote) return error('QUOTE_MISMATCH', rid); if (quote.expires_at <= Math.floor(now()/1000)) return error('QUOTE_EXPIRED',rid);
      const job = await store.consumeR12Quote(body.quote_id, owner, { job_id: jobId(), retention_deadline_at: quote.retention_deadline_at, waiting_expires_at: Math.min(quote.retention_deadline_at, Math.floor(now()/1000)+86400) });
      // Paid admission is fail-closed: no exact-version spendable balance means
      // no job, no outbox wake-up, and no provider-side work.
      if (!job) { await store.releaseIdempotency?.(idempotencyKey, 'POST', '/uploads'); return error(quote.mode === 'paid' ? 'INSUFFICIENT_CREDITS' : 'QUOTE_MISMATCH',rid); }
      try { await enqueueJob({queue,job}); } catch { /* D1 outbox is truth; scheduled recovery will wake it. */ }
      // The contract names the confirm response as a Job, not an admission
      // receipt.  Preserve the just-created reservation state explicitly: the
      // jobs-table read model intentionally does not join the reservation row.
      const response = r12JobResponse({ ...job, reservation_state: 'reserved' });
      if (!response) {
        await store.releaseIdempotency?.(idempotencyKey, 'POST', '/uploads');
        return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'invalid_r12_job_envelope' });
      }
      await store.setIdempotency?.(idempotencyKey, 'POST', '/uploads', response, 202);
      return json(response,202);
    }
    if (request.method === 'POST' && path === '/uploads') {
      // R12 requires prepare -> quote -> confirm. Do not let multipart
      // submissions bypass normalization, immutable quotes, or reservations.
      // The legacy branch remains only for runtimes that do not expose R12.
      // A forward-migrated repository without the Images binding must not
      // strand historical uploads.  When both the R12 repository and Images
      // capability are present, reject direct multipart before any legacy R2,
      // moderation, reservation, or provider work.
      if (images && typeof store.saveR12Quote === 'function') return error('QUOTE_REQUIRED', rid);
      const key = request.headers.get('Idempotency-Key'); if (key && store.idempotency?.has(`${owner}:${key}`)) return json(store.idempotency.get(`${owner}:${key}`), 202);
      const parsed = await uploadFile(request); if (parsed.error) return error(parsed.error, rid);
      if (key && durable && typeof store.claimIdempotency === 'function') { const prior = await store.claimIdempotency(`${owner}:upload:${key}`, 'POST', '/uploads', null); if (!prior.inserted) { if (prior.existing?.pending) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'request_in_progress' }); return json(prior.existing, prior.status || 202); } }
      const id = jobId(); const referrerHost = (()=>{ try { const host = new URL(request.headers.get('referer') || '').hostname.toLowerCase(); return host && host.length <= 253 && /^[a-z0-9.-]+$/.test(host) ? host : null; } catch { return null; } })(); const j = { job_id: id, owner, visitor_id: owner, state: 'queued', debit_outcome: 'zero', retry_count: 0, retention_deadline_at: Math.floor(now() / 1000) + PHOTO_RETENTION_SECONDS, output_tier: 'sd', input: { mime: parsed.mime, width: parsed.width, height: parsed.height }, input_mime: parsed.mime, input_width: parsed.width, input_height: parsed.height, input_object_key: `fpr_input/${id}.${parsed.mime.split('/')[1]}`, referrer_host: referrerHost, analytics: { referrer_host: referrerHost } };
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
          if (typeof store.reserveGeneration !== 'function' || !await store.reserveGeneration(id)) {
            await store.updateJob(id, {state:'failed',error_code:'ENTITLEMENT_UNAVAILABLE'});
            await assets.deleteObject?.(j.input_object_key);
            await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads');
            return error('DURABLE_ROUTE_UNAVAILABLE', rid, {reason:'entitlement_unavailable_or_reconciliation_required'});
          }
        } catch {
          await store.releaseGeneration?.(id);
          try { await assets.deleteObject?.(j.input_object_key); } catch {}
          await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads');
          return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'job_persistence_failed' });
        }
        if (providerEnabled) {
          try { await enqueueJob({ queue, job: j }); }
          catch {
            j.state = 'failed'; j.error_code = 'QUEUE_UNAVAILABLE'; j.debit_outcome = 'zero';
            await store.releaseGeneration?.(id);
            try { await store.updateJob(id, { state: j.state, error_code: j.error_code, debit_outcome: 'zero' }); }
            catch { await store.releaseIdempotency?.(`${owner}:upload:${key}`, 'POST', '/uploads'); return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'failed_state_persistence_failed' }); }
          }
        } else { j.state = 'blocked_at_output'; j.error_code = 'PROVIDER_DISABLED_LICENSE_GATE'; await store.releaseGeneration?.(id); await store.updateJob(id, { state: j.state, error_code: j.error_code }); }
        if (key && typeof store.setIdempotency === 'function') await store.setIdempotency(`${owner}:upload:${key}`, 'POST', '/uploads', { job_id: id, state: j.state, poll_after_ms: 1000 }, 202);
        return json({ job_id: id, state: j.state, poll_after_ms: 1000 }, 202);
      }
      store.jobs.set(id, j); store.objects.set(`input_${id}`, { owner, kind: 'input' });
      if (!providerEnabled) { j.state = 'blocked_at_output'; j.error_code = 'PROVIDER_DISABLED_LICENSE_GATE'; }
      if (providerEnabled && queue) { try { await enqueueJob({ queue, job: j }); } catch { j.state = 'failed'; j.error_code = 'GENERATION_FAILED'; } }
      const accepted = { job_id: id, state: 'queued', poll_after_ms: 1000 }; if (key) store.idempotency.set(`${owner}:${key}`, accepted); return json(accepted, 202);
    }
    const jm = path.match(/^\/jobs\/([^/]+)(?:\/(cancel|retry|download))?$/);
    if (jm) {
      const [, id, action] = jm; const j = durable ? await store.getJob(id, owner) : store.jobs.get(id); if (!j || (j.owner && j.owner !== owner) || (j.visitor_id && j.visitor_id !== owner)) return error('JOB_NOT_FOUND', rid);
      if (j.catalog_version === 'r12_20260911' && j.spec_version === 'r12_pixels_v1' && url.search) return error('INVALID_REQUEST', rid);
      if (!action && request.method === 'GET') {
        if (j.catalog_version === 'r12_20260911' && j.spec_version === 'r12_pixels_v1') {
          const envelope = r12JobResponse(j);
          return envelope ? json(envelope) : error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'invalid_r12_job_envelope' });
        }
        const code = publicJobError(j);
        const spec = code === 'GENERATION_OUTCOME_UNKNOWN'
          ? { http: 503, retryable: false, message_key: 'error.generation_outcome_unknown', debit: 'not_applicable' }
          : ERROR_CODES[code] || ERROR_CODES.DURABLE_ROUTE_UNAVAILABLE;
        const retryable = ['failed','timed_out'].includes(j.state) && Number(j.retry_count ?? 0) < 1 && spec.retryable && j.reservation_state !== 'unknown';
        const e = code ? { error_code: code, http_status: spec.http, retryable, user_message_key: spec.message_key, debit_outcome: spec.debit, request_id: rid, details: {} } : undefined;
        return json({ job_id: id, state: j.state, debit_outcome: j.debit_outcome || store.settlements?.get(id)?.debit_outcome || 'zero', retryable, ...(e ? { error: e } : {}) });
      }
      if (!action && request.method === 'DELETE') {
        if (durable) {
          // Commit the tombstone before deleting objects. A storage failure must
          // never leave a still-runnable job whose private input was removed,
          // and a submitted request keeps its financial/provider evidence.
          // For an unsubmitted R12 wait, first use the same D1 CAS as cancel to
          // release its queue/entitlement reservation. If dispatch wins, it
          // returns null and the terminal tombstone below preserves the hold.
          if (j.catalog_version === 'r12_20260911' && j.spec_version === 'r12_pixels_v1' && j.state === 'queued' && j.phase === 'waiting') {
            await store.cancelR12WaitingJob?.(id, owner);
          }
          const tombstone = typeof store.tombstoneR12Job === 'function'
            ? await store.tombstoneR12Job(id, owner)
            : (await store.deleteJobCascade?.(id, owner), await store.getJob(id, owner));
          if (!tombstone) return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'delete_tombstone_failed' });
          try { await assets?.deleteJob?.(tombstone); } catch { /* Retention cleanup retries from the terminal tombstone. */ }
        } else { for (const k of [...store.objects.keys()]) if (k.endsWith(id.slice(4)) || k === `input_${id}`) store.objects.delete(k); j.state = 'deleted'; store.jobs.delete(id); store.audit.push({ reason: 'deletion', job_id: id, owner }); }
        return new Response(null, { status: 202 });
      }
      if (action === 'cancel' && request.method === 'POST') {
        const key = request.headers.get('Idempotency-Key');
        const body = await request.json().catch(() => null);
        if (!validR12IdempotencyKey(key) || !body || Object.getPrototypeOf(body) !== Object.prototype || Object.keys(body).length) return error('INVALID_REQUEST', rid);
        if (!durable || typeof store.cancelR12WaitingJobIdempotently !== 'function') return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'r12_cancel_unavailable' });
        // The receipt is committed in the same D1 batch as terminal cancellation.
        // A response lost after that commit replays the original terminal state,
        // rather than attempting a second release or reporting a false conflict.
        const canceled = await store.cancelR12WaitingJobIdempotently(id, owner, `${owner}:cancel:${key}`);
        if (canceled?.conflict) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'idempotency_binding_conflict' });
        if (!canceled?.job) return error('JOB_NOT_CANCELABLE', rid);
        // The durable CAS wins the dispatch race before private objects are
        // removed. A failed R2 deletion remains a retention-cleanup concern;
        // it must never undo a terminal cancellation or release a new claim.
        if (!canceled.replay) await assets?.deleteJob?.(canceled.job).catch(() => {});
        const envelope = r12JobResponse(canceled.job);
        return envelope ? json(envelope) : error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'invalid_r12_job_envelope' });
      }
      if (action === 'retry' && request.method === 'POST') {
        if (j.catalog_version === 'r12_20260911' && j.spec_version === 'r12_pixels_v1') {
          const key = request.headers.get('Idempotency-Key');
          const body = await request.json().catch(() => null);
          if (!validR12IdempotencyKey(key) || !body || Object.getPrototypeOf(body) !== Object.prototype || Object.keys(body).length) return error('INVALID_REQUEST', rid);
          if (!durable || typeof store.retryR12FailedJob !== 'function') return error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'r12_retry_unavailable' });
          const retried = await store.retryR12FailedJob(id, owner, `${owner}:retry:${key}`);
          if (retried?.conflict) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'idempotency_binding_conflict' });
          if (!retried?.job) return error('IDEMPOTENCY_CONFLICT', rid, { reason: 'retry_not_admitted' });
          // Durable outbox is the source of truth. Queue send failure leaves the
          // pending row for bounded scheduler recovery instead of undoing retry.
          if (!retried.replay && queue) { try { await enqueueJob({ queue, job: retried.job }); } catch {} }
          const envelope = r12JobResponse(retried.job);
          return envelope ? json(envelope, 202) : error('DURABLE_ROUTE_UNAVAILABLE', rid, { reason: 'invalid_r12_job_envelope' });
        }
        if (!['failed','timed_out'].includes(j.state) || j.retry_count >= 1) return error('IDEMPOTENCY_CONFLICT', rid);
        const target = providerEnabled ? 'queued' : 'blocked_at_output';
        if (durable) {
          const claimed = await store.claimRetry?.(id,j.state,target);
          if (!claimed) return error('IDEMPOTENCY_CONFLICT',rid,{reason:'retry_not_admitted'});
          if(target==='queued') {
            if(typeof store.reserveGeneration!=='function' || !await store.reserveGeneration(id)) {
              await store.updateJob(id,{state:'failed',error_code:'ENTITLEMENT_UNAVAILABLE'});
              return error('DURABLE_ROUTE_UNAVAILABLE',rid,{reason:'retry_entitlement_unavailable'});
            }
            try { await enqueueJob({queue,job:j}); }
            catch { await store.releaseGeneration?.(id); await store.updateJob(id,{state:'failed',error_code:'QUEUE_UNAVAILABLE'}); return error('DURABLE_ROUTE_UNAVAILABLE',rid,{reason:'queue_unavailable'}); }
          }
        }
        j.retry_count+=1; j.state=target;
        return json({job_id:id,state:target,poll_after_ms:1000},202);
      }
      if (action === 'download' && request.method === 'POST') {
        if (j.catalog_version === 'r12_20260911' && j.spec_version === 'r12_pixels_v1') {
          const body = request.headers.get('content-type')?.includes('application/json') ? await request.json().catch(() => null) : null;
          if (!body || Object.getPrototypeOf(body) !== Object.prototype || Object.keys(body).length) return error('INVALID_REQUEST', rid);
        }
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
  const store = repository || (env?.fpr_db ? new D1Repository(env.fpr_db, { oauthTransactionSecret: env.GOOGLE_OAUTH_TRANSACTION_SECRET || '' }) : new OfflineStore({ oauthTransactionSecret: env.GOOGLE_OAUTH_TRANSACTION_SECRET || '' }));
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
      origin, portalConfigurationId: env?.STRIPE_PORTAL_CONFIGURATION_ID || '', priceIds: {
   ...Object.fromEntries(Object.values(ALL_CREDIT_PLAN_CATALOG).map(item => [item.priceEnv, env?.[item.priceEnv]])),
   pack_small: env?.STRIPE_PRICE_PACK_SMALL, pack_family: env?.STRIPE_PRICE_PACK_FAMILY,
   sub_starter_monthly: env?.STRIPE_PRICE_SUB_STARTER_MONTHLY, sub_standard_monthly: env?.STRIPE_PRICE_SUB_STANDARD_MONTHLY,
   STRIPE_PRICE_R12_PACK_SMALL: env?.STRIPE_PRICE_R12_PACK_SMALL, STRIPE_PRICE_R12_PACK_FAMILY: env?.STRIPE_PRICE_R12_PACK_FAMILY,
   STRIPE_PRICE_R12_SUB_STARTER_MONTHLY: env?.STRIPE_PRICE_R12_SUB_STARTER_MONTHLY, STRIPE_PRICE_R12_SUB_STANDARD_MONTHLY: env?.STRIPE_PRICE_R12_SUB_STANDARD_MONTHLY,
 }, registryLookup: (plan) => store.getR12PriceRegistry?.(plan) || null, transport: fetchImpl,
    });
  } catch { stripe = undefined; }
  return { store, grants, moderation, provider, outputFetcher, inputSigner, assets, stripe };
}

function r12FreeBudget(env) {
  const positive = (name) => /^(?:[1-9][0-9]*)$/.test(String(env?.[name] ?? '')) ? Number(env[name]) : null;
  const values = {
    policyVersion: typeof env?.RESTORE_BUDGET_POLICY_VERSION === 'string' ? env.RESTORE_BUDGET_POLICY_VERSION : '',
    freeReserveUsdMicros: positive('RESTORE_RESERVE_USD_MICROS_FREE'),
    faceReserveUsdMicrosPerOutputMiPixel:positive('RESTORE_RESERVE_USD_MICROS_1024'),
    oldPhotoReserveUsdMicros:positive('RESTORE_RESERVE_USD_MICROS_2048'),
    maxFreeAttemptsPerUtcDay: positive('FREE_MAX_ATTEMPTS_PER_UTC_DAY'),
    maxFreeAttemptsPerPrincipalWindow: positive('FREE_MAX_ATTEMPTS_PER_PRINCIPAL_WINDOW'),
    principalWindowSeconds: positive('GENERATION_WINDOW_SECONDS'),
    maxReservedUsdMicrosTotal: positive('RESTORE_MAX_RESERVED_USD_MICROS_TOTAL'),
    maxReservedUsdMicrosPerUtcDay: positive('RESTORE_MAX_RESERVED_USD_MICROS_PER_UTC_DAY'),
  };
  return Object.values(values).every((value) => (typeof value === 'string' ? value.trim() : Number.isSafeInteger(value) && value > 0)) ? {...values,budgetLimitsEnabled:env?.RESTORE_BUDGET_LIMITS_ENABLED !== 'false'} : null;
}
function r12NormalizationBudget(env) {
  const positive = (name) => /^(?:[1-9][0-9]*)$/.test(String(env?.[name] ?? '')) ? Number(env[name]) : null;
  const values = {
    policyVersion: typeof env?.RESTORE_BUDGET_POLICY_VERSION === 'string' ? env.RESTORE_BUDGET_POLICY_VERSION : '',
    maxAttemptsGlobal: positive('NORMALIZATION_MAX_ATTEMPTS_GLOBAL'),
    maxAttemptsPerPrincipalWindow: positive('NORMALIZATION_MAX_ATTEMPTS_PER_PRINCIPAL_WINDOW'),
    windowSeconds: positive('GENERATION_WINDOW_SECONDS'),
    reserveUsdMicros: positive('NORMALIZATION_RESERVE_USD_MICROS'),
    maxReservedUsdMicrosPerUtcDay: positive('RESTORE_MAX_RESERVED_USD_MICROS_PER_UTC_DAY'),
    maxReservedUsdMicrosTotal: positive('RESTORE_MAX_RESERVED_USD_MICROS_TOTAL'),
  };
  return values.policyVersion.trim() && Object.values(values).slice(1).every((value) => Number.isSafeInteger(value) && value > 0) ? {...values,budgetLimitsEnabled:env?.RESTORE_BUDGET_LIMITS_ENABLED !== 'false'} : null;
}
function operatingFundingPolicy(env) {
  const paid=r12PaidBudget(env),normalization=r12NormalizationBudget(env);
  if (!paid || !normalization) return null;
  const perCredit=Math.max(Math.ceil(MAX_PROCESSING_LONG_SIDE**2/1048576)*paid.faceReserveUsdMicrosPerOutputMiPixel,...Object.entries(paid.reserveUsdMicrosByCost).map(([cost,reserve])=>Math.ceil(reserve/Number(cost))));
  return {...paid,reservePerCredit:perCredit+normalization.reserveUsdMicros,minimumDispatchReserve:Math.min(...Object.values(paid.reserveUsdMicrosByCost))+normalization.reserveUsdMicros};
}
function r12PaidBudget(env) {
  const positive = (name) => /^(?:[1-9][0-9]*)$/.test(String(env?.[name] ?? '')) ? Number(env[name]) : null;
  const values = {
    policyVersion: typeof env?.RESTORE_BUDGET_POLICY_VERSION === 'string' ? env.RESTORE_BUDGET_POLICY_VERSION : '',
    reserveUsdMicrosByCost: { 1: positive('RESTORE_RESERVE_USD_MICROS_1024'), 4: positive('RESTORE_RESERVE_USD_MICROS_2048'), 5: positive('RESTORE_RESERVE_USD_MICROS_1024'), 10: positive('RESTORE_RESERVE_USD_MICROS_1536'), 20: positive('RESTORE_RESERVE_USD_MICROS_2048') },
    maxReservedUsdMicrosTotal: positive('RESTORE_MAX_RESERVED_USD_MICROS_TOTAL'),
    maxAttempts: positive('GENERATION_MAX_GLOBAL_SUBMITS'),
    faceReserveUsdMicrosPerOutputMiPixel:positive('RESTORE_RESERVE_USD_MICROS_1024'),
    oldPhotoReserveUsdMicros:positive('RESTORE_RESERVE_USD_MICROS_2048'),
    maxReservedUsdMicrosPerUtcDay: positive('RESTORE_MAX_RESERVED_USD_MICROS_PER_UTC_DAY'),
  };
  return values.policyVersion.trim() && Object.values(values.reserveUsdMicrosByCost).every((v) => Number.isSafeInteger(v) && v > 0) && Number.isSafeInteger(values.maxReservedUsdMicrosTotal) && values.maxReservedUsdMicrosTotal > 0 && Number.isSafeInteger(values.maxAttempts) && values.maxAttempts > 0 && Number.isSafeInteger(values.maxReservedUsdMicrosPerUtcDay) && values.maxReservedUsdMicrosPerUtcDay > 0 ? {...values,budgetLimitsEnabled:env?.RESTORE_BUDGET_LIMITS_ENABLED !== 'false'} : null;
}

export function createCloudflareRuntime(env = {}, dependencies = {}) {
  const initial = runtimeComponents(env, dependencies);
  return {
    providerEnabled: Boolean(initial.provider),
    async fetch(request, _env = env, ctx) {
      if (new URL(request.url).pathname === '/api/_site/events') {
        // PUBLIC_ORIGIN is supplied by the deployment, never by request headers.
        // Missing or cross-environment configuration must not select a store.
        const db = env.PUBLIC_ORIGIN && env.DB !== env.BILLING_DB && env.DB !== env.PREVIEW_DB
          ? env.DB : null;
        return createApp({
          bindings: { DB: db }, googleEnv: { PUBLIC_ORIGIN: env.PUBLIC_ORIGIN },
          ipHashSecret: env.IP_HASH_HMAC_SECRET || '', now: dependencies.now ?? Date.now
        }).fetch(request);
      }
      const guard = runtimeProtectiveGuard(env);
      if (request.method === 'GET' && new URL(request.url).pathname === '/api/safety-status') return json(guard);
      const components = env.PUBLIC_ORIGIN ? initial : runtimeComponents(env, dependencies, new URL(request.url).origin);
      if (new URL(request.url).pathname.startsWith('/api/private-grants/')) return components.grants ? components.grants.fetch(request) : new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
      // A configured non-live moderation/provider hold is operationally ready:
      // durable bindings are present, while processing remains fail-closed and
      // cannot call external moderation or generation services.
      const moderationReadyOrExplicitlyHeld = moderationReady(components.moderation) || env.moderation_live === 'false';
      // New sales require service readiness AND explicit opt-in in both Stripe modes.
      // Do not couple webhook/portal/refund processing to the provider hold.
      const checkoutEnabled = env.payment_enabled === 'true' && Boolean(components.provider);
      const app = createApp({ protectiveGuard: guard, store: components.store, assets: components.assets, images: env.IMAGES, moderation: components.moderation, normalizationBudget: r12NormalizationBudget(env), operatingPolicy: operatingFundingPolicy(env), requiredProcessingPolicy: ORIGINAL_4096_POLICY, queue: env.fpr_jobs, providerEnabled: Boolean(components.provider), paymentEnabled: Boolean(components.stripe?.paymentEnabled), checkoutEnabled, stripeClient: components.stripe, sessionSecret: env.SESSION_SECRET || '', ipHashSecret: env.IP_HASH_HMAC_SECRET || '', turnstileSecret: env.TURNSTILE_SECRET_KEY || '', bindings: { d1: Boolean(env.fpr_db || dependencies.repository), r2_input: Boolean(env.fpr_input), r2_output: Boolean(env.fpr_output), queue: Boolean(env.fpr_jobs), images: Boolean(env.IMAGES), moderation: moderationReadyOrExplicitlyHeld }, allowAnonymousNoTurnstile: env.accounts_allow_anonymous_no_turnstile === true || env.accounts_allow_anonymous_no_turnstile === 'true', googleEnv: env, googleTokenTransport: dependencies.googleTokenTransport, googleIdTokenVerifier: dependencies.googleIdTokenVerifier });
      // Guard writes before routing; existing customer operations remain untouched.
      const path = new URL(request.url).pathname.replace(/^\/api/, '');
      if (request.method === 'POST' && path === '/billing/checkout' && guard.checkout_paused) return error('NEW_CHECKOUT_PAUSED');
      if (request.method === 'POST' && guard.provider_submit_paused && (path === '/uploads' || /^\/jobs\/[^/]+\/retry$/.test(path))) return error('NEW_PROVIDER_SUBMIT_PAUSED');
      return app.fetch(request, env, ctx);
    },
    async queue(batch, _env = env, ctx) {
      const components = initial;
      const policy={budgetLimitsEnabled:env.RESTORE_BUDGET_LIMITS_ENABLED !== 'false',maxGlobalSubmits:Number(env.GENERATION_MAX_GLOBAL_SUBMITS),maxVisitorSubmits:Number(env.GENERATION_MAX_VISITOR_SUBMITS),windowSeconds:Number(env.GENERATION_WINDOW_SECONDS),maxInputPixels:Number(env.GENERATION_MAX_INPUT_PIXELS),operatingBudget:r12PaidBudget(env) ? {...r12PaidBudget(env),freeReserveUsdMicros:Number(env.RESTORE_RESERVE_USD_MICROS_FREE)} : null};
      const r12Budget = r12FreeBudget(env);
      const r12Now = () => Math.floor((dependencies.now?.() ?? Date.now()) / 1000);
      const paidBudget = r12PaidBudget(env);
      // Keep the durable scheduler available even when a budget is currently
      // invalid. Existing R12 claims still need restart/reconciliation
      // protection; invalid budget configuration must disable new admissions,
      // not downgrade a claimed job into the legacy submit path.
      const scheduler = new R12Scheduler(components.store, { now: r12Now, budget: r12Budget, paidBudget });
      return queueHandler(batch, { PROTECTIVE_GUARD: runtimeProtectiveGuard(env), GENERATION_POLICY:policy, R12_SCHEDULER:scheduler, REPOSITORY: components.store, INPUT_BUCKET: env.fpr_input, OUTPUT_BUCKET: env.fpr_output, OUTPUT_IMAGES: env.IMAGES, INPUT_SIGNER: components.inputSigner, OUTPUT_FETCHER: components.outputFetcher, MODERATION: components.moderation, PROVIDER: components.provider, PROVIDER_POLL_INTERVAL_MS: env.PROVIDER_POLL_INTERVAL_MS, PROVIDER_POLL_DEADLINE_MS: env.PROVIDER_POLL_DEADLINE_MS, NOW: dependencies.now, SLEEP: dependencies.sleep }, ctx);
    },
    async scheduled(controller, _env = env, ctx) {
      const components = initial;
      const current = Math.floor((dependencies.now?.() ?? Date.now()) / 1000);
      const work = processRetentionSweep({ repository: components.store, assets: components.assets, now: current });
      const packExpiry = components.store.expirePackLots?.(current);
      const checkoutFundingRecovery=components.store.reconcileOperatingCheckouts?.(components.stripe);
      const oauthCleanup = processOAuthTransactionCleanup({ repository: components.store, now: current, limit: 100 });
      // Queue delivery is only a wake-up: a committed D1 outbox row is scanned
      // after restart. Missing/invalid budget configuration remains fail-closed.
      const budget = r12FreeBudget(env);
      const paidBudget = r12PaidBudget(env);
      const outboxRecovery = (budget || paidBudget) && env.fpr_jobs
        ? new R12Scheduler(components.store, { now: () => current, budget, paidBudget }).recoverOutbox({ enqueue: (message) => env.fpr_jobs.send(message), limit: 100 })
        : Promise.resolve({ scanned: 0, enqueued: 0, unavailable: true });
      const providerReconciliation = env.fpr_jobs && typeof components.store.rows === 'function'
        ? new R12Scheduler(components.store, { now: () => current, budget, paidBudget }).recoverReconciliation({ enqueue: (message) => env.fpr_jobs.send(message), limit: 100 })
        : Promise.resolve({ scanned: 0, enqueued: 0 });
      // Claim expiry is local durable recovery, not a new provider admission;
      // it must run even while budget configuration is unavailable.
      const claimRecovery = typeof components.store.rows === 'function'
        ? new R12Scheduler(components.store, { now: () => current, budget, paidBudget }).recoverExpiredClaims({ limit: 100 })
        : Promise.resolve({ scanned: 0, recovered: 0 });
      // Budget configuration gates new dispatches only. Expiring an already
      // durable waiting job performs no external work and must keep running so
      // missing/invalid budget configuration cannot strand a free hold or paid
      // credit reservation past its photo deadline.
      const outboxExpiry = typeof components.store.rows === 'function'
        ? new R12Scheduler(components.store, { now: () => current, budget, paidBudget }).expirePendingOutbox({ limit: 100 })
        : Promise.resolve({ scanned: 0, expired: 0 });
      if (ctx?.waitUntil) { ctx.waitUntil(oauthCleanup); if(checkoutFundingRecovery)ctx.waitUntil(checkoutFundingRecovery); ctx.waitUntil(outboxRecovery); ctx.waitUntil(providerReconciliation); ctx.waitUntil(claimRecovery); ctx.waitUntil(outboxExpiry); if (packExpiry) ctx.waitUntil(packExpiry); }
      if(!ctx?.waitUntil && checkoutFundingRecovery)await checkoutFundingRecovery;
      return ctx?.waitUntil ? ctx.waitUntil(work) : work;
    },
  };
}

export default {
  fetch: (request, env, ctx) => createCloudflareRuntime(env).fetch(request, env, ctx),
  queue: (batch, env, ctx) => createCloudflareRuntime(env).queue(batch, env, ctx),
  scheduled: (controller, env, ctx) => createCloudflareRuntime(env).scheduled(controller, env, ctx),
};
