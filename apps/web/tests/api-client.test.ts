// Stage 11C-FE — api-client test suite.
//
// Pins the contract from
// docs/release/production-paid-delta-contract.md §6.1 + §6.2 +
// docs/api/openapi.yaml + docs/api/error-codes.json
//
// The api-client is the ONE boundary that talks to /api/* from the
// browser. The contract it must enforce (regardless of backend):
//
//   - withSession() intercepts exactly ONE 401 retry with POST
//     /api/session/start. After the retry, the original response is
//     returned to the caller (even if it is still 401/4xx/5xx). The
//     session-start call must never be retried more than once per
//     fetch attempt.
//   - All authenticated POSTs that may mutate MUST carry an
//     Idempotency-Key header (16..128 chars).
//   - No secret/token/cookie may be logged or echoed to console.*;
//     network errors are surfaced as structured results so the caller
//     decides what to render.
//   - parseErrorEnvelope normalizes the frozen error envelope from
//     docs/api/error-codes.json.
//   - coarseReferrerHost only returns the bare hostname of an EXTERNAL
//     http(s) referrer; same-site / malformed / non-http(s) / missing
//     → null.
//
// These tests are written FIRST (RED). The api-client module does not
// exist yet.

import {
  withSession,
  readRestorationStatus,
  generateIdempotencyKey,
  parseErrorEnvelope,
  coarseReferrerHost,
  ApiFetchResult,
  ApiErrorEnvelope,
  FetchLike
} from '@/lib/api-client';

type FetchCall = {
  input: RequestInfo | URL;
  init?: RequestInit;
};

function makeFetcher(plan: Array<{
  status: number;
  body?: string;
  headers?: Record<string, string>;
}>): { fetcher: FetchLike; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  let i = 0;
  const fetcher: FetchLike = async (input, init) => {
    calls.push({ input, init });
    const r = plan[i++] ?? plan[plan.length - 1];
    const headers = new Headers(r.headers || {});
    if (!headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }
    return new Response(r.body ?? '', { status: r.status, headers });
  };
  return { fetcher, calls };
}

describe('isolated preview API boundary', () => {
  const previous = process.env.NEXT_PUBLIC_BUILD_ENV;
  beforeEach(() => { process.env.NEXT_PUBLIC_BUILD_ENV = 'preview'; });
  afterEach(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
    else process.env.NEXT_PUBLIC_BUILD_ENV = previous;
  });

  test.each([
    'https://restorephoto.org/api', 'https://restorephoto.org/api/jobs',
    'https://www.restorephoto.org/api/session/start', '//restorephoto.org/api/jobs',
    '/\\restorephoto.org/api/jobs', '/api/../outside', '/api/%2e%2e/outside'
  ])('rejects %s before any request or fallback', async path => {
    const {fetcher,calls}=makeFetcher([{status:200}]);
    expect((await withSession(fetcher,path)).kind).toBe('network_error');
    expect(calls).toHaveLength(0);
  });

  test.each(['/api','/api/jobs'])('keeps %s and recovery attempts same-origin',async path=>{
    const {fetcher,calls}=makeFetcher([{status:401},{status:200},{status:503}]);
    const result=await withSession(fetcher,path,{redirect:'follow',mode:'cors'});
    expect(result.kind).toBe('error');
    expect(calls.map(c=>c.input)).toEqual([path,'/api/session/start',path]);
    for(const call of calls)expect(call.init).toMatchObject({mode:'same-origin',redirect:'error'});
  });

  test('a failed status request never falls back to a production URL',async()=>{
    const fetcher=jest.fn(async()=>{throw new TypeError('unavailable');});
    expect((await readRestorationStatus(fetcher,'job')).kind).toBe('network_error');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith('/api/jobs/job',expect.objectContaining({mode:'same-origin',redirect:'error'}));
  });
});

describe('read-only restoration recovery', () => {
  test.each([null, 'job_saved'])('never starts a session or repeats a status request on 401: %s', async jobId => {
    const {fetcher,calls}=makeFetcher([{status:401,body:'{}'}]);
    const result=await readRestorationStatus(fetcher,jobId);
    expect(result.status).toBe(401);
    expect(calls).toHaveLength(1);
    expect(calls[0].input).toBe(jobId ? '/api/jobs/job_saved' : '/api/jobs');
    expect(calls[0].init).toMatchObject({method:'GET',cache:'no-store',credentials:'include'});
    expect(calls[0].init?.body).toBeUndefined();
  });
});

describe('api-client.generateIdempotencyKey', () => {
  test('produces keys with length 16..128 inclusive', () => {
    for (let i = 0; i < 50; i++) {
      const k = generateIdempotencyKey();
      expect(k.length).toBeGreaterThanOrEqual(16);
      expect(k.length).toBeLessThanOrEqual(128);
    }
  });

  test('produces opaque base32/base64url-ish chars (no whitespace)', () => {
    for (let i = 0; i < 20; i++) {
      const k = generateIdempotencyKey();
      expect(k).toMatch(/^[A-Za-z0-9_-]+$/);
    }
  });

  test('repeated calls return distinct keys', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(generateIdempotencyKey());
    expect(seen.size).toBe(200);
  });
});

