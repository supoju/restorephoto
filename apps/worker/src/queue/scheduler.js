import { operatingReserve, operatingJobReserve, budgetLimitSql } from '../store/operating-budget.js';
import { FREE_DAILY_SUCCESS_LIMIT, FREE_DISPATCH_INTERVAL_SECONDS, freeEligibility, utcDayStart } from '../store/free-policy.js';

export const R12_CLAIM_LEASE_SECONDS = 60;

// D1 is the scheduler truth; Queue delivery only asks this component to claim a
// durable outbox row. A lease never releases an externally-submitted free job.
export class R12Scheduler {
  constructor(repository, { now = () => Math.floor(Date.now() / 1000), randomUUID = () => crypto.randomUUID(), budget, paidBudget } = {}) { this.repository = repository; this.now = now; this.randomUUID = randomUUID; this.budget = budget || null; this.paidBudget = paidBudget || null; }
  usableBudget() {
    const policy = this.budget;
    return Boolean(policy && typeof policy.policyVersion === 'string' && policy.policyVersion.trim()
      && Number.isSafeInteger(policy.freeReserveUsdMicros) && policy.freeReserveUsdMicros > 0
      && Number.isSafeInteger(policy.maxFreeAttemptsPerUtcDay) && policy.maxFreeAttemptsPerUtcDay > 0
      && Number.isSafeInteger(policy.maxFreeAttemptsPerPrincipalWindow) && policy.maxFreeAttemptsPerPrincipalWindow > 0
      && Number.isSafeInteger(policy.principalWindowSeconds) && policy.principalWindowSeconds > 0
      && Number.isSafeInteger(policy.maxReservedUsdMicrosTotal) && policy.maxReservedUsdMicrosTotal > 0
      && Number.isSafeInteger(policy.maxReservedUsdMicrosPerUtcDay) && policy.maxReservedUsdMicrosPerUtcDay > 0);
  }
  async claimFree(jobId) {
    if (!this.usableBudget()) return null;
    const r = this.repository; const readNow = this.now(); const token = this.randomUUID(); const attemptId = this.randomUUID();
    const job = await r.first(`SELECT j.*,q.normalized_sha256,q.catalog_version,q.spec_version FROM jobs j JOIN restoration_quotes q ON q.quote_id=j.quote_id WHERE j.job_id=? AND j.state='queued' AND j.phase='waiting' AND q.state='consumed' AND q.retention_deadline_at>?`, jobId, readNow);
    if (!job || job.cost_credits !== 0 || !job.free_principal_id) return null;
    // Resolve the hold from jobs inside the same read/claim transaction. A
    // principal row alone cannot prove eligibility: a second queued job for
    // the same principal must not obtain another free reservation.
    const policy = await r.first(`SELECT p.*,
      (SELECT job_id FROM jobs WHERE free_principal_id=p.principal_id
        AND state IN ('queued','processing') AND job_id<>? LIMIT 1) AS held_job_id
      FROM free_principals p WHERE p.principal_id=? AND p.reconciliation_required=0`, jobId, job.free_principal_id);
    // Preflight reads are not an admission decision. Re-read time immediately
    // before forming the atomic mutation so the free path shares the same
    // clock discipline as paid: UTC day, queue TTL and rolling cooldowns must
    // all be evaluated against one monotonic mutation boundary.
    const now = this.now();
    if (!Number.isSafeInteger(now) || now < readNow || !policy || !freeEligibility(policy, now).available) return null;
    const reserve=operatingJobReserve(this.budget,job,{free:true});
    if(!Number.isSafeInteger(reserve)||reserve<=0)return null;
    const day = utcDayStart(now); const principalWindow = Math.floor(now / this.budget.principalWindowSeconds) * this.budget.principalWindowSeconds;
    const statements = [
      operatingReserve(r, this.budget, reserve, now),
      r.statement(`UPDATE generation_outbox SET state='claimed',dispatch_token=? WHERE job_id=? AND attempt_no=? AND class='free' AND state='pending' AND not_before<=? AND expires_at>?`, token, jobId, job.retry_count, now, now),
      r.statement(`UPDATE restore_scheduler SET active_provider_job_id=?,active_free_job_id=?,next_dispatch_at=?,waiting_free_count=waiting_free_count-1,paid_burst=0,revision=revision+1 WHERE singleton_id=1 AND active_provider_job_id IS NULL AND active_free_job_id IS NULL AND next_dispatch_at<=? AND waiting_free_count>0 AND EXISTS (SELECT 1 FROM generation_outbox WHERE job_id=? AND attempt_no=? AND class='free' AND state='claimed' AND dispatch_token=?) AND EXISTS (SELECT 1 FROM jobs j JOIN restoration_quotes q ON q.quote_id=j.quote_id JOIN free_principals p ON p.principal_id=j.free_principal_id WHERE j.job_id=? AND j.state='queued' AND j.phase='waiting' AND j.cost_credits=0 AND q.state='consumed' AND q.retention_deadline_at>? AND p.reconciliation_required=0 AND (p.next_eligible_at IS NULL OR p.next_eligible_at<=?) AND (p.legacy_time_anchor_at IS NULL OR p.last_success_at IS NOT NULL OR p.legacy_time_anchor_at+2592000<=?) AND NOT (p.kind='legacy_once' AND p.legacy_once_used=1) AND p.kind IN ('google','legacy_once') AND NOT EXISTS(SELECT 1 FROM jobs held WHERE held.free_principal_id=p.principal_id AND held.job_id<>j.job_id AND held.state IN ('queued','processing')))` , jobId, jobId, now + FREE_DISPATCH_INTERVAL_SECONDS, now, jobId, job.retry_count, token, jobId, now, now, now),
      r.statement('INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(?,0) ON CONFLICT(utc_day_start) DO UPDATE SET successes=free_daily_capacity.successes', day),
      // This INSERT is creating the candidate hold, so the pre-insert total
      // must be strictly below 200: 199 settled + 0 holds admits the 200th;
      // 200 settled (or settled plus unresolved holds) rejects the 201st.
      r.statement(`INSERT INTO free_success_holds(job_id,attempt_id,principal_id,reserved_at) SELECT ?,?,?,? WHERE (SELECT successes FROM free_daily_capacity WHERE utc_day_start=?)+(SELECT count(*) FROM free_success_holds)<${FREE_DAILY_SUCCESS_LIMIT}`, jobId, attemptId, job.free_principal_id, now, day),
      // The INSERT arm needs the same ceilings as the conflict arm. Without
      // these predicates the first counter row could claim an over-budget
      // request before the ON CONFLICT WHERE clause ever ran.
      r.statement(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) SELECT 'restore_total',0,'provider',1,? WHERE ${budgetLimitSql(this.budget,'?<=?')} AND EXISTS (SELECT 1 FROM restore_scheduler WHERE singleton_id=1 AND active_free_job_id=?) ON CONFLICT(scope,window_start,action) DO UPDATE SET attempts=attempts+1,reserved_usd_micros=reserved_usd_micros+excluded.reserved_usd_micros WHERE ${budgetLimitSql(this.budget,'reserved_usd_micros+excluded.reserved_usd_micros<=?')} AND EXISTS (SELECT 1 FROM restore_scheduler WHERE singleton_id=1 AND active_free_job_id=?)`, reserve, reserve, this.budget.maxReservedUsdMicrosTotal, jobId, this.budget.maxReservedUsdMicrosTotal, jobId),
      r.statement(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) SELECT 'free_global',?,'provider',1,? WHERE 1<=? AND ${budgetLimitSql(this.budget,'?<=?')} AND EXISTS (SELECT 1 FROM restore_scheduler WHERE singleton_id=1 AND active_free_job_id=?) ON CONFLICT(scope,window_start,action) DO UPDATE SET attempts=attempts+1,reserved_usd_micros=reserved_usd_micros+excluded.reserved_usd_micros WHERE attempts<? AND ${budgetLimitSql(this.budget,'reserved_usd_micros+excluded.reserved_usd_micros<=?')} AND EXISTS (SELECT 1 FROM restore_scheduler WHERE singleton_id=1 AND active_free_job_id=?)`, day, reserve, this.budget.maxFreeAttemptsPerUtcDay, reserve, this.budget.maxReservedUsdMicrosPerUtcDay, jobId, this.budget.maxFreeAttemptsPerUtcDay, this.budget.maxReservedUsdMicrosPerUtcDay, jobId),
      r.statement("INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) SELECT ? ,?,'provider',1,? WHERE 1<=? AND EXISTS (SELECT 1 FROM restore_scheduler WHERE singleton_id=1 AND active_free_job_id=?) ON CONFLICT(scope,window_start,action) DO UPDATE SET attempts=attempts+1,reserved_usd_micros=reserved_usd_micros+excluded.reserved_usd_micros WHERE attempts<? AND EXISTS (SELECT 1 FROM restore_scheduler WHERE singleton_id=1 AND active_free_job_id=?)", `free_principal:${job.free_principal_id}`, principalWindow, reserve, this.budget.maxFreeAttemptsPerPrincipalWindow, jobId, this.budget.maxFreeAttemptsPerPrincipalWindow, jobId),
      r.statement(`INSERT INTO generation_attempts(attempt_id,job_id,attempt_no,principal_id,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,reserved_usd_micros,budget_policy_version,state) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,'claimed' WHERE EXISTS(SELECT 1 FROM generation_outbox WHERE job_id=? AND attempt_no=? AND state='claimed' AND dispatch_token=?)`, attemptId, jobId, job.retry_count, job.free_principal_id, job.catalog_version, job.spec_version, job.normalized_sha256, token, now, now + R12_CLAIM_LEASE_SECONDS, reserve, this.budget.policyVersion, jobId, job.retry_count, token),
      r.statement(`UPDATE jobs SET state='processing',phase='dispatching',updated_at=? WHERE job_id=? AND state='queued' AND phase='waiting' AND EXISTS(SELECT 1 FROM generation_attempts WHERE job_id=? AND dispatch_token=?)`, now, jobId, jobId, token),
    ];
    try { await r.atomic(statements); } catch { return null; }
    const attempt = await r.first('SELECT * FROM generation_attempts WHERE job_id=? AND dispatch_token=?', jobId, token);
    return attempt?.state === 'claimed' ? { attempt, dispatch_token: token } : null;
  }
  async getDispatch(jobId) {
    // Keep the scheduler boundary usable with repository implementations that
    // expose a guarded dispatch lookup rather than raw SQL primitives. This is
    // also important during a budget hold: an already-claimed delivery must
    // still be quarantined instead of falling back to legacy handling.
    if (typeof this.repository.getDispatch === 'function') return this.repository.getDispatch(jobId);
    const attempt = await this.repository.first("SELECT * FROM generation_attempts WHERE job_id=? ORDER BY attempt_no DESC LIMIT 1", jobId);
    if (!attempt) return null;
    return { attempt, dispatch_token: attempt.dispatch_token };
  }
  // Renewal is deliberately a conditional write. A restarted worker cannot
  // resurrect a claim after it has expired or after reconciliation won it.
  async renewClaim(jobId, token) {
    if (!jobId || !token) return false;
    const now = this.now();
    const result = await this.repository.run(
      "UPDATE generation_attempts SET claim_lease_expires_at=? WHERE job_id=? AND dispatch_token=? AND state='claimed' AND claim_lease_expires_at>?",
      now + R12_CLAIM_LEASE_SECONDS, jobId, token, now,
    );
    return result?.meta?.changes === 1;
  }
  async finalizePaid(jobId) {
    if (!jobId) return false;
    const result = await this.repository.run(
      "UPDATE restore_scheduler SET active_provider_job_id=NULL,revision=revision+1 WHERE singleton_id=1 AND active_provider_job_id=?",
      jobId,
    );
    return result?.meta?.changes === 1;
  }
  usablePaidBudget() {
    const policy = this.paidBudget;
    return Boolean(policy && typeof policy.policyVersion === 'string' && policy.policyVersion.trim()
      && ((Number.isSafeInteger(policy.reserveUsdMicros) && policy.reserveUsdMicros > 0) || (policy.reserveUsdMicrosByCost && Object.values(policy.reserveUsdMicrosByCost).every(v => Number.isSafeInteger(v) && v > 0)))
      && Number.isSafeInteger(policy.maxReservedUsdMicrosTotal) && policy.maxReservedUsdMicrosTotal > 0
      && Number.isSafeInteger(policy.maxAttempts) && policy.maxAttempts > 0);
  }
  async claimPaid(jobId) {
    if (!this.usablePaidBudget()) return null;
    const r = this.repository; const readNow = this.now(); const token = this.randomUUID(); const attemptId = this.randomUUID(); const p = this.paidBudget;
    // Fairness only yields to a free job that can actually reach claimFree's
    // admission boundary. A queued free row is not itself capacity or budget:
    // treating it as one can indefinitely block paid work after the daily free
    // limit is full or when the free policy is fail-closed.
    const freeFairnessEnabled = this.usableBudget() ? 1 : 0;
    const free = this.budget || {};

    const job = await r.first("SELECT j.*,q.catalog_version AS quote_catalog_version,q.spec_version AS quote_spec_version FROM jobs j JOIN restoration_quotes q ON q.quote_id=j.quote_id WHERE j.job_id=? AND j.state='queued' AND j.phase='waiting' AND j.cost_credits>0 AND q.state='consumed' AND q.retention_deadline_at>?", jobId, readNow);
    if (!job || job.catalog_version !== job.quote_catalog_version || job.spec_version !== job.quote_spec_version) return null;
    // Paid dispatch is only an execution of an already committed entitlement
    // reservation.  Never let a stale/malformed outbox row bypass the ledger
    // and reach the provider with no credits held (or with a retry that has
    // already been submitted).  Keep this predicate in the same transaction
    // as the singleton-slot CAS below so concurrent cancel/expiry/retry races
    // roll the entire claim back.
    const reservation = await r.first(`SELECT r.job_id
      FROM generation_reservations r
      WHERE r.job_id=? AND r.visitor_id=? AND r.source='credits'
        AND r.status='reserved' AND r.submission_started=0
        AND r.catalog_version=? AND r.spec_version=?
        AND r.attempt_no=?
        AND (SELECT COALESCE(SUM(a.credits),0) FROM generation_allocations a WHERE a.job_id=r.job_id)=r.cost`, jobId, job.visitor_id, job.catalog_version, job.spec_version, job.retry_count);
    if (!reservation) return null;
    const allocations = await r.rows('SELECT * FROM generation_allocations WHERE job_id=?', jobId);
    // A paid R12 outbox row must never be allowed to reinterpret a legacy
    // allocation (or a mixed-version allocation set) as a current purchase.
    // Confirm normally creates only R12 allocations, but retries, migrations,
    // and hand-written recovery rows must fail closed at the provider boundary.
    if (!allocations.length || allocations.some((allocation) =>
      !['r12_pack', 'r12_subscription'].includes(allocation.source)
      || allocation.catalog_version !== job.catalog_version
      || allocation.spec_version !== job.spec_version)) return null;
    // The preflight reads above are deliberately outside the batch so we can
    // assemble the exact allocation proof. Re-read the server clock at the
    // mutation boundary: a job that crossed its TTL while those reads ran must
    // not be claimed with the stale preflight timestamp. A non-monotonic clock
    // is equally unsafe because it could resurrect an already-expired wait.
    const now = this.now();
    if (!Number.isSafeInteger(now) || now < readNow) return null;
    // Every fairness predicate is evaluated from the same mutation-boundary
    // clock as the conditional claim. Do not retain a preflight window: a UTC
    // day, TTL, cooldown, or principal budget window may cross while the
    // entitlement reads above are in flight.
    const freePrincipalWindow = Number.isSafeInteger(free.principalWindowSeconds) && free.principalWindowSeconds > 0
      ? Math.floor(now / free.principalWindowSeconds) * free.principalWindowSeconds : 0;
    // Every predicate here must mirror claimFree admission, not merely the
    // visible queue shape. Free-only exhausted counters cannot consume the
    // paid four-job fairness allowance. Monetary guards mirror the source
    // policy: enforce when enabled, accounting-only when explicitly disabled.
    const freeAdmissionReserveSql=free.faceReserveUsdMicrosPerOutputMiPixel
      ? `MAX(${free.freeReserveUsdMicros || 0},CASE WHEN j.restoration_type='old_photo' THEN ${free.oldPhotoReserveUsdMicros || 0} ELSE ((j.input_width*j.input_height*(CASE WHEN j.processing_policy='original_4096_v1' AND MAX(j.input_width,j.input_height)>2048 THEN 1 ELSE 4 END)+1048575)/1048576)*${free.faceReserveUsdMicrosPerOutputMiPixel} END)`
      : String(free.freeReserveUsdMicros || 0);
    const freeFairnessCandidate = `?=1 AND (SELECT next_dispatch_at FROM restore_scheduler WHERE singleton_id=1)<=? AND (SELECT waiting_free_count FROM restore_scheduler WHERE singleton_id=1)>0 AND EXISTS(SELECT 1 FROM generation_outbox o JOIN jobs j ON j.job_id=o.job_id JOIN restoration_quotes q ON q.quote_id=j.quote_id JOIN free_principals p ON p.principal_id=j.free_principal_id WHERE o.class='free' AND o.state='pending' AND o.not_before<=? AND o.expires_at>? AND j.state='queued' AND j.phase='waiting' AND j.cost_credits=0 AND q.state='consumed' AND q.retention_deadline_at>? AND p.reconciliation_required=0 AND NOT EXISTS(SELECT 1 FROM jobs held WHERE held.free_principal_id=j.free_principal_id AND held.job_id<>j.job_id AND held.state IN ('queued','processing')) AND (p.next_eligible_at IS NULL OR p.next_eligible_at<=?) AND (p.legacy_time_anchor_at IS NULL OR p.last_success_at IS NOT NULL OR p.legacy_time_anchor_at+2592000<=?) AND NOT (p.kind='legacy_once' AND p.legacy_once_used=1) AND p.kind IN ('google','legacy_once') AND COALESCE((SELECT successes FROM free_daily_capacity WHERE utc_day_start=?),0)+(SELECT count(*) FROM free_success_holds)<${FREE_DAILY_SUCCESS_LIMIT} AND ${budgetLimitSql(free,`EXISTS(SELECT 1 FROM operating_budget WHERE id=1 AND total_reserved+${freeAdmissionReserveSql}<=${free.maxReservedUsdMicrosTotal || 0} AND (CASE WHEN utc_day=${utcDayStart(now)} THEN day_reserved ELSE 0 END)+${freeAdmissionReserveSql}<=${free.maxReservedUsdMicrosPerUtcDay || 0}) AND COALESCE((SELECT reserved_usd_micros FROM safety_budget_counters WHERE scope='restore_total' AND window_start=0 AND action='provider'),0)+${freeAdmissionReserveSql}<=${free.maxReservedUsdMicrosTotal || 0}`)} AND COALESCE((SELECT attempts FROM safety_budget_counters WHERE scope='free_global' AND window_start=? AND action='provider'),0)<${free.maxFreeAttemptsPerUtcDay || 0} AND ${budgetLimitSql(free,`COALESCE((SELECT reserved_usd_micros FROM safety_budget_counters WHERE scope='free_global' AND window_start=? AND action='provider'),0)+${freeAdmissionReserveSql}<=${free.maxReservedUsdMicrosPerUtcDay || 0}`)} AND COALESCE((SELECT attempts FROM safety_budget_counters WHERE scope=('free_principal:' || j.free_principal_id) AND window_start=${freePrincipalWindow} AND action='provider'),0)<${free.maxFreeAttemptsPerPrincipalWindow || 0})`;
    const reserve = operatingJobReserve(p,job);
    if (!Number.isSafeInteger(reserve) || reserve <= 0) return null;
    const statements = [
      r.statement("UPDATE generation_outbox SET state='claimed',dispatch_token=? WHERE job_id=? AND attempt_no=? AND class='paid' AND state='pending' AND not_before<=? AND expires_at>?", token, jobId, job.retry_count, now, now),
      // A paid claim is allowed to advance the durable burst only while fewer
      // than four paid jobs have gone ahead of an eligible pending free job.
      // This is guarded in the same batch as the outbox claim, so a losing CAS
      // rolls the outbox update back rather than silently starving free work.
      // R12's 180-second cadence is a free-dispatch limit. Paid work still
      // serializes through the durable provider slot and budget guards, but it
      // must not be delayed solely because the next free dispatch is deferred.
      r.statement(`UPDATE restore_scheduler SET active_provider_job_id=?,paid_burst=CASE WHEN ${freeFairnessCandidate} THEN paid_burst+1 ELSE 0 END,revision=revision+1 WHERE singleton_id=1 AND active_provider_job_id IS NULL AND active_free_job_id IS NULL AND (paid_burst<4 OR NOT (${freeFairnessCandidate})) AND EXISTS (SELECT 1 FROM generation_outbox WHERE job_id=? AND attempt_no=? AND class='paid' AND state='claimed' AND dispatch_token=?) AND EXISTS (SELECT 1 FROM jobs j JOIN restoration_quotes q ON q.quote_id=j.quote_id WHERE j.job_id=? AND j.state='queued' AND j.phase='waiting' AND q.state='consumed' AND q.retention_deadline_at>?) AND EXISTS (SELECT 1 FROM generation_reservations WHERE job_id=? AND visitor_id=? AND source='credits' AND status='reserved' AND submission_started=0 AND attempt_no=? AND (SELECT COALESCE(SUM(a.credits),0) FROM generation_allocations a WHERE a.job_id=generation_reservations.job_id)=cost)`, jobId, freeFairnessEnabled, now, now, now, now, now, now, utcDayStart(now), utcDayStart(now), utcDayStart(now), freeFairnessEnabled, now, now, now, now, now, now, utcDayStart(now), utcDayStart(now), utcDayStart(now), jobId, job.retry_count, token, jobId, now, jobId, job.visitor_id, job.retry_count),
      operatingReserve(r, p, reserve, now),
      r.statement(`INSERT INTO safety_budget_counters(scope,window_start,action,attempts,reserved_usd_micros) SELECT 'restore_total',0,'provider',1,? WHERE ${budgetLimitSql(p,'?<=?')} ON CONFLICT(scope,window_start,action) DO UPDATE SET attempts=attempts+1,reserved_usd_micros=reserved_usd_micros+excluded.reserved_usd_micros WHERE ${budgetLimitSql(p,'attempts<?')} AND ${budgetLimitSql(p,'reserved_usd_micros+excluded.reserved_usd_micros<=?')}`, reserve, reserve, p.maxReservedUsdMicrosTotal, p.maxAttempts, p.maxReservedUsdMicrosTotal),
      r.statement("INSERT INTO generation_attempts(attempt_id,job_id,attempt_no,principal_id,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,reserved_usd_micros,budget_policy_version,state) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,'claimed' WHERE EXISTS(SELECT 1 FROM generation_outbox WHERE job_id=? AND attempt_no=? AND state='claimed' AND dispatch_token=?)", attemptId, jobId, job.retry_count, null, job.catalog_version, job.spec_version, job.normalized_sha256, token, now, now + R12_CLAIM_LEASE_SECONDS, reserve, p.policyVersion, jobId, job.retry_count, token),
      r.statement("UPDATE jobs SET state='processing',phase='dispatching',updated_at=? WHERE job_id=? AND state='queued' AND phase='waiting' AND EXISTS(SELECT 1 FROM generation_attempts WHERE job_id=? AND dispatch_token=?)", now, jobId, jobId, token),
    ];
    try { await r.atomic(statements); } catch { return null; }
    const attempt = await r.first('SELECT * FROM generation_attempts WHERE job_id=? AND dispatch_token=?', jobId, token);
    return attempt?.state === 'claimed' ? { attempt, dispatch_token: token } : null;
  }
  async markUnknown(jobId, token) {
    const now = this.now();
    try {
      await this.repository.atomic([
        this.repository.statement(`UPDATE generation_attempts SET state='unknown',terminal_observed_at=? WHERE job_id=? AND dispatch_token=? AND state IN ('claimed','submitted')`, now, jobId, token),
        // CAS the job as well: a late unknown handler must not overwrite an
        // already committed success/failure or a deletion tombstone.
        this.repository.statement(`UPDATE jobs SET state='processing',phase='reconciling',error_code='GENERATION_OUTCOME_UNKNOWN',updated_at=? WHERE job_id=? AND state='processing' AND phase IN ('dispatching','restoring','reconciling')`, now, jobId),
      ]);
      return true;
    } catch { return false; }
  }
  async persistProviderRequest(jobId, token, requestId, rawStatus) {
    const now = this.now();
    try {
      await this.repository.atomic([
        this.repository.statement("UPDATE generation_attempts SET provider_request_id=?,state='submitted' WHERE job_id=? AND dispatch_token=? AND state='claimed'", requestId, jobId, token),
        this.repository.statement("UPDATE jobs SET provider_request_id=?,provider_status_raw=?,state='processing',phase='restoring',updated_at=? WHERE job_id=? AND state='processing' AND phase='dispatching'", requestId, rawStatus, now, jobId),
        this.repository.statement("UPDATE generation_outbox SET state='delivered' WHERE job_id=? AND state='claimed' AND dispatch_token=?", jobId, token),
      ]);
      return true;
    } catch { return false; }
  }
  async persistFreeProviderRequest(jobId, token, requestId, rawStatus) {
    return this.persistProviderRequest(jobId, token, requestId, rawStatus);
  }
  async settleFree(jobId, { resultKey, usable = true } = {}) {
    if (!usable || !resultKey) return false;
    const r = this.repository; const now = this.now(); const day = utcDayStart(now);
    const attempt = await r.first(`SELECT a.*,j.free_principal_id FROM generation_attempts a JOIN jobs j ON j.job_id=a.job_id WHERE a.job_id=? AND a.state IN ('claimed','submitted','unknown')`, jobId);
    if (!attempt) return false;
    try { await r.atomic([
      r.statement(`UPDATE generation_attempts SET state='succeeded',terminal_observed_at=? WHERE attempt_id=? AND state IN ('claimed','submitted','unknown')`, now, attempt.attempt_id),
      r.statement(`UPDATE free_principals SET last_success_at=?,next_eligible_at=?,legacy_once_used=1,revision=revision+1 WHERE principal_id=?`, now, now + 2592000, attempt.free_principal_id),
      // A dispatch hold can settle after UTC midnight. Create the settlement
      // day row inside this same transaction; otherwise UPDATE alone turns a
      // valid cross-day result into a rolled-back/unknown settlement.
      r.statement(`INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(?,0) ON CONFLICT(utc_day_start) DO UPDATE SET successes=free_daily_capacity.successes`, day),
      r.statement(`UPDATE free_daily_capacity SET successes=successes+1 WHERE utc_day_start=? AND successes<${FREE_DAILY_SUCCESS_LIMIT}`, day),
      r.statement('DELETE FROM free_success_holds WHERE job_id=?', jobId),
      r.statement(`UPDATE restore_scheduler SET active_provider_job_id=NULL,active_free_job_id=NULL,next_dispatch_at=MAX(next_dispatch_at,?) WHERE singleton_id=1 AND active_provider_job_id=? AND active_free_job_id=?`, now + FREE_DISPATCH_INTERVAL_SECONDS, jobId, jobId),
      r.statement(`UPDATE jobs SET state='succeeded',phase='complete',output_object_key=?,debit_outcome='trial_consumed',completed_at=?,error_code=NULL,updated_at=? WHERE job_id=? AND state='processing'`, resultKey, now, now, jobId),
    ]); return true;
    } catch { return false; }
  }
  async releaseFree(jobId, terminalState = 'failed') {
    const r = this.repository; const now = this.now();
    try { await r.atomic([
      r.statement(`UPDATE generation_attempts SET state='failed',terminal_observed_at=? WHERE job_id=? AND state IN ('claimed','submitted','unknown')`, now, jobId),
      r.statement('DELETE FROM free_success_holds WHERE job_id=?', jobId),
      r.statement(`UPDATE restore_scheduler SET active_provider_job_id=NULL,active_free_job_id=NULL,next_dispatch_at=MAX(next_dispatch_at,?) WHERE singleton_id=1 AND active_provider_job_id=? AND active_free_job_id=?`, now + FREE_DISPATCH_INTERVAL_SECONDS, jobId, jobId),
      r.statement(`UPDATE jobs SET state=?,phase='terminal',error_code='GENERATION_FAILED',updated_at=? WHERE job_id=? AND state='processing'`, terminalState, now, jobId),
    ]); return true;
    } catch { return false; }
  }
  async recoverReconciliation({ enqueue, limit = 100 } = {}) {
    if (typeof enqueue !== 'function') return { scanned: 0, enqueued: 0 };
    const rows = await this.repository.rows(`SELECT a.job_id,j.visitor_id
      FROM generation_attempts a JOIN jobs j ON j.job_id=a.job_id
      WHERE a.state IN ('submitted','unknown') AND a.provider_request_id IS NOT NULL
        AND j.state='processing' AND j.phase IN ('restoring','reconciling')
      ORDER BY a.claim_at LIMIT ?`, Math.max(1, Math.min(100, limit)));
    let enqueued = 0;
    for (const row of rows) {
      try { await enqueue({ job_id: row.job_id, visitor_id: row.visitor_id }); enqueued += 1; } catch { /* A later cron retries the durable provider request. */ }
    }
    return { scanned: rows.length, enqueued };
  }

  async recoverOutbox({ enqueue, limit = 100 } = {}) {
    const classes = [this.usableBudget() ? 'free' : null, this.usablePaidBudget() ? 'paid' : null].filter(Boolean);
    if (!classes.length || typeof enqueue !== 'function') return { scanned: 0, enqueued: 0, unavailable: true };
    const now = this.now();
    const placeholders = classes.map(() => '?').join(',');
    const rows = await this.repository.rows(`SELECT o.job_id,j.visitor_id FROM generation_outbox o JOIN jobs j ON j.job_id=o.job_id WHERE o.state='pending' AND o.class IN (${placeholders}) AND o.not_before<=? AND o.expires_at>? AND j.state='queued' AND j.phase='waiting' ORDER BY o.not_before LIMIT ?`, ...classes, now, now, Math.max(1, Math.min(100, limit)));
    let enqueued = 0;
    for (const row of rows) {
      try { await enqueue({ job_id: row.job_id, visitor_id: row.visitor_id }); enqueued += 1; } catch { /* The still-pending outbox row is the recovery source. */ }
    }
    return { scanned: rows.length, enqueued, unavailable: false };
  }

  // A claim lease is only a liveness signal. Expiry is never permission to
  // release the singleton slot or to submit again: the provider may have
  // received the request just before the worker crashed. Quarantine the
  // attempt as unknown and let the read-only reconciler resume it by request
  // id (or support resolve it when no id was persisted).
  async recoverExpiredClaims({ limit = 100 } = {}) {
    const now = this.now();
    const rows = await this.repository.rows(`SELECT a.job_id,a.dispatch_token
      FROM generation_attempts a JOIN jobs j ON j.job_id=a.job_id
      WHERE a.state='claimed' AND a.claim_lease_expires_at<=?
        AND j.state='processing' AND j.phase='dispatching'
      ORDER BY a.claim_lease_expires_at LIMIT ?`, now, Math.max(1, Math.min(100, limit)));
    let recovered = 0;
    for (const row of rows) if (await this.markUnknown(row.job_id, row.dispatch_token)) recovered += 1;
    return { scanned: rows.length, recovered };
  }

  async expirePendingOutbox({ limit = 100 } = {}) {
    const now = this.now();
    const rows = await this.repository.rows(`SELECT o.job_id,o.attempt_no,o.class
      FROM generation_outbox o JOIN jobs j ON j.job_id=o.job_id
      WHERE o.state='pending' AND o.expires_at<=? AND j.state='queued' AND j.phase='waiting'
      ORDER BY o.expires_at LIMIT ?`, now, Math.max(1, Math.min(100, limit)));
    let expired = 0;
    for (const row of rows) {
      try {
        if (typeof this.repository.expireR12WaitingOutboxJob === 'function') {
          if (await this.repository.expireR12WaitingOutboxJob(row.job_id, row.attempt_no, now)) expired += 1;
          continue;
        }
        // The legacy fallback can only release a free waiting-count. It has no
        // source-allocation transaction, so allowing it to terminalize paid
        // work could strand reserved credits. Leave paid rows pending until a
        // repository with the guarded R12 expiry primitive handles them.
        if (row.class === 'paid') continue;
        // Guard and apply the count mutation first. If a terminal writer won
        // after the stale scan, this predicate loses and the batch rolls back;
        // placing the decrement after the terminal updates would otherwise
        // subtract an already-accounted free wait even though expiry loses.
        const statements = [
          this.repository.statement("UPDATE restore_scheduler SET waiting_free_count=waiting_free_count-1,revision=revision+1 WHERE singleton_id=1 AND waiting_free_count>0 AND EXISTS(SELECT 1 FROM generation_outbox o JOIN jobs j ON j.job_id=o.job_id WHERE o.job_id=? AND o.attempt_no=? AND o.class='free' AND o.state='pending' AND o.expires_at<=? AND j.state='queued' AND j.phase='waiting')", row.job_id, row.attempt_no, now),
          this.repository.statement("UPDATE generation_outbox SET state='expired' WHERE job_id=? AND attempt_no=? AND state='pending' AND expires_at<=?", row.job_id, row.attempt_no, now),
          this.repository.statement("UPDATE jobs SET state='expired',phase='terminal',error_code='QUEUE_EXPIRED',updated_at=? WHERE job_id=? AND state='queued' AND phase='waiting'", now, row.job_id),
        ];
        // The fallback has no R12 ledger assertion wrapper. Treat a missing or
        // losing conditional mutation as a concurrent terminal winner rather
        // than claiming an expiry that did not commit. This prevents scheduler
        // metrics/counters from reporting a ghost expiry after cancellation or
        // retention races the stale outbox scan.
        const results = await this.repository.atomic(statements);
        if (Array.isArray(results) && results.length === statements.length
          && results.every((result) => result?.meta?.changes === 1)) expired += 1;
      } catch { /* another instance won; next sweep re-reads durable state */ }
    }
    return { scanned: rows.length, expired };
  }
}
