import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore, createSessionIssuer } from '../src/index.js';

// Synthetic-only route tests. No Google network, credentials, browser profile or
// production bindings. All assertions involving sensitive fields use booleans,
// so even a failing test cannot dump a cookie, authorization code or token.
const origin = 'https://restorephoto.org';
const env = { GOOGLE_OAUTH_ENABLED: 'true', GOOGLE_OAUTH_CLIENT_ID: 'r9-fixture-client', GOOGLE_OAUTH_CLIENT_SECRET: 'r9-fixture-secret', GOOGLE_OAUTH_STATE_SECRET: 's'.repeat(32), GOOGLE_OAUTH_TRANSACTION_SECRET: 't'.repeat(32), GOOGLE_OAUTH_REDIRECT_URI: origin + '/api/auth/google/callback' };
const secret = 'r9-synthetic-session-secret';
const keys = crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jsonPart = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

async function harness(t) {
  let clock = 100_000;
  const pair = await keys;
  const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'r9-key', alg: 'RS256', use: 'sig' };
  const grants = new Map();
  const jars = new Map();
  const counts = { token: 0, jwks: 0, validExchange: 0, unexpected: 0 };
  let failure = null;
  const store = new MemoryStore({ now: () => Math.floor(clock / 1000) });
  // Exercise the actual token POST construction and production RS256 verifier.
  // Network is intercepted rather than replacing googleIdTokenVerifier.
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') {
      counts.jwks++;
      return Response.json({ keys: [jwk] });
    }
    if (url !== 'https://oauth2.googleapis.com/token') {
      counts.unexpected++;
      throw new Error('unexpected outbound request blocked');
    }
    counts.token++;
    const body = new URLSearchParams(options.body);
    const grant = grants.get(body.get('code'));
    if (!grant) throw new Error('synthetic grant unavailable');
    grants.delete(body.get('code'));
    const challenge = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.get('code_verifier') || ''))).toString('base64url');
    const valid = options.method === 'POST' && body.get('grant_type') === 'authorization_code'
      && body.get('client_id') === env.GOOGLE_OAUTH_CLIENT_ID && body.get('client_secret') === env.GOOGLE_OAUTH_CLIENT_SECRET
      && body.get('redirect_uri') === env.GOOGLE_OAUTH_REDIRECT_URI && challenge === grant.challenge;
    if (!valid) throw new Error('synthetic token exchange contract rejected');
    counts.validExchange++;
    if (failure === 'transport') throw new Error('synthetic offline');
    const claims = { iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'r9-subject', email: 'r9@example.test', email_verified: true, nonce: grant.nonce, iat: Math.floor(clock / 1000), exp: Math.floor(clock / 1000) + 3600 };
    if (failure === 'nonce') claims.nonce = 'unbound';
    if (failure === 'audience') claims.aud = 'other-client';
    const content = `${jsonPart({ alg: 'RS256', kid: 'r9-key', typ: 'JWT' })}.${jsonPart(claims)}`;
    const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(content)));
    if (failure === 'signature') signature[0] ^= 1;
    return Response.json({ id_token: `${content}.${Buffer.from(signature).toString('base64url')}` });
  });
  const app = createApp({ store, sessionSecret: secret, ipHashSecret: secret, now: () => clock, googleEnv: env });
  function jar(host) {
    if (!jars.has(host)) jars.set(host, new Map());
    return jars.get(host);
  }
  function remember(response, url) {
    for (const cookie of response.headers.getSetCookie()) {
      const [value, ...raw] = cookie.split(';').map((part) => part.trim());
      const attrs = new Map(raw.map((part) => { const i = part.indexOf('='); return [part.slice(0, i < 0 ? undefined : i).toLowerCase(), i < 0 ? true : part.slice(i + 1)]; }));
      assert.ok(attrs.get('secure') === true && attrs.get('httponly') === true && attrs.get('path') === '/' && !attrs.has('domain') && attrs.get('samesite') === 'Lax', 'host-only secure cookie contract');
      const i = value.indexOf('='); const name = value.slice(0, i);
      if (attrs.get('max-age') === '0') jar(url.hostname).delete(name);
      else jar(url.hostname).set(name, { value: value.slice(i + 1), expires: clock + Number(attrs.get('max-age')) * 1000 });
    }
  }
  async function request(path, { accept = 'application/json', method = 'GET' } = {}) {
    const url = new URL(path, origin);
    const cookies = [...jar(url.hostname)].filter(([, entry]) => entry.expires > clock).map(([name, entry]) => `${name}=${entry.value}`).join('; ');
    const response = await app.fetch(new Request(url, { method, headers: { cookie: cookies, accept } }));
    remember(response, url);
    return response;
  }
  async function begin(target = '/pricing?from=header#packs') {
    const response = await request('/api/auth/google/begin?return_to=' + encodeURIComponent(target));
    return register(response);
  }
  function register(response) {
    assert.equal(response.status, 302, 'begin must redirect');
    const location = new URL(response.headers.get('location'));
    assert.ok(location.origin === 'https://accounts.google.com' && location.pathname === '/o/oauth2/v2/auth', 'begin must reach Google authorization endpoint');
    assert.ok(location.searchParams.get('redirect_uri') === env.GOOGLE_OAUTH_REDIRECT_URI && location.searchParams.get('code_challenge_method') === 'S256', 'exact callback and PKCE required');
    const flow = { state: location.searchParams.get('state'), nonce: location.searchParams.get('nonce'), challenge: location.searchParams.get('code_challenge'), code: crypto.randomUUID() };
    grants.set(flow.code, flow);
    return flow;
  }
  async function callback(flow, options) {
    return request(`/api/auth/google/callback?state=${encodeURIComponent(flow.state)}&code=${encodeURIComponent(flow.code)}`, options);
  }
  async function account(expected) {
    const response = await request('/api/auth/account');
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.authenticated, expected, 'subsequent account read must reflect server authentication');
    assert.ok(expected ? body.provider === 'google' && body.identity?.email === 'r9@example.test' : body.identity === null, 'account identity must match verified state');
  }
  t.after(() => assert.equal(counts.unexpected, 0, 'no unexpected outbound network'));
  return { request, begin, register, callback, account, counts, store, jar: jar('restorephoto.org'), advance: (seconds) => { clock += seconds * 1000; }, fail: (mode) => { failure = mode; },
    async anonymousSession() {
      const issued = await createSessionIssuer({ sessionSecret: secret, ipHashSecret: secret, now: () => clock }).issue({ visitorId: 'r9-anonymous-visitor' });
      remember(new Response(null, { headers: { 'set-cookie': issued.cookie } }), new URL(origin));
    } };
}

