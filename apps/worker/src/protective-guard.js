// Runtime vars are fail-closed: only the exact string "false" reopens a gate.
// This is emergency containment, not quota admission or a billing repair.
export function protectiveGuard(env = {}) {
  const value = env.maintenance_started_at;
  const started = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) && Number.isFinite(Date.parse(value)) ? value : null;
  return Object.freeze({
    guard_version: 'r10-protective-v1',
    checkout_paused: env.new_checkout_paused !== 'false',
    provider_submit_paused: env.new_provider_submit_paused !== 'false',
    existing_requests: 'read_only_reconcile',
    maintenance_started_at: started,
    automatic_renewals_changed: false,
  });
}
