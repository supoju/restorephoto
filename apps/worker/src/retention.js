export const PHOTO_RETENTION_SECONDS = 24 * 60 * 60;

/**
 * Removes only expired or already-consumed OAuth transactions. A failed
 * cleanup is reported and left for the next scheduled invocation.
 */
export async function processOAuthTransactionCleanup({ repository, now = Math.floor(Date.now() / 1000), limit = 100 } = {}) {
  if (!repository || typeof repository.cleanupOAuthTransactions !== 'function') return { scanned: 0, deleted: 0, failed: 0 };
  try { return { scanned: Math.min(100, Math.max(1, limit)), deleted: await repository.cleanupOAuthTransactions(now, limit), failed: 0 }; }
  catch { return { scanned: 0, deleted: 0, failed: 1 }; }
}

/**
 * Deletes private photo objects first and only then commits the D1 tombstone.
 * A failure leaves the job eligible for the next scheduled retry.
 */
export async function processRetentionSweep({ repository, assets, now = Math.floor(Date.now() / 1000), limit = 100 } = {}) {
  if (!repository || typeof repository.listDueRetentionJobs !== 'function') throw new Error('retention repository unavailable');
  if (!assets || typeof assets.deleteJob !== 'function') throw new Error('retention assets unavailable');
  const jobs = await repository.listDueRetentionJobs(now, limit);
  let expired = 0;
  let failed = 0;
  for (const job of jobs) {
    if (['deleted', 'expired'].includes(job.state)) continue;
    try {
      await assets.deleteJob(job);
      if (await repository.markRetentionExpired(job.job_id, now) !== true) throw new Error('retention tombstone was not committed');
      expired += 1;
    } catch {
      failed += 1;
    }
  }
  return { scanned: jobs.length, expired, failed };
}
