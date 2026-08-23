const FAL_ENDPOINT = 'fal-ai/codeformer';
const DEFAULT_BASE_URL = 'https://queue.fal.run';
const ALLOWED_INPUT_FIELDS = Object.freeze(['image_url', 'fidelity', 'upscale_factor', 'face_upscale', 'seed']);
const FIDELITY_MIN = 0;
const FIDELITY_MAX = 1;
// Provider accepts a numeric factor; product v0 freezes the exposed preset to 2.
const PRODUCT_UPSCALE_FACTOR = 2;

export const FAL_PROVIDER_ERRORS = Object.freeze({
  invalid_request: 'GENERATION_FAILED',
  unauthorized: 'GENERATION_FAILED',
  rate_limited: 'GENERATION_FAILED',
  timeout: 'PROVIDER_TIMEOUT',
  failed: 'GENERATION_FAILED',
  unknown: 'GENERATION_FAILED'
});

export class FalAdapterError extends Error {
  constructor(code, message, { retryable = false, providerStatus = undefined } = {}) {
    super(message);
    this.name = 'FalAdapterError';
    this.code = code;
    this.retryable = retryable;
    this.providerStatus = providerStatus;
  }
}

function assertTransport(transport) {
  if (!transport || typeof transport.request !== 'function') {
    throw new TypeError('fal adapter requires an injected transport');
  }
}

function cleanInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new FalAdapterError('invalid_request', 'fal input must be an object');
  }
  const unknown = Object.keys(input).filter((key) => !ALLOWED_INPUT_FIELDS.includes(key));
  if (unknown.length) throw new FalAdapterError('invalid_request', 'unsupported fal input field');
  if (typeof input.image_url !== 'string' || !/^https?:\/\//.test(input.image_url)) {
    throw new FalAdapterError('invalid_request', 'image_url must be an http(s) URL');
  }
  if (typeof input.fidelity !== 'number' || !Number.isFinite(input.fidelity) || input.fidelity < FIDELITY_MIN || input.fidelity > FIDELITY_MAX) {
    throw new FalAdapterError('invalid_request', 'invalid fidelity');
  }
  if (typeof input.upscale_factor !== 'number' || !Number.isFinite(input.upscale_factor) || input.upscale_factor !== PRODUCT_UPSCALE_FACTOR) {
    throw new FalAdapterError('invalid_request', 'invalid upscale_factor');
  }
  if (typeof input.face_upscale !== 'boolean') throw new FalAdapterError('invalid_request', 'invalid face_upscale');
  if (!Number.isInteger(input.seed) || input.seed < 0) throw new FalAdapterError('invalid_request', 'invalid seed');
  return Object.fromEntries(ALLOWED_INPUT_FIELDS.map((key) => [key, input[key]]));
}

function providerError(response, fallback = 'unknown') {
  const status = Number(response?.status || 0);
  if (status === 408 || status === 504) return new FalAdapterError('timeout', 'fal request timed out', { retryable: true, providerStatus: status });
  if (status === 401 || status === 403) return new FalAdapterError('unauthorized', 'fal authorization failed', { providerStatus: status });
  if (status === 429) return new FalAdapterError('rate_limited', 'fal rate limited', { retryable: true, providerStatus: status });
  return new FalAdapterError(fallback, 'fal provider request failed', { retryable: status >= 500, providerStatus: status });
}

async function requestJson(transport, request) {
  let response;
  try {
    response = await transport.request(request);
  } catch {
    throw new FalAdapterError('timeout', 'fal transport unavailable', { retryable: true });
  }
  if (!response || response.ok === false || (Number.isInteger(response.status) && response.status >= 400)) {
    throw providerError(response);
  }
  const body = response.json !== undefined ? response.json : response.body;
  if (!body || typeof body !== 'object') throw new FalAdapterError('failed', 'fal response was not JSON');
  return body;
}

function authHeaders(key) {
  // The key is only materialized into the server-side transport request.
  return key ? { authorization: `Key ${key}`, 'content-type': 'application/json' } : { 'content-type': 'application/json' };
}

