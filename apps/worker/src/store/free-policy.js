export const FREE_POLICY_VERSION = 'r12_rolling30_v1';
export const FREE_CYCLE_SECONDS = 30 * 24 * 60 * 60;
export const FREE_DAILY_SUCCESS_LIMIT = 200;
export const FREE_DISPATCH_INTERVAL_SECONDS = 180;
export const FREE_MIN_QUEUE_SECONDS = 120;

export function utcDayStart(now) { return Math.floor(now / 86400) * 86400; }
export function nextUtcDay(now) { return utcDayStart(now) + 86400; }
export function freeEligibility(principal, now) {
  if (!principal) return { state: 'account_required', available: false };
  if (principal.reconciliation_required) return { state: 'reconciliation_required', available: false };
  if (principal.held_job_id) return { state: 'held', available: false };
  if (principal.legacy_time_anchor_at && !principal.last_success_at) {
    const nextEligibleAt = principal.legacy_time_anchor_at + FREE_CYCLE_SECONDS;
    if (now < nextEligibleAt) return { state: 'legacy_time_unknown', available: false, next_eligible_at: nextEligibleAt };
  }
  if (principal.next_eligible_at !== null && principal.next_eligible_at !== undefined && now < principal.next_eligible_at) return { state: 'cooldown', available: false, next_eligible_at: principal.next_eligible_at };
  // legacy_once is a migration-only preview, not a renewable anonymous
  // entitlement. Once it has been consumed (or historical use is known), the
  // user must bind the preserved principal to a verified Google identity before
  // another rolling-30-day opportunity can be considered.
  if (principal.kind === 'legacy_once' && principal.legacy_once_used) return { state: 'account_required', available: false, next_eligible_at: principal.next_eligible_at ?? null };
  if (principal.kind !== 'google' && principal.kind !== 'legacy_once') return { state: 'account_required', available: false };
  return { state: 'eligible', available: true, next_eligible_at: principal.next_eligible_at ?? null };
}

export function validatePositiveIntegerConfig(env, names) {
  if (!env || typeof env.RESTORE_BUDGET_POLICY_VERSION !== 'string' || !env.RESTORE_BUDGET_POLICY_VERSION.trim()) return false;
  return names.every((name) => /^(?:[1-9][0-9]*)$/.test(String(env[name] ?? '')) && Number.isSafeInteger(Number(env[name])) && Number(env[name]) > 0);
}
