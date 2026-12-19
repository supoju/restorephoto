import siteConfig from '../../../lib/site-config.json' with { type: 'json' };

const SERVER_ONLY = new Set(['purchase', 'refund', 'paid_task', 'checkout_started', 'checkout_completed', 'checkout_error', 'checkout_expired', 'payment_failed']);
const MOMENTS = new Set(['wait', 'limit', 'result', 'export', 'return', 'page']);
const EVENT_ID = /^evt_[0-9a-f]{16}$/;
const SESSION_ID = /^[0-9a-f]{16}$/;
const CODE = /^[a-z0-9][a-z0-9_.-]{0,39}$/;
const CAMPAIGN = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79}$/;
const MAX_BODY = 8192;
const RATE_LIMIT = 120;
const encoder = new TextEncoder();
// Workers disallow random generation during global-scope initialization.
// Lazily initialize the isolate fallback only inside a request.
let localRateSecret;
const codeKeys = new Set(['reason', 'stage', 'where', 'offer_id', 'plan_id', 'plan', 'product', 'capability', 'operation', 'format', 'file_format', 'mode', 'location', 'destination', 'restoration_type', 'download_stage', 'auth_method', 'signup_location', 'tool_name']);
const numberKeys = new Set(['duration_ms', 'retry_count', 'input_size', 'above_the_fold_time', 'megapixels']);
const jobNumbers = new Set(['ms', 'dur_s', 'kbps', 'megapixels', 'width', 'height', 'input_mp']);
const jobEnums = {
  outcome: ['ok', 'error', 'stopped'],
  next: ['play', 'download', 'adjust', 'retry', 'another', 'leave'],
  lane: ['device', 'cloud']
};

function reply(status, error_code) {
  const headers = { 'cache-control': 'no-store' };
  if (status === 405) headers.allow = 'POST';
  if (status === 429) headers['retry-after'] = '60';
  return Response.json(error_code ? { ok: false, error_code } : { ok: true }, { status, headers });
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function readBody(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY) return { status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
  const bytes = new Uint8Array(MAX_BODY);
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.byteLength > MAX_BODY) {
        await reader.cancel();
        return { status: 413 };
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    return { body: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length))) };
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }
}

function cleanProps(name, input, sid, headers) {
  const props = {};
  const entrance = name === 'page_view' && input.entrance === true;
  if (entrance) props.entrance = true;
  if (input.probe === 1 || input.probe === true || headers.has('x-shipsite-qa-visit') || headers.get('x-shipsite-probe') === '1') props.probe = 1;
  if (sid) {
    if (typeof input.attempt_id === 'string' && SESSION_ID.test(input.attempt_id)) props.attempt_id = input.attempt_id;
    if (typeof input.ref === 'string' && SESSION_ID.test(input.ref)) props.ref = input.ref;
    if (entrance && typeof input.returning === 'boolean') props.returning = input.returning;
  }
  if (name === 'tool_job') {
    for (const [key, values] of Object.entries(jobEnums)) if (values.includes(input[key])) props[key] = input[key];
    for (const key of jobNumbers) if (Number.isFinite(input[key]) && input[key] >= 0 && input[key] <= 1e9) props[key] = input[key];
    if (typeof input.fmt === 'string' && /^[a-z0-9]{1,8}(?:\+[a-z0-9]{1,8}){0,5}$/.test(input.fmt)) props.fmt = input.fmt;
    for (const key of ['reason', 'use']) if (typeof input[key] === 'string' && CODE.test(input[key])) props[key] = input[key];
    return props;
  }
  for (const [key, value] of Object.entries(input)) {
    if (codeKeys.has(key) && typeof value === 'string' && CODE.test(value)) props[key] = value;
    if (numberKeys.has(key) && Number.isFinite(value) && value >= 0 && value <= 1e9) props[key] = value;
    if (['retry', 'resumed'].includes(key) && typeof value === 'boolean') props[key] = value;
    if (key === 'moment' && MOMENTS.has(value)) props.moment = value;
    if (key === 'variant' && typeof value === 'string' && value.length <= 120 && /^[a-z0-9_.-]+:[a-z0-9_.-]+(?:,[a-z0-9_.-]+:[a-z0-9_.-]+)*$/.test(value)) props.variant = value;
    if (key === 'input_format' && ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(value)) props.input_format = value;
    if (key === 'lane' && jobEnums.lane.includes(value)) props.lane = value;
    if (!entrance || typeof value !== 'string') continue;
    if (key === 'referrer' && value.length <= 253 && /^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/i.test(value)) props.referrer = value.toLowerCase();
    if (['utm_source', 'utm_medium', 'utm_campaign'].includes(key) && CAMPAIGN.test(value) && !/[0-9a-f]{16,}/i.test(value)) props[key] = value;
    if (key === 'utm_content' && /^(?:hero|header|footer|nav|sidebar|inline|banner|button|cta|pricing|tool|result|export|menu|link|card|top|bottom)(?:[-_][a-z]{1,16})?$/.test(value)) props.utm_content = value;
  }
  return props;
}

