import {faceUpscaleFactor} from '../resolution-policy.js';
import { packExpirySeconds } from '../restoration-offers.js';
import { operatingReserve, budgetLimitSql } from './operating-budget.js';
const nowSeconds = () => Math.floor(Date.now() / 1000);
import { decryptOAuthVerifier, encryptOAuthVerifier } from '../google-oauth.js';
import { EntitlementLedger } from './ledger.js';
import { freeEligibility, FREE_MIN_QUEUE_SECONDS } from './free-policy.js';
// Server-owned: longer than the synchronous D1 mutation path, but short enough
// for a Stripe retry to recover an abandoned processing attempt promptly.
export const STRIPE_PROCESSING_LEASE_SECONDS = 300;

export class D1Repository extends EntitlementLedger {
  constructor(db, { now = nowSeconds, randomUUID = () => crypto.randomUUID(), oauthTransactionSecret = '' } = {}) {
    super();
    if (!db || typeof db.prepare !== 'function') throw new TypeError('D1 binding is required');
    this.db = db;
    this.now = now;
    this.randomUUID = randomUUID;
    this.oauthTransactionSecret = oauthTransactionSecret;
  }
  statement(sql, ...bindings) { return this.db.prepare(sql).bind(...bindings.map((value) => value === undefined ? null : value)); }
  async first(sql, ...bindings) { return this.statement(sql, ...bindings).first(); }
  async run(sql, ...bindings) { return this.statement(sql, ...bindings).run(); }
  async getJob(jobId, visitorId) { return this.first('SELECT * FROM jobs WHERE job_id = ? AND visitor_id = ?', jobId, visitorId); }
  async markInputModerationPassed(jobId, visitorId, passedAt = this.now()) {
    const result = await this.run(`UPDATE jobs SET input_moderation_passed_at=?,updated_at=? WHERE job_id=? AND visitor_id=? AND state='processing' AND input_moderation_passed_at<=0`, passedAt, passedAt, jobId, visitorId);
    if (result?.meta?.changes === 1) return true;
    const current = await this.first('SELECT input_moderation_passed_at FROM jobs WHERE job_id=? AND visitor_id=?', jobId, visitorId);
    return Number(current?.input_moderation_passed_at) > 0;
  }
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
    const values = [job.job_id, job.visitor_id, job.state, job.input_object_key, job.output_object_key ?? null, job.output_tier ?? 'sd', job.fidelity ?? 0.5, 2, job.face_upscale ? 1 : 0, job.seed ?? 0, job.input_mime, job.input_width, job.input_height, job.input_moderation_passed_at ?? 0, job.provider_request_id ?? null, job.provider_status_raw ?? null, job.error_code ?? null, job.debit_outcome ?? 'zero', job.retry_count ?? 0, job.retention_deadline_at ?? ts + 86400, null, ts, ts];
    const referrerHost = job.referrer_host ?? job.analytics?.referrer_host ?? null;
    try {
      await this.run(`INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,provider_request_id,provider_status_raw,error_code,debit_outcome,retry_count,retention_deadline_at,retention_deleted_at,created_at,updated_at,referrer_host) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...values, referrerHost);
    } catch (error) {
      // Older local/test schemas predate the coarse attribution column. Keep
      // the R11-compatible write path working without weakening the R12 schema.
      if (!/no such column:\s*referrer_host/i.test(String(error?.message))) throw error;
      await this.run(`INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,provider_request_id,provider_status_raw,error_code,debit_outcome,retry_count,retention_deadline_at,retention_deleted_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...values);
    }
    return this.getJob(job.job_id, job.visitor_id);
  }
  async saveR12Quote(quote) {
    const restorationType = quote.restoration_type ?? 'face';
    const originalPolicy=quote.processing_policy==='original_4096_v1';
    if(originalPolicy !== (quote.target_long_side===4096) || (originalPolicy && (!Number.isSafeInteger(quote.input_width)||!Number.isSafeInteger(quote.input_height)||Math.min(quote.input_width,quote.input_height)<1||Math.max(quote.input_width,quote.input_height)>4096)))return false;
    // New quotes use the approved release prices. Historical 5/10/20-credit
    // intents remain readable/consumable, but must never be minted here.
    // Existing historical paid lots may still prepare their original size tiers.
    const historicCost = Math.max(quote.input_width,quote.input_height) <= 1024 ? 5 : Math.max(quote.input_width,quote.input_height) <= 1536 ? 10 : 20;
    const historicalSize = restorationType === 'face' && quote.mode === 'paid' && [1536,2048].includes(quote.target_long_side) && quote.cost_credits === historicCost && await this.hasHistoricalProcessingBalance(quote.visitor_id);
    if (!(restorationType === 'face' && ((quote.mode === 'free' && quote.cost_credits === 0) || (quote.mode === 'paid' && quote.cost_credits === 1)))
      && !(restorationType === 'old_photo' && ((quote.mode === 'paid' && quote.cost_credits === 4) || (quote.mode === 'free' && quote.cost_credits === 0 && [512,4096].includes(quote.target_long_side)))) && !historicalSize) return false;
    const result = await this.run(`INSERT INTO restoration_quotes(quote_id,visitor_id,quote_version,request_hash,catalog_version,spec_version,mode,target_long_side,original_sha256,normalized_sha256,normalized_object_key,source_width,source_height,input_width,input_height,input_bytes,cost_credits,resize_consent,normalizer_version,created_at,expires_at,retention_deadline_at,state,restoration_type,processing_policy,upscale_factor) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, quote.quote_id,quote.visitor_id,1,quote.request_hash,quote.catalog_version,quote.spec_version,quote.mode,quote.target_long_side,quote.original_sha256,quote.normalized_sha256,quote.normalized_object_key,quote.source_width,quote.source_height,quote.input_width,quote.input_height,quote.input_bytes,quote.cost_credits,quote.resize_consent ? 1 : 0,'cf_images_png_v1',quote.created_at,quote.expires_at,quote.retention_deadline_at,'ready',restorationType,quote.processing_policy || 'legacy_pixels_v1',restorationType==='face'?faceUpscaleFactor(quote):2);
    return result?.meta?.changes === 1;
  }
  operatingObligationsSql(policy, now = this.now()) {
    // credits_remaining INCLUDES job holds. Refund/unknown holds stay obligations.
    const rate = policy.reservePerCredit;
    if (!Number.isSafeInteger(rate) || rate <= 0 || !Number.isSafeInteger(now)) throw new TypeError('invalid operating funding policy');
    return `((COALESCE((SELECT SUM(credits_remaining) FROM r12_pack_credit_lots WHERE expires_at>${now} AND status NOT IN ('refunded','expired')),0)
      +COALESCE((SELECT SUM(credits_remaining) FROM r12_subscription_credit_periods WHERE period_end>${now}),0)
      +COALESCE((SELECT SUM(credits_remaining) FROM pack_credit_lots WHERE expires_at>${now} AND status NOT IN ('refunded','expired')),0)
      +COALESCE((SELECT SUM(credits_remaining) FROM subscription_credit_periods WHERE period_end>${now}),0))*${rate}
      +COALESCE((SELECT SUM(h.credits*MAX(h.reserve_per_credit,${rate})) FROM operating_checkout_holds h LEFT JOIN r12_checkout_sessions c ON c.session_id=h.session_id WHERE c.fulfilled_at IS NULL AND h.released_at IS NULL),0))`;
  }
  async operatingSalesAvailable(policy, credits = 24) {
    if (!policy || !Number.isSafeInteger(credits) || credits<=0) return false;
    try {
      const now=this.now(), day=Math.floor(now/86400)*86400;
      const row=await this.first(`SELECT id FROM operating_budget WHERE id=1 AND ${budgetLimitSql(policy,`total_reserved+${this.operatingObligationsSql(policy,now)}+?<=? AND (CASE WHEN utc_day=? THEN day_reserved ELSE 0 END)+?<=?`)}`,credits*policy.reservePerCredit,policy.maxReservedUsdMicrosTotal,day,policy.minimumDispatchReserve,policy.maxReservedUsdMicrosPerUtcDay);
      return Boolean(row);
    } catch { return false; }
  }
  async claimOperatingCheckout(visitorId,key,plan,credits,policy) {
    if (!policy || !Number.isSafeInteger(credits) || credits<=0) return false;
    const holdKey=`${visitorId}:${key}`;
    const previous=await this.first('SELECT * FROM operating_checkout_holds WHERE hold_key=?',holdKey);
    if (previous) return previous.visitor_id===visitorId && previous.plan===plan && previous.credits===credits;
    const now=this.now(),day=Math.floor(now/86400)*86400;
    try {
      await this.atomic([this.statement(`INSERT INTO operating_checkout_holds(hold_key,visitor_id,plan,credits,reserve_per_credit,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM operating_budget WHERE id=1 AND ${budgetLimitSql(policy,`total_reserved+${this.operatingObligationsSql(policy,now)}+?<=? AND (CASE WHEN utc_day=? THEN day_reserved ELSE 0 END)+?<=?`)})`,holdKey,visitorId,plan,credits,policy.reservePerCredit,now,credits*policy.reservePerCredit,policy.maxReservedUsdMicrosTotal,day,policy.minimumDispatchReserve,policy.maxReservedUsdMicrosPerUtcDay)]);
      return true;
    } catch { return false; }
  }
  async reconcileOperatingCheckouts(stripe,limit=20) {
    if(typeof stripe?.confirmCheckoutExpired!=='function')return {scanned:0,released:0};
    const rows=await this.rows(`SELECT h.*,c.price_id,c.mode FROM operating_checkout_holds h JOIN r12_checkout_sessions c ON c.session_id=h.session_id WHERE h.released_at IS NULL AND c.fulfilled_at IS NULL ORDER BY h.created_at LIMIT ?`,Math.max(1,Math.min(100,limit)));
    let released=0;
    for(const h of rows){try{
      if(!await stripe.confirmCheckoutExpired({id:h.session_id,visitorId:h.visitor_id,plan:h.plan,priceId:h.price_id,mode:h.mode}))continue;
      const result=await this.run(`UPDATE operating_checkout_holds SET released_at=? WHERE hold_key=? AND session_id=? AND released_at IS NULL AND EXISTS(SELECT 1 FROM r12_checkout_sessions WHERE session_id=? AND fulfilled_at IS NULL)`,this.now(),h.hold_key,h.session_id,h.session_id);
      released+=result?.meta?.changes || 0;
    }catch{/* Read outages and ambiguous payment state never release funding. */}}
    return {scanned:rows.length,released};
  }
  async releaseUnsubmittedSubscriptionCheckout(visitorId,key) {
    return this.run('DELETE FROM subscription_checkout_guards WHERE visitor_id=? AND idempotency_key=? AND session_id IS NULL',visitorId,key);
  }
  async bindOperatingCheckout(visitorId,key,sessionId) {
    const result=await this.run('UPDATE operating_checkout_holds SET session_id=? WHERE hold_key=? AND (session_id IS NULL OR session_id=?)',sessionId,`${visitorId}:${key}`,sessionId);
    return result?.meta?.changes===1;
  }
  async claimNormalizationAttempt(visitorId, policy = {}) {
    const valid = typeof policy.policyVersion === 'string' && policy.policyVersion.trim()
      && Number.isSafeInteger(policy.maxAttemptsGlobal) && policy.maxAttemptsGlobal > 0
      && Number.isSafeInteger(policy.maxAttemptsPerPrincipalWindow) && policy.maxAttemptsPerPrincipalWindow > 0
      && Number.isSafeInteger(policy.windowSeconds) && policy.windowSeconds > 0
      && Number.isSafeInteger(policy.reserveUsdMicros) && policy.reserveUsdMicros > 0
      && Number.isSafeInteger(policy.maxReservedUsdMicrosTotal) && policy.maxReservedUsdMicrosTotal > 0;
    if (!valid || typeof visitorId !== 'string' || !visitorId) return false;
    const now = this.now();
    const window = Math.floor(now / policy.windowSeconds) * policy.windowSeconds;
    try {
      await this.atomic([
        operatingReserve(this, policy, policy.reserveUsdMicros, now),
        this.statement(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) SELECT 'normalization_global',0,'normalize',1,? WHERE ${budgetLimitSql(policy,'?<=?')} ON CONFLICT(scope,window_start,action) DO UPDATE SET attempts=attempts+1,reserved_usd_micros=reserved_usd_micros+excluded.reserved_usd_micros WHERE ${budgetLimitSql(policy,'attempts<? AND reserved_usd_micros+excluded.reserved_usd_micros<=?')}`, policy.reserveUsdMicros, policy.reserveUsdMicros, policy.maxReservedUsdMicrosTotal, policy.maxAttemptsGlobal, policy.maxReservedUsdMicrosTotal),
        this.statement("INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) SELECT ?,?,'normalize',1,? WHERE 1<=? ON CONFLICT(scope,window_start,action) DO UPDATE SET attempts=attempts+1,reserved_usd_micros=reserved_usd_micros+excluded.reserved_usd_micros WHERE attempts<?", `normalization_principal:${visitorId}`, window, policy.reserveUsdMicros, policy.maxAttemptsPerPrincipalWindow, policy.maxAttemptsPerPrincipalWindow),
      ]);
      return true;
    } catch (error) {
      if (/constraint/i.test(String(error?.message))) return false;
      throw error;
    }
  }
  async getR12Quote(quoteId, visitorId) { return this.first('SELECT * FROM restoration_quotes WHERE quote_id=? AND visitor_id=?',quoteId,visitorId); }
  async listR12Jobs(visitorId, { active = false, limit = 20 } = {}) {
    const states = active ? "AND j.state IN ('queued','processing')" : "AND j.state NOT IN ('deleted','expired')";
    return this.rows(`SELECT j.*,r.status AS reservation_state FROM jobs j LEFT JOIN generation_reservations r ON r.job_id=j.job_id WHERE j.visitor_id=? ${states} ORDER BY j.created_at DESC, j.job_id DESC LIMIT ?`, visitorId, Math.max(1, Math.min(20, limit)));
  }
  async historicalProcessingLots(visitorId) {
    const rows = await this.rows(`SELECT l.lot_id AS id,'r12_pack' AS source FROM r12_pack_credit_lots l JOIN r12_checkout_sessions c ON c.session_id=l.session_id WHERE l.visitor_id=? AND c.plan IN ('pack_small','pack_family') AND l.status='active' AND l.expires_at>? AND l.credits_remaining-l.credits_reserved-l.credits_job_reserved>0
      UNION ALL SELECT p.period_id AS id,'r12_subscription' AS source FROM r12_subscription_credit_periods p JOIN r12_subscriptions s ON s.subscription_id=p.subscription_id WHERE p.visitor_id=? AND s.plan IN ('sub_starter_monthly','sub_standard_monthly') AND p.period_start<=? AND p.period_end>? AND p.credits_remaining-p.credits_job_reserved>0`,visitorId,this.now(),visitorId,this.now(),this.now());
    return new Set(rows.map(row=>`${row.source}:${row.id}`));
  }
  async hasHistoricalProcessingBalance(visitorId) { return (await this.historicalProcessingLots(visitorId)).size > 0; }
  async consumeR12Quote(quoteId, visitorId, job) {
    const quote = await this.getR12Quote(quoteId,visitorId);
    if (!quote || quote.state !== 'ready' || quote.expires_at <= this.now()) return null;
    const now = this.now();
    const tier = quote.cost_credits === 5 ? 'sd' : quote.cost_credits === 10 ? 'hd' : quote.cost_credits === 20 ? 'hd_premium' : 'sd';
    let principalId = null;
    let allocations = [];
    if (quote.mode === 'free') {
      principalId = await this.resolveR12FreePrincipal(visitorId, now);
      if (!principalId || !(await this.r12FreeEligible(principalId, now))) return null;
    } else {
      // The quote is an immutable R12 intent. A confirmation must reserve the
      // exact R12 lot/period before a job or outbox row can exist. In particular,
      // a zero balance is not a queueable paid job.
      const snapshot = await this.ledgerSnapshot(visitorId);
      if (!snapshot || snapshot.reconciliation || snapshot.riskBlocked || quote.catalog_version !== 'r12_20260911') return null;
      const historicalLots = quote.cost_credits > 5 ? await this.historicalProcessingLots(visitorId) : null;
      let remaining = quote.cost_credits;
      for (const source of snapshot.allocations.filter((entry) => entry.available > 0 && (!historicalLots || historicalLots.has(`${entry.source}:${entry.id}`)) && entry.row.catalog_version === quote.catalog_version && entry.row.spec_version === quote.spec_version)) {
        const take = Math.min(remaining, source.available);
        if (take) { allocations.push({ ...source, take }); remaining -= take; }
        if (!remaining) break;
      }
      if (remaining) return null;
    }
    const statements = [
      this.statement(`INSERT INTO jobs(job_id,visitor_id,state,input_object_key,output_tier,fidelity,upscale_factor,face_upscale,seed,input_mime,input_width,input_height,input_moderation_passed_at,debit_outcome,retry_count,retention_deadline_at,created_at,updated_at,quote_id,catalog_version,spec_version,phase,normalized_sha256,normalized_object_key,cost_credits,free_principal_id,waiting_expires_at,restoration_type,processing_policy) SELECT ?,?,?, ?,?,?, ?,?,?, ?,?,?, ?,?,?, ?,?,?, ?,?,?, ?,?,?, ?,?,?,(SELECT restoration_type FROM restoration_quotes WHERE quote_id=?),? WHERE EXISTS (SELECT 1 FROM restoration_quotes WHERE quote_id=? AND visitor_id=? AND state='ready' AND job_id IS NULL AND expires_at>?) AND (${quote.cost_credits}<>0 OR NOT EXISTS (SELECT 1 FROM jobs AS j WHERE j.free_principal_id=? AND j.cost_credits=0 AND j.state IN ('queued','processing'))) AND (${quote.cost_credits}<>0 OR EXISTS (SELECT 1 FROM free_principals WHERE principal_id=? AND reconciliation_required=0 AND (next_eligible_at IS NULL OR next_eligible_at<=?)))`, job.job_id,visitorId,'queued',quote.normalized_object_key,tier,0.5,quote.restoration_type==='face'?faceUpscaleFactor(quote):2,0,0,'image/png',quote.input_width,quote.input_height,0,'zero',0,job.retention_deadline_at,now,now,quoteId,quote.catalog_version,quote.spec_version,'waiting',quote.normalized_sha256,quote.normalized_object_key,quote.cost_credits,principalId,job.waiting_expires_at ?? null, quoteId, quote.processing_policy || 'legacy_pixels_v1', quoteId, visitorId, now, principalId, principalId, now),
      this.statement("UPDATE jobs SET processing_policy=? WHERE job_id=?",quote.processing_policy || 'legacy_pixels_v1',job.job_id),
      this.statement("UPDATE restoration_quotes SET state='consumed',job_id=? WHERE quote_id=? AND visitor_id=? AND state='ready' AND expires_at>? AND job_id IS NULL", job.job_id, quoteId, visitorId, now),
    ];
    if (quote.mode === 'free') {
      statements.push(this.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count+1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count<200"));
    } else {
      statements.push(this.bookGuardStatement(visitorId));
      statements.push(this.statement("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,created_at,catalog_version,spec_version,attempt_no) VALUES(?,?, 'credits',?,'reserved',?,?,?,0)", job.job_id, visitorId, quote.cost_credits, now, quote.catalog_version, quote.spec_version));
      for (const allocation of allocations) {
        const isR12Pack = allocation.source === 'r12_pack';
        const isPack = allocation.source === 'pack' || isR12Pack;
        const lotTable = isR12Pack ? 'r12_pack_credit_lots' : 'pack_credit_lots';
        const periodTable = allocation.source === 'r12_subscription' ? 'r12_subscription_credit_periods' : 'subscription_credit_periods';
        if (isPack) {
          statements.push(this.statement(`UPDATE ${lotTable} SET credits_job_reserved=credits_job_reserved+? WHERE lot_id=? AND visitor_id=? ${isR12Pack ? '' : 'AND catalog_version=? AND spec_version=?'} AND status='active' AND expires_at>? AND credits_remaining-credits_reserved-credits_job_reserved>=?`, allocation.take, allocation.id, visitorId, ...(isR12Pack ? [] : [quote.catalog_version, quote.spec_version]), now, allocation.take));
          statements.push(this.statement(`INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM ${lotTable} WHERE lot_id=? AND credits_job_reserved>=?)`, job.job_id, allocation.source, allocation.id, allocation.take, quote.catalog_version, quote.spec_version, allocation.id, allocation.take));
        } else {
          statements.push(this.statement(`UPDATE ${periodTable} SET credits_job_reserved=credits_job_reserved+? WHERE period_id=? AND visitor_id=? ${allocation.source === 'r12_subscription' ? '' : 'AND catalog_version=? AND spec_version=?'} AND credits_remaining-credits_job_reserved>=? AND period_start<=? AND period_end>?`, allocation.take, allocation.id, visitorId, ...(allocation.source === 'r12_subscription' ? [] : [quote.catalog_version, quote.spec_version]), allocation.take, now, now));
          statements.push(this.statement(`INSERT INTO generation_allocations(job_id,source,lot_id,credits,catalog_version,spec_version) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM ${periodTable} WHERE period_id=? AND credits_job_reserved>=?)`, job.job_id, allocation.source, allocation.id, allocation.take, quote.catalog_version, quote.spec_version, allocation.id, allocation.take));
        }
      }
    }
    statements.push(this.statement("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) SELECT ?,0,?,?,?,'pending' WHERE EXISTS(SELECT 1 FROM jobs WHERE job_id=?)",job.job_id,quote.mode,now+(quote.mode==='free'?FREE_MIN_QUEUE_SECONDS:0),Math.min(quote.retention_deadline_at,now+86400),job.job_id));
    try { await this.atomic(statements); } catch (error) { if (/constraint/i.test(error.message)) return null; throw error; }
    return this.getJob(job.job_id,visitorId);
  }
  async resolveR12FreePrincipal(visitorId, now = this.now()) {
    const identity = await this.getGoogleIdentityForVisitor(visitorId);
    if (!identity?.identityId) return null;
    const existing = await this.first('SELECT principal_id FROM free_principals WHERE google_identity_id=?', identity.identityId);
    if (existing) return existing.principal_id;
    const principalId = `free_${this.randomUUID()}`;
    const inserted = await this.run("INSERT OR IGNORE INTO free_principals(principal_id,kind,google_identity_id) VALUES(?,'google',?)", principalId, identity.identityId);
    if (inserted?.meta?.changes === 1) await this.run('INSERT OR REPLACE INTO free_identity_aliases(visitor_id,principal_id,verified_identity_id,linked_at) VALUES(?,?,?,?)', visitorId, principalId, identity.identityId, now);
    const resolved = await this.first('SELECT principal_id FROM free_principals WHERE google_identity_id=?', identity.identityId);
    return resolved?.principal_id || null;
  }
  async r12FreeEligible(principalId, now = this.now()) {
    const principal = await this.first("SELECT p.*, (SELECT job_id FROM jobs WHERE free_principal_id=p.principal_id AND state IN ('queued','processing') LIMIT 1) AS held_job_id FROM free_principals p WHERE p.principal_id=?", principalId);
    return Boolean(freeEligibility(principal, now).available);
  }
  async r12FreeQuota(visitorId, now = this.now()) {
    const { freeEligibility, nextUtcDay } = await import('./free-policy.js');
    const identity = await this.getGoogleIdentityForVisitor(visitorId);
    let principal = identity?.identityId
      ? await this.first("SELECT p.*, (SELECT job_id FROM jobs WHERE free_principal_id=p.principal_id AND state IN ('queued','processing') LIMIT 1) AS held_job_id FROM free_principals p WHERE p.google_identity_id=?", identity.identityId)
      : await this.first("SELECT p.*, (SELECT job_id FROM jobs WHERE free_principal_id=p.principal_id AND state IN ('queued','processing') LIMIT 1) AS held_job_id FROM free_identity_aliases a JOIN free_principals p ON p.principal_id=a.principal_id WHERE a.visitor_id=?", visitorId);
    // A verified first-time account must discover its opportunity before prepare;
    // never mint a renewable principal for an anonymous quota read.
    if (!principal && identity?.identityId) {
      const principalId = await this.resolveR12FreePrincipal(visitorId, now);
      if (principalId) principal = await this.first('SELECT * FROM free_principals WHERE principal_id=?', principalId);
    }
    // Legacy aliases are materialized by the forward migration. Never derive a
    // new free principal from a post-R12 anonymous visitor/session/IP read.
    // A historical consumed preview with no trustworthy timestamp receives its
    // conservative anchor once, then remains account-bound after the wait.
    if (principal?.legacy_once_used && !principal.last_success_at && !principal.legacy_time_anchor_at) {
      await this.run('UPDATE free_principals SET legacy_time_anchor_at=?,revision=revision+1 WHERE principal_id=? AND legacy_once_used=1 AND last_success_at IS NULL AND legacy_time_anchor_at IS NULL', now, principal.principal_id);
      principal = await this.first("SELECT p.*, (SELECT job_id FROM jobs WHERE free_principal_id=p.principal_id AND state IN ('queued','processing') LIMIT 1) AS held_job_id FROM free_identity_aliases a JOIN free_principals p ON p.principal_id=a.principal_id WHERE a.visitor_id=?", visitorId);
    }
    const policy = freeEligibility(principal, now);
    const day = Math.floor(now / 86400) * 86400;
    const capacity = await this.first('SELECT successes FROM free_daily_capacity WHERE utc_day_start=?', day);
    const unresolved = await this.first('SELECT count(*) AS count FROM free_success_holds');
    const successes = Number(capacity?.successes || 0);
    const heldJobId = principal?.held_job_id || null;
    const dailyState = successes >= 200
      ? 'daily_capacity_exhausted'
      : successes + Number(unresolved?.count || 0) >= 200 ? 'capacity_reserved' : 'available';
    return {
      state: policy.state,
      available: policy.available && dailyState === 'available',
      identity_kind: principal?.kind || 'anonymous',
      last_success_at: principal?.last_success_at ?? null,
      next_eligible_at: policy.next_eligible_at ?? null,
      daily_state: dailyState,
      daily_resets_at: nextUtcDay(now),
      held_job_id: heldJobId,
      reconciliation_required: Boolean(principal?.reconciliation_required),
    };
  }

  async mergeR12FreeIdentity({ anonymousVisitorId, accountVisitorId, identityId, now = this.now() } = {}) {
    if (!anonymousVisitorId || !accountVisitorId || !identityId) return false;
    const source = await this.first('SELECT p.* FROM free_identity_aliases a JOIN free_principals p ON p.principal_id=a.principal_id WHERE a.visitor_id=?', anonymousVisitorId);
    const target = await this.first('SELECT * FROM free_principals WHERE google_identity_id=?', identityId);
    if (!source && !target) return true;
    // A source-only legacy preview becomes a verified Google principal without
    // creating a new chance. Two independently held principals are quarantined
    // rather than choosing a winner or releasing an unknown provider action.
    try {
      if (source && !target) {
        await this.atomic([
          this.statement("UPDATE free_principals SET kind='google',google_identity_id=?,revision=revision+1 WHERE principal_id=? AND kind='legacy_once' AND google_identity_id IS NULL", identityId, source.principal_id),
          this.statement('INSERT INTO free_identity_aliases(visitor_id,principal_id,verified_identity_id,linked_at) VALUES(?,?,?,?) ON CONFLICT(visitor_id) DO UPDATE SET principal_id=excluded.principal_id,verified_identity_id=excluded.verified_identity_id,linked_at=excluded.linked_at', accountVisitorId, source.principal_id, identityId, now),
        ]);
        return true;
      }
      if (target) {
        const sourceActive = source ? await this.first("SELECT count(*) AS n FROM jobs WHERE free_principal_id=? AND state IN ('queued','processing')", source.principal_id) : { n: 0 };
        const targetActive = await this.first("SELECT count(*) AS n FROM jobs WHERE free_principal_id=? AND state IN ('queued','processing')", target.principal_id);
        const reconcile = Boolean(Number(sourceActive?.n || 0) + Number(targetActive?.n || 0) > 1 || (source && source.principal_id !== target.principal_id));
        const statements = [
          this.statement('INSERT INTO free_identity_aliases(visitor_id,principal_id,verified_identity_id,linked_at) VALUES(?,?,?,?) ON CONFLICT(visitor_id) DO UPDATE SET principal_id=excluded.principal_id,verified_identity_id=excluded.verified_identity_id,linked_at=excluded.linked_at', accountVisitorId, target.principal_id, identityId, now),
        ];
        if (source && source.principal_id !== target.principal_id) statements.push(this.statement('UPDATE free_principals SET reconciliation_required=1,revision=revision+1 WHERE principal_id IN (?,?)', source.principal_id, target.principal_id));
        if (reconcile) statements.push(this.statement('UPDATE free_principals SET reconciliation_required=1,revision=revision+1 WHERE principal_id=?', target.principal_id));
        await this.atomic(statements);
      }
      return true;
    } catch { return false; }
  }
  async listDueRetentionJobs(now = this.now(), limit = 100) {
    // A privacy tombstone is committed before best-effort R2 deletion. Keep
    // terminal rows with no cleanup receipt eligible immediately so an R2
    // failure cannot strand a private object until its ordinary 24-hour TTL.
    return (await this.db.prepare(`SELECT * FROM jobs
      WHERE (retention_deadline_at IS NOT NULL AND retention_deadline_at <= ? AND state NOT IN ('deleted','expired'))
         OR (state IN ('deleted','expired') AND retention_deleted_at IS NULL)
      ORDER BY CASE WHEN state IN ('deleted','expired') THEN 0 ELSE 1 END, retention_deadline_at ASC
      LIMIT ?`).bind(now, limit).all()).results || [];
  }
  async markRetentionCleanupComplete(jobId, now = this.now()) {
    const result = await this.run("UPDATE jobs SET retention_deleted_at=?,updated_at=? WHERE job_id=? AND state IN ('deleted','expired') AND retention_deleted_at IS NULL", now, now, jobId);
    return result?.meta?.changes === 1;
  }
  async reopenRetentionCleanup(jobId) {
    // A consumer can finish an R2 write after a prior sweep recorded its
    // receipt. Clear that receipt before its best-effort delete so a failed
    // late-write delete remains durably eligible for a fresh sweep.
    const now = this.now();
    const result = await this.run("UPDATE jobs SET retention_deleted_at=NULL,updated_at=? WHERE job_id=? AND state IN ('deleted','expired')", now, jobId);
    return result?.meta?.changes === 1;
  }
  async expireR12WaitingOutboxJob(jobId, attemptNo, now = this.now(), { retention = false } = {}) {
    // Queue delivery is only a wake-up. The durable outbox, job, reservation,
    // and source lots must transition together so an expired paid wait cannot
    // strand credits or race a dispatcher into a second terminal action.
    const current = await this.first(`SELECT j.visitor_id,o.class
      FROM jobs j JOIN generation_outbox o ON o.job_id=j.job_id AND o.attempt_no=?
      WHERE j.job_id=? AND j.catalog_version='r12_20260911' AND j.spec_version='r12_pixels_v1'
        AND j.state='queued' AND j.phase='waiting' AND o.state='pending' AND o.expires_at<=?`, attemptNo, jobId, now);
    if (!current || !['free', 'paid'].includes(current.class)) return false;
    const statements = [
      this.statement("UPDATE generation_outbox SET state='expired' WHERE job_id=? AND attempt_no=? AND state='pending' AND expires_at<=?", jobId, attemptNo, now),
      retention
        ? this.statement("UPDATE jobs SET state='expired',phase='terminal',retention_input_object_key=input_object_key,retention_output_object_key=output_object_key,input_object_key=?,output_object_key=NULL,error_code='ASSET_EXPIRED',debit_outcome='zero',retention_deleted_at=NULL,updated_at=? WHERE job_id=? AND state='queued' AND phase='waiting' AND retention_deadline_at<=? AND EXISTS(SELECT 1 FROM generation_outbox WHERE job_id=? AND attempt_no=? AND state='expired')", `deleted/${jobId}`, now, jobId, now, jobId, attemptNo)
        : this.statement("UPDATE jobs SET state='expired',phase='terminal',error_code='QUEUE_EXPIRED',debit_outcome='zero',updated_at=? WHERE job_id=? AND state='queued' AND phase='waiting' AND EXISTS(SELECT 1 FROM generation_outbox WHERE job_id=? AND attempt_no=? AND state='expired')", now, jobId, jobId, attemptNo),
    ];
    if (current.class === 'free') {
      statements.push(this.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count-1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count>0"));
    } else {
      const reservation = await this.getGenerationReservation(jobId);
      const allocations = await this.rows('SELECT * FROM generation_allocations WHERE job_id=?', jobId);
      if (!reservation || reservation.status !== 'reserved' || reservation.submission_started || !allocations.length) return false;
      statements.push(this.statement("UPDATE generation_reservations SET status='released' WHERE job_id=? AND visitor_id=? AND status='reserved' AND submission_started=0 AND EXISTS(SELECT 1 FROM jobs WHERE job_id=? AND state='expired')", jobId, current.visitor_id, jobId));
      for (const allocation of allocations) {
        const target = this.allocationTable(allocation.source);
        if (!target || !this.isR12Allocation(allocation.source)) return false;
        statements.push(this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved-? WHERE ${target.id}=? AND visitor_id=? AND credits_job_reserved>=? AND EXISTS(SELECT 1 FROM generation_reservations WHERE job_id=? AND status='released')`, allocation.credits, allocation.lot_id, current.visitor_id, allocation.credits, jobId));
      }
    }
    try {
      const results = await this.atomic(statements);
      // The preflight read is outside the batch so the precise versioned
      // allocation release can be assembled. A dispatcher may win before the
      // batch runs; guarded zero-row statements are a lost race, not expiry.
      return results?.[0]?.meta?.changes === 1 && results?.[1]?.meta?.changes === 1;
    } catch (error) { if (/constraint/i.test(error.message)) return false; throw error; }
  }
  async markRetentionExpired(jobId, now = this.now()) {
    // Asset deletion is not provider cancellation or financial reconciliation.
    // Keep submitted/unknown provider audit IDs and their unknown marker so a
    // later reconciler cannot mistake an expired photo for a safe retry.
    const current = await this.first("SELECT state,phase FROM jobs WHERE job_id=? AND state NOT IN ('deleted','expired') AND retention_deadline_at IS NOT NULL AND retention_deadline_at <= ?", jobId, now);
    if (!current) return false;
    if (current.state === 'queued' && current.phase === 'waiting') {
      const outbox = await this.first("SELECT attempt_no FROM generation_outbox WHERE job_id=? AND state='pending' AND expires_at<=? ORDER BY attempt_no DESC LIMIT 1", jobId, now);
      if (outbox) return this.expireR12WaitingOutboxJob(jobId, outbox.attempt_no, now, { retention: true });
    }
    // Financial settlement remains in credit_transactions; the job tombstone
    // must satisfy its terminal-state invariant and therefore cannot retain a
    // non-zero debit marker after the photo is expired.
    const statements = [this.statement("UPDATE jobs SET state='expired',phase='terminal',retention_input_object_key=input_object_key,retention_output_object_key=output_object_key,input_object_key=?,output_object_key=NULL,error_code=CASE WHEN provider_request_id IS NOT NULL OR error_code='GENERATION_OUTCOME_UNKNOWN' THEN error_code ELSE 'ASSET_EXPIRED' END,debit_outcome='zero',retention_deleted_at=NULL,updated_at=? WHERE job_id=? AND state NOT IN ('deleted','expired') AND retention_deadline_at IS NOT NULL AND retention_deadline_at <= ?", `deleted/${jobId}`, now, jobId, now)];
    if (current.state === 'queued' && current.phase === 'waiting') {
      statements.push(this.statement("UPDATE generation_outbox SET state='expired' WHERE job_id=? AND state='pending'", jobId));
      statements.push(this.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count-1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count>0 AND EXISTS(SELECT 1 FROM generation_outbox WHERE job_id=? AND class='free' AND state='expired')", jobId));
    }
    try { await this.atomic(statements); return true; }
    catch (error) { if (/constraint/i.test(error.message)) return false; throw error; }
  }
  async cancelR12WaitingJob(jobId, visitorId) {
    const now = this.now();
    const job = await this.first(`SELECT j.*,o.class,o.attempt_no,o.state AS outbox_state
      FROM jobs j JOIN generation_outbox o ON o.job_id=j.job_id AND o.attempt_no=j.retry_count
      WHERE j.job_id=? AND j.visitor_id=? AND j.catalog_version='r12_20260911' AND j.spec_version='r12_pixels_v1'
        AND j.state='queued' AND j.phase='waiting' AND o.state='pending'`, jobId, visitorId);
    if (!job) return null;
    const statements = [
      this.statement("UPDATE generation_outbox SET state='canceled' WHERE job_id=? AND attempt_no=? AND state='pending'", jobId, job.retry_count),
      this.statement("UPDATE jobs SET state='canceled',phase='terminal',error_code=NULL,updated_at=? WHERE job_id=? AND visitor_id=? AND state='queued' AND phase='waiting'", now, jobId, visitorId),
    ];
    if (job.class === 'free') {
      statements.splice(1, 0, this.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count-1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count>0"));
    } else if (job.class === 'paid') {
      const reservation = await this.getGenerationReservation(jobId);
      const allocations = await this.rows('SELECT * FROM generation_allocations WHERE job_id=?', jobId);
      if (!reservation || reservation.status !== 'reserved' || reservation.submission_started || !allocations.length) return null;
      statements.splice(1, 0, this.statement("UPDATE generation_reservations SET status='released' WHERE job_id=? AND visitor_id=? AND status='reserved' AND submission_started=0", jobId, visitorId));
      for (const allocation of allocations) {
        const target = this.allocationTable(allocation.source);
        if (!target) return null;
        statements.splice(2, 0, this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved-? WHERE ${target.id}=? AND visitor_id=? AND credits_job_reserved>=?`, allocation.credits, allocation.lot_id, visitorId, allocation.credits));
      }
    } else return null;
    try { await this.atomic(statements); }
    catch (error) { if (/constraint/i.test(error.message)) return null; throw error; }
    return this.getJob(jobId, visitorId);
  }
  async cancelR12WaitingJobIdempotently(jobId, visitorId, key) {
    const path = `/jobs/${jobId}/cancel`;
    const existing = await this.getIdempotency(key, 'POST', path);
    if (existing) {
      let receipt;
      try { receipt = JSON.parse(existing.response_body); } catch { return { conflict: true }; }
      if (receipt?.r12_action !== 'cancel' || receipt.job_id !== jobId) return { conflict: true };
      const job = await this.getJob(jobId, visitorId);
      return job?.state === 'canceled' ? { job, replay: true } : { conflict: true };
    }
    const now = this.now();
    const job = await this.first(`SELECT j.*,o.class,o.attempt_no,o.state AS outbox_state
      FROM jobs j JOIN generation_outbox o ON o.job_id=j.job_id AND o.attempt_no=j.retry_count
      WHERE j.job_id=? AND j.visitor_id=? AND j.catalog_version='r12_20260911' AND j.spec_version='r12_pixels_v1'
        AND j.state='queued' AND j.phase='waiting' AND o.state='pending'`, jobId, visitorId);
    if (!job) return null;
    const receipt = JSON.stringify({ r12_action: 'cancel', job_id: jobId });
    const statements = [
      this.statement(`INSERT INTO idempotency_keys(key,method,path,response_body,response_status,expires_at)
        SELECT ?, 'POST', ?, ?, 200, ? WHERE EXISTS(
          SELECT 1 FROM jobs j JOIN generation_outbox o ON o.job_id=j.job_id AND o.attempt_no=j.retry_count
          WHERE j.job_id=? AND j.visitor_id=? AND j.state='queued' AND j.phase='waiting' AND o.state='pending')`, key, path, receipt, now + 86400, jobId, visitorId),
      this.statement("UPDATE generation_outbox SET state='canceled' WHERE job_id=? AND attempt_no=? AND state='pending'", jobId, job.retry_count),
      this.statement("UPDATE jobs SET state='canceled',phase='terminal',error_code=NULL,updated_at=? WHERE job_id=? AND visitor_id=? AND state='queued' AND phase='waiting'", now, jobId, visitorId),
    ];
    if (job.class === 'free') {
      statements.splice(2, 0, this.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count-1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count>0"));
    } else if (job.class === 'paid') {
      const reservation = await this.getGenerationReservation(jobId);
      const allocations = await this.rows('SELECT * FROM generation_allocations WHERE job_id=?', jobId);
      if (!reservation || reservation.status !== 'reserved' || reservation.submission_started || !allocations.length) return null;
      statements.splice(2, 0, this.statement("UPDATE generation_reservations SET status='released' WHERE job_id=? AND visitor_id=? AND status='reserved' AND submission_started=0", jobId, visitorId));
      for (const allocation of allocations) {
        const target = this.allocationTable(allocation.source);
        if (!target) return null;
        statements.splice(3, 0, this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved-? WHERE ${target.id}=? AND visitor_id=? AND credits_job_reserved>=?`, allocation.credits, allocation.lot_id, visitorId, allocation.credits));
      }
    } else return null;
    try { await this.atomic(statements); }
    catch (error) { if (/constraint/i.test(error.message)) return { conflict: true }; throw error; }
    const canceled = await this.getJob(jobId, visitorId);
    return canceled?.state === 'canceled' ? { job: canceled, replay: false } : null;
  }
  async tombstoneR12Job(jobId, visitorId) {
    const existing = await this.getJob(jobId, visitorId);
    if (!existing) return null;
    // Privacy deletion must win durably before best-effort R2 cleanup. Do not
    // erase an externally submitted request, its reservation, or a free-slot
    // hold: those remain reconciliation evidence and cannot authorize a retry.
    if (existing.state === 'deleted') return existing;
    const now = this.now();
    try {
      await this.atomic([
        this.statement("UPDATE jobs SET state='deleted',phase='terminal',retention_input_object_key=COALESCE(retention_input_object_key,input_object_key),retention_output_object_key=COALESCE(retention_output_object_key,output_object_key),output_object_key=NULL,debit_outcome='zero',retention_deleted_at=NULL,delete_requested_at=COALESCE(delete_requested_at,?),updated_at=? WHERE job_id=? AND visitor_id=? AND state NOT IN ('deleted','expired')", now, now, jobId, visitorId),
      ]);
    } catch (error) {
      if (/constraint/i.test(error.message)) return null;
      throw error;
    }
    return this.getJob(jobId, visitorId);
  }
  async retryR12FailedJob(jobId, visitorId, idempotency = null) {
    const now = this.now(); const path = `/jobs/${jobId}/retry`;
    if (idempotency) {
      const existing = await this.getIdempotency(idempotency, 'POST', path);
      if (existing) {
        let receipt;
        try { receipt = JSON.parse(existing.response_body); } catch { return { conflict: true }; }
        if (receipt?.r12_action !== 'retry' || receipt.job_id !== jobId) return { conflict: true };
        const replay = await this.getJob(jobId, visitorId);
        // The durable retry receipt proves that this key already admitted
        // attempt one. Queue delivery may have advanced the job to processing,
        // success, a confirmed failure, or reconciliation before the client
        // retries after a lost HTTP response. That must remain a read-only
        // replay, not turn into a false conflict or a second outbox attempt.
        return replay && Number(replay.retry_count) === 1 ? { job: replay, replay: true } : { conflict: true };
      }
    }
    const job = await this.first(`SELECT * FROM jobs WHERE job_id=? AND visitor_id=?
      AND catalog_version='r12_20260911' AND spec_version='r12_pixels_v1'
      AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?`, jobId, visitorId, now);
    if (!job) return null;
    if (Number(job.cost_credits) > 0) return this.retryR12PaidFailedJob(job, visitorId, now, idempotency);
    const principal = await this.first(`SELECT p.*, (SELECT job_id FROM jobs WHERE free_principal_id=p.principal_id AND state IN ('queued','processing') LIMIT 1) AS held_job_id
      FROM free_principals p WHERE p.principal_id=? AND p.reconciliation_required=0`, job.free_principal_id);
    if (!principal || !freeEligibility(principal, now).available) return null;
    const statements = [
      ...(idempotency ? [this.statement(`INSERT INTO idempotency_keys(key,method,path,response_body,response_status,expires_at)
        SELECT ?, 'POST', ?, ?, 202, ? WHERE EXISTS(SELECT 1 FROM jobs WHERE job_id=? AND visitor_id=? AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?)`, idempotency, path, JSON.stringify({ r12_action: 'retry', job_id: jobId }), now + 86400, jobId, visitorId, now)] : []),
      this.statement(`INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state)
        SELECT ?,1,'free',?,MIN(?,retention_deadline_at),'pending'
        FROM jobs WHERE job_id=? AND visitor_id=? AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?`, jobId, now + FREE_MIN_QUEUE_SECONDS, now + 86400, jobId, visitorId, now),
      this.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count+1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count<200"),
      this.statement(`UPDATE jobs SET state='queued',phase='waiting',retry_count=1,error_code=NULL,provider_request_id=NULL,provider_status_raw=NULL,updated_at=?
        WHERE job_id=? AND visitor_id=? AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?
          AND NOT EXISTS(SELECT 1 FROM jobs active WHERE active.free_principal_id=jobs.free_principal_id AND active.job_id!=jobs.job_id AND active.state IN ('queued','processing'))`, now, jobId, visitorId, now),
    ];
    try { await this.atomic(statements); }
    catch (error) { if (/constraint/i.test(error.message)) return null; throw error; }
    const retried = await this.getJob(jobId, visitorId);
    return idempotency ? (retried ? { job: retried, replay: false } : null) : retried;
  }
  async retryR12PaidFailedJob(job, visitorId, now = this.now(), idempotency = null) {
    const reservation = await this.getGenerationReservation(job.job_id);
    const allocations = await this.rows('SELECT * FROM generation_allocations WHERE job_id=?', job.job_id);
    if (!reservation || reservation.status !== 'released' || reservation.submission_started || !allocations.length) return null;
    const path = `/jobs/${job.job_id}/retry`;
    const statements = [
      ...(idempotency ? [this.statement(`INSERT INTO idempotency_keys(key,method,path,response_body,response_status,expires_at)
        SELECT ?, 'POST', ?, ?, 202, ? WHERE EXISTS(SELECT 1 FROM jobs WHERE job_id=? AND visitor_id=? AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?)`, idempotency, path, JSON.stringify({ r12_action: 'retry', job_id: job.job_id }), now + 86400, job.job_id, visitorId, now)] : []),
      this.statement(`INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state)
        SELECT ?,1,'paid',?,MIN(?,retention_deadline_at),'pending'
        FROM jobs WHERE job_id=? AND visitor_id=? AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?`, job.job_id, now, now + 86400, job.job_id, visitorId, now),
      this.statement("UPDATE generation_reservations SET status='reserved',submission_started=0,provider_request_id=NULL,attempt_no=1 WHERE job_id=? AND visitor_id=? AND status='released' AND submission_started=0", job.job_id, visitorId),
      this.statement(`UPDATE jobs SET state='queued',phase='waiting',retry_count=1,error_code=NULL,provider_request_id=NULL,provider_status_raw=NULL,updated_at=?
        WHERE job_id=? AND visitor_id=? AND state IN ('failed','timed_out') AND retry_count=0 AND retention_deadline_at>?`, now, job.job_id, visitorId, now),
    ];
    for (const allocation of allocations) {
      const target = this.allocationTable(allocation.source);
      if (!target || !this.isR12Allocation(allocation.source)) return null;
      const eligibility = target.pack
        ? "status='active' AND expires_at>? AND credits_remaining-credits_reserved-credits_job_reserved>=?"
        : 'period_end>? AND credits_remaining-credits_job_reserved>=?';
      statements.splice(2, 0, this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved+? WHERE ${target.id}=? AND visitor_id=? AND ${eligibility}`, allocation.credits, allocation.lot_id, visitorId, ...(target.pack ? [now, allocation.credits] : [now, allocation.credits])));
    }
    try { await this.atomic(statements); }
    catch (error) { if (/constraint/i.test(error.message)) return null; throw error; }
    const retried = await this.getJob(job.job_id, visitorId);
    return idempotency ? (retried ? { job: retried, replay: false } : null) : retried;
  }
  async updateJob(jobIdOrEnvelope, patch = null) {
    // Legacy consumers pass (jobId, patch). Newer generic call sites can pass
    // the current Job envelope directly, or use it solely to carry the id.
    // Normalize both forms at the repository boundary so retention tombstones
    // keep the same terminal protection regardless of caller generation.
    const jobId = typeof jobIdOrEnvelope === 'string' ? jobIdOrEnvelope : jobIdOrEnvelope?.job_id;
    const changes = patch ?? (typeof jobIdOrEnvelope === 'object' ? jobIdOrEnvelope : null);
    if (typeof jobId !== 'string' || !changes || typeof changes !== 'object') return false;
    const keys = Object.keys(changes).filter((key) => ['state','phase','output_object_key','error_code','debit_outcome','retry_count','provider_request_id','provider_status_raw'].includes(key));
    if (!keys.length) return;
    // Cleanup tombstones are terminal. A consumer can discover a missing object
    // after a sweep races its R2 write, but its unknown-outcome fallback must
    // not turn that deleted/expired row back into a processable job.
    await this.run(`UPDATE jobs SET ${keys.map((key) => `${key} = ?`).join(', ')}, updated_at = ? WHERE job_id = ? AND state NOT IN ('deleted','expired')`, ...keys.map((key) => changes[key]), this.now(), jobId);
  }
  async transitionJob(jobId, from, to) {
    const result = await this.run('UPDATE jobs SET state=?,updated_at=? WHERE job_id=? AND state=?', to, this.now(), jobId, from);
    return result?.meta?.changes === 1;
  }
  async persistProviderRequest(jobId, requestId, rawStatus) {
    try {
      await this.atomic([
        this.statement("UPDATE jobs SET provider_request_id=?,provider_status_raw=?,updated_at=? WHERE job_id=? AND state='processing' AND (provider_request_id IS NULL OR provider_request_id=?)", requestId, rawStatus, this.now(), jobId, requestId),
        this.statement("UPDATE generation_reservations SET provider_request_id=? WHERE job_id=? AND submission_started=1 AND status IN ('reserved','unknown') AND (provider_request_id IS NULL OR provider_request_id=?)",requestId,jobId,requestId),
      ]);
      return true;
    } catch(error) { if(/constraint/i.test(error.message)) return false; throw error; }
  }
  async updateProviderStatus(jobId, requestId, rawStatus) {
    const result = await this.run("UPDATE jobs SET provider_status_raw=?,updated_at=? WHERE job_id=? AND provider_request_id=? AND state='processing'", rawStatus, this.now(), jobId, requestId);
    return result?.meta?.changes === 1;
  }
  async claimRetry(jobId, from, to) {
    if(!['failed','timed_out'].includes(from)) return false;
    try {
      await this.atomic([
        this.statement("INSERT INTO audit_events(visitor_id,job_id,event,details,actor,created_at) SELECT visitor_id,job_id,'generation_retry',json_object('previous_request_id',provider_request_id,'previous_status',provider_status_raw),'system',? FROM jobs WHERE job_id=? AND state=? AND retry_count<1 AND EXISTS(SELECT 1 FROM generation_reservations r WHERE r.job_id=jobs.job_id AND r.status='released')",this.now(),jobId,from),
        this.statement('UPDATE jobs SET state=?,retry_count=retry_count+1,provider_request_id=NULL,provider_status_raw=NULL,error_code=NULL,updated_at=? WHERE job_id=? AND state=? AND retry_count<1',to,this.now(),jobId,from),
      ]);
      return true;
    } catch(error) { if(/constraint/i.test(error.message)) return false; throw error; }
  }

  async claimSubscriptionCheckout(visitorId, key, plan) {
    if (!visitorId || !key || !plan) return false;
    // One INSERT arbitrates concurrent requests across Workers. Existing paid,
    // pending and unknown subscription checkouts all fail closed. A canceled or
    // expired account needs explicit provider reconciliation before a new sale;
    // a local timer is not proof that a renewable checkout cannot still pay.
    const inserted = await this.run(`INSERT INTO subscription_checkout_guards(visitor_id,idempotency_key,plan,created_at)
      SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM r12_subscriptions t WHERE visitor_id=? AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence e WHERE e.kind='r12_subscription' AND e.resource_id=t.subscription_id AND e.visitor_id=t.visitor_id))
      AND NOT EXISTS(SELECT 1 FROM subscriptions t WHERE visitor_id=? AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence e WHERE e.kind='legacy_subscription' AND e.resource_id=t.id AND e.visitor_id=t.visitor_id))
      AND NOT EXISTS(SELECT 1 FROM r12_checkout_sessions t WHERE visitor_id=? AND mode='subscription' AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence e WHERE e.kind='r12_checkout' AND e.resource_id=t.session_id AND e.visitor_id=t.visitor_id))
      AND NOT EXISTS(SELECT 1 FROM stripe_checkout_sessions t WHERE visitor_id=? AND mode='subscription' AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence e WHERE e.kind='legacy_checkout' AND e.resource_id=t.session_id AND e.visitor_id=t.visitor_id))
      ON CONFLICT(visitor_id) DO NOTHING`, visitorId,key,plan,this.now(),visitorId,visitorId,visitorId,visitorId);
    const guard = await this.first('SELECT idempotency_key,plan FROM subscription_checkout_guards WHERE visitor_id=?', visitorId);
    return Boolean(inserted?.meta?.changes === 1 && guard && guard.idempotency_key === key && guard.plan === plan);
  }
  async bindSubscriptionCheckoutSession(visitorId, key, sessionId) {
    if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId || '')) return false;
    const result = await this.run(`UPDATE subscription_checkout_guards SET session_id=? WHERE visitor_id=? AND idempotency_key=? AND (session_id IS NULL OR session_id=?)`,sessionId,visitorId,key,sessionId);
    return result?.meta?.changes === 1;
  }
  async reconcileSubscriptionCheckout(visitorId, stripe) {
    if (typeof stripe?.confirmSubscriptionTerminal !== 'function') return false;
    const guard = await this.first('SELECT * FROM subscription_checkout_guards WHERE visitor_id=?',visitorId);
    const resources = await this.rows(`SELECT 'r12_checkout' AS kind,session_id AS id,visitor_id AS visitorId,plan,price_id AS priceId,NULL AS customerId FROM r12_checkout_sessions WHERE visitor_id=? AND mode='subscription'
      UNION ALL SELECT 'legacy_checkout',session_id,visitor_id,plan_key,price_id,NULL FROM stripe_checkout_sessions WHERE visitor_id=? AND mode='subscription'
      UNION ALL SELECT 'r12_subscription',subscription_id,visitor_id,plan,price_id,customer_id FROM r12_subscriptions WHERE visitor_id=?
      UNION ALL SELECT 'legacy_subscription',id,visitor_id,plan_key,price_id,customer_id FROM subscriptions WHERE visitor_id=?`,visitorId,visitorId,visitorId,visitorId);
    // Bounded read-only reconciliation. Never infer a missing provider session
    // from elapsed time or the absence of an invoice/webhook.
    let providerReads = 0;
    let sessionId = guard?.session_id;
    if (guard && !sessionId) {
      const receipt = await this.first("SELECT response_body FROM idempotency_keys WHERE key=? AND method='POST' AND path='/billing/checkout'",`${visitorId}:checkout:${guard.idempotency_key}`);
      try { sessionId = JSON.parse(receipt?.response_body || 'null')?.session_id; } catch { return false; }
    }
    if (guard && (!sessionId || !resources.some(r=>r.id===sessionId && r.plan===guard.plan && r.kind.endsWith('_checkout')))) return false;
    const proofs = [];
    try {
      for (const r of resources) {
        const prior = await this.first('SELECT resource_id FROM subscription_terminal_evidence WHERE kind=? AND resource_id=? AND visitor_id=?',r.kind,r.id,visitorId);
        if (!prior && (++providerReads > 100 || !(await stripe.confirmSubscriptionTerminal(r)))) return false;
        if (!prior) proofs.push(r);
      }
    } catch { return false; }
    const statements = [];
    if (guard) statements.push(this.statement('UPDATE subscription_checkout_guards SET created_at=created_at WHERE visitor_id=? AND idempotency_key=? AND plan=? AND session_id IS ?',visitorId,guard.idempotency_key,guard.plan,guard.session_id));
    for (const r of proofs) {
      statements.push(this.statement(`INSERT INTO subscription_terminal_evidence(kind,resource_id,visitor_id,verified_at) VALUES(?,?,?,?) ON CONFLICT(kind,resource_id) DO UPDATE SET verified_at=excluded.verified_at WHERE subscription_terminal_evidence.visitor_id=excluded.visitor_id`,r.kind,r.id,visitorId,this.now()));
      if (r.kind==='r12_subscription') statements.push(this.statement("UPDATE r12_subscriptions SET status='canceled',updated_at=? WHERE subscription_id=? AND visitor_id=? AND price_id=? AND plan=?",this.now(),r.id,visitorId,r.priceId,r.plan));
    }
    if (guard) statements.push(this.statement('DELETE FROM subscription_checkout_guards WHERE visitor_id=? AND idempotency_key=? AND plan=? AND session_id IS ?',visitorId,guard.idempotency_key,guard.plan,guard.session_id));
    try { if (statements.length) await this.atomic(statements); return true; } catch { return false; }
  }
  async getBillingCustomer(visitorId) { return await this.first("SELECT customer_id FROM r12_subscriptions WHERE visitor_id=? AND customer_id IS NOT NULL ORDER BY (status='active') DESC,updated_at DESC,created_at DESC,subscription_id DESC LIMIT 1", visitorId) || this.first('SELECT customer_id FROM subscriptions WHERE visitor_id=? AND customer_id IS NOT NULL', visitorId); }
  async getR12PriceRegistry(plan) {
    return this.first("SELECT * FROM catalog_price_registry WHERE catalog_version='r12_20260911' AND plan=? AND spec_version='r12_pixels_v1'", plan);
  }
  async findR12SubscriptionCheckout({ visitorId, plan, priceId } = {}) {
    if (!visitorId || !plan || !priceId) return null;
    const row = await this.first("SELECT * FROM r12_checkout_sessions WHERE visitor_id=? AND plan=? AND price_id=? AND mode='subscription' AND catalog_version='r12_20260911' AND spec_version='r12_pixels_v1' ORDER BY created_at DESC LIMIT 1", visitorId, plan, priceId);
    return row ? { sessionId: row.session_id, visitorId: row.visitor_id, plan: row.plan, priceId: row.price_id, mode: row.mode, catalogVersion: row.catalog_version, specVersion: row.spec_version, amountCents: row.amount_cents, credits: row.credits, currency: row.currency } : null;
  }
  async recordStripeCheckoutSession(session, identity) {
    if (!session?.session_id || !identity?.visitorId || !identity?.plan || !identity?.priceId || !['payment','subscription'].includes(identity.mode)) return false;
    const r12 = identity.catalogVersion === 'r12_20260911';
    if (r12 && (!identity.specVersion || !Number.isSafeInteger(identity.amountCents) || !Number.isSafeInteger(identity.credits) || identity.currency !== 'usd')) return false;
    if (r12) {
      const inserted = await this.run("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(session_id) DO NOTHING", session.session_id, identity.visitorId, identity.plan, identity.priceId, identity.mode, identity.catalogVersion, identity.specVersion, identity.amountCents, identity.credits, identity.currency, this.now());
      if (inserted?.meta?.changes === 1) return true;
      const existing = await this.first('SELECT * FROM r12_checkout_sessions WHERE session_id=?', session.session_id);
      return Boolean(existing && existing.visitor_id === identity.visitorId && existing.plan === identity.plan && existing.price_id === identity.priceId && existing.mode === identity.mode && existing.catalog_version === identity.catalogVersion && existing.spec_version === identity.specVersion && existing.amount_cents === identity.amountCents && existing.credits === identity.credits && existing.currency === identity.currency);
    }
    const result = await this.run("INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at,catalog_version,spec_version,amount_cents,credits,currency) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(session_id) DO NOTHING", session.session_id, identity.visitorId, identity.plan, identity.priceId, identity.mode, this.now(), r12 ? identity.catalogVersion : null, r12 ? identity.specVersion : null, r12 ? identity.amountCents : null, r12 ? identity.credits : null, r12 ? identity.currency : null);
    if (result?.meta?.changes === 1) return true;
    const existing = await this.first('SELECT session_id,visitor_id,plan_key,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency FROM stripe_checkout_sessions WHERE session_id=?', session.session_id);
    return Boolean(existing && existing.visitor_id === identity.visitorId && existing.plan_key === identity.plan && existing.price_id === identity.priceId && existing.mode === identity.mode && (!r12 || (existing.catalog_version === identity.catalogVersion && existing.spec_version === identity.specVersion && existing.amount_cents === identity.amountCents && existing.credits === identity.credits && existing.currency === identity.currency)));
  }
  async getStripeCheckoutSession(sessionId) {
    if (typeof sessionId !== 'string') return null;
    const r12 = await this.first('SELECT * FROM r12_checkout_sessions WHERE session_id=?', sessionId);
    if (r12) return { sessionId: r12.session_id, visitorId: r12.visitor_id, plan: r12.plan, priceId: r12.price_id, mode: r12.mode, catalogVersion: r12.catalog_version, specVersion: r12.spec_version, amountCents: r12.amount_cents, credits: r12.credits, currency: r12.currency };
    const row = await this.first('SELECT session_id,visitor_id,plan_key,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency FROM stripe_checkout_sessions WHERE session_id=?', sessionId);
    if (!row) return null;
    return { sessionId: row.session_id, visitorId: row.visitor_id, plan: row.plan_key, priceId: row.price_id, mode: row.mode, ...(row.catalog_version ? { catalogVersion: row.catalog_version, specVersion: row.spec_version, amountCents: row.amount_cents, credits: row.credits, currency: row.currency } : {}) };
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
    if (!Number.isSafeInteger(credits) || credits<=0 || !Number.isSafeInteger(identity.periodStart) || !Number.isSafeInteger(identity.periodEnd) || identity.periodEnd<=identity.periodStart) return false;
    const snapshot = await this.ledgerSnapshot(identity.visitorId);
    if (!snapshot || snapshot.reconciliation) return false;
    const duplicate = await this.first('SELECT invoice_id FROM subscription_credit_periods WHERE invoice_id=? OR (subscription_id=? AND period_end>=?)', identity.invoiceId, identity.subscriptionId, identity.periodEnd);
    if (duplicate) return false;
    const visitor = await this.first('SELECT visitor_id,subscription_id FROM visitors WHERE visitor_id=?', identity.visitorId);
    if (!visitor || (visitor.subscription_id && visitor.subscription_id !== identity.subscriptionId)) return false;
    const existing = await this.first('SELECT id,visitor_id,customer_id FROM subscriptions WHERE id=? OR visitor_id=? OR customer_id=? LIMIT 1', identity.subscriptionId, identity.visitorId, identity.customerId);
    if (existing && (existing.id !== identity.subscriptionId || existing.visitor_id !== identity.visitorId || (existing.customer_id && existing.customer_id !== identity.customerId))) return false;
    const now = this.now();
    const statements = [
      this.statement("UPDATE visitors SET subscription_id=?,updated_at=? WHERE visitor_id=? AND reconciliation_required=0 AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", identity.subscriptionId, now, identity.visitorId, event.id, claimToken),
      this.statement(`INSERT INTO subscriptions(id,visitor_id,price_id,status,customer_id,plan_key,credits_refresh,current_period_start,current_period_end,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(id) DO UPDATE SET price_id=excluded.price_id,status=excluded.status,customer_id=excluded.customer_id,plan_key=excluded.plan_key,credits_refresh=excluded.credits_refresh,current_period_start=excluded.current_period_start,current_period_end=excluded.current_period_end,updated_at=excluded.updated_at WHERE subscriptions.visitor_id=excluded.visitor_id AND (subscriptions.customer_id IS NULL OR subscriptions.customer_id=excluded.customer_id) AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)`, identity.subscriptionId, identity.visitorId, identity.priceId, 'active', identity.customerId, identity.plan, credits, identity.periodStart, identity.periodEnd, now, now, event.id, claimToken, event.id, claimToken),
      this.statement(`INSERT INTO stripe_payment_links(invoice_id,visitor_id,customer_id,subscription_id,payment_intent_id,charge_id,created_at,updated_at) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(invoice_id) DO UPDATE SET payment_intent_id=COALESCE(excluded.payment_intent_id,stripe_payment_links.payment_intent_id),charge_id=COALESCE(excluded.charge_id,stripe_payment_links.charge_id),updated_at=excluded.updated_at WHERE stripe_payment_links.visitor_id=excluded.visitor_id AND stripe_payment_links.customer_id=excluded.customer_id AND stripe_payment_links.subscription_id=excluded.subscription_id AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)`, identity.invoiceId, identity.visitorId, identity.customerId, identity.subscriptionId, identity.paymentIntentId, identity.chargeId, now, now, event.id, claimToken, event.id, claimToken),
      this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?", now, event.id, claimToken),
    ];
    statements.splice(2,0,this.statement('INSERT INTO subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM subscription_credit_periods WHERE subscription_id=? AND period_end>=?)', `period_${identity.invoiceId}`,identity.invoiceId,identity.subscriptionId,identity.visitorId,identity.periodStart,identity.periodEnd,credits,credits,identity.subscriptionId,identity.periodEnd));
    statements.unshift(this.bookGuardStatement(identity.visitorId));
    statements.push(this.cacheStatement(identity.visitorId));
    await this.atomic(statements);
    return true;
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
    await this.atomic(statements);
    return true;
  }
  async applyR12StripePack(event, identity, claimToken) {
    if (!claimToken || !identity?.sessionId || identity.catalogVersion !== 'r12_20260911' || identity.specVersion !== 'r12_pixels_v1' || typeof this.db.batch !== 'function') return false;
    const checkout = await this.getStripeCheckoutSession(identity.sessionId);
    if (!checkout || checkout.catalogVersion !== identity.catalogVersion || checkout.specVersion !== identity.specVersion || checkout.visitorId !== identity.visitorId || checkout.plan !== identity.plan || checkout.priceId !== identity.priceId || checkout.mode !== 'payment' || checkout.credits !== identity.credits || checkout.amountCents !== identity.amountCents) return false;
    if (await this.first('SELECT session_id FROM r12_stripe_pack_purchases WHERE session_id=? OR payment_intent_id=? LIMIT 1', identity.sessionId, identity.paymentIntentId)) return false;
    const now = this.now(); const lotId = `r12_lot_${identity.sessionId}`;
    await this.atomic([
      this.bookGuardStatement(identity.visitorId),
      this.statement("UPDATE visitors SET credits_balance=credits_balance,updated_at=? WHERE visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", now, identity.visitorId, event.id, claimToken),
      this.statement("INSERT INTO r12_stripe_pack_purchases(session_id,visitor_id,plan,price_id,credits_granted,customer_id,payment_intent_id,stripe_event_id,created_at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", identity.sessionId,identity.visitorId,identity.plan,identity.priceId,identity.credits,identity.customerId,identity.paymentIntentId,event.id,now,event.id,claimToken),
      this.statement("INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,refunded_minor,status,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,0,0,0,0,'active',? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",lotId,identity.sessionId,identity.visitorId,now,packExpirySeconds(now,identity.plan),identity.paymentIntentId,identity.amountCents,'usd',identity.credits,identity.credits,now,event.id,claimToken),
      this.statement("UPDATE r12_checkout_sessions SET fulfilled_at=? WHERE session_id=? AND visitor_id=? AND fulfilled_at IS NULL AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",now,identity.sessionId,identity.visitorId,event.id,claimToken),
      this.cacheStatement(identity.visitorId),
      this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?",now,event.id,claimToken),
    ]);
    return true;
  }
  async applyR12StripeInvoice(event, identity, claimToken) {
    if (!claimToken || !identity?.invoiceId || identity.catalogVersion !== 'r12_20260911' || identity.specVersion !== 'r12_pixels_v1' || typeof this.db.batch !== 'function') return false;
    const checkout = await this.getStripeCheckoutSession(identity.checkoutSessionId || identity.sessionId);
    if (!checkout || checkout.mode !== 'subscription' || checkout.catalogVersion !== identity.catalogVersion || checkout.specVersion !== identity.specVersion || checkout.visitorId !== identity.visitorId || checkout.plan !== identity.plan || checkout.priceId !== identity.priceId || checkout.credits !== identity.credits || checkout.amountCents !== identity.amountCents) return false;
    // A renewal is strictly monotonic for a subscription. Besides the exact
    // invoice/period uniqueness constraints, reject an older or overlapping
    // period replay after a later period has already been granted. This keeps
    // out-of-order Stripe delivery from minting a second historical grant.
    const duplicate = await this.first('SELECT invoice_id FROM r12_subscription_credit_periods WHERE invoice_id=? OR (subscription_id=? AND period_end>=?)', identity.invoiceId, identity.subscriptionId, identity.periodEnd);
    if (duplicate) return false;
    const retired = await this.first("SELECT resource_id FROM subscription_terminal_evidence WHERE kind='r12_subscription' AND resource_id=?",identity.subscriptionId);
    if (retired) return false; // Late invoices cannot reactivate a provider-confirmed ended subscription.
    const existing = await this.first('SELECT * FROM r12_subscriptions WHERE subscription_id=?',identity.subscriptionId);
    if (existing && (existing.visitor_id !== identity.visitorId || existing.customer_id !== identity.customerId || existing.catalog_version !== identity.catalogVersion || existing.spec_version !== identity.specVersion || existing.price_id !== identity.priceId || existing.plan !== identity.plan)) return false;
    const other = await this.first(`SELECT subscription_id FROM r12_subscriptions s WHERE subscription_id<>? AND (visitor_id=? OR customer_id=?) AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence e WHERE e.kind='r12_subscription' AND e.resource_id=s.subscription_id AND e.visitor_id=s.visitor_id) LIMIT 1`,identity.subscriptionId,identity.visitorId,identity.customerId);
    if (other) return false;
    const now = this.now(); const periodId = `r12_period_${identity.invoiceId}`;
    try {
      await this.atomic([
        this.statement('UPDATE r12_checkout_sessions SET fulfilled_at=COALESCE(fulfilled_at,?) WHERE session_id=?',now,identity.checkoutSessionId || identity.sessionId),
        this.bookGuardStatement(identity.visitorId),
        // Fence every pre-read invariant inside the same financial transaction.
        // atomic() asserts changes()=1 immediately; a retired/newer/other grant
        // wins by making this UPDATE a no-op and rolls back the entire batch.
        this.statement(`UPDATE visitors SET updated_at=updated_at WHERE visitor_id=?
          AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence WHERE kind='r12_subscription' AND resource_id=?)
          AND NOT EXISTS(SELECT 1 FROM r12_subscription_credit_periods WHERE invoice_id=? OR (subscription_id=? AND period_end>?))
          AND NOT EXISTS(SELECT 1 FROM r12_subscriptions s WHERE s.subscription_id<>? AND (s.visitor_id=? OR s.customer_id=?) AND NOT EXISTS(SELECT 1 FROM subscription_terminal_evidence e WHERE e.kind='r12_subscription' AND e.resource_id=s.subscription_id AND e.visitor_id=s.visitor_id))`, identity.visitorId,identity.subscriptionId,identity.invoiceId,identity.subscriptionId,identity.periodStart,identity.subscriptionId,identity.visitorId,identity.customerId),
        this.statement("INSERT INTO r12_subscriptions(subscription_id,visitor_id,customer_id,price_id,plan,catalog_version,spec_version,status,current_period_start,current_period_end,created_at,updated_at) SELECT ?,?,?,?,?,?,?,'active',?,?,?,? WHERE EXISTS(SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(subscription_id) DO UPDATE SET status='active',current_period_start=excluded.current_period_start,current_period_end=excluded.current_period_end,updated_at=excluded.updated_at WHERE r12_subscriptions.visitor_id=excluded.visitor_id AND r12_subscriptions.customer_id=excluded.customer_id AND r12_subscriptions.price_id=excluded.price_id AND r12_subscriptions.plan=excluded.plan AND r12_subscriptions.catalog_version=excluded.catalog_version AND r12_subscriptions.spec_version=excluded.spec_version", identity.subscriptionId,identity.visitorId,identity.customerId,identity.priceId,identity.plan,identity.catalogVersion,identity.specVersion,identity.periodStart,identity.periodEnd,now,now,event.id,claimToken),
        this.statement("INSERT INTO r12_subscription_credit_periods(period_id,invoice_id,subscription_id,visitor_id,period_start,period_end,credits_granted,credits_remaining,catalog_version,spec_version,payment_intent_id,charge_id,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", periodId,identity.invoiceId,identity.subscriptionId,identity.visitorId,identity.periodStart,identity.periodEnd,identity.credits,identity.credits,identity.catalogVersion,identity.specVersion,identity.paymentIntentId || null,identity.chargeId || null,now,event.id,claimToken),
        this.statement("INSERT INTO r12_stripe_payment_links(invoice_id,visitor_id,customer_id,subscription_id,payment_intent_id,charge_id,created_at,updated_at) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", identity.invoiceId,identity.visitorId,identity.customerId,identity.subscriptionId,identity.paymentIntentId || null,identity.chargeId || null,now,now,event.id,claimToken),
        this.statement("UPDATE visitors SET credits_balance=credits_balance,updated_at=? WHERE visitor_id=? AND EXISTS(SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",now,identity.visitorId,event.id,claimToken),
        this.cacheStatement(identity.visitorId),
        this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?",now,event.id,claimToken),
      ]); return true;
    } catch (error) { if (/constraint/i.test(error.message)) return false; throw error; }
  }
  async expirePackLots(now = this.now(), limit = 100) { const result = await this.run("UPDATE pack_credit_lots SET status='expired' WHERE lot_id IN (SELECT lot_id FROM pack_credit_lots WHERE status='active' AND expires_at<=? ORDER BY expires_at LIMIT ?)", now, Math.max(1, Math.min(100, limit))); return result?.meta?.changes || 0; }

  async applyStripeRiskEvent(event, until, claimToken) {
    if (!claimToken || typeof this.db.batch !== 'function' || !['charge.refunded','charge.dispute.created'].includes(event.type)) return false;
    const object = event.data?.object || {};
    const charge = object.charge && typeof object.charge === 'object' ? object.charge : object;
    const objectId = (value) => typeof value === 'object' && value ? value.id : value;
    const paymentIntentId = objectId(charge.payment_intent) || objectId(object.payment_intent) || null;
    const chargeId = (typeof object.charge === 'string' ? object.charge : charge.id) || object.id || null;
    const customerId = objectId(charge.customer) || objectId(object.customer) || null;
    if (!paymentIntentId && !chargeId) return false;
    const links = await this.rows(`SELECT 'subscription' AS source,invoice_id AS source_id,visitor_id,customer_id,payment_intent_id,charge_id FROM stripe_payment_links WHERE payment_intent_id=? OR charge_id=?
      UNION ALL SELECT 'pack' AS source,session_id AS source_id,visitor_id,customer_id,payment_intent_id,charge_id FROM stripe_pack_purchases WHERE payment_intent_id=? OR charge_id=?
      UNION ALL SELECT 'r12_subscription' AS source,invoice_id AS source_id,visitor_id,customer_id,payment_intent_id,charge_id FROM r12_stripe_payment_links WHERE payment_intent_id=? OR charge_id=?
      UNION ALL SELECT 'r12_pack' AS source,session_id AS source_id,visitor_id,customer_id,payment_intent_id,NULL AS charge_id FROM r12_stripe_pack_purchases WHERE payment_intent_id=?`,paymentIntentId,chargeId,paymentIntentId,chargeId,paymentIntentId,chargeId,paymentIntentId);
    if(links.length!==1) return false;
    const link=links[0];
    if ((customerId && link.customer_id !== customerId) || (paymentIntentId && link.payment_intent_id && paymentIntentId!==link.payment_intent_id) || (chargeId && link.charge_id && chargeId!==link.charge_id)) return false;
    const now = this.now();
    const action = event.type === 'charge.refunded' ? 'refund_freeze' : 'dispute_freeze';
    const statements = [
      this.statement("UPDATE visitors SET billing_risk_blocked=1,updated_at=? WHERE visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", now, link.visitor_id, event.id, claimToken),
      link.source==='pack'
        ? this.statement("UPDATE stripe_pack_purchases SET charge_id=COALESCE(charge_id,?) WHERE session_id=? AND visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",chargeId,link.source_id,link.visitor_id,event.id,claimToken)
        : link.source==='r12_pack'
          ? this.statement("UPDATE r12_pack_credit_lots SET status='disputed' WHERE session_id=? AND visitor_id=? AND status IN ('active','refund_pending') AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",link.source_id,link.visitor_id,event.id,claimToken)
        : this.statement("UPDATE stripe_payment_links SET charge_id=COALESCE(charge_id,?),updated_at=? WHERE invoice_id=? AND visitor_id=? AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",chargeId,now,link.source_id,link.visitor_id,event.id,claimToken),
      this.statement("INSERT INTO audit_events(visitor_id,event,details,actor,created_at,stripe_event_id) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)", link.visitor_id, 'webhook', JSON.stringify({ type: event.type, event_id: event.id, action, source:link.source, source_id:link.source_id }), 'stripe', now, event.id, event.id, claimToken),
      this.statement("UPDATE stripe_events SET processed_at=?,result='applied',state='applied',last_error_at=NULL,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?", now, event.id, claimToken),
    ];
    await this.atomic(statements);
    return true;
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
  // New R12 writes bind an idempotency key to an authenticated owner and a
  // canonical request hash. The historical key/method/path primary key remains
  // intact, but an old/unbound receipt is never permitted to replay a new R12
  // financial or queue-admission intent.
  async claimR12Idempotency({ key, method, path, ownerId, bodySha256, catalogVersion = 'r12_20260911', specVersion = 'r12_pixels_v1', status = 202, ttl = 86400 } = {}) {
    if (![key, method, path, ownerId, bodySha256].every((value) => typeof value === 'string' && value.length > 0)) return { conflict: true };
    const current = await this.first('SELECT * FROM idempotency_keys WHERE key=? AND method=? AND path=? AND expires_at>?', key, method, path, this.now());
    if (current) {
      if (current.owner_id !== ownerId || current.body_sha256 !== bodySha256 || current.catalog_version !== catalogVersion || current.spec_version !== specVersion) return { conflict: true };
      try { return { existing: JSON.parse(current.response_body), status: current.response_status, inserted: false }; }
      catch { return { conflict: true }; }
    }
    const inserted = await this.run(`INSERT OR IGNORE INTO idempotency_keys(key,method,path,response_body,response_status,expires_at,owner_id,body_sha256,catalog_version,spec_version)
      VALUES(?,?,?,?,?,?,?,?,?,?)`, key, method, path, JSON.stringify({ pending: true }), status, this.now() + ttl, ownerId, bodySha256, catalogVersion, specVersion);
    const claimed = await this.first('SELECT * FROM idempotency_keys WHERE key=? AND method=? AND path=? AND expires_at>?', key, method, path, this.now());
    if (!claimed || claimed.owner_id !== ownerId || claimed.body_sha256 !== bodySha256 || claimed.catalog_version !== catalogVersion || claimed.spec_version !== specVersion) return { conflict: true };
    try { return { existing: JSON.parse(claimed.response_body), status: claimed.response_status, inserted: inserted?.meta?.changes === 1 }; }
    catch { return { conflict: true }; }
  }
  async putIdempotency(key, method, path, body, status = 202, ttl = 86400) {
    return this.run('INSERT OR IGNORE INTO idempotency_keys(key,method,path,response_body,response_status,expires_at) VALUES(?,?,?,?,?,?)', key, method, path, JSON.stringify(body), status, this.now() + ttl);
  }
  async getIdempotency(key, method, path) { return this.first('SELECT * FROM idempotency_keys WHERE key=? AND method=? AND path=? AND expires_at>?', key, method, path, this.now()); }
  async releaseIdempotency(key, method, path) { return this.run('DELETE FROM idempotency_keys WHERE key=? AND method=? AND path=? AND response_body=?', key, method, path, JSON.stringify({ pending: true })); }
  async recordAudit(event, input = {}) { const { visitorId = null, jobId = null, actor = 'system', ...details } = input; return this.run('INSERT INTO audit_events(visitor_id,job_id,event,details,actor,created_at) VALUES(?,?,?,?,?,?)', visitorId, jobId, event, JSON.stringify(details), actor, this.now()); }
  async saveContact(message) { return this.run('INSERT INTO support_messages(id,visitor_id,topic,name,email,message,created_at) VALUES(?,?,?,?,?,?,?)', message.id, message.visitor_id, message.topic, message.name ?? null, message.email, message.message, this.now()); }
  async deleteJobCascade(jobId, visitorId) { await this.run("UPDATE jobs SET state='deleted',updated_at=? WHERE job_id=? AND visitor_id=?", this.now(), jobId, visitorId); await this.recordAudit('deletion', { visitorId, jobId, details: { reason: 'deletion' }, actor: 'user' }); }

}
