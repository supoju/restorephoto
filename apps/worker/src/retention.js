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
 * Commits a privacy tombstone before R2 cleanup, then records a cleanup receipt.
 * The tombstone blocks late result settlement while persisted original object
 * keys let a fresh worker retry an interrupted deletion without reviving assets.
 */
export async function processRetentionSweep({ repository, assets, now = Math.floor(Date.now() / 1000), limit = 100 } = {}) {
  if (!repository || typeof repository.listDueRetentionJobs !== 'function') throw new Error('retention repository unavailable');
  if (!assets || typeof assets.deleteJob !== 'function') throw new Error('retention assets unavailable');
  const jobs = await repository.listDueRetentionJobs(now, limit);
  let expired = 0;
  let failed = 0;
  for (const job of jobs) {
    try {
      const terminal = ['deleted', 'expired'].includes(job.state);
      if (!terminal && await repository.markRetentionExpired(job.job_id, now) !== true) throw new Error('retention tombstone was not committed');
      // Re-read after the CAS. A result writer can finish between the initial
      // list and the tombstone, so the stale list row must never decide which
      // persisted objects are safe to delete or receipt.
      const persisted = typeof repository.getJob === 'function'
        ? await repository.getJob(job.job_id, job.visitor_id)
        : job;
      if (!persisted) throw new Error('retention tombstone disappeared');
      const cleanupJob = {
        ...persisted,
        input_object_key: persisted.retention_input_object_key ?? persisted.input_object_key,
        output_object_key: persisted.retention_output_object_key ?? persisted.output_object_key,
      };
      await assets.deleteJob(cleanupJob);
      if (await repository.markRetentionCleanupComplete?.(job.job_id, now) !== true) throw new Error('retention cleanup receipt was not committed');
      expired += 1;
    } catch {
      failed += 1;
    }
  }
  return { scanned: jobs.length, expired, failed };
}