async function admit(store, request, secret, now) {
  const windowStart = Math.floor(now / 60000);
  const qa = request.headers.get('x-shipsite-qa-visit');
  const principal = qa !== null ? `qa:${qa.slice(0, 128)}` : `ip:${request.headers.get('cf-connecting-ip') || 'unknown'}`;
  const material = secret ? encoder.encode(secret) : (localRateSecret ??= crypto.getRandomValues(new Uint8Array(32)));
  const key = await crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(`site-events:${windowStart}:${principal}`));
  const bucket = hex(new Uint8Array(digest));
  const result = await store.run(`INSERT INTO shipsite_event_rate_windows(bucket, window_start, attempts) VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?`, bucket, windowStart, RATE_LIMIT);
  if (result?.success === false || !Number.isInteger(result?.meta?.changes)) throw new Error('rate counter unavailable');
  if (result.meta.changes !== 1) return false;
  // Only transient abuse counters expire, never records in shipsite_events.
  if (new Uint8Array(digest)[0] < 8) {
    await store.run('DELETE FROM shipsite_event_rate_windows WHERE bucket IN (SELECT bucket FROM shipsite_event_rate_windows WHERE window_start < ? LIMIT 256)', windowStart - 2);
  }
  return true;
}

async function occurrenceId(body, headers) {
  // A transport may supply an occurrence key across retries. Never derive
  // identity from event contents, attempt_id, sid or a time bucket: two
  // identical exports are two real occurrences. The kit's four-field
  // anonymous beacon has no retry key and receives a fresh id each time.
  const supplied = body.id ?? body.event_id;
  if (supplied !== undefined) return typeof supplied === 'string' && EVENT_ID.test(supplied) ? supplied : null;
  const key = headers.get('idempotency-key');
  if (key !== null) {
    if (!/^[a-zA-Z0-9_-]{16,128}$/.test(key)) return null;
    if (EVENT_ID.test(key)) return key;
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`shipsite-event:${key}`));
    return `evt_${hex(new Uint8Array(digest, 0, 8))}`;
  }
  return `evt_${hex(crypto.getRandomValues(new Uint8Array(8)))}`;
}

export async function handleSiteEvents(request, { store, ipHashSecret, now, publicOrigin, mode = siteConfig.runtimePrivacy?.analytics ?? 'aggregate' }) {
  if (request.method !== 'POST') return reply(405, 'METHOD_NOT_ALLOWED');
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  if ((origin !== null && origin !== url.origin) || (fetchSite !== null && fetchSite !== 'same-origin')) return reply(403, 'ORIGIN_REJECTED');
  if (publicOrigin && url.origin !== publicOrigin && !(publicOrigin === 'https://restorephoto.org' && url.origin === 'https://www.restorephoto.org')) return reply(403, 'ORIGIN_REJECTED');
  if (!['aggregate', 'session'].includes(mode)) return reply(403, 'MEASUREMENT_DISABLED');
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!['application/json', 'text/plain', ''].includes(type)) return reply(415, 'UNSUPPORTED_MEDIA_TYPE');
  const { body, status } = await readBody(request);
  if (status) return reply(status, status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INVALID_REQUEST');
  if (!object(body) || typeof body.name !== 'string' || !/^[a-z][a-z0-9_]{1,39}$/.test(body.name) || SERVER_ONLY.has(body.name)) return reply(400, 'INVALID_REQUEST');
  if (typeof body.path !== 'string' || body.path.length > 256 || !/^\/(?!\/)[a-zA-Z0-9_/-]*$/.test(body.path) || body.path.startsWith('/api/')) return reply(400, 'INVALID_REQUEST');
  if (!object(body.props) || Object.keys(body.props).length > 32 || (body.sid !== undefined && typeof body.sid !== 'string')) return reply(400, 'INVALID_REQUEST');
  if (body.id !== undefined && body.event_id !== undefined && body.id !== body.event_id) return reply(400, 'INVALID_REQUEST');
  if (mode === 'session' && !SESSION_ID.test(body.sid || '')) return reply(400, 'INVALID_REQUEST');
  const sid = mode === 'session' ? body.sid : '';
  const props = cleanProps(body.name, body.props, sid, request.headers);
  if (body.name === 'task_error' && !props.reason) return reply(400, 'INVALID_REQUEST');
  const id = await occurrenceId(body, request.headers);
  if (!id) return reply(400, 'INVALID_REQUEST');
  if (typeof store?.run !== 'function' || typeof store?.first !== 'function') return reply(503, 'DURABLE_ROUTE_UNAVAILABLE');
  try {
    const timestamp = now();
    if (!await admit(store, request, ipHashSecret, timestamp)) return reply(429, 'RATE_LIMITED');
    const serialized = JSON.stringify(props, Object.keys(props).sort());
    const result = await store.run(`INSERT INTO shipsite_events(id, name, path, props, occurred_at, sid)
      VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`, id, body.name, body.path, serialized, new Date(timestamp).toISOString(), sid);
    if (result?.success === false || !Number.isInteger(result?.meta?.changes)) return reply(503, 'DURABLE_ROUTE_UNAVAILABLE');
    if (result.meta.changes === 0) {
      const prior = await store.first('SELECT id, name, path, props, occurred_at, sid FROM shipsite_events WHERE id=?', id);
      if (!prior) return reply(503, 'DURABLE_ROUTE_UNAVAILABLE');
      if (prior.name !== body.name || prior.path !== body.path || prior.props !== serialized || prior.sid !== sid) return reply(409, 'IDEMPOTENCY_CONFLICT');
    }
    return reply(200);
  } catch {
    return reply(503, 'DURABLE_ROUTE_UNAVAILABLE');
  }
}
