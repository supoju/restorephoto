import siteConfig from '../../../lib/site-config.json' with { type: 'json' };

const mode = siteConfig.runtimePrivacy?.analytics ?? 'aggregate';
const serverOnly = new Set(['purchase', 'refund', 'checkout_started', 'checkout_completed', 'checkout_error']);
const moments = new Set(['wait', 'limit', 'result', 'export', 'return', 'page']);
const codes = new Set(['reason', 'where', 'stage', 'format', 'file_format', 'input_format', 'plan', 'plan_id', 'offer_id', 'product', 'capability', 'operation', 'mode', 'restoration_type', 'location', 'destination', 'tool', 'tool_name']);
const metrics = new Set(['duration_ms', 'ms', 'retry_count', 'megapixels', 'width', 'height', 'input_size']);
const jobMetrics = new Set(['ms', 'dur_s', 'kbps', 'megapixels', 'width', 'height', 'output_megapixels']);
const jobEnums = {
  outcome: ['ok', 'error', 'stopped'],
  next: ['play', 'download', 'adjust', 'retry', 'another', 'leave'],
  lane: ['device', 'cloud']
};
const plainCode = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
const hexId = /^[a-f0-9]{16}$/;
const maxBytes = 8192;
const headers = { 'cache-control': 'no-store' };
const fail = (status, error_code) => Response.json({ error_code }, { status, headers });
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const number = value => Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
const code = value => typeof value === 'string' && plainCode.test(value);

// Bounded isolate-local admission window. Never persist network addresses or
// QA visit identifiers in analytics, and never use the login session as sid.
const visitors = new Map();
function admit(request) {
  const now = Date.now();
  const qa = request.headers.get('x-shipsite-qa-visit');
  const key = qa ? `qa:${qa.slice(0, 128)}` : `ip:${request.headers.get('cf-connecting-ip') || 'local'}`;
  const current = visitors.get(key);
  if (current && current.until > now) return ++current.count <= 120;
  if (visitors.size >= 4096) {
    for (const [visitor, entry] of visitors) if (entry.until <= now) visitors.delete(visitor);
    if (visitors.size >= 4096) visitors.delete(visitors.keys().next().value);
  }
  visitors.set(key, { until: now + 60000, count: 1 });
  return true;
}

async function readEvent(request) {
  if (Number(request.headers.get('content-length')) > maxBytes) return { status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBytes) {
        await reader.cancel();
        return { status: 413 };
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size));
    return { body: JSON.parse(text) };
  } catch { return { status: 400 }; }
  finally { reader.releaseLock(); }
}

function cleanProps(name, input, request) {
  const props = {};
  if (input.probe === 1 || input.probe === true || request.headers.get('x-shipsite-probe') === '1' || request.headers.has('x-shipsite-qa-visit')) props.probe = 1;
  if (name === 'tool_job') {
    for (const [key, values] of Object.entries(jobEnums)) if (values.includes(input[key])) props[key] = input[key];
    for (const key of jobMetrics) if (number(input[key])) props[key] = input[key];
    if (props.outcome === 'error' && code(input.reason)) props.reason = input.reason;
    if (typeof input.fmt === 'string' && /^[a-z0-9]{1,10}(?:\+[a-z0-9]{1,10}){0,7}$/.test(input.fmt)) props.fmt = input.fmt;
    if (typeof input.use === 'string' && /^[a-z][a-z0-9_]{0,31}$/.test(input.use)) props.use = input.use;
    return props;
  }
  for (const key of codes) if (code(input[key])) props[key] = input[key];
  for (const key of metrics) if (number(input[key])) props[key] = input[key];
  if (typeof input.retry === 'boolean') props.retry = input.retry;
  if (moments.has(input.moment)) props.moment = input.moment;
  if (typeof input.variant === 'string' && input.variant.length <= 160 && /^[a-z0-9_.-]+(?::[a-z0-9_.-]+)?(?:,[a-z0-9_.-]+:[a-z0-9_.-]+)*$/i.test(input.variant)) props.variant = input.variant;
  if (name === 'page_view' && input.entrance === true) {
    props.entrance = true;
    if (typeof input.referrer === 'string' && /^[a-z0-9.-]{1,253}$/i.test(input.referrer)) props.referrer = input.referrer.toLowerCase();
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
      if (typeof input[key] === 'string' && /^[a-z0-9_. -]{1,80}$/i.test(input[key])) props[key] = input[key];
    }
    if (code(input.utm_content)) props.utm_content = input.utm_content;
    if (mode === 'session' && typeof input.returning === 'boolean') props.returning = input.returning;
  }
  if (mode === 'session') {
    for (const key of ['attempt_id', 'ref']) if (typeof input[key] === 'string' && hexId.test(input[key])) props[key] = input[key];
  }
  return props;
}

export async function handleSiteEvents(request, db) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
  const origin = request.headers.get('origin');
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get('sec-fetch-site') === 'cross-site') return fail(403, 'ORIGIN_REJECTED');
  if (mode === 'none') return fail(403, 'MEASUREMENT_DISABLED');
  if (!admit(request)) return fail(429, 'RATE_LIMITED');
  // sendBeacon with a string uses text/plain; a JSON Blob uses application/json.
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type && !['application/json', 'text/plain'].includes(type)) return fail(415, 'UNSUPPORTED_MEDIA_TYPE');
  const { body, status } = await readEvent(request);
  if (status) return fail(status, status === 413 ? 'EVENT_TOO_LARGE' : 'INVALID_EVENT');
  if (!object(body) || Object.keys(body).some(key => !['name', 'path', 'props', 'sid'].includes(key))) return fail(400, 'INVALID_EVENT');
  const { name, path, props, sid = '' } = body;
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{1,39}$/.test(name) || serverOnly.has(name)
    || typeof path !== 'string' || path.length > 256 || !/^\/(?!\/)[a-zA-Z0-9_./-]*$/.test(path) || path.includes('..') || /^\/api(?:\/|$)/.test(path)
    || !object(props) || Object.keys(props).length > 32 || typeof sid !== 'string'
    || (mode === 'session' && !hexId.test(sid))) return fail(400, 'INVALID_EVENT');
  const safe = cleanProps(name, props, request);
  if (name === 'task_error' && !safe.reason) return fail(400, 'INVALID_EVENT');
  const id = 'evt_' + Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, '0')).join('');
  try {
    const result = await db.prepare('INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, name, path, JSON.stringify(safe), new Date().toISOString(), mode === 'session' ? sid : '').run();
    if (result?.success === false || result?.meta?.changes !== 1) return fail(503, 'EVENT_STORAGE_UNAVAILABLE');
    return Response.json({ ok: true }, { status: 201, headers });
  } catch { return fail(503, 'EVENT_STORAGE_UNAVAILABLE'); }
}