async function completed(h, flow, target) {
  const response = await h.callback(flow);
  assert.equal(response.status, 302, 'valid callback must complete');
  assert.ok(response.headers.get('location') === origin + target, 'callback must return to the exact safe original page');
  assert.ok(await response.text() === '', 'success must not render raw account JSON');
  await h.account(true);
  assert.equal((await h.request('/api/quota')).status, 200, 'issued session must authorize a subsequent protected read');
  await h.account(true);
  assert.equal(h.counts.token, h.counts.validExchange, 'each token request must satisfy PKCE and callback contract');
  assert.ok(h.counts.jwks > 0, 'production RS256 verifier must use controlled JWKS');
}

test('R9 fresh sign-in establishes a readable server session, not merely a redirect', async (t) => {
  const h = await harness(t); await h.account(false);
  const flow = await h.begin(); await h.account(false);
  await completed(h, flow, '/pricing?from=header#packs');
  const calls = h.counts.token;
  assert.equal((await h.callback(flow)).status, 401, 'consumed state must reject replay');
  assert.equal(h.counts.token, calls, 'replay must not reach Google');
  await h.account(true);
});

test('R9 www navigation canonicalizes before host-only cookie and completes on apex', async (t) => {
  const h = await harness(t);
  const response = await h.request('https://www.restorephoto.org/api/auth/google/begin?return_to=%2Fpricing%23packs');
  assert.equal(response.status, 302);
  assert.ok(response.headers.get('location') === origin + '/api/auth/google/begin?return_to=%2Fpricing%23packs', 'www must move to registered callback origin before Google');
  assert.equal(response.headers.has('set-cookie'), false);
  assert.equal(h.store.oauthTransactions.size, 0);
  const start = await h.request(response.headers.get('location'));
  assert.equal(start.status, 302);
  await completed(h, h.register(start), '/pricing#packs');
  const wwwAccount = await h.request('https://www.restorephoto.org/api/auth/account');
  assert.equal((await wwwAccount.json()).authenticated, false, 'host-only session must not leak to www');
});

