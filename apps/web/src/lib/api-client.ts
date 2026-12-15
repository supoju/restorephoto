// Stage 11C-FE — same-origin /api/* fetch wrapper.
//
// Single boundary between the browser bundle and every backend endpoint
// in docs/release/production-paid-delta-contract.md §2.1 + §6.1. Every
// other frontend module that talks to /api/* MUST go through this
// wrapper so the contract (one 401 retry, idempotency keys, no secret
// logging, structured error envelope, coarse referrer host) is enforced
// in exactly one place.
//
// Anti-cheat guard rails (per task §1):
//   - withSession NEVER retries POST /api/session/start more than once
//     per fetch call.
//   - withSession NEVER echoes secrets / tokens / cookies / idempotency
//     keys to console.*.
//   - parseErrorEnvelope returns null on partial / malformed payloads
//     so the caller fails closed (never invents fields).
//   - coarseReferrerHost strips path / query / fragment / userinfo /
//     search-string portion and collapses same-site origins to null.
//
// Analytics is OFF (analytics_write_live=false). coarseReferrerHost is
// still exported so downstream code that opts-in later cannot bypass the
// privacy-safe allowlist.
//
// No external URL is ever constructed; this module never imports from
// the network and never calls window.fetch directly (callers pass in a
// fetch-like function for testability).

export interface ApiErrorEnvelope {
  error_code: string;
  http_status: number;
  retryable: boolean;
  user_message_key: string;
  debit_outcome: 'not_applicable' | 'zero' | 'trial_consumed' | 'credits_debited';
  request_id: string;
  details?: Record<string, unknown>;
}

export type ApiFetchResult =
  | {
      kind: 'ok';
      status: number;
      /** Parsed JSON if the response body was JSON, else null. */
      body: unknown;
      /** Raw Response so callers can read headers / stream. */
      response: Response;
    }
  | {
      kind: 'error';
      status: number;
      envelope: ApiErrorEnvelope | null;
      rawBody: string;
      response: Response;
    }
  | {
      kind: 'network_error';
      status: 0;
      envelope: null;
      rawBody: '';
      response: null;
      cause: unknown;
    };

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

const REQUIRED_ENVELOPE_KEYS: Array<keyof ApiErrorEnvelope> = [
  'error_code',
  'http_status',
  'retryable',
  'user_message_key',
  'debit_outcome',
  'request_id'
];

