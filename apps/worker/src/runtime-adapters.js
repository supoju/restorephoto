import { ModerationError, MODERATION_MODEL } from './openai-moderation.js';

const encoder = new TextEncoder();
const MAX_GRANT_TTL_SECONDS = 900;
const MIN_GRANT_SECRET_BYTES = 32;
const PURPOSES = Object.freeze({
  'provider-input': { prefixes: ['fpr_input/', 'normalized/'], bucket: 'input' },
  'browser-output': { prefixes: ['fpr_output/'], bucket: 'output' },
});
const keyAllowed = (policy, key) => typeof key === 'string' && policy.prefixes.some((prefix) => key.startsWith(prefix));

function base64Url(bytes) {
  let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
function fromBase64Url(value) {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function hmacKey(secret) { return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); }
async function signature(secret, payload) { return new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(payload))); }
function constantTimeEqual(left, right) {
  const size = Math.max(left.length, right.length); let difference = left.length ^ right.length;
  for (let index = 0; index < size; index++) difference |= (left[index % (left.length || 1)] || 0) ^ (right[index % (right.length || 1)] || 0);
  return difference === 0;
}
function denied() { return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } }); }
export function isStrongGrantSecret(secret) { return typeof secret === 'string' && encoder.encode(secret).byteLength >= MIN_GRANT_SECRET_BYTES; }

export function createGrantService({ secret = '', origin = '', input, output, now = () => Date.now() } = {}) {
  if (!isStrongGrantSecret(secret) || !origin || !input || !output) throw new TypeError('grant secret must contain at least 32 UTF-8 bytes and origin/private buckets are required');
  const normalizedOrigin = new URL(origin).origin;
  async function sign({ key, owner, purpose, ttl = MAX_GRANT_TTL_SECONDS } = {}) {
    const policy = PURPOSES[purpose];
    if (!policy || !Number.isInteger(ttl) || ttl < 1 || ttl > MAX_GRANT_TTL_SECONDS || !keyAllowed(policy, key) || typeof owner !== 'string' || !owner) throw new Error('invalid private grant owner or request');
    const bucket = policy.bucket === 'input' ? input : output;
    const object = await bucket.head(key);
    if (!object || object.customMetadata?.owner !== owner) throw new Error('private object unavailable for owner');
    const payload = base64Url(encoder.encode(JSON.stringify({ aud: purpose, key, exp: Math.floor(now() / 1000) + ttl })));
    const mac = base64Url(await signature(secret, payload));
    return { url: `${normalizedOrigin}/api/private-grants/${purpose}/${payload}.${mac}`, expiresAt: now() + ttl * 1000, ttl };
  }
  async function fetch(request) {
    try {
      if (request.method !== 'GET') return denied();
      const match = new URL(request.url).pathname.match(/^\/api\/private-grants\/(provider-input|browser-output)\/([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/);
      if (!match) return denied();
      const [, purpose, payload, suppliedMac] = match;
      const expected = await signature(secret, payload);
      if (!constantTimeEqual(expected, fromBase64Url(suppliedMac))) return denied();
      const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)));
      const policy = PURPOSES[purpose];
      if (claims.aud !== purpose || !Number.isInteger(claims.exp) || claims.exp <= Math.floor(now() / 1000) || claims.exp > Math.floor(now() / 1000) + MAX_GRANT_TTL_SECONDS || !keyAllowed(policy, claims.key)) return denied();
      const bucket = policy.bucket === 'input' ? input : output;
      const object = await bucket.get(claims.key); if (!object) return denied();
      const headers = new Headers({ 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' });
      const type = object.httpMetadata?.contentType; if (type) headers.set('content-type', type);
      return new Response(object.body ?? await object.arrayBuffer(), { status: 200, headers });
    } catch { return denied(); }
  }
  return { sign, fetch };
}

function allowedFalApi(url) {
  return url.protocol === 'https:' && url.hostname === 'queue.fal.run' && url.port === '';
}
export function createFalHttpTransport({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== 'function') return undefined;
  return { async request({ method, url, headers = {}, body } = {}) {
    const target = new URL(url); if (!allowedFalApi(target)) throw new Error('fal transport host rejected');
    const response = await fetchImpl(target, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
    if (response.status >= 300 && response.status < 400) throw new Error('fal redirect rejected');
    const contentType = response.headers.get('content-type') || '';
    let json = null;
    if (contentType.toLowerCase().startsWith('application/json')) json = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, json, headers: response.headers };
  } };
}

function forbiddenHost(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host === '0.0.0.0' || host === '::1') return true;
  if (/^127\./.test(host) || /^10\./.test(host) || /^169\.254\./.test(host) || /^192\.168\./.test(host)) return true;
  const match = host.match(/^172\.(\d+)\./); if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return true;
  return /^\[?[0-9a-f:]+\]?$/.test(host);
}
async function boundedBytes(response, maxBytes) {
  const declared = Number(response.headers.get('content-length') || 0); if (declared > maxBytes) throw new Error('fal output too large');
  if (!response.body?.getReader) { const bytes = new Uint8Array(await response.arrayBuffer()); if (bytes.length > maxBytes) throw new Error('fal output too large'); return bytes; }
  const reader = response.body.getReader(); const chunks = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > maxBytes) { await reader.cancel(); throw new Error('fal output too large'); } chunks.push(value); }
  const result = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; } return result;
}
export function createFalOutputFetcher({ fetchImpl = globalThis.fetch, allowedHosts = ['fal.media'], maxBytes = 20 * 1024 * 1024 } = {}) {
  if (typeof fetchImpl !== 'function') return undefined;
  const allow = new Set(allowedHosts.map((host) => host.toLowerCase().replace(/\.$/, '')));
  const hostAllowed = (host) => allow.has(host) || allow.has('fal.media') && host.endsWith('.fal.media');
  return async (value) => {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.port || forbiddenHost(host) || !hostAllowed(host)) throw new Error('fal output URL rejected');
    const response = await fetchImpl(url, { method: 'GET', redirect: 'manual', headers: { accept: 'image/png,image/jpeg,image/webp' } });
    if (!response.ok || response.status >= 300 && response.status < 400) throw new Error('fal output fetch rejected');
    const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(mime)) throw new Error('fal output MIME rejected');
    const bytes = await boundedBytes(response, maxBytes);
    Object.defineProperty(bytes, 'contentType', { value: mime, enumerable: false });
    return bytes;
  };
}

