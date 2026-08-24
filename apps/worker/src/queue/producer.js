export function jobMessage(job) {
  return { job_id: job.job_id, visitor_id: job.owner ?? job.visitor_id, output_tier: job.output_tier ?? 'sd', retry_count: job.retry_count ?? 0 };
}

export async function enqueueJob({ queue, job }) {
  if (!queue || typeof queue.send !== 'function') throw new Error('queue unavailable');
  const message = jobMessage(job); await queue.send(message); return message;
}

export async function consumeJob({ store, message, process }) {
  const job = store.jobs.get(message.job_id);
  if (!job) return { duplicate: true, state: 'deleted' };
  if (job.state === 'succeeded' || ['failed', 'timed_out', 'moderation_rejected', 'blocked_at_output', 'deleted', 'expired'].includes(job.state)) return { duplicate: true, state: job.state };
  job.state = 'processing';
  try {
    const result = await process({ job, message });
    job.state = result.state;
    if (result.result_asset_id) job.result_asset_id = result.result_asset_id;
    if (job.state !== 'succeeded') job.debit_outcome = 'zero';
    return job;
  } catch (error) {
    job.state = error?.code === 'timeout' ? 'timed_out' : 'failed'; job.debit_outcome = 'zero'; return job;
  }
}