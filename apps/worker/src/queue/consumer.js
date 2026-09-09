import { consumeJob } from './producer.js';
import { FalCodeFormerAdapter } from '../fal-codeformer.js';
import { ModerationError } from '../openai-moderation.js';

const terminal = new Set(['succeeded', 'failed', 'timed_out', 'moderation_rejected', 'blocked_at_output', 'deleted', 'expired']);
function bytesFrom(value) { if (value instanceof Uint8Array) return value; if (value instanceof ArrayBuffer) return new Uint8Array(value); return new Uint8Array(value || []); }
async function readObject(bucket, key) {
  if (!bucket || typeof bucket.get !== 'function') throw Object.assign(new Error('input R2 unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  const object = await bucket.get(key); if (!object) throw Object.assign(new Error('input object unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  return bytesFrom(await object.arrayBuffer());
}
function isTransient(error) { return Boolean(error?.retryable || ['timeout','R2_UNAVAILABLE','D1_UNAVAILABLE','QUEUE_UNAVAILABLE','MODERATION_UNAVAILABLE','PROVIDER_TIMEOUT'].includes(error?.code)); }
function attemptOf(message) { return Number(message.attempts ?? message.retry_count ?? message.metadata?.attempts ?? 0); }
function positiveNumber(value, fallback) { const number = Number(value); return Number.isFinite(number) && number > 0 ? number : fallback; }
function defaultSleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function persistProviderRequest(repository, job, requestId, rawStatus) {
  let persisted;
  try {
    if (typeof repository.persistProviderRequest === 'function') persisted = await repository.persistProviderRequest(job.job_id, requestId, rawStatus);
    else { await repository.updateJob(job.job_id, { provider_request_id: requestId, provider_status_raw: rawStatus }); persisted = true; }
  } catch { persisted = false; }
  if (!persisted) throw Object.assign(new Error('provider request persistence failed'), { code: 'PROVIDER_REQUEST_PERSISTENCE_FAILED', retryable: false });
  job.provider_request_id = requestId; job.provider_status_raw = rawStatus;
}

async function persistProviderStatus(repository, job, requestId, rawStatus) {
  let persisted;
  if (typeof repository.updateProviderStatus === 'function') persisted = await repository.updateProviderStatus(job.job_id, requestId, rawStatus);
  else { await repository.updateJob(job.job_id, { provider_status_raw: rawStatus }); persisted = true; }
  if (!persisted) throw Object.assign(new Error('provider status persistence failed'), { code: 'D1_UNAVAILABLE', retryable: true });
  job.provider_status_raw = rawStatus;
}

async function runJob(job, env) {
  if (env.PROTECTIVE_GUARD?.provider_submit_paused) {
    // No input/moderation/result/settlement while held. A provider observation
    // is not a local terminal outcome; unknown and outages remain unresolved.
    let reconciliation = job.provider_request_id ? 'unavailable' : 'not_submitted_or_unknown';
    if (job.provider_request_id && typeof env.PROVIDER?.status === 'function') {
      try {
        const status = await env.PROVIDER.status(job.provider_request_id);
        await persistProviderStatus(env.REPOSITORY, job, job.provider_request_id, status.raw_status || status.state || 'unknown');
        reconciliation = 'observed';
      } catch { reconciliation = 'unknown'; }
    }
    return { held: true, state: job.state, reconciliation };
  }
  const repository = env.REPOSITORY; if (!repository) throw Object.assign(new Error('repository unavailable'), { code: 'D1_UNAVAILABLE', retryable: true });
  const input = await readObject(env.INPUT_BUCKET, job.input_object_key);
  const moderation = env.MODERATION;
  if (!moderation || typeof moderation.check !== 'function' || moderation.readiness?.usable === false) throw Object.assign(new Error('moderation unavailable'), { code: 'MODERATION_UNAVAILABLE', retryable: true });
  if (!(Number(job.input_moderation_passed_at) > 0)) {
    let pre;
    try { pre = await moderation.check({ image: input, mime: job.input_mime || 'image/png', phase: 'input' }); }
    catch (error) { if (error instanceof ModerationError && error.code === 'moderation_rejected') return { state: 'moderation_rejected', error_code: 'MODERATION_REJECTED' }; throw error; }
    if (!pre || pre.flagged !== false) return { state: 'moderation_rejected', error_code: 'MODERATION_REJECTED' };
  }
  const provider = env.PROVIDER;
  if (!provider || typeof provider.submit !== 'function' || typeof provider.status !== 'function' || typeof provider.result !== 'function') return { state: 'blocked_at_output', error_code: 'PROVIDER_DISABLED_LICENSE_GATE' };
  const frozenFal = provider instanceof FalCodeFormerAdapter;
  if (frozenFal && (!env.INPUT_SIGNER || typeof env.INPUT_SIGNER.sign !== 'function' || typeof env.OUTPUT_FETCHER !== 'function')) throw Object.assign(new Error('private provider bridge unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  let requestId = job.provider_request_id;
  if (!requestId) {
    let submissionInput;
    if (env.INPUT_SIGNER) {
      if (typeof env.INPUT_SIGNER.sign !== 'function') throw Object.assign(new Error('input grant unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
      const grant = await env.INPUT_SIGNER.sign({ key: job.input_object_key, owner: job.visitor_id, ttl: 900, expiresAt: Date.now() + 900000 });
      if (!grant?.url) throw Object.assign(new Error('input grant unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
      submissionInput = { image_url: grant.url, fidelity: job.fidelity ?? 0.5, upscale_factor: job.upscale_factor ?? 2, face_upscale: Boolean(job.face_upscale), seed: job.seed ?? 0 };
    } else submissionInput = { image: input, job };
    let submitted;
    try {
      submitted = await provider.submit(submissionInput);
    } catch (cause) {
      throw Object.assign(new Error('provider submit outcome is ambiguous', { cause }), { code: 'PROVIDER_SUBMISSION_AMBIGUOUS', retryable: false });
    }
    requestId = submitted?.request_id;
    if (typeof requestId !== 'string' || !requestId) throw Object.assign(new Error('provider submit omitted request id'), { code: 'PROVIDER_SUBMISSION_AMBIGUOUS', retryable: false });
    await persistProviderRequest(repository, job, requestId, submitted.raw_status || submitted.state || 'queued');
  }
  const now = typeof env.NOW === 'function' ? env.NOW : Date.now;
  const sleep = typeof env.SLEEP === 'function' ? env.SLEEP : defaultSleep;
  const intervalMs = positiveNumber(env.PROVIDER_POLL_INTERVAL_MS, 1000);
  const deadlineAt = now() + positiveNumber(env.PROVIDER_POLL_DEADLINE_MS, 120000);
  while (true) {
    const status = await provider.status(requestId);
    await persistProviderStatus(repository, job, requestId, status.raw_status || status.state);
    if (status.state === 'timed_out') return { state: 'timed_out', error_code: 'PROVIDER_TIMEOUT' };
    if (status.state === 'failed') return { state: 'failed', error_code: 'GENERATION_FAILED' };
    if (status.state === 'succeeded' || status.state === 'completed') break;
    if (!['queued', 'processing'].includes(status.state)) return { state: 'failed', error_code: 'GENERATION_FAILED' };
    const remaining = deadlineAt - now();
    if (remaining <= 0) return { state: 'timed_out', error_code: 'PROVIDER_TIMEOUT' };
    await sleep(Math.min(intervalMs, remaining));
  }
  const result = await provider.result(requestId);
  let output = frozenFal ? undefined : result.image || result.bytes || result.body;
  if (result.image_url) {
    if (typeof env.OUTPUT_FETCHER !== 'function') throw Object.assign(new Error('output fetch unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
    output = await env.OUTPUT_FETCHER(result.image_url);
  }
  if (frozenFal && !result.image_url) throw Object.assign(new Error('fal output URL unavailable'), { code: 'GENERATION_FAILED', retryable: false });
  const outputMime = output?.contentType || 'image/png';
  output = bytesFrom(output);
  let post;
  try { post = await moderation.check({ image: output, mime: outputMime, phase: 'output' }); }
  catch (error) { if (error instanceof ModerationError && error.code === 'moderation_rejected') return { state: 'blocked_at_output', error_code: 'MODERATION_REJECTED' }; throw error; }
  if (!post || post.flagged !== false) return { state: 'blocked_at_output', error_code: 'MODERATION_REJECTED' };
  if (!env.OUTPUT_BUCKET || typeof env.OUTPUT_BUCKET.put !== 'function') throw Object.assign(new Error('output R2 unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  const extension = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[outputMime];
  const key = job.output_object_key || `fpr_output/result_${job.job_id}.${extension}`;
  await env.OUTPUT_BUCKET.put(key, output, { httpMetadata: { contentType: outputMime }, customMetadata: { owner: job.visitor_id, job_id: job.job_id, kind: 'result' } });
  return { state: 'succeeded', output_object_key: key };
}

export async function processQueueMessage(message, env) {
  const repository = env.REPOSITORY;
  if (!repository || typeof repository.getJob !== 'function') throw Object.assign(new Error('repository unavailable'), { code: 'D1_UNAVAILABLE', retryable: true });
  const body = message.body || message; const job = await repository.getJob(body.job_id, body.visitor_id);
  if (!job || terminal.has(job.state)) { message.ack?.(); return { duplicate: true, state: job?.state || 'deleted' }; }
  if (env.PROTECTIVE_GUARD?.provider_submit_paused) {
    const result = await runJob(job, env);
    message.ack?.(); return result;
  }
  if (job.state === 'queued' && typeof repository.transitionJob === 'function' && !(await repository.transitionJob(job.job_id, 'queued', 'processing'))) { message.ack?.(); return { duplicate: true, state: 'processing' }; }
  if (job.state === 'processing' && !job.provider_request_id) {
    message.ack?.(); return { duplicate: true, state: 'processing', debit_outcome: 'zero' };
  }
  if (!['queued', 'processing'].includes(job.state)) { message.ack?.(); return { duplicate: true, state: job.state }; }
  let result;
  try { result = await runJob(job, env); }
  catch (error) {
    if (isTransient(error) && attemptOf(message) <= 1) { await repository.updateJob?.(job.job_id, { state: 'queued', debit_outcome: 'zero' }); message.retry?.({ delaySeconds: 1 }); return { retrying: true, error_code: error.code || 'GENERATION_FAILED' }; }
    result = { state: error.code === 'timeout' ? 'timed_out' : 'failed', error_code: error.code || 'GENERATION_FAILED' };
  }
  await repository.updateJob(job.job_id, { state: result.state, output_object_key: result.output_object_key || null, error_code: result.error_code || null, debit_outcome: 'zero' });
  if (result.state === 'succeeded') await repository.settleGeneration(job.job_id);
  message.ack?.(); return result;
}

export async function queue(batch, env, ctx) {
  for (const message of batch.messages || []) {
    try { await processQueueMessage(message, env); }
    catch (error) {
      // Keep durable jobs intact even if a held delivery cannot be read. Recovery
      // uses the durable job inventory, not queue retry exhaustion as failure.
      if (env.PROTECTIVE_GUARD?.provider_submit_paused) { message.ack?.(); continue; }
      const body = message.body || message;
      if (isTransient(error) && attemptOf(message) <= 1) message.retry?.({ delaySeconds: 1});
      else { if (env.REPOSITORY?.updateJob && body.job_id) await env.REPOSITORY.updateJob(body.job_id, { state: error.code === 'timeout' ? 'timed_out' : 'failed', error_code: error.code || 'GENERATION_FAILED', debit_outcome: 'zero' }); message.ack?.(); }
    }
  }
}
export { runJob, consumeJob };
