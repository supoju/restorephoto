import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore, createSessionIssuer } from '../src/index.js';

const env = { GOOGLE_OAUTH_ENABLED: 'true', GOOGLE_OAUTH_CLIENT_ID: 'fixture-client', GOOGLE_OAUTH_CLIENT_SECRET: 'fixture-secret', GOOGLE_OAUTH_STATE_SECRET: 's'.repeat(32), GOOGLE_OAUTH_TRANSACTION_SECRET: 't'.repeat(32), GOOGLE_OAUTH_REDIRECT_URI: 'https://restorephoto.org/api/auth/google/callback' };
const origin = 'https://restorephoto.org';
const secret = 'fixture-session-secret';
function harness() {
  let clock = 100_000;
  let tokenCalls = 0;
  let nonce;
  const store = new MemoryStore({ now: () => Math.floor(clock / 1000) });
  const jar = new Map();
  const app = createApp({ store, sessionSecret: secret, ipHashSecret: secret, googleEnv: env, now: () => clock,
    googleTokenTransport: async () => { tokenCalls++; return { id_token: 'fixture' }; },
    googleIdTokenVerifier: async () => ({ iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'fixture-subject', exp: 1000, iat: 50, nonce, email: 'fixture@example.com', email_verified: true }) });
  function remember(response) {
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';', 1)[0]; const i = pair.indexOf('=');
      if (/Max-Age=0(?:;|$)/i.test(cookie)) jar.delete(pair.slice(0, i));
      else jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
  }
  async function request(path, { accept = 'application/json', rememberCookies = true } = {}) {
    const response = await app.fetch(new Request(origin + path, { headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), accept } }));
    if (rememberCookies) remember(response);
    return response;
  }
  async function begin(target = '/pricing?from=header#packs') {
    const response = await request('/api/auth/google/begin?return_to=' + encodeURIComponent(target));
    assert.equal(response.status, 302);
    const location = new URL(response.headers.get('location'));
    return { state: location.searchParams.get('state'), nonce: location.searchParams.get('nonce') };
  }
  async function callback(flow, options) { nonce = flow.nonce; return request(`/api/auth/google/callback?state=${flow.state}&code=fixture`, options); }
  async function session() {
    clock += 1000;
    remember(new Response(null, { headers: { 'set-cookie': (await createSessionIssuer({ secret, now: () => clock }).issue({ visitorId: 'fixture-visitor' })).cookie } }));
  }
  return { app, jar, store, request, begin, callback, session, advance: (seconds) => { clock += seconds * 1000; }, get tokenCalls() { return tokenCalls; } };
}

for (const age of [599, 600, 601]) {
  test(`saved OAuth transaction callback at ${age}s enforces expiry before token exchange and rejects replay`, async () => {
    const h = harness();
    const flow = await h.begin();
    assert.equal(h.store.oauthTransactions.size, 1, 'must persist before advancing time');
    const saved = [...h.store.oauthTransactions.values()][0];
    assert.equal(saved.expiresAt - saved.createdAt, 600);
    h.advance(age);
    assert.equal((await h.callback(flow)).status, age < 600 ? 302 : 401);
    assert.equal(h.tokenCalls, age < 600 ? 1 : 0);
    assert.equal((await (await h.request('/api/auth/account')).json()).authenticated, age < 600);
    assert.equal((await h.callback(flow)).status, 401);
    assert.equal(h.tokenCalls, age < 600 ? 1 : 0, 'replay must not exchange a token');
  });
}

test('both overlapping anonymous flows complete after the first callback installs a session', async () => {
  const h = harness();
  const first = await h.begin('/pricing'); const second = await h.begin('/about');
  assert.equal((await h.callback(first)).status, 302);
  const response = await h.callback(second);
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), origin + '/about');
  assert.equal((await (await h.request('/api/auth/account')).json()).authenticated, true);
  assert.equal((await h.callback(second)).status, 401, 'one-time transaction must reject replay');
});

test('session renewal during Google consent does not invalidate the original-page callback', async () => {
  const h = harness(); await h.session(); const flow = await h.begin(); await h.session();
  const response = await h.callback(flow);
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), origin + '/pricing?from=header#packs');
  assert.equal((await (await h.request('/api/auth/account')).json()).authenticated, true);
});

test('www begin moves to the configured callback origin before creating any host-only binding', async () => {
  const h = harness();
  const response = await h.app.fetch(new Request('https://www.restorephoto.org/api/auth/google/begin?return_to=%2Fpricing%23packs'));
  assert.equal(response.status, 302);
  assert.ok(response.headers.get('location') === origin + '/api/auth/google/begin?return_to=%2Fpricing%23packs', 'must redirect to apex before Google');
  assert.equal(response.headers.has('set-cookie'), false);
  assert.equal(h.store.oauthTransactions.size, 0);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('browser cancellation offers a clean retry without leaking callback parameters or creating an account', async () => {
  const h = harness(); const flow = await h.begin('/pricing');
  const response = await h.request(`/api/auth/google/callback?state=${flow.state}&error=access_denied`, { accept: 'text/html' });
  assert.equal(response.status, 401);
  assert.match(response.headers.get('content-type') || '', /text\/html/);
  const body = await response.text();
  assert.match(body, /\/api\/auth\/google\/begin\?return_to=%2Fpricing/);
  assert.ok(!body.includes(flow.state));
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(h.jar.size, 0, 'cancelled flow cookie must be cleared');
  assert.equal((await (await h.request('/api/auth/account')).json()).authenticated, false);
  const retry = await h.begin('/pricing');
  assert.equal((await h.callback(retry)).status, 302);
});

test('OAuth redirects are never cacheable and do not forward callback URL as referrer', async () => {
  const h = harness();
  const start = await h.request('/api/auth/google/begin');
  assert.equal(start.headers.get('cache-control'), 'no-store');
  const location = new URL(start.headers.get('location'));
  const response = await h.callback({ state: location.searchParams.get('state'), nonce: location.searchParams.get('nonce') });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
});

for (const mutation of ['missing-binding', 'wrong-binding', 'wrong-state', 'wrong-nonce']) {
  test(`callback still fails closed for ${mutation}`, async () => {
    const h = harness(); const flow = await h.begin();
    if (mutation === 'missing-binding') h.jar.clear();
    if (mutation === 'wrong-binding') h.jar.set(`__Host-fpr_oauth_${flow.state}`, 'wrong.%2F');
    if (mutation === 'wrong-state') flow.state = 'a'.repeat(32);
    if (mutation === 'wrong-nonce') flow.nonce = 'wrong';
    const response = await h.callback(flow, { accept: 'text/html' });
    assert.equal(response.status, 401);
    assert.equal((await (await h.request('/api/auth/account')).json()).authenticated, false);
  });
}