describe('api-client.withSession — 401 retry', () => {
  test('non-401 responses are returned to the caller untouched', async () => {
    const { fetcher, calls } = makeFetcher([{ status: 202, body: '{"ok":true}' }]);
    const res = await withSession(fetcher, '/api/uploads', { method: 'POST' });
    expect(calls.length).toBe(1);
    expect(res.status).toBe(202);
    expect(res.kind).toBe('ok');
  });

  test('401 triggers ONE POST /api/session/start then ONE retry of the original', async () => {
    const { fetcher, calls } = makeFetcher([
      { status: 401, body: '{"error_code":"AUTH_REQUIRED"}' },
      { status: 200, body: '{"visitor_id":"v1"}' },
      { status: 202, body: '{"job_id":"job_1","state":"queued"}' }
    ]);
    const res = await withSession(fetcher, '/api/uploads', { method: 'POST' });
    expect(calls.length).toBe(3);
    expect(String(calls[0].input)).toBe('/api/uploads');
    expect(String(calls[1].input)).toBe('/api/session/start');
    expect((calls[1].init?.method || 'GET').toUpperCase()).toBe('POST');
    expect(String(calls[2].input)).toBe('/api/uploads');
    // The retry is the original request, NOT another session-start.
    expect(String(calls[2].input)).not.toBe('/api/session/start');
    expect(res.status).toBe(202);
    expect(res.kind).toBe('ok');
  });

  test('session-start request is NEVER itself retried on 401', async () => {
    // If /api/session/start returns 401 we must not retry it; we
    // surface that 401 to the caller (auth still required, no loop).
    const { fetcher, calls } = makeFetcher([
      { status: 401, body: '{"error_code":"AUTH_REQUIRED"}' },
      { status: 401, body: '{"error_code":"AUTH_REQUIRED"}' }
    ]);
    const res = await withSession(fetcher, '/api/uploads', { method: 'POST' });
    expect(calls.length).toBe(2);
    expect(String(calls[1].input)).toBe('/api/session/start');
    expect(res.status).toBe(401);
    expect(res.kind).toBe('error');
  });

  test('after one session-start, a second 401 is surfaced (no infinite retry)', async () => {
    const { fetcher, calls } = makeFetcher([
      { status: 401, body: '{"error_code":"AUTH_REQUIRED"}' },
      { status: 200, body: '{}' },
      { status: 401, body: '{"error_code":"AUTH_REQUIRED"}' }
    ]);
    const res = await withSession(fetcher, '/api/uploads', { method: 'POST' });
    expect(calls.length).toBe(3);
    expect(res.status).toBe(401);
    expect(res.kind).toBe('error');
  });

  test('GET requests without an explicit idempotency key do NOT add one', async () => {
    const { fetcher, calls } = makeFetcher([{ status: 200, body: '{}' }]);
    await withSession(fetcher, '/api/jobs/job_x');
    const init = calls[0].init || {};
    const headers = new Headers(init.headers || {});
    expect(headers.get('Idempotency-Key')).toBeNull();
  });
});

describe('api-client.withSession — error envelope parsing', () => {
  test('4xx JSON body parses to { kind: "error", envelope }', async () => {
    const envelope: ApiErrorEnvelope = {
      error_code: 'PAYMENT_DISABLED',
      http_status: 503,
      retryable: false,
      user_message_key: 'error.payment_disabled',
      debit_outcome: 'not_applicable',
      request_id: 'req_test'
    };
    const { fetcher } = makeFetcher([{ status: 503, body: JSON.stringify(envelope) }]);
    const res = await withSession(fetcher, '/api/billing/checkout', { method: 'POST' });
    expect(res.kind).toBe('error');
    expect(res.status).toBe(503);
    expect(res.envelope?.error_code).toBe('PAYMENT_DISABLED');
    expect(res.envelope?.debit_outcome).toBe('not_applicable');
  });

  test('4xx non-JSON body still resolves to a structured error result', async () => {
    const { fetcher } = makeFetcher([{ status: 502, body: 'Bad Gateway' }]);
    const res = await withSession(fetcher, '/api/anything');
    expect(res.status).toBe(502);
    expect(res.kind).toBe('error');
    // Without a JSON envelope, envelope is null and we still surface
    // the status to the caller; the caller decides how to render.
    expect(res.envelope).toBeNull();
  });

  test('fetch network failure resolves to { kind: "network_error" } (never throws)', async () => {
    const fetcher: FetchLike = async () => {
      throw new TypeError('Failed to fetch');
    };
    const res = await withSession(fetcher, '/api/uploads');
    expect(res.kind).toBe('network_error');
    expect(res.status).toBe(0);
    expect(res.envelope).toBeNull();
  });
});