for (const reverse of [false, true]) {
  test(`R9 simultaneous begins complete in ${reverse ? 'reverse' : 'start'} order after session installation`, async (t) => {
    const h = await harness(t);
    const flows = await Promise.all([h.begin('/pricing'), h.begin('/about')]);
    assert.ok(flows[0].state !== flows[1].state, 'independent states');
    for (const i of reverse ? [1, 0] : [0, 1]) await completed(h, flows[i], i === 0 ? '/pricing' : '/about');
    assert.equal(h.counts.token, 2);
  });
}

test('R9 real protected-route session renewal during consent preserves callback binding', async (t) => {
  const h = await harness(t); await h.anonymousSession();
  const flow = await h.begin();
  const before = h.jar.get('__Host-fpr_session').value;
  h.advance(5);
  assert.equal((await h.request('/api/quota')).status, 200);
  assert.ok(h.jar.get('__Host-fpr_session').value !== before, 'control: route really renewed the session');
  await completed(h, flow, '/pricing?from=header#packs');
});

for (const mode of ['transport', 'nonce', 'audience', 'signature']) {
  test(`R9 ${mode} failure remains closed and a fresh attempt recovers`, async (t) => {
    const h = await harness(t); const flow = await h.begin('/pricing'); h.fail(mode);
    assert.equal((await h.callback(flow)).status, 401);
    await h.account(false);
    assert.equal(h.counts.validExchange, 1, 'control: token exchange contract was valid before induced failure');
    h.fail(null);
    assert.equal((await h.callback(flow)).status, 401);
    assert.equal(h.counts.token, 1, 'failed transaction cannot be replayed');
    await completed(h, await h.begin('/pricing'), '/pricing');
  });
}

test('R9 cancellation consumes state and HTML retry preserves original page', async (t) => {
  const h = await harness(t); const flow = await h.begin('/pricing');
  const response = await h.request(`/api/auth/google/callback?state=${flow.state}&error=access_denied`, { accept: 'text/html' });
  assert.equal(response.status, 401);
  const html = await response.text();
  assert.ok(response.headers.get('content-type')?.includes('text/html') && html.includes('/api/auth/google/begin?return_to=%2Fpricing'), 'cancel must expose a safe retry');
  assert.ok(!html.includes(flow.state) && !html.includes(flow.code), 'retry must not disclose callback parameters');
  await h.account(false);
  assert.equal((await h.callback(flow)).status, 401);
  assert.equal(h.counts.token, 0);
  await completed(h, await h.begin('/pricing'), '/pricing');
});

for (const kind of ['missing-state', 'unknown-state', 'missing-binding', 'wrong-binding']) {
  test(`R9 ${kind} rejects before token exchange`, async (t) => {
    const h = await harness(t); const flow = await h.begin();
    if (kind === 'missing-state') flow.state = '';
    if (kind === 'unknown-state') flow.state = 'z'.repeat(32);
    if (kind === 'missing-binding') h.jar.clear();
    if (kind === 'wrong-binding') {
      // 912a951 used a single legacy binding; HEAD uses per-flow cookies.
      const binding = h.jar.get(`__Host-fpr_oauth_${flow.state}`) || h.jar.get('__Host-fpr_oauth');
      assert.ok(binding, 'control: begin supplied a binding cookie');
      binding.value = 'wrong.%2F';
    }
    assert.equal((await h.callback(flow)).status, 401);
    assert.equal(h.counts.token, 0);
    await h.account(false);
  });
}

