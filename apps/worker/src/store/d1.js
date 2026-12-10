const nowSeconds = () => Math.floor(Date.now() / 1000);
import { decryptOAuthVerifier, encryptOAuthVerifier } from '../google-oauth.js';
// Server-owned: longer than the synchronous D1 mutation path, but short enough
// for a Stripe retry to recover an abandoned processing attempt promptly.
export const STRIPE_PROCESSING_LEASE_SECONDS = 300;

export class D1Repository {
  constructor(db, { now = nowSeconds, randomUUID = () => crypto.randomUUID(), oauthTransactionSecret = '' } = {}) {
    if (!db || typeof db.prepare !== 'function') throw new TypeError('D1 binding is required');
    this.db = db;
    this.now = now;
    this.randomUUID = randomUUID;
    this.oauthTransactionSecret = oauthTransactionSecret;
  }
  statement(sql, ...bindings) { return this.db.prepare(sql).bind(...bindings.map((value) => value === undefined ? null : value)); }
  async first(sql, ...bindings) { return this.statement(sql, ...bindings).first(); }
  async run(sql, ...bindings) { return this.statement(sql, ...bindings).run(); }
  async checkSiteEventRate(visitorKey, windowStart) {
    const result = await this.run(`INSERT INTO shipsite_event_rate_windows(window_start,visitor_key,count) VALUES(?,?,1)
      ON CONFLICT(window_start,visitor_key) DO UPDATE SET count=count+1 WHERE count<60`, windowStart, visitorKey);
    return result?.meta?.changes === 1;
  }
  async insertSiteEvent({ id, name, path, props, occurredAt, sid }) {
    const result = await this.run('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)', id, name, path, JSON.stringify(props), occurredAt, sid);
    if (result?.meta?.changes !== 1) throw new Error('site_event_not_inserted');
  }
  async cleanupSiteEvents(cutoff, minWindow) {
    await this.run('DELETE FROM shipsite_event_rate_windows WHERE window_start < ?', minWindow);
    await this.run('DELETE FROM shipsite_events WHERE occurred_at < ?', cutoff);
  }
  async getJob(jobId, visitorId) { return this.first('SELECT * FROM jobs WHERE job_id = ? AND visitor_id = ?', jobId, visitorId); }
  async saveOAuthTransaction(t, secret = this.oauthTransactionSecret) { const ciphertext = await encryptOAuthVerifier(t, secret); const result = await this.run('INSERT OR IGNORE INTO oauth_transactions(transaction_id,provider,state_digest,code_verifier_ciphertext,visitor_id,session_binding,redirect_uri,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?)', t.transactionId, 'google', t.stateDigest, ciphertext, t.visitorId, t.sessionBinding, t.redirectUri, t.expiresAt, t.createdAt); return result?.meta?.changes === 1; }
  async consumeOAuthTransaction(stateDigest, now = this.now(), secret = this.oauthTransactionSecret) { const row = await this.first('SELECT * FROM oauth_transactions WHERE state_digest=? AND consumed_at IS NULL AND expires_at>?', stateDigest, now); if (!row) return null; const result = await this.run('UPDATE oauth_transactions SET consumed_at=? WHERE transaction_id=? AND consumed_at IS NULL AND expires_at>?', now, row.transaction_id, now); if (result?.meta?.changes !== 1) return null; const codeVerifier = await decryptOAuthVerifier({ transactionId: row.transaction_id, provider: row.provider, codeVerifierCiphertext: row.code_verifier_ciphertext, visitorId: row.visitor_id, sessionBinding: row.session_binding, expiresAt: row.expires_at }, secret); return codeVerifier ? { transactionId: row.transaction_id, stateDigest: row.state_digest, codeVerifier, visitorId: row.visitor_id, sessionBinding: row.session_binding, redirectUri: row.redirect_uri, expiresAt: row.expires_at, createdAt: row.created_at } : null; }
  async cleanupOAuthTransactions(now = this.now(), limit = 100) { const result = await this.run('DELETE FROM oauth_transactions WHERE transaction_id IN (SELECT transaction_id FROM oauth_transactions WHERE expires_at <= ? OR consumed_at IS NOT NULL ORDER BY expires_at ASC LIMIT ?)', now, Math.max(1, Math.min(100, limit))); return result?.meta?.changes || 0; }
  async linkGoogleIdentity(identity, visitorId, now = this.now()) { const existing = await this.first('SELECT * FROM account_identities WHERE provider=? AND subject=?', 'google', identity.subject); const identityId = this.randomUUID(); if (!existing) await this.run('INSERT OR IGNORE INTO account_identities(identity_id,visitor_id,provider,subject,email,email_verified,profile_name,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)', identityId, visitorId, 'google', identity.subject, identity.email, 1, identity.profileName, now, now); const linked = await this.first('SELECT identity_id AS identityId,visitor_id AS visitorId,provider,subject,email,email_verified AS emailVerified,profile_name AS profileName,created_at AS createdAt FROM account_identities WHERE provider=? AND subject=?', 'google', identity.subject); if (!existing) await this.recordAudit('google_identity_linked', { visitorId, details: { identityId: linked?.identityId || identityId, provider: 'google' } }); return linked; }
  async getGoogleIdentityForVisitor(visitorId) { return this.first('SELECT identity_id AS identityId,visitor_id AS visitorId,provider,subject,email,email_verified AS emailVerified,profile_name AS profileName,created_at AS createdAt FROM account_identities WHERE provider=? AND visitor_id=? LIMIT 1', 'google', visitorId); }
  async ensureVisitor(visitorId, keyVersion = 'v1') {
    const ts = this.now();
    await this.run(`INSERT INTO visitors(visitor_id,ip_hash_key_version,first_seen_at,last_seen_at,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(visitor_id) DO UPDATE SET last_seen_at=excluded.last_seen_at,updated_at=excluded.updated_at`, visitorId, keyVersion, ts, ts, ts, ts);
    return this.first('SELECT * FROM visitors WHERE visitor_id = ?', visitorId);
  }
  async saveJob(job) {
    const ts = this.now();
    await this.run(`INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,provider_request_id,provider_status_raw,error_code,debit_outcome,retry_count,retention_deadline_at,retention_deleted_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, job.job_id, job.visitor_id, job.state, job.input_object_key, job.output_object_key ?? null, job.output_tier ?? 'sd', job.fidelity ?? 0.5, 2, job.face_upscale ? 1 : 0, job.seed ?? 0, job.input_mime, job.input_width, job.input_height, job.input_moderation_passed_at ?? 0, job.provider_request_id ?? null, job.provider_status_raw ?? null, job.error_code ?? null, job.debit_outcome ?? 'zero', job.retry_count ?? 0, job.retention_deadline_at ?? ts + 86400, null, ts, ts);
    return this.getJob(job.job_id, job.visitor_id);
  }
  async listDueRetentionJobs(now = this.now(), limit = 100) { return (await this.db.prepare("SELECT * FROM jobs WHERE retention_deadline_at IS NOT NULL AND retention_deadline_at <= ? AND state NOT IN ('deleted','expired') ORDER BY retention_deadline_at ASC LIMIT ?").bind(now, limit).all()).results || []; }
  async markRetentionExpired(jobId, now = this.now()) {
    const result = await this.run("UPDATE jobs SET state='expired',input_object_key=?,output_object_key=NULL,provider_request_id=NULL,provider_status_raw=NULL,error_code='ASSET_EXPIRED',debit_outcome='zero',retention_deleted_at=?,updated_at=? WHERE job_id=? AND state NOT IN ('deleted','expired') AND retention_deadline_at IS NOT NULL AND retention_deadline_at <= ?", `deleted/${jobId}`, now, now, jobId, now);
    return result?.meta?.changes === 1;
  }
  async updateJob(jobId, patch) {
    const keys = Object.keys(patch).filter((key) => ['state','output_object_key','error_code','debit_outcome','retry_count','provider_request_id','provider_status_raw'].includes(key));
    if (!keys.length) return;
    await this.run(`UPDATE jobs SET ${keys.map((key) => `${key} = ?`).join(', ')}, updated_at = ? WHERE job_id = ?`, ...keys.map((key) => patch[key]), this.now(), jobId);
  }
  async transitionJob(jobId, from, to) {
    const result = await this.run('UPDATE jobs SET state=?,updated_at=? WHERE job_id=? AND state=?', to, this.now(), jobId, from);
    return result?.meta?.changes === 1;
  }
  async persistProviderRequest(jobId, requestId, rawStatus) {
    const result = await this.run("UPDATE jobs SET provider_request_id=?,provider_status_raw=?,updated_at=? WHERE job_id=? AND state='processing' AND (provider_request_id IS NULL OR provider_request_id=?)", requestId, rawStatus, this.now(), jobId, requestId);
    return result?.meta?.changes === 1;
  }
  async updateProviderStatus(jobId, requestId, rawStatus) {
    const result = await this.run("UPDATE jobs SET provider_status_raw=?,updated_at=? WHERE job_id=? AND provider_request_id=? AND state='processing'", rawStatus, this.now(), jobId, requestId);
    return result?.meta?.changes === 1;
  }
  async claimRetry(jobId, from, to) {
    const result = await this.run('UPDATE jobs SET state=?,retry_count=retry_count+1,updated_at=? WHERE job_id=? AND state=? AND retry_count<1', to, this.now(), jobId, from);
    return result?.meta?.changes === 1;
  }
  async getQuota(visitorId) { return this.first('SELECT free_trial_succeeded_total,credits_balance FROM visitors WHERE visitor_id=?', visitorId); }
  async getBillingCustomer(visitorId) { return this.first('SELECT customer_id FROM subscriptions WHERE visitor_id=? AND customer_id IS NOT NULL', visitorId); }
  async recordStripeCheckoutSession(session, identity) {
    if (!session?.session_id || !identity?.visitorId || !identity?.plan || !identity?.priceId || identity.mode !== 'payment') return false;
    const result = await this.run("INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(session_id) DO NOTHING", session.session_id, identity.visitorId, identity.plan, identity.priceId, identity.mode, this.now());
    if (result?.meta?.changes === 1) return true;
    const existing = await this.first('SELECT session_id,visitor_id,plan_key,price_id,mode FROM stripe_checkout_sessions WHERE session_id=?', session.session_id);
    return Boolean(existing && existing.visitor_id === identity.visitorId && existing.plan_key === identity.plan && existing.price_id === identity.priceId && existing.mode === identity.mode);
  }
  async getStripeCheckoutSession(sessionId) {
    if (typeof sessionId !== 'string') return null;
    const row = await this.first('SELECT session_id,visitor_id,plan_key,price_id,mode FROM stripe_checkout_sessions WHERE session_id=?', sessionId);
    return row ? { sessionId: row.session_id, visitorId: row.visitor_id, plan: row.plan_key, priceId: row.price_id, mode: row.mode } : null;
  }
  async claimStripeEvent(event) {
    const now = this.now();
    const claimToken = this.randomUUID();
    const inserted = await this.run("INSERT OR IGNORE INTO stripe_events(event_id,type,received_at,state,attempt_count,claim_token,claimed_at,lease_expires_at) VALUES(?,?,?,'processing',1,?,?,?)", event.id, event.type, now, claimToken, now, now + STRIPE_PROCESSING_LEASE_SECONDS);
    if (inserted?.meta?.changes === 1) return { state: 'claimed', claimToken };
    const reclaimed = await this.run("UPDATE stripe_events SET type=?,received_at=?,processed_at=NULL,result=NULL,state='processing',attempt_count=attempt_count+1,last_error_at=NULL,claim_token=?,claimed_at=?,lease_expires_at=? WHERE event_id=? AND (state='failed' OR (state='processing' AND (lease_expires_at IS NULL OR lease_expires_at<=?)))", event.type, now, claimToken, now, now + STRIPE_PROCESSING_LEASE_SECONDS, event.id, now);
    if (reclaimed?.meta?.changes === 1) return { state: 'claimed', claimToken };
    return { state: (await this.first('SELECT state FROM stripe_events WHERE event_id=?', event.id))?.state || 'processing' };
  }
  async finalizeStripeEvent(eventId, result, claimToken) {
    if (!claimToken) return false;
    const now = this.now();
    const finalized = await this.run("UPDATE stripe_events SET processed_at=?,result=?,state=?,last_error_at=?,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?", now, result, result, result === 'failed' ? now : null, eventId, claimToken);
    return finalized?.meta?.changes === 1;
  }
  async freezeVisitor(visitorId, until) { if (!visitorId) return false; await this.run('UPDATE visitors SET cooldown_until=?,updated_at=? WHERE visitor_id=?', until, this.now(), visitorId); return true; }

  async applyStripeInvoice(event, identity, credits, claimToken) {
    if (!claimToken) return false;
    if (typeof this.db.batch !== 'function') throw new Error('D1 batch is required');
    const visitor = await this.first('SELECT visitor_id,subscription_id FROM visitors WHERE visitor_id=?', identity.visitorId);
    if (!visitor || (visitor.subscription_id && visitor.subscription_id !== identity.subscriptionId)) return false;
    const existing = await this.first('SELECT id,visitor_id,customer_id FROM subscriptions WHERE id=? OR visitor_id=? OR customer_id=? LIMIT 1', identity.subscriptionId, identity.visitorId, identity.customerId);
    if (existing && (existing.id !== identity.subscriptionId || existing.visitor_id !== identity.visitorId || (existing.customer_id && existing.customer_id !== identity.customerId))) return false;
    const now = this.now();
    const statements = [
      this.statement("UPDATE visitors SET credits_balance=?,subscription_id=?,updated_at=? WHERE visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", credits, identity.subscriptionId, now, identity.visitorId, event.id, claimToken),
      this.statement(`INSERT INTO subscriptions(id,visitor_id,price_id,status,customer_id,plan_key,credits_refresh,current_period_start,current_period_end,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(id) DO UPDATE SET price_id=excluded.price_id,status=excluded.status,customer_id=excluded.customer_id,plan_key=excluded.plan_key,credits_refresh=excluded.credits_refresh,current_period_start=excluded.current_period_start,current_period_end=excluded.current_period_end,updated_at=excluded.updated_at WHERE subscriptions.visitor_id=excluded.visitor_id AND (subscriptions.customer_id IS NULL OR subscriptions.customer_id=excluded.customer_id) AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)`, identity.subscriptionId, identity.visitorId, identity.priceId, 'active', identity.customerId, identity.plan, credits, identity.periodStart, identity.periodEnd, now, now, event.id, claimToken, event.id, claimToken),
      this.statement(`INSERT INTO stripe_payment_links(invoice_id,visitor_id,customer_id,subscription_id,payment_intent_id,charge_id,created_at,updated_at) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(invoice_id) DO UPDATE SET payment_intent_id=COALESCE(excluded.payment_intent_id,stripe_payment_links.payment_intent_id),charge_id=COALESCE(excluded.charge_id,stripe_payment_links.charge_id),updated_at=excluded.updated_at WHERE stripe_payment_links.visitor_id=excluded.visitor_id AND stripe_payment_links.customer_id=excluded.customer_id AND stripe_payment_links.subscription_id=excluded.subscription_id AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)`, identity.invoiceId, identity.visitorId, identity.customerId, identity.subscriptionId, identity.paymentIntentId, identity.chargeId, now, now, event.id, claimToken, event.id, claimToken),
      this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?", now, event.id, claimToken),
    ];
    const results = await this.db.batch(statements);
    return results.length === statements.length && results.every((result) => result?.meta?.changes === 1);
  }
  async applyStripePack(event, identity, claimToken) {
    if (!claimToken || !identity?.sessionId || typeof this.db.batch !== 'function') return false;
    const checkout = await this.getStripeCheckoutSession(identity.sessionId);
    if (!checkout || checkout.visitorId !== identity.visitorId || checkout.plan !== identity.plan || checkout.priceId !== identity.priceId || checkout.mode !== 'payment') return false;
    const existing = await this.first('SELECT session_id FROM stripe_pack_purchases WHERE session_id=? OR payment_intent_id=? LIMIT 1', identity.sessionId, identity.paymentIntentId);
    if (existing) return false;
    const now = this.now();
    const lotId = `lot_${identity.sessionId}`;
    const statements = [
      this.statement("UPDATE visitors SET credits_balance=credits_balance+?,updated_at=? WHERE visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", identity.credits, now, identity.visitorId, event.id, claimToken),
      this.statement("INSERT INTO stripe_pack_purchases(session_id,visitor_id,plan_key,price_id,credits_granted,customer_id,payment_intent_id,stripe_event_id,created_at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", identity.sessionId, identity.visitorId, identity.plan, identity.priceId, identity.credits, identity.customerId, identity.paymentIntentId, event.id, now, event.id, claimToken),
      this.statement("INSERT INTO pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,refunded_minor,status,notice_candidate_at,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,0,0,'active',?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", lotId, identity.sessionId, identity.visitorId, now, now + 365 * 24 * 60 * 60, identity.paymentIntentId, identity.amountPaidMinor, identity.currency || 'usd', identity.credits, identity.credits, 0, now + 335 * 24 * 60 * 60, now, event.id, claimToken),
      this.statement("UPDATE stripe_checkout_sessions SET fulfilled_at=? WHERE session_id=? AND visitor_id=? AND plan_key=? AND price_id=? AND mode='payment' AND fulfilled_at IS NULL AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", now, identity.sessionId, identity.visitorId, identity.plan, identity.priceId, event.id, claimToken),
      this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?", now, event.id, claimToken),
    ];
    const results = await this.db.batch(statements);
    return results.length === statements.length && results.every((result) => result?.meta?.changes === 1);
  }
  async expirePackLots(now = this.now(), limit = 100) { const result = await this.run("UPDATE pack_credit_lots SET status='expired' WHERE lot_id IN (SELECT lot_id FROM pack_credit_lots WHERE status='active' AND expires_at<=? ORDER BY expires_at LIMIT ?)", now, Math.max(1, Math.min(100, limit))); return result?.meta?.changes || 0; }
  async refundQuote(lotId, visitorId) { const row = await this.first("SELECT lot_id,payment_intent_id,amount_paid_minor,credits_granted,credits_remaining FROM pack_credit_lots WHERE lot_id=? AND visitor_id=? AND status='active' AND credits_reserved=0 AND expires_at>?", lotId, visitorId, this.now()); if (!row || row.credits_remaining <= 0) return null; return { lotId: row.lot_id, paymentIntentId: row.payment_intent_id, refundableCredits: row.credits_remaining, amountMinor: Math.floor(row.amount_paid_minor * row.credits_remaining / row.credits_granted) }; }
  async reserveRefund(lotId, visitorId, refundId, idempotencyKey = refundId) { const quote = await this.refundQuote(lotId, visitorId); if (!quote || quote.amountMinor <= 0) return null; const now = this.now(); const result = await this.run("UPDATE pack_credit_lots SET status='refund_pending',credits_reserved=credits_remaining WHERE lot_id=? AND visitor_id=? AND status='active' AND credits_reserved=0", lotId, visitorId); if (result?.meta?.changes !== 1) return null; const inserted = await this.run("INSERT INTO pack_refund_requests(refund_id,lot_id,visitor_id,refundable_credits,amount_minor,idempotency_key,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)", refundId, lotId, visitorId, quote.refundableCredits, quote.amountMinor, idempotencyKey, 'reserved', now, now); return inserted?.meta?.changes === 1 ? { ...quote, refundId } : null; }
  async finalizeRefund(refundId, stripeRefundId, status = 'succeeded') { const row = await this.first('SELECT * FROM pack_refund_requests WHERE refund_id=?', refundId); if (!row) return false; const now = this.now(); if (status === 'succeeded') { const results = await this.db.batch([this.statement("UPDATE pack_credit_lots SET credits_remaining=credits_remaining-credits_reserved,refunded_minor=refunded_minor+?,credits_reserved=0,status='refunded' WHERE lot_id=? AND status='refund_pending'", row.amount_minor, row.lot_id), this.statement("UPDATE pack_refund_requests SET stripe_refund_id=?,status='succeeded',updated_at=? WHERE refund_id=? AND status='reserved'", stripeRefundId, now, refundId)]); return results.every((r) => r?.meta?.changes === 1); } const results = await this.db.batch([this.statement("UPDATE pack_credit_lots SET credits_reserved=0,status='active' WHERE lot_id=? AND status='refund_pending'", row.lot_id), this.statement("UPDATE pack_refund_requests SET status='failed',failure_code=?,updated_at=? WHERE refund_id=? AND status='reserved'", 'stripe_refund_failed', now, refundId)]); return results.every((r) => r?.meta?.changes === 1); }
  async applyStripeRiskEvent(event, until, claimToken) {
    if (!claimToken || typeof this.db.batch !== 'function') return false;
    const object = event.data?.object || {};
    const charge = object.charge && typeof object.charge === 'object' ? object.charge : object;
    const objectId = (value) => typeof value === 'object' && value ? value.id : value;
    const paymentIntentId = objectId(charge.payment_intent) || objectId(object.payment_intent) || null;
    const chargeId = (typeof object.charge === 'string' ? object.charge : charge.id) || object.id || null;
    const customerId = objectId(charge.customer) || objectId(object.customer) || null;
    if (!paymentIntentId && !chargeId) return false;
    const link = await this.first('SELECT invoice_id,visitor_id,customer_id FROM stripe_payment_links WHERE ((payment_intent_id IS NOT NULL AND payment_intent_id=?) OR (charge_id IS NOT NULL AND charge_id=?)) AND (? IS NULL OR customer_id=?) LIMIT 1', paymentIntentId, chargeId, customerId, customerId);
    if (!link || (customerId && link.customer_id !== customerId)) return false;
    const now = this.now();
    const action = event.type === 'charge.refunded' ? 'refund_freeze' : 'dispute_freeze';
    const statements = [
      this.statement("UPDATE visitors SET cooldown_until=?,updated_at=? WHERE visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", until, now, link.visitor_id, event.id, claimToken),
      this.statement("UPDATE stripe_payment_links SET charge_id=COALESCE(charge_id,?),updated_at=? WHERE invoice_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", chargeId, now, link.invoice_id, event.id, claimToken),
      this.statement("INSERT INTO audit_events(visitor_id,event,details,actor,created_at,stripe_event_id) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", link.visitor_id, 'webhook', JSON.stringify({ type: event.type, event_id: event.id, action }), 'stripe', now, event.id, event.id, claimToken),
      this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?", now, event.id, claimToken),
    ];
    const results = await this.db.batch(statements);
    return results.length === statements.length && results.every((result) => result?.meta?.changes === 1);
  }
  async checkContactRate(visitorId, windowSeconds = 60, limit = 5) {
    const now = this.now();
    const reset = await this.run('INSERT INTO contact_rate_windows(visitor_id,window_started_at,count) VALUES(?,?,1) ON CONFLICT(visitor_id) DO UPDATE SET window_started_at=excluded.window_started_at,count=1 WHERE contact_rate_windows.window_started_at + ? <= ?', visitorId, now, windowSeconds, now);
    if (reset?.meta?.changes === 1) return true;
    const increment = await this.run('UPDATE contact_rate_windows SET count=count+1 WHERE visitor_id=? AND window_started_at + ? > ? AND count < ?', visitorId, windowSeconds, now, limit);
    return increment?.meta?.changes === 1;
  }
  async setIdempotency(key, method, path, body, status, ttl = 86400) { return this.run('UPDATE idempotency_keys SET response_body=?,response_status=?,expires_at=? WHERE key=? AND method=? AND path=?', JSON.stringify(body), status, this.now() + ttl, key, method, path); }
  async claimIdempotency(key, method, path, body, status = 202, ttl = 86400) {
    const existing = await this.getIdempotency(key, method, path);
    if (existing) return { existing: JSON.parse(existing.response_body), status: existing.response_status, inserted: false };
    const reservation = body || { pending: true };
    const inserted = await this.putIdempotency(key, method, path, reservation, status, ttl);
    const claimed = await this.getIdempotency(key, method, path);
    return { existing: claimed ? JSON.parse(claimed.response_body) : reservation, status: claimed?.response_status ?? status, inserted: inserted?.meta?.changes === 1 };
  }
  async putIdempotency(key, method, path, body, status = 202, ttl = 86400) {
    return this.run('INSERT OR IGNORE INTO idempotency_keys(key,method,path,response_body,response_status,expires_at) VALUES(?,?,?,?,?,?)', key, method, path, JSON.stringify(body), status, this.now() + ttl);
  }
  async getIdempotency(key, method, path) { return this.first('SELECT * FROM idempotency_keys WHERE key=? AND method=? AND path=? AND expires_at>?', key, method, path, this.now()); }
  async releaseIdempotency(key, method, path) { return this.run('DELETE FROM idempotency_keys WHERE key=? AND method=? AND path=? AND response_body=?', key, method, path, JSON.stringify({ pending: true })); }
  async recordAudit(event, input = {}) { const { visitorId = null, jobId = null, actor = 'system', ...details } = input; return this.run('INSERT INTO audit_events(visitor_id,job_id,event,details,actor,created_at) VALUES(?,?,?,?,?,?)', visitorId, jobId, event, JSON.stringify(details), actor, this.now()); }
  async saveContact(message) { return this.run('INSERT INTO support_messages(id,visitor_id,topic,name,email,message,created_at) VALUES(?,?,?,?,?,?,?)', message.id, message.visitor_id, message.topic, message.name ?? null, message.email, message.message, this.now()); }
  async deleteJobCascade(jobId, visitorId) { await this.run("UPDATE jobs SET state='deleted',updated_at=? WHERE job_id=? AND visitor_id=?", this.now(), jobId, visitorId); await this.recordAudit('deletion', { visitorId, jobId, details: { reason: 'deletion' }, actor: 'user' }); }
  async settleGeneration(jobId) {
    const job = await this.first('SELECT * FROM jobs WHERE job_id=?', jobId);
    if (!job || job.state !== 'succeeded') return { debit_outcome: 'zero', job_id: jobId };
    const visitor = await this.first('SELECT * FROM visitors WHERE visitor_id=?', job.visitor_id);
    if (!visitor) return { debit_outcome: 'zero', job_id: jobId };
    const existing = await this.first('SELECT * FROM credit_transactions WHERE job_id=?', jobId);
    if (existing) return { debit_outcome: job.debit_outcome, job_id: jobId };
    const cost = { sd: 5, hd: 10, hd_premium: 20 }[job.output_tier] ?? 5;
    const trial = visitor.free_trial_succeeded_total < 1;
    const source = trial ? 'trial' : 'subscription';
    const delta = trial ? 1 : -cost;
    if (!trial && visitor.credits_balance < cost) return { debit_outcome: 'zero', job_id: jobId };
    const outcome = trial ? 'trial_consumed' : 'credits_debited';
    if (trial) {
      const result = await this.run('INSERT OR IGNORE INTO credit_transactions(job_id,visitor_id,event,delta_credits,tier,source,created_at) VALUES(?,?,?,?,?,?,?)', jobId, job.visitor_id, 'generation_succeeded', 1, job.output_tier, 'trial', this.now());
      if (result.meta?.changes !== 1) return { debit_outcome: outcome, job_id: jobId };
      await this.run('UPDATE visitors SET free_trial_succeeded_total=1,updated_at=? WHERE visitor_id=?', this.now(), job.visitor_id);
    } else {
      const lots = (await this.db.prepare("SELECT lot_id,credits_remaining,credits_reserved FROM pack_credit_lots WHERE visitor_id=? AND status='active' AND expires_at>? AND credits_remaining>credits_reserved ORDER BY expires_at ASC,granted_at ASC,lot_id ASC").bind(job.visitor_id, this.now()).all()).results || [];
      let remaining = cost;
      const allocations = [];
      for (const lot of lots) { const take = Math.min(remaining, lot.credits_remaining - lot.credits_reserved); if (take > 0) { allocations.push([lot, take]); remaining -= take; } if (!remaining) break; }
      if (remaining > visitor.credits_balance) return { debit_outcome: 'zero', job_id: jobId };
      const statements = [this.statement('INSERT OR IGNORE INTO credit_transactions(job_id,visitor_id,event,delta_credits,tier,source,created_at) VALUES(?,?,?,?,?,?,?)', jobId, job.visitor_id, 'generation_succeeded', -cost, job.output_tier, allocations.length ? 'pack' : 'subscription', this.now())];
      for (const [lot, take] of allocations) { statements.push(this.statement("UPDATE pack_credit_lots SET credits_remaining=credits_remaining-?,credits_used=credits_used+? WHERE lot_id=? AND status='active' AND credits_remaining-credits_reserved>=?", take, take, lot.lot_id, take)); statements.push(this.statement('INSERT INTO credit_debit_lots(job_id,lot_id,visitor_id,credits,source,created_at) VALUES(?,?,?,?,?,?)', jobId, lot.lot_id, job.visitor_id, take, 'pack', this.now())); }
      statements.push(this.statement('UPDATE visitors SET credits_balance=credits_balance-?,updated_at=? WHERE visitor_id=? AND credits_balance>=?', cost, this.now(), job.visitor_id, cost));
      statements.push(this.statement('UPDATE jobs SET debit_outcome=?,updated_at=? WHERE job_id=?', outcome, this.now(), jobId));
      const results = await this.db.batch(statements);
      if (!results.length || results[0]?.meta?.changes !== 1 || results.slice(1).some((r) => r?.meta?.changes !== 1)) return { debit_outcome: 'zero', job_id: jobId };
      return { debit_outcome: outcome, delta, job_id: jobId, lots: allocations.length };
    }
    await this.run('UPDATE jobs SET debit_outcome=?,updated_at=? WHERE job_id=?', outcome, this.now(), jobId);
    return { debit_outcome: outcome, delta, job_id: jobId };
  }
}