describe('api-client.withSession — secret / token hygiene', () => {
  test('withSession never logs the cookie, the idempotency key, or any token', async () => {
    const { fetcher, calls } = makeFetcher([
      { status: 401, body: '{"error_code":"AUTH_REQUIRED"}' },
      { status: 200, body: '{}' },
      {
        status: 202,
        body: '{"job_id":"job_x","state":"queued"}',
        headers: {
          'set-cookie': '__Host-fpr_session=eyJhbGciOiJIUzI1NiJ9.SECRETTOKEN; HttpOnly'
        }
      }
    ]);
    const spyError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const spyWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const spyLog = jest.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await withSession(fetcher, '/api/uploads', {
        method: 'POST',
        credentials: 'include'
      });
      // Aggregate everything that hit console.*
      const seen = [
        ...spyError.mock.calls.flat(),
        ...spyWarn.mock.calls.flat(),
        ...spyLog.mock.calls.flat()
      ]
        .map((v) => (typeof v === 'string' ? v : JSON.stringify(v)))
        .join('\n');
      expect(seen).not.toMatch(/SECRETTOKEN/);
      expect(seen).not.toMatch(/__Host-fpr_session=eyJ/);
      // Idempotency-Key value must not be in console output either.
      const ik = new Headers(calls[0].init?.headers || {}).get('Idempotency-Key');
      if (ik) expect(seen).not.toContain(ik);
    } finally {
      spyError.mockRestore();
      spyWarn.mockRestore();
      spyLog.mockRestore();
    }
  });
});

describe('api-client.parseErrorEnvelope', () => {
  test('parses frozen envelope verbatim', () => {
    const env: ApiErrorEnvelope = {
      error_code: 'TRIAL_EXHAUSTED',
      http_status: 402,
      retryable: false,
      user_message_key: 'error.trial_exhausted',
      debit_outcome: 'zero',
      request_id: 'r1'
    };
    const parsed = parseErrorEnvelope(JSON.stringify(env), 402);
    expect(parsed.error_code).toBe('TRIAL_EXHAUSTED');
    expect(parsed.http_status).toBe(402);
    expect(parsed.debit_outcome).toBe('zero');
  });

  test('non-JSON or malformed returns null', () => {
    expect(parseErrorEnvelope('not-json', 500)).toBeNull();
    expect(parseErrorEnvelope('{}', 500)).toBeNull();
    expect(parseErrorEnvelope(undefined, 500)).toBeNull();
  });

  test('partial envelope (missing fields) returns null to force fail-closed', () => {
    expect(
      parseErrorEnvelope(JSON.stringify({ error_code: 'X' }), 400)
    ).toBeNull();
  });
});

describe('api-client.coarseReferrerHost', () => {
  test('returns bare hostname for external https referrer', () => {
    expect(coarseReferrerHost('https://www.google.com/search?q=hi', 'https://app.example.test/'))
      .toBe('www.google.com');
  });

  test('strips path/query/fragment', () => {
    expect(coarseReferrerHost('https://duckduckgo.com/?q=x&y=z#frag', 'https://app.example.test/'))
      .toBe('duckduckgo.com');
  });

  test('lowercases hostname', () => {
    expect(coarseReferrerHost('https://WWW.GOOGLE.COM/path', 'https://app.example.test/'))
      .toBe('www.google.com');
  });

  test('same-site referrer becomes null (privacy-safe; never echoes to analytics)', () => {
    expect(coarseReferrerHost('https://app.example.test/x', 'https://app.example.test/'))
      .toBeNull();
  });

  test('subdomain of same registrable domain still same-site', () => {
    expect(coarseReferrerHost('https://api.app.example.test/x', 'https://app.example.test/'))
      .toBeNull();
  });

  test('malformed / non-http / empty referrer become null', () => {
    expect(coarseReferrerHost('', 'https://app.example.test/')).toBeNull();
    expect(coarseReferrerHost('not a url', 'https://app.example.test/')).toBeNull();
    expect(coarseReferrerHost('javascript:alert(1)', 'https://app.example.test/')).toBeNull();
    expect(coarseReferrerHost('file:///etc/passwd', 'https://app.example.test/')).toBeNull();
    expect(coarseReferrerHost(undefined, 'https://app.example.test/')).toBeNull();
  });

  test('userinfo in URL (credentials) is stripped before hostname read', () => {
    expect(coarseReferrerHost('https://user:pass@google.com/x', 'https://app.example.test/'))
      .toBe('google.com');
  });

  test('no current origin → treat all valid external http(s) hosts as external', () => {
    expect(coarseReferrerHost('https://google.com/q', '')).toBe('google.com');
    expect(coarseReferrerHost('https://google.com/q', null)).toBe('google.com');
  });
});