const unsafeTargets = [
  ['external', 'https://attacker.example/'], ['protocol-relative', '//attacker.example/'],
  ['backslash', '/\\attacker.example/'], ['callback', '/api/auth/google/callback'],
  ['completion', '/auth/complete']
];
for (const [label, target] of unsafeTargets) {
  test(`R9 ${label} return target cannot escape or re-enter authentication`, async (t) => {
    const h = await harness(t);
    await completed(h, await h.begin(target), '/');
  });
}

test('R9 auth-route-alias return target cannot re-enter authentication', async (t) => {
  const h = await harness(t);
  const response = await h.callback(await h.begin('/auth/google/begin'));
  assert.equal(response.status, 302);
  await h.account(true);
  assert.equal(h.counts.validExchange, 1, 'control: exchange and authentication succeeded');
  const target = response.headers.get('location');
  // Observe the actual route rather than inferring that its name is unsafe.
  if (target !== origin + '/') {
    const followed = await h.request(target);
    const reentered = followed.status === 302 && new URL(followed.headers.get('location')).origin === 'https://accounts.google.com';
    t.diagnostic(`safe synthetic observation: authenticated=true, reentered_google=${reentered}`);
  }
  assert.ok(target === origin + '/', 'auth endpoint aliases must fall back to home, not restart Google sign-in');
});

// Return validation is intentionally stricter than routing: encoded/trailing
// forms must remain safe if a proxy or static host normalizes them later.
for (const prefix of ['/auth', '/api/auth']) {
  for (const suffix of ['', '/', '/google/begin', '/google/begin/?from=header#retry', '/google/callback?code=synthetic', '/complete/', '/account', '/logout', '/google/bootstrap-config']) {
    test(`R3 reserved return namespace ${prefix}${suffix}`, async (t) => {
      const h = await harness(t);
      await completed(h, await h.begin(prefix + suffix), '/');
    });
  }
}
for (const target of ['/auth/%67oogle/begin', '/%61uth/google/begin', '/api/%61uth/google/begin', '/auth%2fgoogle%2fbegin', '/api%2fauth%2fgoogle%2fbegin', '/%2561uth/google/begin', '/pricing/../auth/google/begin', '/pricing/%2e%2e/api/auth/google/begin', '/auth%5cgoogle%5cbegin', '/%2fattacker.example/', '/bad%ZZ']) {
  test(`R3 encoded or normalized unsafe return ${target}`, async (t) => {
    const h = await harness(t);
    await completed(h, await h.begin(target), '/');
  });
}
for (const target of ['/pricing?from=header#packs', '/about/', '/?from=google#restore-photo', '/author?next=%2Fauth%2Fgoogle%2Fbegin', '/api/authors', '/photos/caf%C3%A9?label=a%20b#photo']) {
  test(`R3 legitimate original page is preserved ${target}`, async (t) => {
    const h = await harness(t);
    await completed(h, await h.begin(target), target);
  });
}

test('R9 forged and expired session cookies cannot authenticate later account reads', async (t) => {
  const h = await harness(t);
  await completed(h, await h.begin('/account'), '/account');
  const session = h.jar.get('__Host-fpr_session');
  const valid = session.value;
  const [payload, signature] = valid.split('.');
  session.value = `${payload}.${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
  await h.account(false);
  assert.equal((await h.request('/api/quota')).status, 401);
  session.value = valid;
  await h.account(true);
  h.advance(1800);
  // Deliberately send the expired signed cookie to prove server-side expiry,
  // not only cookie-jar eviction. Real browsers normally omit it.
  session.expires = Infinity;
  await h.account(false);
  assert.equal((await h.request('/api/quota')).status, 401);
});
