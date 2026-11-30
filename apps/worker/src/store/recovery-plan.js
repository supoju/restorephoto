// Pure OFFLINE classification of an explicitly supplied, reviewed snapshot.
// Not wired to a route/cron/queue and deliberately incapable of executing work.
export function planRecovery(job, reservation = null) {
  if (!job || typeof job.job_id !== 'string' || typeof job.state !== 'string') throw new Error('INVALID_RECOVERY_INPUT');
  const requestId = job.provider_request_id || reservation?.provider_request_id;
  let action = 'reconciliation_required';
  if (reservation?.status === 'settled' && job.state === 'succeeded') action = 'no_action';
  else if (['deleted','expired'].includes(job.state)) action = 'financial_reconciliation_only';
  else if (requestId) action = 'observe_existing_request';
  else if (reservation?.submission_started || reservation?.status === 'unknown') action = 'reconcile_without_resubmit';
  else if (reservation?.status === 'reserved' && reservation.submission_started === 0 && ['queued','processing'].includes(job.state)) action = 'review_unsubmitted';
  return { job_id: job.job_id, action, execution_authorized: false, allow_provider_submit: false, allow_credit_release: false };
}
