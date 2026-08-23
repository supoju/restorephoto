import test from 'node:test';
import assert from 'node:assert/strict';
import { FalCodeFormerAdapter, FalAdapterError, createDeterministicMockTransport, mapFalError, mapFalState } from '../src/fal-codeformer.js';

const input = {
  image_url: 'https://assets.invalid/input.png', fidelity: 0.5, upscale_factor: 2, face_upscale: true, seed: 20260821
};

test('fal adapter submits only the five approved fields and uses server auth boundary', async () => {
  const transport = createDeterministicMockTransport();
  const adapter = new FalCodeFormerAdapter({ transport, key: 'injected-server-secret' });
  const accepted = await adapter.submit(input);
  assert.deepEqual(accepted, { request_id: 'mock-request-1', state: 'queued' });
  assert.deepEqual(Object.keys(transport.calls[0].body).sort(), ['face_upscale', 'fidelity', 'image_url', 'seed', 'upscale_factor']);
  assert.equal(transport.calls[0].hasAuthorization, true);
  assert.match(transport.calls[0].url, /fal-ai\/codeformer$/);
});

test('fal adapter exposes deterministic queue status and result boundaries', async () => {
  const transport = createDeterministicMockTransport();
  const adapter = new FalCodeFormerAdapter({ transport });
  assert.deepEqual(await adapter.status('mock-request-1'), { request_id: 'mock-request-1', state: 'succeeded', raw_status: 'COMPLETED' });
  assert.deepEqual(await adapter.result('mock-request-1'), { request_id: 'mock-request-1', state: 'succeeded', image_url: 'https://mock.invalid/result.png', seed: 20260821 });
  assert.equal(transport.calls[0].url.endsWith('/status'), true);
  assert.equal(transport.calls[1].url.endsWith('/mock-request-1'), true);
});

test('fal adapter rejects unknown fields and malformed request ids before transport', async () => {
  const transport = createDeterministicMockTransport();
  const adapter = new FalCodeFormerAdapter({ transport });
  assert.throws(() => adapter.requestInput({ ...input, prompt: 'not allowed' }), FalAdapterError);
  await assert.rejects(() => adapter.status(''), FalAdapterError);
  assert.equal(transport.calls.length, 0);
});

test('fal state and error mapping is fail-closed and retry-aware', () => {
  assert.equal(mapFalState('IN_PROGRESS'), 'processing');
  assert.equal(mapFalState('FAILED'), 'failed');
  assert.equal(mapFalState('TIMED_OUT'), 'timed_out');
  assert.deepEqual(mapFalError(new FalAdapterError('timeout', 'timeout', { retryable: true })), { error_code: 'PROVIDER_TIMEOUT', retryable: true });
  assert.deepEqual(mapFalError(new FalAdapterError('failed', 'failed')), { error_code: 'GENERATION_FAILED', retryable: false });
});

test('adapter transport failures never expose provider secret or claim success', async () => {
  const transport = { async request() { throw new Error('network unavailable'); } };
  const adapter = new FalCodeFormerAdapter({ transport, key: 'injected-server-secret' });
  await assert.rejects(() => adapter.submit(input), (error) => error.code === 'timeout' && error.retryable === true);
});

test('fal adapter enforces numeric provider fidelity and the frozen product upscale preset', () => {
  const adapter = new FalCodeFormerAdapter({ transport: createDeterministicMockTransport() });
  assert.equal(adapter.requestInput({ ...input, fidelity: 0 }).fidelity, 0);
  assert.equal(adapter.requestInput({ ...input, fidelity: 1 }).fidelity, 1);
  assert.throws(() => adapter.requestInput({ ...input, fidelity: -0.01 }), FalAdapterError);
  assert.throws(() => adapter.requestInput({ ...input, fidelity: 1.01 }), FalAdapterError);
  assert.throws(() => adapter.requestInput({ ...input, fidelity: 'balanced' }), FalAdapterError);
  assert.throws(() => adapter.requestInput({ ...input, upscale_factor: 1 }), FalAdapterError);
  assert.throws(() => adapter.requestInput({ ...input, upscale_factor: 4 }), FalAdapterError);
});

test('unknown and empty provider states fail closed', async () => {
  const transport = { async request(request) {
    if (request.method === 'GET' && request.url.endsWith('/status')) return { ok: true, status: 200, json: {} };
    return { ok: true, status: 200, json: { status: 'completed' } };
  } };
  const adapter = new FalCodeFormerAdapter({ transport });
  assert.throws(() => mapFalState('mystery'), FalAdapterError);
  await assert.rejects(() => adapter.status('r-1'), (error) => error.code === 'unknown_state');
});

test('completed results require a valid image and reject provider errors', async () => {
  const malformed = { async request() { return { ok: true, status: 200, json: { status: 'COMPLETED' } }; } };
  await assert.rejects(() => new FalCodeFormerAdapter({ transport: malformed }).result('r-1'), (error) => error.code === 'failed');
  const completedError = { async request() { return { ok: true, status: 200, json: { status: 'COMPLETED', error: 'provider failed' } }; } };
  await assert.rejects(() => new FalCodeFormerAdapter({ transport: completedError }).result('r-1'), (error) => error.code === 'failed');
});

test('provider HTTP failures map 401/403, 429, 5xx and timeout without secret disclosure', async () => {
  for (const [status, code, retryable] of [[401, 'unauthorized', false], [403, 'unauthorized', false], [429, 'rate_limited', true], [500, 'unknown', true], [504, 'timeout', true]]) {
    const transport = { async request() { return { ok: false, status, json: { error: 'do not expose' } }; } };
    const adapter = new FalCodeFormerAdapter({ transport, key: 'server-secret' });
    await assert.rejects(() => adapter.submit(input), (error) => error.code === code && error.retryable === retryable && !error.message.includes('server-secret'));
  }
});
