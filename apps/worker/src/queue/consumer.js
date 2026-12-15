import { consumeJob } from './producer.js';
import { FalCodeFormerAdapter } from '../fal-codeformer.js';
import { FalPhotoRestorationAdapter } from '../fal-photo-restoration.js';
import { paddingGeometry, photoInputOptions, unpadPhotoOutput } from '../old-photo-geometry.js';
import { ModerationError } from '../openai-moderation.js';
import { expectedJobOutput, ORIGINAL_4096_POLICY, faceUpscaleFactor } from '../resolution-policy.js';
import {photoInputOptions4096,photoNativeGeometry,unpadPhotoOutput4096,boundedResponse} from '../old-photo-geometry.js';
import { ImageNormalizationError, validateProviderOutput } from '../image-normalizer.js';

const terminal = new Set(['succeeded', 'failed', 'timed_out', 'moderation_rejected', 'blocked_at_output', 'canceled', 'deleted', 'expired']);
function bytesFrom(value) { if (value instanceof Uint8Array) return value; if (value instanceof ArrayBuffer) return new Uint8Array(value); return new Uint8Array(value || []); }
async function readObject(bucket, key) {
  if (!bucket || typeof bucket.get !== 'function') throw Object.assign(new Error('input R2 unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  const object = await bucket.get(key); if (!object) throw Object.assign(new Error('input object unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  return bytesFrom(await object.arrayBuffer());
}
function isTransient(error) { return Boolean(error?.retryable || ['timeout','R2_UNAVAILABLE','D1_UNAVAILABLE','QUEUE_UNAVAILABLE','MODERATION_UNAVAILABLE','PROVIDER_TIMEOUT'].includes(error?.code)); }
// Only fixed local categories may enter job diagnostics. The original error
// still controls submission ambiguity and retry policy, never its message.
const diagnosticCodes = new Set([
  'GENERATION_FAILED', 'PROVIDER_TIMEOUT', 'PROVIDER_SUBMISSION_AMBIGUOUS',
  'PROVIDER_REQUEST_PERSISTENCE_FAILED', 'R2_UNAVAILABLE', 'D1_UNAVAILABLE',
  'QUEUE_UNAVAILABLE', 'MODERATION_UNAVAILABLE', 'OUTPUT_INVALID',
  'OUTPUT_VALIDATION_UNAVAILABLE', 'INVALID_REQUEST',
]);
function diagnosticCode(error) {
  if (error?.code === 'timeout') return 'PROVIDER_TIMEOUT';
  if (error?.code === 'unknown_state') return 'GENERATION_OUTCOME_UNKNOWN';
  if (error?.code === 'moderation_unavailable') return 'MODERATION_UNAVAILABLE';
  return diagnosticCodes.has(error?.code) ? error.code : 'GENERATION_FAILED';
}
function attemptOf(message) { return Number(message.attempts ?? message.retry_count ?? message.metadata?.attempts ?? 0); }
function positiveNumber(value, fallback) { const number = Number(value); return Number.isFinite(number) && number > 0 ? number : fallback; }
function defaultSleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function entitlementHeld(job) { return { held: true, state: job.state, error_code: 'ENTITLEMENT_OR_BUDGET_UNAVAILABLE' }; }
async function reservationValid(repository, job) {
  if (job.r12_free_dispatch) return true;
  // Legacy Memory fixtures lack this API; production D1 must provide it.
  return typeof repository.validateReservation !== 'function' || await repository.validateReservation(job.job_id);
}

function unknownOutcome() { return { held: true, state: 'processing', error_code: 'GENERATION_OUTCOME_UNKNOWN' }; }
async function submissionStarted(repository, job) {
  if (job.provider_request_id || job.error_code === 'GENERATION_OUTCOME_UNKNOWN') return true;
  const reservation = await repository.getGenerationReservation?.(job.job_id);
  return Boolean(reservation?.submission_started || reservation?.status === 'unknown');
}
async function holdUnknown(repository, job, scheduler) {
  if (job.r12_free_dispatch && scheduler) {
    await scheduler.markUnknown(job.job_id, job.r12_free_dispatch.dispatch_token);
    return unknownOutcome();
  }
  await repository.markGenerationUnknown?.(job.job_id);
  await repository.updateJob(job.job_id, { state: 'processing', error_code: 'GENERATION_OUTCOME_UNKNOWN' });
  return unknownOutcome();
}

async function persistProviderRequest(repository, job, requestId, rawStatus, scheduler) {
  let persisted;
  try {
    if (job.r12_free_dispatch && scheduler) persisted = await scheduler.persistFreeProviderRequest(job.job_id, job.r12_free_dispatch.dispatch_token, requestId, rawStatus);
    else if (job.r12_paid_dispatch && scheduler) persisted = await scheduler.persistProviderRequest(job.job_id, job.r12_paid_dispatch.dispatch_token, requestId, rawStatus);
    else if (typeof repository.persistProviderRequest === 'function') persisted = await repository.persistProviderRequest(job.job_id, requestId, rawStatus);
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
  const restorationType = job.restoration_type || 'face';
  const wholePhoto = restorationType === 'old_photo';
  const originalPolicy=job.processing_policy===ORIGINAL_4096_POLICY;
  if(originalPolicy && (!Number.isSafeInteger(Number(job.input_width)) || !Number.isSafeInteger(Number(job.input_height)) || Number(job.input_width)<1 || Number(job.input_height)<1 || Math.max(Number(job.input_width),Number(job.input_height))>4096)) return {state:'blocked_at_output',error_code:'INVALID_REQUEST'};
  if (!['face','old_photo'].includes(restorationType) || (wholePhoto && (![0,4].includes(Number(job.cost_credits)) || (!originalPolicy && Number(job.cost_credits) === 0 && Math.max(Number(job.input_width),Number(job.input_height)) > 512) || job.spec_version !== 'r12_pixels_v1'))) return { state: 'blocked_at_output', error_code: 'INVALID_REQUEST' };
  if(originalPolicy && !wholePhoto && Number(job.upscale_factor)!==faceUpscaleFactor(job))return {state:'blocked_at_output',error_code:'INVALID_REQUEST'};
  if (wholePhoto) env = { ...env, PROVIDER: env.OLD_PHOTO_PROVIDER || (env.PROVIDER instanceof FalCodeFormerAdapter ? new FalPhotoRestorationAdapter({ transport: env.PROVIDER.transport, key: env.PROVIDER.key, baseUrl: env.PROVIDER.baseUrl }) : null) };
  if (env.PROTECTIVE_GUARD?.provider_submit_paused) {
    // No input/moderation/result/settlement while held. A provider observation
    // is not a local terminal outcome; unknown and outages remain unresolved.
    let reconciliation = job.provider_request_id ? 'unavailable' : 'not_submitted_or_unknown';
    if (job.provider_request_id && typeof env.PROVIDER?.status === 'function') {
      try {
        if (!(await reservationValid(env.REPOSITORY, job))) return { held: true, state: job.state, reconciliation: 'unavailable' };
        const status = await env.PROVIDER.status(job.provider_request_id);
        await persistProviderStatus(env.REPOSITORY, job, job.provider_request_id, status.raw_status || status.state || 'unknown');
        reconciliation = 'observed';
      } catch { reconciliation = 'unknown'; }
    }
    return { held: true, state: job.state, reconciliation };
  }
  const repository = env.REPOSITORY; if (!repository) throw Object.assign(new Error('repository unavailable'), { code: 'D1_UNAVAILABLE', retryable: true });
  if (!(await reservationValid(repository, job))) return entitlementHeld(job);
  if (!job.provider_request_id && await submissionStarted(repository, job)) return unknownOutcome();
  const input = await readObject(env.INPUT_BUCKET, job.input_object_key);
  const moderation = env.MODERATION;
  if (!moderation || typeof moderation.check !== 'function' || moderation.readiness?.usable === false) throw Object.assign(new Error('moderation unavailable'), { code: 'MODERATION_UNAVAILABLE', retryable: true });
  if (!(Number(job.input_moderation_passed_at) > 0)) {
    let pre;
    try { pre = await moderation.check({ image: input, mime: job.input_mime || 'image/png', phase: 'input' }); }
    catch (error) { if (error instanceof ModerationError && error.code === 'moderation_rejected') return { state: 'moderation_rejected', error_code: 'MODERATION_REJECTED' }; throw error; }
    if (!pre || pre.flagged !== false) return { state: 'moderation_rejected', error_code: 'MODERATION_REJECTED' };
    if (typeof repository.markInputModerationPassed === 'function') {
      const persisted = await repository.markInputModerationPassed(job.job_id, job.visitor_id);
      if (!persisted) throw Object.assign(new Error('input moderation verdict persistence failed'), { code: 'D1_UNAVAILABLE', retryable: true });
    }
    // Keep this invocation from repeating moderation even for legacy/in-memory
    // repositories; durable D1 runtimes persist the same verdict above.
    job.input_moderation_passed_at = Math.max(1, Number(job.input_moderation_passed_at) || 1);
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
      const grant = await env.INPUT_SIGNER.sign({ key: job.input_object_key, owner: job.visitor_id, purpose: 'provider-input', ttl: 900 });
      if (!grant?.url) throw Object.assign(new Error('input grant unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
      submissionInput = wholePhoto ? { image_url: grant.url, ...(originalPolicy ? await photoInputOptions4096(env.OUTPUT_IMAGES,input,Number(job.input_width),Number(job.input_height)) : photoInputOptions(input, Number(job.input_width), Number(job.input_height))) } : { image_url: grant.url, fidelity: job.fidelity ?? 0.5, upscale_factor: originalPolicy ? faceUpscaleFactor(job) : 2, face_upscale: Boolean(job.face_upscale), seed: job.seed ?? 0 };
    } else submissionInput = { image: input, job };
    let submitted;
    if (!(await reservationValid(repository, job))) return entitlementHeld(job);
    if (!job.r12_free_dispatch && typeof repository.claimProviderSubmission === 'function' && !(await repository.claimProviderSubmission(job.job_id, env.GENERATION_POLICY))) return entitlementHeld(job);
    try {
      submitted = await provider.submit(submissionInput);
    } catch (cause) {
      throw Object.assign(new Error('provider submit outcome is ambiguous', { cause }), { code: 'PROVIDER_SUBMISSION_AMBIGUOUS', retryable: false });
    }
    requestId = submitted?.request_id;
    if (typeof requestId !== 'string' || !requestId) throw Object.assign(new Error('provider submit omitted request id'), { code: 'PROVIDER_SUBMISSION_AMBIGUOUS', retryable: false });
    await persistProviderRequest(repository, job, requestId, submitted.raw_status || submitted.state || 'queued', env.R12_SCHEDULER);
  }
  const now = typeof env.NOW === 'function' ? env.NOW : Date.now;
  const sleep = typeof env.SLEEP === 'function' ? env.SLEEP : defaultSleep;
  const intervalMs = positiveNumber(env.PROVIDER_POLL_INTERVAL_MS, 1000);
  const deadlineAt = now() + positiveNumber(env.PROVIDER_POLL_DEADLINE_MS, 120000);
  while (true) {
    if (!(await reservationValid(repository, job))) return entitlementHeld(job);
    const status = await provider.status(requestId);
    await persistProviderStatus(repository, job, requestId, status.raw_status || status.state);
    if (status.state === 'timed_out') return { state: 'timed_out', error_code: 'PROVIDER_TIMEOUT' };
    if (status.state === 'failed') return { state: 'failed', error_code: 'GENERATION_FAILED' };
    if (status.state === 'succeeded' || status.state === 'completed') break;
    if (!['queued', 'processing'].includes(status.state)) return unknownOutcome();
    const remaining = deadlineAt - now();
    if (remaining <= 0) return unknownOutcome();
    await sleep(Math.min(intervalMs, remaining));
  }
  if (!(await reservationValid(repository, job))) return entitlementHeld(job);
  const result = await provider.result(requestId);
  let output = frozenFal ? undefined : result.image || result.bytes || result.body;
  if (result.image_url) {
    if (typeof env.OUTPUT_FETCHER !== 'function') throw Object.assign(new Error('output fetch unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
    output = await env.OUTPUT_FETCHER(result.image_url);
  }
  if (frozenFal && !result.image_url) throw Object.assign(new Error('fal output URL unavailable'), { code: 'GENERATION_FAILED', retryable: false });
  const declaredOutputMime = output?.contentType || null;
  output = bytesFrom(output);
  // R12 added a new pixels-v1 promise. Preserve legacy jobs exactly as their
  // immutable historical specs require; they must never be silently subjected
  // to a new 2x requirement.
  const r12Pixels = job.catalog_version === 'r12_20260911' && job.spec_version === 'r12_pixels_v1';
  let outputMime = declaredOutputMime || 'image/png';
  if (r12Pixels) {
    let validated;
    try {
      validated = await validateProviderOutput({
        images: env.OUTPUT_IMAGES,
        bytes: output,
        expectedOutput: originalPolicy ? (wholePhoto ? (()=>{const g=photoNativeGeometry(Number(job.input_width),Number(job.input_height));return{width:g.width,height:g.height};})() : expectedJobOutput(job)) : wholePhoto ? (()=>{const g=paddingGeometry(Number(job.input_width),Number(job.input_height));return{width:g.width*2,height:g.height*2};})() : { width: Number(job.input_width) * 2, height: Number(job.input_height) * 2 },
        declaredMime: declaredOutputMime,
        ...(originalPolicy?{maxLongSide:4096,maxPixels:16777216}:{}),
      });
    } catch (error) {
      if (error instanceof ImageNormalizationError && error.code === 'NORMALIZATION_UNAVAILABLE') {
        throw Object.assign(new Error('output decoder unavailable'), { code: 'OUTPUT_VALIDATION_UNAVAILABLE', retryable: true });
      }
      throw Object.assign(new Error('provider output is not a complete expected 2x image'), { code: 'OUTPUT_INVALID', retryable: false });
    }
    output = validated.bytes;
    outputMime = validated.mime;
    if (wholePhoto) {
      if (outputMime !== 'image/png') {
        if (!env.OUTPUT_IMAGES?.input) throw Object.assign(new Error('whole-photo output decoder unavailable'), { code: 'OUTPUT_VALIDATION_UNAVAILABLE', retryable: true });
        const converted = await env.OUTPUT_IMAGES.input(new Blob([output]).stream()).transform({}).output({ format: 'image/png', anim: false });
        const response = await converted.response();
        if (!response.ok) throw Object.assign(new Error('whole-photo PNG conversion failed'), { code: 'OUTPUT_INVALID', retryable: false });
        const canonical = await validateProviderOutput({ images: env.OUTPUT_IMAGES, bytes: await boundedResponse(response), expectedOutput: validated.decoded, declaredMime: 'image/png' });
        output = canonical.bytes;
      }
      output = originalPolicy ? await unpadPhotoOutput4096(env.OUTPUT_IMAGES,output,Number(job.input_width),Number(job.input_height)) : unpadPhotoOutput(output, Number(job.input_width), Number(job.input_height));
      outputMime = 'image/png';
      await validateProviderOutput({ images: env.OUTPUT_IMAGES, bytes: output, expectedOutput: expectedJobOutput(job), declaredMime:'image/png' });
    }
  }
  let post;
  try { post = await moderation.check({ image: output, mime: outputMime, phase: 'output' }); }
  catch (error) { if (error instanceof ModerationError && error.code === 'moderation_rejected') return { state: 'blocked_at_output', error_code: 'MODERATION_REJECTED' }; throw error; }
  if (!post || post.flagged !== false) return { state: 'blocked_at_output', error_code: 'MODERATION_REJECTED' };
  if (!env.OUTPUT_BUCKET || typeof env.OUTPUT_BUCKET.put !== 'function' || (r12Pixels && typeof env.OUTPUT_BUCKET.get !== 'function')) throw Object.assign(new Error('output R2 unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  const extension = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[outputMime];
  const key = job.output_object_key || `fpr_output/result_${job.job_id}.${extension}`;
  await env.OUTPUT_BUCKET.put(key, output, { httpMetadata: { contentType: outputMime }, customMetadata: { owner: job.visitor_id, job_id: job.job_id, kind: 'result' } });
  // A successful put alone is not a durable output guarantee across the R2/D1
  // boundary. R12 must confirm that the exact private key is immediately
  // readable before it settles the entitlement or reports success.
  if (r12Pixels && !(await env.OUTPUT_BUCKET.get(key))) {
    throw Object.assign(new Error('output R2 readback unavailable'), { code: 'R2_UNAVAILABLE', retryable: true });
  }
  // R2 and D1 cannot share a transaction. If privacy deletion won while the
  // result upload was in flight, remove the just-written object and preserve
  // the terminal tombstone; never settle or revive a deleted photo.
  const current = await repository.getJob(job.job_id, job.visitor_id);
  if (['deleted', 'expired'].includes(current?.state)) {
    // A previous retention sweep may already have recorded its receipt before
    // this in-flight writer reaches R2. Reopen the durable cleanup obligation
    // before best-effort deletion so a delete failure cannot strand this late
    // private object behind a stale receipt.
    if (r12Pixels && typeof repository.reopenRetentionCleanup === 'function') {
      await repository.reopenRetentionCleanup(job.job_id);
    }
    try { await env.OUTPUT_BUCKET.delete?.(key); } catch { /* The deterministic R12 cleanup sweep retries this tombstone. */ }
    return { held: true, state: current.state, error_code: current.error_code || 'ASSET_EXPIRED' };
  }
  return { state: 'succeeded', output_object_key: key };
}

export async function processQueueMessage(message, env) {
  const repository = env.REPOSITORY;
  if (!repository || typeof repository.getJob !== 'function') throw Object.assign(new Error('repository unavailable'), { code: 'D1_UNAVAILABLE', retryable: true });
  const body = message.body || message; let job = await repository.getJob(body.job_id, body.visitor_id);
  if (!job || terminal.has(job.state)) { message.ack?.(); return { duplicate: true, state: job?.state || 'deleted' }; }
  const r12Pixels = job.catalog_version === 'r12_20260911' && job.spec_version === 'r12_pixels_v1';
  // A zero-credit R12 image is not a legacy free job. It must be admitted by
  // the durable free scheduler first; without that claim, fail closed before
  // changing state or touching input/provider/ledger paths.
  if (r12Pixels && job.state === 'queued' && job.phase === 'waiting' && job.cost_credits !== null && job.cost_credits !== undefined && Number(job.cost_credits) === 0 && (!env.R12_SCHEDULER || typeof env.R12_SCHEDULER.claimFree !== 'function')) {
    message.ack?.();
    return { held: true, state: job.state, error_code: 'ENTITLEMENT_OR_BUDGET_UNAVAILABLE' };
  }
  // Queue messages are only wake-ups. Rebuild the R12 dispatch context from
  // D1 on every delivery; otherwise a redelivery after a worker crash could
  // look like a legacy job and reach provider.submit a second time.
  if (env.R12_SCHEDULER && job.state === 'processing') {
    const durableDispatch = await env.R12_SCHEDULER.getDispatch?.(job.job_id);
    // A queue redelivery before a provider request id was durably persisted must
    // never turn the claimed attempt into a second POST.
    if (!job.provider_request_id && durableDispatch?.attempt?.state === 'claimed') {
      const unknown = await holdUnknown(env.REPOSITORY, job, env.R12_SCHEDULER);
      message.ack?.();
      return unknown;
    }
    // A persisted provider request is safe to observe repeatedly. Reattach its
    // durable dispatch so reservation validation and terminal settlement stay
    // on the R12 free/paid ledger instead of falling through legacy paths.
    if (durableDispatch && job.cost_credits === 0) job.r12_free_dispatch = durableDispatch;
    if (durableDispatch && job.cost_credits > 0) job.r12_paid_dispatch = durableDispatch;
  }
  if (job.state === 'queued' && job.phase === 'waiting' && job.cost_credits === 0 && env.R12_SCHEDULER) {
    const claim = await env.R12_SCHEDULER.claimFree(job.job_id);
    if (!claim) { message.ack?.(); return { duplicate: true, state: 'waiting' }; }
    job = await repository.getJob(body.job_id, body.visitor_id);
    job.r12_free_dispatch = claim;
  }
  if (job.state === 'queued' && job.phase === 'waiting' && job.cost_credits > 0 && env.R12_SCHEDULER) {
    const claim = await env.R12_SCHEDULER.claimPaid(job.job_id);
    if (!claim) { message.ack?.(); return { duplicate: true, state: 'waiting' }; }
    job = await repository.getJob(body.job_id, body.visitor_id);
    job.r12_paid_dispatch = claim;
  }
  if (env.PROTECTIVE_GUARD?.provider_submit_paused) {
    const result = await runJob(job, env);
    message.ack?.(); return result;
  }
  if (!job.provider_request_id && await submissionStarted(repository, job)) {
    const result = await holdUnknown(repository, job, env.R12_SCHEDULER); message.ack?.(); return result;
  }
  if (!job.r12_free_dispatch && job.state === 'queued' && typeof repository.transitionJob === 'function' && !(await repository.transitionJob(job.job_id, 'queued', 'processing'))) { message.ack?.(); return { duplicate: true, state: 'processing' }; }
  if (job.state === 'processing' && !job.provider_request_id && typeof repository.claimProviderSubmission !== 'function') {
    message.ack?.(); return { duplicate: true, state: 'processing', debit_outcome: 'zero' };
  }
  if (!['queued', 'processing'].includes(job.state)) { message.ack?.(); return { duplicate: true, state: job.state }; }
  let result;
  try { result = await runJob(job, env); }
  catch (error) {
    const code = diagnosticCode(error);
    const reference = typeof job.job_id === 'string' && /^job_[a-f0-9]{32}$/.test(job.job_id) ? job.job_id : undefined;
    console.error(JSON.stringify({ event: 'job_processing_error', job_id: reference, code }));
    if (['unknown_state', 'PROVIDER_SUBMISSION_AMBIGUOUS', 'PROVIDER_REQUEST_PERSISTENCE_FAILED'].includes(error.code) || await submissionStarted(repository, job)) {
      const unknown = await holdUnknown(repository, job, env.R12_SCHEDULER); message.ack?.(); return unknown;
    }
    if (isTransient(error) && attemptOf(message) <= 1) { await repository.updateJob?.(job.job_id, { state: 'queued', debit_outcome: 'zero' }); message.retry?.({ delaySeconds: 1 }); return { retrying: true, error_code: code }; }
    result = { state: error.code === 'timeout' ? 'timed_out' : 'failed', error_code: code };
  }
  if (result.held) {
    if (result.error_code === 'GENERATION_OUTCOME_UNKNOWN') await holdUnknown(repository, job, env.R12_SCHEDULER);
    message.ack?.(); return result;
  }
  const patch = {
    state: result.state,
    output_object_key: result.output_object_key || null,
    error_code: result.error_code || null,
    ...(job.r12_paid_dispatch && result.state !== 'succeeded' ? { phase: 'terminal' } : {}),
  };
  if (job.r12_free_dispatch && result.state === 'succeeded') {
    if (!(await env.R12_SCHEDULER.settleFree(job.job_id, { resultKey: result.output_object_key }))) throw new Error('r12_free_settlement_failed');
  } else if (result.state === 'succeeded' && typeof repository.completeGeneration === 'function') {
    await repository.completeGeneration(job.job_id, patch);
  } else {
    if (job.r12_free_dispatch && result.state !== 'succeeded') await env.R12_SCHEDULER.releaseFree(job.job_id, result.state);
    else if (result.state !== 'succeeded') await repository.releaseGeneration?.(job.job_id, { confirmed: true });
    await repository.updateJob(job.job_id, { ...patch, debit_outcome: 'zero' });
    // Compatibility only: this fallback is not a production atomic ledger.
    if (result.state === 'succeeded') await repository.settleGeneration(job.job_id);
  }
  if (job.r12_paid_dispatch && result.state !== 'processing') await env.R12_SCHEDULER?.finalizePaid(job.job_id);
  message.ack?.(); return result;
}

export async function queue(batch, env, ctx) {
  for (const message of batch.messages || []) {
    try { await processQueueMessage(message, env); }
    catch (error) {
      // Keep durable jobs intact even if a held delivery cannot be read. Recovery
      // uses the durable job inventory, not queue retry exhaustion as failure.
      if (env.PROTECTIVE_GUARD?.provider_submit_paused) { message.ack?.(); continue; }
      // A storage/ledger exception is not evidence of provider failure. In
      // particular completeGeneration may have committed before its response
      // was lost. Never overwrite that atomic outcome on queue exhaustion.
      const body = message.body || message;
      try {
        const job = await env.REPOSITORY?.getJob?.(body.job_id, body.visitor_id);
        if (job && !terminal.has(job.state) && await submissionStarted(env.REPOSITORY, job)) {
          await holdUnknown(env.REPOSITORY, job);
          message.ack?.(); continue;
        }
      } catch { /* Preserve durable inventory for reconciliation during D1 outages. */ }
      if (isTransient(error) && attemptOf(message) <= 1) message.retry?.({ delaySeconds: 1 });
      else message.ack?.();
    }
  }
}
export { runJob, consumeJob };