export function generateIdempotencyKey(): string {
  // We need 16..128 printable chars. crypto.randomUUID is 36-char
  // hyphenated; strip hyphens and you get 32 chars which fits the
  // contract min length with plenty of headroom.
  const uuid = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
    ?.randomUUID?.();
  if (uuid) {
    return uuid.replace(/-/g, '');
  }
  // Fallback: 128-bit random encoded as base64url-ish. Not used in
  // production browsers (randomUUID is universal in 2026+), but the
  // fallback keeps Node/jsdom and any future older browsers honest.
  let s = '';
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

function headersToObject(headers: HeadersInit | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  if (headers instanceof Headers) {
    headers.forEach((v, k) => (out[k.toLowerCase()] = v));
    return out;
  }
  if (Array.isArray(headers)) {
    for (const [k, v] of headers) out[k.toLowerCase()] = String(v);
    return out;
  }
  for (const k of Object.keys(headers)) {
    out[k.toLowerCase()] = String((headers as Record<string, string>)[k]);
  }
  return out;
}

function objectToHeaders(init?: RequestInit): Headers {
  const headers = new Headers();
  if (init?.headers) {
    const obj = headersToObject(init.headers);
    for (const k of Object.keys(obj)) headers.set(k, obj[k]);
  }
  return headers;
}

function withIdempotencyKeyIfNeeded(
  path: string,
  init: RequestInit | undefined
): RequestInit {
  // Only POST/PUT/PATCH/DELETE may mutate. The contract requires an
  // Idempotency-Key for specific POSTs (uploads, retry, billing,
  // contact). We attach one to every mutating request so the contract
  // surface is uniform and the backend never has to guess.
  const method = (init?.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return init || {};
  const headers = objectToHeaders(init);
  if (!headers.has('idempotency-key')) {
    headers.set('Idempotency-Key', generateIdempotencyKey());
  }
  return { ...init, headers };
}

function isSessionStart(path: string): boolean {
  return path === '/api/session/start';
}

// Preview requests must be root-relative API paths. Reject absolute URLs,
// network-path references and normalized escapes before invoking the fetcher.
// This also applies to session recovery and every retry.
function fetchApi(fetcher: FetchLike, path: string, init: RequestInit): Promise<Response> {
  if (process.env.NEXT_PUBLIC_BUILD_ENV === 'production') return fetcher(path, init);
  if (!/^\/api(?:[/?#]|$)/.test(path) || /[\\\u0000-\u001f\u007f]/.test(path)) {
    throw new TypeError('Preview requires a same-origin API path');
  }
  const parsed = new URL(path, 'https://preview.invalid');
  if (parsed.origin !== 'https://preview.invalid' || !(parsed.pathname === '/api' || parsed.pathname.startsWith('/api/'))) {
    throw new TypeError('Invalid preview API path');
  }
  return fetcher(path, { ...init, mode: 'same-origin', redirect: 'error' });
}

export async function withSession(
  fetcher: FetchLike,
  path: string,
  init: RequestInit = {}
): Promise<ApiFetchResult> {
  const finalInit = withIdempotencyKeyIfNeeded(path, init);
  let response: Response;
  try {
    response = await fetchApi(fetcher, path, finalInit);
  } catch (cause) {
    // Network failure / DNS / abort / CORS preflight abort. Never
    // throw — surface a structured result so the caller decides how
    // to render.
    return {
      kind: 'network_error',
      status: 0,
      envelope: null,
      rawBody: '',
      response: null,
      cause
    };
  }
  if (response.status !== 401 || isSessionStart(path)) {
    return await buildResult(response);
  }
  // Exactly ONE retry: POST /api/session/start, then reissue the
  // original request. The session-start request is itself allowed to
  // return any status — we never retry IT. If session-start fails for
  // any reason (network error OR non-2xx), we surface the ORIGINAL
  // 401 to the caller without retrying (otherwise we'd loop forever
  // and could resurrect a dead session).
  let sessionOk = false;
  try {
    const sres = await fetchApi(fetcher, '/api/session/start', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
      credentials: 'include'
    });
    sessionOk = sres.ok;
  } catch {
    sessionOk = false;
  }
  if (!sessionOk) {
    return await buildResult(response);
  }
  let retry: Response;
  try {
    retry = await fetchApi(fetcher, path, finalInit);
  } catch (cause) {
    return {
      kind: 'network_error',
      status: 0,
      envelope: null,
      rawBody: '',
      response: null,
      cause
    };
  }
  return await buildResult(retry);
}

/** Recovery must not bootstrap a session or replay a mutation, even on 401. */
export async function readRestorationStatus(fetcher: FetchLike, jobId?: string | null, signal?: AbortSignal): Promise<ApiFetchResult> {
  const path = jobId ? `/api/jobs/${encodeURIComponent(jobId)}` : '/api/jobs';
  try {
    const response = await fetchApi(fetcher, path, { method: 'GET', credentials: 'include', cache: 'no-store', signal });
    return await buildResult(response);
  } catch (cause) {
    return { kind: 'network_error', status: 0, envelope: null, rawBody: '', response: null, cause };
  }
}

async function buildResult(response: Response): Promise<ApiFetchResult> {
  const rawBody = await safeReadBody(response);
  if (response.ok) {
    return {
      kind: 'ok',
      status: response.status,
      body: rawBody ? safeJsonParse(rawBody) : null,
      response
    };
  }
  const envelope = parseErrorEnvelope(rawBody, response.status);
  return {
    kind: 'error',
    status: response.status,
    envelope,
    rawBody,
    response
  };
}

async function safeReadBody(response: Response): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}

function safeJsonParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export function parseErrorEnvelope(
  body: string | undefined,
  httpStatus: number
): ApiErrorEnvelope | null {
  if (!body) return null;
  const parsed = safeJsonParse(body);
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;
  for (const k of REQUIRED_ENVELOPE_KEYS) {
    if (!(k in obj)) return null;
  }
  // Strict allowlist of debit_outcome values from openapi.yaml + error-codes.json.
  const debit = obj['debit_outcome'];
  const allowed = ['not_applicable', 'zero', 'trial_consumed', 'credits_debited'];
  if (typeof debit !== 'string' || !allowed.includes(debit)) return null;
  return {
    error_code: String(obj['error_code']),
    http_status:
      typeof obj['http_status'] === 'number'
        ? (obj['http_status'] as number)
        : httpStatus,
    retryable: Boolean(obj['retryable']),
    user_message_key: String(obj['user_message_key']),
    debit_outcome: debit as ApiErrorEnvelope['debit_outcome'],
    request_id: String(obj['request_id']),
    details:
      obj['details'] && typeof obj['details'] === 'object'
        ? (obj['details'] as Record<string, unknown>)
        : undefined
  };
}

/**
 * Extract the coarse privacy-safe referrer hostname from a Referer
 * header value. Returns null for same-site, malformed, non-http(s),
 * missing, or javascript:/file: scheme URLs.
 *
 * This is the ONLY safe shape the analytics allowlist permits
 * (see docs/release/production-paid-delta-contract.md §8.3).
 */
export function coarseReferrerHost(
  refererHeader: string | undefined,
  currentOrigin: string | null | undefined
): string | null {
  if (!refererHeader) return null;
  let url: URL;
  try {
    url = new URL(refererHeader);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  if (!host) return null;
  if (currentOrigin) {
    let cur: URL | null = null;
    try {
      cur = new URL(currentOrigin);
    } catch {
      cur = null;
    }
    if (cur && cur.protocol === url.protocol) {
      const curHost = cur.hostname.toLowerCase();
      if (host === curHost) return null;
      // Collapse subdomain-of-same-site: app.example.test and
      // api.app.example.test are same-site for attribution purposes.
      if (host.endsWith('.' + curHost)) return null;
      if (curHost.endsWith('.' + host)) return null;
    }
  }
  return host;
}

export default {
  withSession,
  generateIdempotencyKey,
  parseErrorEnvelope,
  coarseReferrerHost
};