export class FalCodeFormerAdapter {
  constructor({ transport, key = undefined, endpoint = FAL_ENDPOINT, baseUrl = DEFAULT_BASE_URL } = {}) {
    assertTransport(transport);
    this.transport = transport;
    this.key = key;
    this.endpoint = endpoint;
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  requestInput(input) { return cleanInput(input); }

  async submit(input) {
    const body = cleanInput(input);
    const payload = await requestJson(this.transport, {
      method: 'POST', url: `${this.baseUrl}/${this.endpoint}`, headers: authHeaders(this.key), body
    });
    const requestId = payload.request_id || payload.id;
    if (typeof requestId !== 'string' || !requestId) throw new FalAdapterError('failed', 'fal response omitted request id');
    return { request_id: requestId, state: 'queued' };
  }

  async status(requestId) {
    if (typeof requestId !== 'string' || !requestId) throw new FalAdapterError('invalid_request', 'request id required');
    const payload = await requestJson(this.transport, {
      method: 'GET', url: `${this.baseUrl}/${this.endpoint}/requests/${encodeURIComponent(requestId)}/status`, headers: authHeaders(this.key)
    });
    return { request_id: requestId, state: mapFalState(payload.status || payload.state), raw_status: payload.status || payload.state };
  }

  async result(requestId) {
    if (typeof requestId !== 'string' || !requestId) throw new FalAdapterError('invalid_request', 'request id required');
    const payload = await requestJson(this.transport, {
      method: 'GET', url: `${this.baseUrl}/${this.endpoint}/requests/${encodeURIComponent(requestId)}`, headers: authHeaders(this.key)
    });
    if (payload.error || payload.status === 'ERROR' || payload.status === 'FAILED') {
      throw new FalAdapterError('failed', 'fal provider completed with an error');
    }
    if (payload.status && mapFalState(payload.status) !== 'succeeded') {
      return { request_id: requestId, state: mapFalState(payload.status) };
    }
    const imageUrl = payload.image?.url || payload.images?.[0]?.url || payload.output?.url;
    if (typeof imageUrl !== 'string') throw new FalAdapterError('failed', 'fal result omitted image URL');
    return { request_id: requestId, state: 'succeeded', image_url: imageUrl, seed: payload.seed };
  }
}

export function mapFalState(status) {
  const normalized = String(status || '').toLowerCase();
  if (['queued', 'in_queue', 'pending'].includes(normalized)) return 'queued';
  if (['in_progress', 'processing', 'running'].includes(normalized)) return 'processing';
  if (['completed', 'succeeded', 'success'].includes(normalized)) return 'succeeded';
  if (['cancelled', 'canceled', 'failed', 'error'].includes(normalized)) return 'failed';
  if (['timed_out', 'timeout'].includes(normalized)) return 'timed_out';
  throw new FalAdapterError('unknown_state', 'fal provider returned an unknown state');
}

export function mapFalError(error) {
  if (error instanceof FalAdapterError) return { error_code: FAL_PROVIDER_ERRORS[error.code] || 'GENERATION_FAILED', retryable: error.retryable };
  return { error_code: 'GENERATION_FAILED', retryable: false };
}

export function createDeterministicMockTransport({ requestId = 'mock-request-1', resultUrl = 'https://mock.invalid/result.png' } = {}) {
  const calls = [];
  const transport = { calls, async request(request) {
    calls.push({ method: request.method, url: request.url, body: request.body, hasAuthorization: Boolean(request.headers?.authorization) });
    if (request.method === 'POST') return { ok: true, status: 200, json: { request_id: requestId } };
    if (request.url.endsWith('/status')) return { ok: true, status: 200, json: { status: 'COMPLETED' } };
    return { ok: true, status: 200, json: { images: [{ url: resultUrl }], seed: requestId === 'mock-request-1' ? 20260821 : undefined } };
  } };
  return transport;
}

export const FAL_CODEFORMER_INPUT_FIELDS = ALLOWED_INPUT_FIELDS;
