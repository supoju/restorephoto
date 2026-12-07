import { operatingReserve,operatingJobReserve,budgetLimitSql } from './operating-budget.js';
import { ALL_CREDIT_PLAN_CATALOG } from '../restoration-offers.js';
// D1 batch is atomic only for SQL errors. Assert every conditional mutation's
// affected row count INSIDE that batch, not after it has already committed.
export class EntitlementLedger {
  allocationTable(source) {
    if (source === 'pack') return { table: 'pack_credit_lots', id: 'lot_id', pack: true };
    if (source === 'subscription') return { table: 'subscription_credit_periods', id: 'period_id', pack: false };
    if (source === 'r12_pack') return { table: 'r12_pack_credit_lots', id: 'lot_id', pack: true };
    if (source === 'r12_subscription') return { table: 'r12_subscription_credit_periods', id: 'period_id', pack: false };
    return null;
  }
  isR12Allocation(source) { return source === 'r12_pack' || source === 'r12_subscription'; }
  async claimRefundSubmission(refundId,visitorId) {
    const r12 = await this.first('SELECT refund_id FROM r12_pack_refund_requests WHERE refund_id=? AND visitor_id=?', refundId, visitorId);
    if (r12) {
      const result = await this.run("UPDATE r12_pack_refund_requests SET status='unknown',updated_at=? WHERE refund_id=? AND visitor_id=? AND status='reserved'",this.now(),refundId,visitorId);
      return result?.meta?.changes===1;
    }
    const result=await this.run("UPDATE pack_refund_requests SET status='unknown',updated_at=? WHERE refund_id=? AND visitor_id=? AND status='reserved'",this.now(),refundId,visitorId);
    return result?.meta?.changes===1;
  }
  async getRefundRequest(refundId, visitorId) {
    const r12 = await this.first('SELECT r.*,p.payment_intent_id FROM r12_pack_refund_requests r JOIN r12_pack_credit_lots p ON p.lot_id=r.lot_id WHERE r.refund_id=? AND r.visitor_id=?',refundId,visitorId);
    if (r12) return {...r12,refundId:r12.refund_id,lotId:r12.lot_id,paymentIntentId:r12.payment_intent_id,amountMinor:r12.amount_minor,refundableCredits:r12.refundable_credits,stripeRefundId:r12.stripe_refund_id,idempotencyKey:r12.idempotency_key,isR12:true};
    const row=await this.first('SELECT r.*,p.payment_intent_id FROM pack_refund_requests r JOIN pack_credit_lots p ON p.lot_id=r.lot_id WHERE refund_id=? AND r.visitor_id=?',refundId,visitorId);
    return row ? {...row,refundId:row.refund_id,lotId:row.lot_id,paymentIntentId:row.payment_intent_id,amountMinor:row.amount_minor,refundableCredits:row.refundable_credits,stripeRefundId:row.stripe_refund_id,idempotencyKey:row.idempotency_key} : null;
  }
  async refundQuote(lotId,visitorId) {
    // R12 and legacy lots are separate ledgers. A colliding opaque lot ID must
    // never fall through from an ineligible R12 lot to a legacy refund source.
    const r12=await this.first("SELECT * FROM r12_pack_credit_lots WHERE lot_id=? AND visitor_id=?",lotId,visitorId);
    if (r12) {
      if (r12.status !== 'active' || r12.expires_at<=this.now() || r12.credits_reserved!==0 || r12.credits_job_reserved!==0 || !r12.credits_remaining) return null;
      return {lotId,paymentIntentId:r12.payment_intent_id,refundableCredits:r12.credits_remaining,amountMinor:Math.floor(r12.amount_paid_minor*r12.credits_remaining/r12.credits_granted),isR12:true};
    }
    const s=await this.ledgerSnapshot(visitorId);
    if(!s || s.reconciliation) return null;
    const p=s.packs.find(p=>p.lot_id===lotId && p.status==='active' && p.expires_at>this.now() && p.credits_reserved===0 && p.credits_job_reserved===0);
    if(!p || !p.credits_remaining) return null;
    return {lotId,paymentIntentId:p.payment_intent_id,refundableCredits:p.credits_remaining,amountMinor:Math.floor(p.amount_paid_minor*p.credits_remaining/p.credits_granted)};
  }
  async reserveRefund(lotId,visitorId,refundId,idempotencyKey=refundId) {
    const existing=await this.getRefundRequest(refundId,visitorId);
    if(existing) return existing.lotId===lotId ? existing : null;
    const quote=await this.refundQuote(lotId,visitorId);
    if(!quote || quote.amountMinor<=0) return null;
    if (quote.isR12) {
      await this.atomic([
        this.statement("UPDATE r12_pack_credit_lots SET status='refund_pending',credits_reserved=? WHERE lot_id=? AND visitor_id=? AND status='active' AND credits_reserved=0 AND credits_job_reserved=0 AND credits_remaining=? AND expires_at>?",quote.refundableCredits,lotId,visitorId,quote.refundableCredits,this.now()),
        this.statement("INSERT INTO r12_pack_refund_requests(refund_id,lot_id,visitor_id,refundable_credits,amount_minor,idempotency_key,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'reserved',?,?)",refundId,lotId,visitorId,quote.refundableCredits,quote.amountMinor,idempotencyKey,this.now(),this.now()),
      ]);
      return this.getRefundRequest(refundId,visitorId);
    }
    await this.atomic([
      this.statement("UPDATE pack_credit_lots SET status='refund_pending',credits_reserved=? WHERE lot_id=? AND visitor_id=? AND status='active' AND credits_reserved=0 AND credits_job_reserved=0 AND credits_remaining=? AND expires_at>?",quote.refundableCredits,lotId,visitorId,quote.refundableCredits,this.now()),
      this.statement("INSERT INTO pack_refund_requests(refund_id,lot_id,visitor_id,refundable_credits,amount_minor,idempotency_key,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'reserved',?,?)",refundId,lotId,visitorId,quote.refundableCredits,quote.amountMinor,idempotencyKey,this.now(),this.now()),
    ]);
    return this.getRefundRequest(refundId,visitorId);
  }
  async finalizeRefund(refundId,stripeRefundId,status='unknown') {
    const r12=await this.first('SELECT * FROM r12_pack_refund_requests WHERE refund_id=?',refundId);
    if (r12) {
      if (r12.stripe_refund_id && stripeRefundId && r12.stripe_refund_id!==stripeRefundId) return false;
      if(['succeeded','failed'].includes(r12.status)) return r12.status===status;
      const confirmed=['succeeded','failed'].includes(status) && typeof stripeRefundId==='string' && stripeRefundId.length>0;
      if(!confirmed) {
        await this.run("UPDATE r12_pack_refund_requests SET stripe_refund_id=COALESCE(stripe_refund_id,?),status=?,updated_at=? WHERE refund_id=? AND status IN ('reserved','pending','unknown')",stripeRefundId||null,status==='pending'?'pending':'unknown',this.now(),refundId);
        return true;
      }
      const statements=[this.statement("UPDATE r12_pack_refund_requests SET stripe_refund_id=COALESCE(stripe_refund_id,?),status=?,updated_at=? WHERE refund_id=? AND status IN ('reserved','pending','unknown')",stripeRefundId,status,this.now(),refundId)];
      if(status==='succeeded') {
        statements.push(this.statement("UPDATE r12_pack_credit_lots SET credits_remaining=credits_remaining-?,credits_refunded=credits_refunded+?,refunded_minor=refunded_minor+?,credits_reserved=0,status='refunded' WHERE lot_id=? AND credits_reserved=? AND status='refund_pending'",r12.refundable_credits,r12.refundable_credits,r12.amount_minor,r12.lot_id,r12.refundable_credits));
        statements.push(this.statement('UPDATE visitors SET credits_balance=credits_balance-?,updated_at=? WHERE visitor_id=? AND credits_balance>=?',r12.refundable_credits,this.now(),r12.visitor_id,r12.refundable_credits));
      } else statements.push(this.statement("UPDATE r12_pack_credit_lots SET credits_reserved=0,status=CASE WHEN expires_at>? THEN 'active' ELSE 'expired' END WHERE lot_id=? AND status='refund_pending' AND credits_reserved=?",this.now(),r12.lot_id,r12.refundable_credits));
      await this.atomic(statements); return true;
    }
    const row=await this.first('SELECT * FROM pack_refund_requests WHERE refund_id=?',refundId);
    if(!row || (row.stripe_refund_id && stripeRefundId && row.stripe_refund_id!==stripeRefundId)) return false;
    if(['succeeded','failed'].includes(row.status)) return row.status===status;
    const confirmed=['succeeded','failed'].includes(status) && typeof stripeRefundId==='string' && stripeRefundId.length>0;
    if(!confirmed) {
      await this.run("UPDATE pack_refund_requests SET stripe_refund_id=COALESCE(stripe_refund_id,?),status=?,updated_at=? WHERE refund_id=? AND status IN ('reserved','pending','unknown')",stripeRefundId||null,status==='pending'?'pending':'unknown',this.now(),refundId);
      return true;
    }
    const statements=[this.statement("UPDATE pack_refund_requests SET stripe_refund_id=COALESCE(stripe_refund_id,?),status=?,updated_at=? WHERE refund_id=? AND status IN ('reserved','pending','unknown')",stripeRefundId,status,this.now(),refundId)];
    if(status==='succeeded') {
      statements.push(this.statement("UPDATE pack_credit_lots SET credits_remaining=credits_remaining-?,credits_refunded=credits_refunded+?,refunded_minor=refunded_minor+?,credits_reserved=0,status='refunded' WHERE lot_id=? AND credits_reserved=? AND status='refund_pending'",row.refundable_credits,row.refundable_credits,row.amount_minor,row.lot_id,row.refundable_credits));
      // Delta update preserves unrelated legacy balances, never guesses sources.
      statements.push(this.statement('UPDATE visitors SET credits_balance=credits_balance-?,updated_at=? WHERE visitor_id=? AND credits_balance>=?',row.refundable_credits,this.now(),row.visitor_id,row.refundable_credits));
    } else statements.push(this.statement("UPDATE pack_credit_lots SET credits_reserved=0,status=CASE WHEN expires_at>? THEN 'active' ELSE 'expired' END WHERE lot_id=? AND status='refund_pending' AND credits_reserved=?",this.now(),row.lot_id,row.refundable_credits));
    await this.atomic(statements); return true;
  }
  async atomic(statements) {
    const guarded = statements.flatMap(s => [s, this.statement('INSERT INTO ledger_assertions(ok) VALUES(CASE WHEN changes()=1 THEN 1 ELSE 0 END)')]);
    guarded.push(this.statement('DELETE FROM ledger_assertions'));
    return this.db.batch(guarded);
  }
  async rows(sql, ...args) { return (await this.statement(sql, ...args).all()).results || []; }
  async getGenerationReservation(jobId) { return this.first('SELECT * FROM generation_reservations WHERE job_id=?', jobId); }
  async claimProviderSubmission(jobId,policy={}) {
    if(!['maxGlobalSubmits','maxVisitorSubmits','windowSeconds','maxInputPixels'].every(k=>Number.isSafeInteger(policy[k]) && policy[k]>0)) return false;
    // Admission limits accepted pixels, never resizes or silently downgrades a
    // purchased result. This is an attempt budget, NOT a verified USD ceiling.
    if(policy.maxInputPixels>16777216 || !await this.validateReservation(jobId)) return false;
    const r=await this.getGenerationReservation(jobId);
    if(r.submission_started) return false;
    const window=Math.floor(this.now()/policy.windowSeconds)*policy.windowSeconds;
    const statements=[this.statement("UPDATE generation_reservations SET submission_started=1 WHERE job_id=? AND submission_started=0 AND status='reserved' AND EXISTS(SELECT 1 FROM jobs j JOIN visitors v ON v.visitor_id=j.visitor_id WHERE j.job_id=? AND j.state IN ('queued','processing') AND j.input_width*j.input_height<=? AND v.reconciliation_required=0 AND (v.cooldown_until IS NULL OR v.cooldown_until<=?))",jobId,jobId,policy.maxInputPixels,this.now())];
    const allocations=await this.rows('SELECT * FROM generation_allocations WHERE job_id=?',jobId);
    for(const a of allocations) {
      const target=this.allocationTable(a.source); if (!target) return false;
      if(target.pack) statements.push(this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved WHERE ${target.id}=? AND status='active' AND expires_at>? AND credits_job_reserved>=?`,a.lot_id,this.now(),a.credits));
      else {
        const subscriptions = this.isR12Allocation(a.source) ? 'r12_subscriptions' : 'subscriptions';
        const subscriptionId = this.isR12Allocation(a.source) ? 'subscription_id' : 'id';
        statements.push(this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved WHERE ${target.id}=? AND period_start<=? AND period_end>? AND credits_job_reserved>=? AND EXISTS(SELECT 1 FROM ${subscriptions} s WHERE s.${subscriptionId}=${target.table}.subscription_id AND s.current_period_start=${target.table}.period_start AND s.current_period_end=${target.table}.period_end AND s.status IN ('active','canceled','cancelled'))`,a.lot_id,this.now(),this.now(),a.credits));
      }
    }
    if(policy.operatingBudget!==undefined){
      if(!policy.operatingBudget)return false;
      const alreadyReserved=await this.first('SELECT attempt_id FROM generation_attempts WHERE job_id=? AND attempt_no=?',jobId,r.attempt_no || 0);
      if(!alreadyReserved){
        const job=await this.getJob(jobId,r.visitor_id),budget=policy.operatingBudget;
        const reserve=operatingJobReserve(budget,{...job,cost_credits:r.cost},{free:r.cost===0});
        if(!Number.isSafeInteger(reserve)||reserve<=0)return false;
        statements.push(operatingReserve(this,budget,reserve,this.now()));
      }
    }
    for(const [start,scope,limit] of [[0,'global',policy.maxGlobalSubmits],[window,`visitor:${r.visitor_id}`,policy.maxVisitorSubmits]]) statements.push(this.statement(`INSERT INTO provider_submit_budgets(window_start,scope,submits) VALUES(?,?,1) ON CONFLICT(window_start,scope) DO UPDATE SET submits=submits+1 WHERE ${scope==='global' ? budgetLimitSql(policy,'submits<?') : 'submits<?'}`,start,scope,limit));
    statements.unshift(this.riskGuardStatement(r.visitor_id));
    try { await this.atomic(statements); return true; }
    catch(error) { if(/constraint/i.test(error.message)) return false; throw error; }
  }
  async ledgerSnapshot(visitorId) {
    const visitor = await this.first('SELECT * FROM visitors WHERE visitor_id=?', visitorId);
    if (!visitor) return null;
    const packs = await this.rows("SELECT lot_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,status,catalog_version,spec_version,'pack' AS ledger_source FROM pack_credit_lots WHERE visitor_id=? UNION ALL SELECT lot_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,credits_used,credits_reserved,credits_job_reserved,status,'r12_20260911' AS catalog_version,'r12_pixels_v1' AS spec_version,'r12_pack' AS ledger_source FROM r12_pack_credit_lots WHERE visitor_id=? ORDER BY expires_at,granted_at,lot_id", visitorId, visitorId);
    const periods = await this.rows("SELECT p.period_id,p.invoice_id,p.subscription_id,p.visitor_id,p.period_start,p.period_end,p.credits_granted,p.credits_remaining,p.credits_used,p.credits_job_reserved,p.catalog_version,p.spec_version,s.status AS subscription_status,s.current_period_start,s.current_period_end,'subscription' AS ledger_source FROM subscription_credit_periods p JOIN subscriptions s ON s.id=p.subscription_id WHERE p.visitor_id=? UNION ALL SELECT p.period_id,p.invoice_id,p.subscription_id,p.visitor_id,p.period_start,p.period_end,p.credits_granted,p.credits_remaining,p.credits_used,p.credits_job_reserved,p.catalog_version,p.spec_version,s.status AS subscription_status,s.current_period_start,s.current_period_end,'r12_subscription' AS ledger_source FROM r12_subscription_credit_periods p JOIN r12_subscriptions s ON s.subscription_id=p.subscription_id WHERE p.visitor_id=? ORDER BY period_start DESC", visitorId, visitorId);
    const current = periods.filter(p => p.period_start === p.current_period_start && p.period_end === p.current_period_end);
    const book = packs.reduce((n,p) => n+p.credits_remaining,0) + current.reduce((n,p) => n+p.credits_remaining,0);
    const reconciliation = Boolean(visitor.reconciliation_required || book !== visitor.credits_balance);
    const riskBlocked = Boolean(visitor.billing_risk_blocked);
    const now = this.now();
    const availablePacks = packs.filter(p => !riskBlocked && p.status === 'active' && p.expires_at > now);
    const availablePeriods = current.filter(p => !riskBlocked && ['active','canceled','cancelled'].includes(p.subscription_status) && p.period_start<=now && p.period_end>now);
    const allocations = [
      ...availablePacks.map(p => ({ source:p.ledger_source, id:p.lot_id, row:p, available:p.credits_remaining-p.credits_reserved-(p.credits_job_reserved || 0) })),
      ...availablePeriods.map(p => ({ source:p.ledger_source, id:p.period_id, row:p, available:p.credits_remaining-p.credits_job_reserved })),
    ];
    const trialReserved = await this.first("SELECT job_id FROM generation_reservations WHERE visitor_id=? AND source='trial' AND status IN ('reserved','unknown')",visitorId);
    return { visitor, packs, periods, book, reconciliation, allocations, trialAvailable: !riskBlocked && visitor.free_trial_succeeded_total<1 && !trialReserved };
  }
  async hasR12SpendableBalance(visitorId) {
    const snapshot = await this.ledgerSnapshot(visitorId);
    return Boolean(snapshot && !snapshot.reconciliation && !snapshot.riskBlocked
      && snapshot.allocations.some((entry) => entry.row.catalog_version === 'r12_20260911'
        && entry.row.spec_version === 'r12_pixels_v1' && entry.available > 0));
  }
  async getQuota(visitorId) {
    const s = await this.ledgerSnapshot(visitorId); if (!s) return null;
    const available = (source) => s.reconciliation ? 0 : s.allocations.filter((entry) => entry.source === source).reduce((total, entry) => total + entry.available, 0);
    const legacyPack = available('pack'); const legacySubscription = available('subscription');
    const r12Pack = available('r12_pack'); const r12Subscription = available('r12_subscription');
    const balances_by_version = [
      { catalog_version: 'legacy_r11', pack_available: legacyPack, subscription_available: legacySubscription, spendable: legacyPack + legacySubscription },
      { catalog_version: 'r12_20260911', pack_available: r12Pack, subscription_available: r12Subscription, spendable: r12Pack + r12Subscription },
    ];
    // Only persisted, fulfilled grants count as purchased plans; open Checkout
    // Sessions are not proof of payment. Never expose Stripe/customer IDs.
    const planRows = await this.rows(`SELECT l.lot_id AS id,c.plan,'one_time' AS kind FROM r12_pack_credit_lots l JOIN r12_checkout_sessions c ON c.session_id=l.session_id WHERE l.visitor_id=?
      UNION ALL SELECT p.period_id AS id,s.plan,'monthly' AS kind FROM r12_subscription_credit_periods p JOIN r12_subscriptions s ON s.subscription_id=p.subscription_id WHERE p.visitor_id=?`, visitorId,visitorId);
    const identities = new Map(planRows.map(row=>[row.id,row]));
    const paid_plans = [...s.packs,...s.periods].map(row=>{
      const id=row.lot_id || row.period_id, identity=identities.get(id), isPack=Boolean(row.lot_id);
      const expiry=isPack?row.expires_at:row.period_end;
      const allocation=s.allocations.find(a=>a.id===id && a.source===row.ledger_source);
      const spendable=s.reconciliation?0:Math.max(0,allocation?.available || 0);
      const cost=row.catalog_version==='r12_20260911'?(ALL_CREDIT_PLAN_CATALOG[identity?.plan]?1:5):null;
      return {name:ALL_CREDIT_PLAN_CATALOG[identity?.plan]?.name || (isPack?'Earlier photo pack':'Earlier monthly plan'),kind:isPack?'one_time':'monthly',catalog_version:row.catalog_version,
        credits_granted:row.credits_granted,credits_available:spendable,credits_used:row.credits_used,credits_reserved:row.credits_job_reserved || 0,
        restorations_granted:cost?Math.floor(row.credits_granted/cost):null,restorations_available:cost?Math.floor(spendable/cost):null,
        restorations_used:cost?Math.floor(row.credits_used/cost):null,restorations_reserved:cost?Math.ceil((row.credits_job_reserved || 0)/cost):null,
        expires_at:expiry,status:expiry<=this.now()?'expired':(isPack?row.status:row.subscription_status),purchased_at:isPack?row.granted_at:row.period_start};
    }).sort((a,b)=>b.purchased_at-a.purchased_at);
    return { paid_plans, free_trial_succeeded_total:s.visitor.free_trial_succeeded_total, trial_available:s.trialAvailable && !s.reconciliation,
      credits_balance:balances_by_version.reduce((total, entry) => total + entry.spendable, 0),
      historical_credits_balance:s.visitor.credits_balance, reconciliation_required:s.reconciliation,
      pack_available:legacyPack, subscription_available:legacySubscription, balances_by_version };
  }
  async reserveGeneration(jobId) {
    const old = await this.getGenerationReservation(jobId);
    if (old && old.status!=='released') return ['reserved','unknown'].includes(old.status);
    const job = await this.first('SELECT * FROM jobs WHERE job_id=?',jobId);
    if (!job || !['queued','processing'].includes(job.state)) return false;
    if (old && job.retry_count!==1) return false;
    const s = await this.ledgerSnapshot(job.visitor_id);
    if (!s || s.reconciliation || s.visitor.billing_risk_blocked || (s.visitor.cooldown_until && s.visitor.cooldown_until>this.now())) return false;
    const cost = {sd:5,hd:10,hd_premium:20}[job.output_tier];
    if (!cost) return false;
    const trial = s.trialAvailable;
    let needed = trial ? 0 : cost;
    const allocated = [];
    for (const a of s.allocations) { const take = Math.min(needed,a.available); if(take>0) { allocated.push({...a,take}); needed-=take; } }
    if (needed) return false;
    const statements = [this.statement("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,created_at) SELECT ?,?,?,?,'reserved',? WHERE EXISTS(SELECT 1 FROM visitors WHERE visitor_id=? AND credits_balance=? AND reconciliation_required=0 AND free_trial_succeeded_total=?)", jobId,job.visitor_id,trial?'trial':'credits',trial?0:cost,this.now(),job.visitor_id,s.visitor.credits_balance,s.visitor.free_trial_succeeded_total)];
    if(old) {
      const previous=await this.rows('SELECT * FROM generation_allocations WHERE job_id=?',jobId);
      statements.unshift(this.statement("DELETE FROM generation_reservations WHERE job_id=? AND status='released'",jobId));
      for(const a of previous) statements.unshift(this.statement('DELETE FROM generation_allocations WHERE job_id=? AND source=? AND lot_id=?',jobId,a.source,a.lot_id));
    }
    for (const a of allocated) {
      if(a.source==='pack') statements.push(this.statement("UPDATE pack_credit_lots SET credits_job_reserved=credits_job_reserved+? WHERE lot_id=? AND status='active' AND expires_at>? AND credits_remaining-credits_reserved-credits_job_reserved>=?",a.take,a.id,this.now(),a.take));
      else statements.push(this.statement("UPDATE subscription_credit_periods SET credits_job_reserved=credits_job_reserved+? WHERE period_id=? AND credits_remaining-credits_job_reserved>=? AND period_start<=? AND period_end>? AND EXISTS(SELECT 1 FROM subscriptions s WHERE s.id=subscription_credit_periods.subscription_id AND s.current_period_start=subscription_credit_periods.period_start AND s.current_period_end=subscription_credit_periods.period_end AND s.status IN ('active','canceled','cancelled'))",a.take,a.id,a.take,this.now(),this.now()));
      statements.push(this.statement('INSERT INTO generation_allocations(job_id,source,lot_id,credits) VALUES(?,?,?,?)',jobId,a.source,a.id,a.take));
    }
    statements.unshift(this.riskGuardStatement(job.visitor_id));
    try { await this.atomic(statements); return true; }
    catch(error) { if (/constraint/i.test(error.message)) return false; throw error; }
  }
  async validateReservation(jobId) {
    const r = await this.getGenerationReservation(jobId);
    if (!r || !['reserved','unknown'].includes(r.status)) return false;
    const snapshot = await this.ledgerSnapshot(r.visitor_id);
    const v = snapshot?.visitor;
    if (!v || snapshot.reconciliation || v.billing_risk_blocked || (v.cooldown_until && v.cooldown_until>this.now())) return false;
    if(r.source==='trial') return v.free_trial_succeeded_total===0;
    const allocations = await this.rows('SELECT * FROM generation_allocations WHERE job_id=?',jobId);
    if(allocations.reduce((n,a)=>n+a.credits,0)!==r.cost) return false;
    for(const a of allocations) {
      const target=this.allocationTable(a.source); if (!target) return false;
      const row = await this.first(`SELECT * FROM ${target.table} WHERE ${target.id}=?`,a.lot_id);
      if(!row || row.visitor_id!==r.visitor_id || row.credits_job_reserved<a.credits) return false;
      if(target.pack && ['disputed','refund_pending','refunded'].includes(row.status)) return false;
      // Once submitted, the reserved entitlement survives clock expiry to settle
      // that exact request. It never authorizes another provider submission.
      if(!r.submission_started && (target.pack ? row.expires_at<=this.now() : row.period_end<=this.now())) return false;
    }
    return true;
  }
  async completeGeneration(jobId, patch = {}) {
    const existing = await this.first('SELECT * FROM credit_transactions WHERE job_id=?',jobId);
    if(existing) return {debit_outcome:existing.source==='trial'?'trial_consumed':'credits_debited',job_id:jobId};
    const r = await this.getGenerationReservation(jobId);
    const job = await this.first('SELECT * FROM jobs WHERE job_id=?',jobId);
    if(!job || !r || !await this.validateReservation(jobId)) {
      if(await this.first('SELECT job_id FROM credit_transactions WHERE job_id=?',jobId)) return this.completeGeneration(jobId,patch);
      throw new Error('ENTITLEMENT_RESERVATION_REQUIRED');
    }
    const allocations = await this.rows('SELECT * FROM generation_allocations WHERE job_id=?',jobId);
    const trial = r.source==='trial'; const outcome=trial?'trial_consumed':'credits_debited';
    const statements=[this.riskGuardStatement(r.visitor_id),this.bookGuardStatement(r.visitor_id),this.statement("UPDATE generation_reservations SET status='settled' WHERE job_id=? AND status IN ('reserved','unknown')",jobId),
      this.statement("INSERT INTO credit_transactions(job_id,visitor_id,event,delta_credits,tier,source,created_at) VALUES(?,?,'generation_succeeded',?,?,?,?)",jobId,r.visitor_id,trial?1:-r.cost,job.output_tier,trial?'trial':allocations.some(a=>a.source==='pack')?'pack':'subscription',this.now())];
    for(const a of allocations) {
      const target=this.allocationTable(a.source); if (!target) throw new Error('UNKNOWN_ALLOCATION_SOURCE');
      statements.push(this.statement(`UPDATE ${target.table} SET credits_remaining=credits_remaining-?,credits_used=credits_used+?,credits_job_reserved=credits_job_reserved-? WHERE ${target.id}=? AND credits_job_reserved>=? AND credits_remaining>=?`,a.credits,a.credits,a.credits,a.lot_id,a.credits,a.credits));
      if(target.pack && !this.isR12Allocation(a.source)) statements.push(this.statement("INSERT INTO credit_debit_lots(job_id,lot_id,visitor_id,credits,source,created_at) VALUES(?,?,?,?,'pack',?)",jobId,a.lot_id,r.visitor_id,a.credits,this.now()));
    }
    if(trial) statements.push(this.statement('UPDATE visitors SET free_trial_succeeded_total=1,updated_at=? WHERE visitor_id=? AND free_trial_succeeded_total=0',this.now(),r.visitor_id));
    else statements.push(this.cacheStatement(r.visitor_id));
    statements.push(this.statement("UPDATE jobs SET state='succeeded',output_object_key=?,debit_outcome=?,phase=CASE WHEN catalog_version='r12_20260911' AND spec_version='r12_pixels_v1' THEN 'complete' ELSE phase END,completed_at=CASE WHEN catalog_version='r12_20260911' AND spec_version='r12_pixels_v1' THEN ? ELSE completed_at END,error_code=NULL,updated_at=? WHERE job_id=? AND state IN ('queued','processing','succeeded')",patch.output_object_key || job.output_object_key,outcome,this.now(),this.now(),jobId));
    try { await this.atomic(statements); }
    catch(error) {
      if(await this.first('SELECT job_id FROM credit_transactions WHERE job_id=?',jobId)) return this.completeGeneration(jobId,patch);
      throw error;
    }
    return {debit_outcome:outcome,delta:trial?1:-r.cost,job_id:jobId};
  }
  riskGuardStatement(visitorId) {
    return this.statement('UPDATE visitors SET billing_risk_blocked=billing_risk_blocked WHERE visitor_id=? AND billing_risk_blocked=0',visitorId);
  }
  bookGuardStatement(visitorId) {
    // Compare CURRENT book and cache within the same batch, before any mutation.
    // A snapshot CAS would reject legitimate concurrent grants; rebuilding without
    // this guard would erase unexplained historical balances.
    return this.statement(`UPDATE visitors SET credits_balance=credits_balance WHERE visitor_id=? AND reconciliation_required=0 AND credits_balance=COALESCE((SELECT SUM(credits_remaining) FROM pack_credit_lots WHERE visitor_id=?),0)+COALESCE((SELECT SUM(credits_remaining) FROM r12_pack_credit_lots WHERE visitor_id=?),0)+COALESCE((SELECT SUM(p.credits_remaining) FROM subscription_credit_periods p JOIN subscriptions s ON s.id=p.subscription_id AND s.current_period_start=p.period_start AND s.current_period_end=p.period_end WHERE p.visitor_id=?),0)+COALESCE((SELECT SUM(p.credits_remaining) FROM r12_subscription_credit_periods p JOIN r12_subscriptions s ON s.subscription_id=p.subscription_id AND s.current_period_start=p.period_start AND s.current_period_end=p.period_end WHERE p.visitor_id=?),0)`,visitorId,visitorId,visitorId,visitorId,visitorId);
  }
  cacheStatement(visitorId) {
    return this.statement(`UPDATE visitors SET credits_balance=COALESCE((SELECT SUM(credits_remaining) FROM pack_credit_lots WHERE visitor_id=?),0)+COALESCE((SELECT SUM(credits_remaining) FROM r12_pack_credit_lots WHERE visitor_id=?),0)+COALESCE((SELECT SUM(p.credits_remaining) FROM subscription_credit_periods p JOIN subscriptions s ON s.id=p.subscription_id AND s.current_period_start=p.period_start AND s.current_period_end=p.period_end WHERE p.visitor_id=?),0)+COALESCE((SELECT SUM(p.credits_remaining) FROM r12_subscription_credit_periods p JOIN r12_subscriptions s ON s.subscription_id=p.subscription_id AND s.current_period_start=p.period_start AND s.current_period_end=p.period_end WHERE p.visitor_id=?),0),updated_at=? WHERE visitor_id=? AND reconciliation_required=0`,visitorId,visitorId,visitorId,visitorId,this.now(),visitorId);
  }
  async settleGeneration(jobId) {
    const job=await this.first('SELECT * FROM jobs WHERE job_id=?',jobId);
    if(!job || job.state!=='succeeded') return {debit_outcome:'zero',job_id:jobId};
    return this.completeGeneration(jobId,{output_object_key:job.output_object_key});
  }
  async releaseGeneration(jobId,{confirmed=false}={}) {
    const r=await this.getGenerationReservation(jobId);
    const job=await this.first('SELECT catalog_version FROM jobs WHERE job_id=?',jobId);
    if(!r || r.status==='released') return true;
    if(r.status!=='reserved' && !(r.status==='unknown' && confirmed)) return false;
    if(r.submission_started && !confirmed) return false;
    const allocations=await this.rows('SELECT * FROM generation_allocations WHERE job_id=?',jobId);
    const statements=[this.statement("UPDATE generation_reservations SET status='released' WHERE job_id=? AND status=?",jobId,r.status)];
    for(const a of allocations) {
      const target=this.allocationTable(a.source); if (!target) return false;
      statements.push(this.statement(`UPDATE ${target.table} SET credits_job_reserved=credits_job_reserved-? WHERE ${target.id}=? AND credits_job_reserved>=?`,a.credits,a.lot_id,a.credits));
    }
    await this.atomic(statements); return true;
  }
  async markGenerationUnknown(jobId) {
    await this.run("UPDATE generation_reservations SET status='unknown' WHERE job_id=? AND status='reserved'",jobId);
    await this.run("UPDATE jobs SET state='processing',error_code='GENERATION_OUTCOME_UNKNOWN',updated_at=? WHERE job_id=? AND state IN ('queued','processing')",this.now(),jobId);
  }
}