function bytesOf(image) {
  if (image instanceof Uint8Array) return image;
  if (image instanceof ArrayBuffer) return new Uint8Array(image);
  throw new ModerationError('invalid_image');
}
function toBase64(bytes) { let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary); }
export function createOpenAIModerationTransport({ apiKey = '', fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey || typeof fetchImpl !== 'function') return undefined;
  return async ({ model, image, mime = 'image/png' } = {}) => {
    if (model !== MODERATION_MODEL || !['image/png','image/jpeg','image/webp'].includes(mime)) throw new ModerationError('moderation_unavailable');
    const payload = { model: MODERATION_MODEL, input: [{ type: 'image_url', image_url: { url: `data:${mime};base64,${toBase64(bytesOf(image))}` } }] };
    let response;
    try { response = await fetchImpl('https://api.openai.com/v1/moderations', { method: 'POST', redirect: 'manual', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' }, body: JSON.stringify(payload) }); }
    catch { throw new ModerationError('moderation_unavailable'); }
    if (!response.ok || response.status >= 300 && response.status < 400 || !(response.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) {
      console.error(JSON.stringify({ event: 'moderation_http_error', status: response.status, content_type: (response.headers.get('content-type') || '').split(';')[0] || 'missing' }));
      throw new ModerationError('moderation_unavailable');
    }
    const body = await response.json().catch(() => null); const flagged = body?.results?.[0]?.flagged;
    if (typeof flagged !== 'boolean' || !Array.isArray(body.results) || body.results.length !== 1) throw new ModerationError('moderation_unavailable');
    return { flagged };
  };
}

export { MAX_GRANT_TTL_SECONDS };
