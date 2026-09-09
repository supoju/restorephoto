import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, MemoryStore, createSessionIssuer, createOAuthTransaction, authorizationUrl, createGoogleJwksResolver, googleOAuthReady, verifyGoogleIdToken, verifyGoogleIdTokenClaims } from '../src/index.js';
import { processOAuthTransactionCleanup } from '../src/retention.js';

const env = { GOOGLE_OAUTH_ENABLED: 'true', GOOGLE_OAUTH_CLIENT_ID: 'client-id', GOOGLE_OAUTH_CLIENT_SECRET: 'secret', GOOGLE_OAUTH_STATE_SECRET: 'x'.repeat(32), GOOGLE_OAUTH_TRANSACTION_SECRET: 'y'.repeat(32), GOOGLE_OAUTH_REDIRECT_URI: 'https://restorephoto.org/api/auth/google/callback' };

function setCookies(response) {
  const nativeCookies = response.headers.getSetCookie?.();
  if (nativeCookies?.length) return nativeCookies;
  return (response.headers.get('set-cookie') || '').split(/,\s*(?=__Host-fpr_[^=]+=)/).filter(Boolean);
}

function cookieByName(cookies, name) {
  const cookie = cookies.find((value) => value.startsWith(`${name}=`));
  assert.ok(cookie, `expected ${name} cookie`);
  const [pair, ...attributes] = cookie.split(';').map((part) => part.trim());
  return { value: pair.slice(name.length + 1), attributes: new Map(attributes.map((attribute) => {
    const separator = attribute.indexOf('=');
    return [attribute.slice(0, separator < 0 ? undefined : separator).toLowerCase(), separator < 0 ? true : attribute.slice(separator + 1)];
  })) };
}

test('Google OAuth is default-off and advertises no credentials', async () => {
  const app = createApp({ store: new MemoryStore(), googleEnv: {} });
  const response = await app.fetch(new Request('https://local.test/api/auth/google/begin'));
  assert.equal(response.status, 401);
  assert.equal(googleOAuthReady({ GOOGLE_OAUTH_ENABLED: 'false' }), false);
});

test('Google bootstrap config exposes only the public Turnstile site key', async () => {
  const app = createApp({ googleEnv: { ...env, TURNSTILE_SITE_KEY: '0xpublic-site-key' } });
  const response = await app.fetch(new Request('https://local.test/api/auth/google/bootstrap-config'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { turnstile_site_key: '0xpublic-site-key' });
});

test('app session bootstrap remains protected by Turnstile, while an existing app session may start Google OAuth', async () => {
  const sessionSecret = 'session-secret-'.repeat(3);
  const ipHashSecret = 'ip-secret-'.repeat(3);
  const store = new MemoryStore();
  const app = createApp({
    store,
    sessionSecret,
    ipHashSecret,
    turnstileSecret: 'turnstile-secret',
    turnstileTransport: async () => new Response(JSON.stringify({ success: true })),
    googleEnv: env,
    now: () => 1_000_000
  });
  const denied = await app.fetch(new Request('https://local.test/api/session/start', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
  }));
  assert.equal(denied.status, 401);
  const bootstrapped = await app.fetch(new Request('https://local.test/api/session/start', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ 'cf-turnstile-token': 'verified-token' })
  }));
  assert.equal(bootstrapped.status, 200);
  assert.match(bootstrapped.headers.get('set-cookie'), /^__Host-fpr_session=.*HttpOnly.*Secure.*SameSite=Lax/);
  const begin = await app.fetch(new Request('https://local.test/api/auth/google/begin', {
    headers: { cookie: bootstrapped.headers.get('set-cookie').split(';', 1)[0] }
  }));
  assert.equal(begin.status, 302);
  assert.match(begin.headers.get('location'), /^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
});

test('direct Google OAuth bootstrap issues only bounded secure transient cookies before callback', async () => {
  const sessionSecret = 'session-secret-'.repeat(3);
  const ipHashSecret = 'ip-secret-'.repeat(3);
  const app = createApp({ store: new MemoryStore(), sessionSecret, ipHashSecret, turnstileSecret: 'turnstile-secret', googleEnv: env, now: () => 1_000_000 });
  const response = await app.fetch(new Request('https://local.test/api/auth/google/begin', { headers: { 'CF-Connecting-IP': '203.0.113.20', 'User-Agent': 'oauth-only-test' } }));
  assert.equal(response.status, 302);
  assert.match(response.headers.get('location') || '', /^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
  const cookies = setCookies(response);
  const oauthName = cookies.map((cookie) => cookie.split('=', 1)[0]).find((name) => name.startsWith('__Host-fpr_oauth_'));
  assert.ok(oauthName);
  const oauth = cookieByName(cookies, oauthName);
  assert.equal(oauth.attributes.get('path'), '/');
  assert.equal(oauth.attributes.get('max-age'), '600');
  assert.equal(oauth.attributes.get('httponly'), true);
  assert.equal(oauth.attributes.get('secure'), true);
  assert.equal(oauth.attributes.get('samesite'), 'Lax');
  assert.match(oauth.value, /^[^.]+\.%2F$/);
  assert.equal(cookies.some((cookie) => cookie.startsWith('__Host-fpr_session=')), false);
});

test('overlapping Google sign-in attempts keep independent callback bindings', async () => {
  const sessionSecret = 'session-secret-'.repeat(3); const ipHashSecret = 'ip-secret-'.repeat(3);
  const store = new MemoryStore({ now: () => 100 });
  let firstState = ''; let firstNonce = '';
  const app = createApp({ store, sessionSecret, ipHashSecret, googleEnv: env, now: () => 100_000, googleTokenTransport: async () => ({ id_token: 'opaque' }), googleIdTokenVerifier: async () => ({ iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'overlap-subject', exp: 1000, iat: 50, nonce: firstNonce, email: 'person@example.com', email_verified: true }) });
  const jar = new Map();
  const remember = (response) => { for (const cookie of setCookies(response)) { const pair = cookie.split(';', 1)[0]; jar.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)); } };
  const cookieHeader = () => [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
  const first = await app.fetch(new Request('https://local.test/api/auth/google/begin?return_to=%2Fpricing'));
  remember(first);
  const firstAuthorization = new URL(first.headers.get('location'));
  firstState = firstAuthorization.searchParams.get('state'); firstNonce = firstAuthorization.searchParams.get('nonce');
  const second = await app.fetch(new Request('https://local.test/api/auth/google/begin?return_to=%2Fabout', { headers: { cookie: cookieHeader() } }));
  remember(second);
  const response = await app.fetch(new Request(`https://local.test/api/auth/google/callback?state=${encodeURIComponent(firstState)}&code=c`, { headers: { cookie: cookieHeader() } }));
  assert.equal(response.status, 302, await response.clone().text());
  assert.equal(response.headers.get('location'), 'https://local.test/pricing');
});

test('authorization code transaction uses exact callback, PKCE and one-time expiry', async () => {
  const tx = await createOAuthTransaction({ visitorId: 'v1', sessionBinding: 'cookie', env, now: 100 });
  const url = new URL(authorizationUrl(tx, env));
  assert.equal(url.pathname, '/o/oauth2/v2/auth');
  assert.equal(url.searchParams.get('redirect_uri'), env.GOOGLE_OAUTH_REDIRECT_URI);
  assert.equal(url.searchParams.get('scope'), 'openid email profile');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('nonce'), tx.stateDigest);
  const store = new MemoryStore({ now: () => 100 });
  assert.equal(await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET), true);
  assert.equal((await store.consumeOAuthTransaction(tx.stateDigest, 109, env.GOOGLE_OAUTH_TRANSACTION_SECRET))?.visitorId, 'v1');
  assert.equal(await store.consumeOAuthTransaction(tx.stateDigest, 109, env.GOOGLE_OAUTH_TRANSACTION_SECRET), null);
  const expiring = await createOAuthTransaction({ visitorId: 'v1', sessionBinding: 'cookie', env, now: 100 });
  assert.equal(await store.saveOAuthTransaction(expiring, env.GOOGLE_OAUTH_TRANSACTION_SECRET), true);
  assert.equal(await store.consumeOAuthTransaction(expiring.stateDigest, 701, env.GOOGLE_OAUTH_TRANSACTION_SECRET), null);
});

test('OAuth verifier is encrypted at rest and decrypts only with bound transaction context', async () => {
  const { encryptOAuthVerifier, decryptOAuthVerifier } = await import('../src/google-oauth.js');
  const tx = await createOAuthTransaction({ visitorId: 'visitor-a', sessionBinding: 'session-a', env, now: 100, transactionId: 'tx-a' });
  const ciphertext = await encryptOAuthVerifier(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  assert.notEqual(ciphertext, tx.codeVerifier);
  assert.match(ciphertext, /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  const context = { ...tx, codeVerifierCiphertext: ciphertext };
  assert.equal(await decryptOAuthVerifier(context, env.GOOGLE_OAUTH_TRANSACTION_SECRET), tx.codeVerifier);
  assert.equal(await decryptOAuthVerifier({ ...context, visitorId: 'visitor-b' }, env.GOOGLE_OAUTH_TRANSACTION_SECRET), null);
  assert.equal(await decryptOAuthVerifier(context, 'z'.repeat(32)), null);
  const [version, nonce, encryptedVerifier] = ciphertext.split('.');
  const tamperedNonceCharacter = nonce[0] === 'A' ? 'B' : 'A';
  const tamperedCiphertext = `${version}.${tamperedNonceCharacter}${nonce.slice(1)}.${encryptedVerifier}`;
  assert.notEqual(tamperedCiphertext, ciphertext);
  assert.equal(await decryptOAuthVerifier({ ...context, codeVerifierCiphertext: tamperedCiphertext }, env.GOOGLE_OAUTH_TRANSACTION_SECRET), null);
  assert.equal(await decryptOAuthVerifier({ ...context, codeVerifierCiphertext: 'v2.bad.format' }, env.GOOGLE_OAUTH_TRANSACTION_SECRET), null);
});

test('MemoryStore stores ciphertext and cleans consumed transactions in bounded batches', async () => {
  const store = new MemoryStore({ now: () => 100 });
  const tx = await createOAuthTransaction({ visitorId: 'v1', sessionBinding: 's1', env, now: 100, transactionId: 'tx-plain' });
  assert.equal(await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET), true);
  const durable = store.oauthTransactions.get(tx.stateDigest);
  assert.equal(durable.codeVerifier, undefined);
  assert.equal(JSON.stringify(durable).includes(tx.codeVerifier), false);
  const consumed = await store.consumeOAuthTransaction(tx.stateDigest, 101, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  assert.equal(consumed.codeVerifier, tx.codeVerifier);
  assert.equal(await store.cleanupOAuthTransactions(101, 10), 1);
  assert.equal(store.oauthTransactions.size, 0);
});

test('OAuth cleanup preserves active transactions and retries after a cleanup failure', async () => {
  const store = new MemoryStore({ now: () => 100 });
  const active = await createOAuthTransaction({ visitorId: 'v1', sessionBinding: 's1', env, now: 100, transactionId: 'active' });
  await store.saveOAuthTransaction(active, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  assert.deepEqual(await processOAuthTransactionCleanup({ repository: store, now: 101, limit: 100 }), { scanned: 100, deleted: 0, failed: 0 });
  assert.equal(store.oauthTransactions.size, 1);
  let attempts = 0;
  const flaky = { async cleanupOAuthTransactions() { attempts += 1; if (attempts === 1) throw new Error('temporary'); return 1; } };
  assert.deepEqual(await processOAuthTransactionCleanup({ repository: flaky, now: 101, limit: 100 }), { scanned: 0, deleted: 0, failed: 1 });
  assert.deepEqual(await processOAuthTransactionCleanup({ repository: flaky, now: 101, limit: 100 }), { scanned: 100, deleted: 1, failed: 0 });
});

test('callback cannot authorize without an ID-token verifier', async () => {
  const issuer = createSessionIssuer({ secret: 'session-secret', ipHashSecret: 'ip-secret', now: () => 100000 });
  const issued = await issuer.issue({ visitorId: 'v1' });
  const store = new MemoryStore({ now: () => 100 });
  const tx = await createOAuthTransaction({ visitorId: 'v1', sessionBinding: issued.cookie.split('=')[1].split(';')[0], env, now: 100 });
  await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  const app = createApp({ store, sessionSecret: 'session-secret', googleEnv: env, now: () => 100000, googleTokenTransport: async () => ({ id_token: 'opaque' }) });
  const response = await app.fetch(new Request(`https://local.test/api/auth/google/callback?state=${encodeURIComponent(tx.state)}&code=c`, { headers: { cookie: issued.cookie } }));
  assert.equal(response.status, 401);
  assert.equal((await response.json()).details.reason, 'id_token_verification_failed');
});

test('successful OAuth callback returns the user to the original same-origin page without identity in URL', async () => {
  const sessionSecret = 'session-secret-'.repeat(3);
  const ipHashSecret = 'ip-secret-'.repeat(3);
  const issued = await createSessionIssuer({ secret: sessionSecret, ipHashSecret, now: () => 100000 }).issue({ ip: '127.0.0.1', userAgent: 'test' });
  const cookie = issued.cookie.split(';', 1)[0];
  const store = new MemoryStore({ now: () => 100 });
  const tx = await createOAuthTransaction({ visitorId: issued.visitor_id, sessionBinding: cookie.split('=')[1], env, now: 100 });
  await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  const app = createApp({ store, sessionSecret, ipHashSecret, googleEnv: env, now: () => 100000, googleTokenTransport: async () => ({ id_token: 'opaque' }), googleIdTokenVerifier: async () => ({ iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'subject-1', exp: 1000, iat: 50, nonce: tx.stateDigest, email: 'person@example.com', email_verified: true, name: 'Person' }) });
  const response = await app.fetch(new Request(`https://local.test/api/auth/google/callback?state=${encodeURIComponent(tx.state)}&code=c`, { headers: { cookie: `${cookie}; __Host-fpr_return_to=${encodeURIComponent('/pricing?source=header')}` } }));
  assert.equal(response.status, 302);
  const location = new URL(response.headers.get('location'));
  assert.equal(location.origin, 'https://local.test');
  assert.equal(location.pathname, '/pricing');
  assert.equal(location.search, '?source=header');
  assert.equal(location.hash, '');
});

test('OAuth return target rejects an external URL and falls back to the same-origin home page', async () => {
  const sessionSecret = 'session-secret-'.repeat(3); const ipHashSecret = 'ip-secret-'.repeat(3);
  const issued = await createSessionIssuer({ secret: sessionSecret, ipHashSecret, now: () => 100000 }).issue({ ip: '127.0.0.1', userAgent: 'test' });
  const cookie = issued.cookie.split(';', 1)[0]; const store = new MemoryStore({ now: () => 100 });
  const tx = await createOAuthTransaction({ visitorId: issued.visitor_id, sessionBinding: cookie.split('=')[1], env, now: 100 }); await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  const app = createApp({ store, sessionSecret, ipHashSecret, googleEnv: env, now: () => 100000, googleTokenTransport: async () => ({ id_token: 'opaque' }), googleIdTokenVerifier: async () => ({ iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'return-target-subject', exp: 1000, iat: 50, nonce: tx.stateDigest, email: 'person@example.com', email_verified: true }) });
  const response = await app.fetch(new Request(`https://local.test/api/auth/google/callback?state=${encodeURIComponent(tx.state)}&code=c`, { headers: { cookie: `${cookie}; __Host-fpr_return_to=${encodeURIComponent('https://evil.example/')}` } }));
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://local.test/');
});

test('OAuth callback success never returns the raw account JSON payload', async () => {
  const issuer = createSessionIssuer({ secret: 'session-secret', ipHashSecret: 'ip-secret', now: () => 100000 });
  const issued = await issuer.issue({ visitorId: 'v1' });
  const store = new MemoryStore({ now: () => 100 });
  const tx = await createOAuthTransaction({ visitorId: 'v1', sessionBinding: issued.cookie.split('=')[1].split(';')[0], env, now: 100 });
  await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  const app = createApp({ store, sessionSecret: 'session-secret', googleEnv: env, now: () => 100000, googleTokenTransport: async () => ({ id_token: 'opaque' }), googleIdTokenVerifier: async () => ({ iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'sub-raw-json', exp: 1000, iat: 50, nonce: tx.stateDigest, email: 'person@example.com', email_verified: true }) });
  const response = await app.fetch(new Request(`https://local.test/api/auth/google/callback?state=${encodeURIComponent(tx.state)}&code=c`, { headers: { cookie: issued.cookie } }));
  assert.equal(response.headers.get('content-type'), null);
  assert.equal(await response.text(), '');
});

test('a verified returning Google subject resumes its existing account instead of failing for a new browser visitor', async () => {
  const sessionSecret = 'session-secret-'.repeat(3);
  const ipHashSecret = 'ip-secret-'.repeat(3);
  const now = () => 100_000;
  const store = new MemoryStore({ now: () => 100 });
  const issuer = createSessionIssuer({ secret: sessionSecret, ipHashSecret, now });
  const established = await issuer.issue({ visitorId: 'existing-account-visitor' });
  await store.linkGoogleIdentity({ subject: 'returning-google-subject', email: 'person@example.com', profileName: 'Person' }, 'existing-account-visitor', 100);
  const fresh = await issuer.issue({ visitorId: 'fresh-browser-visitor' });
  const freshCookie = fresh.cookie.split(';', 1)[0];
  const tx = await createOAuthTransaction({ visitorId: 'fresh-browser-visitor', sessionBinding: freshCookie.split('=')[1], env, now: 100 });
  await store.saveOAuthTransaction(tx, env.GOOGLE_OAUTH_TRANSACTION_SECRET);
  const app = createApp({ store, sessionSecret, ipHashSecret, googleEnv: env, now, googleTokenTransport: async () => ({ id_token: 'opaque' }), googleIdTokenVerifier: async () => ({ iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID, sub: 'returning-google-subject', exp: 1_000, iat: 50, nonce: tx.stateDigest, email: 'person@example.com', email_verified: true, name: 'Person' }) });
  const response = await app.fetch(new Request(`https://local.test/api/auth/google/callback?state=${encodeURIComponent(tx.state)}&code=c`, { headers: { cookie: freshCookie } }));
  assert.equal(response.status, 302);
  const resumedCookie = response.headers.get('set-cookie');
  assert.match(resumedCookie || '', /^__Host-fpr_session=/);
  const resumed = await (await import('../src/session.js')).verifySessionCookie(resumedCookie.split(';', 1)[0].split('=')[1], sessionSecret, now());
  assert.equal(resumed?.visitor_id, 'existing-account-visitor');
});

test('Google ID-token claims reject issuer, audience and unverified email', async () => {
  const base = { iss: 'https://accounts.google.com', aud: 'client-id', sub: 'sub-1', exp: 200, iat: 100, nonce: 'nonce-1', email: 'a@example.com', email_verified: true };
  assert.equal((await verifyGoogleIdTokenClaims(base, { clientId: 'client-id', now: 100, nonce: 'nonce-1' })).subject, 'sub-1');
  assert.equal(await verifyGoogleIdTokenClaims({ ...base, iss: 'evil.example' }, { clientId: 'client-id', now: 100 }), null);
  assert.equal(await verifyGoogleIdTokenClaims({ ...base, aud: 'other' }, { clientId: 'client-id', now: 100 }), null);
  assert.equal(await verifyGoogleIdTokenClaims({ ...base, email_verified: false }, { clientId: 'client-id', now: 100 }), null);
});

const jwtPart = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
async function signedToken(key, claims, kid = 'key-1', tamper = false) {
  const header = jwtPart({ alg: 'RS256', kid, typ: 'JWT' });
  const payload = jwtPart(claims);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${payload}`)));
  if (tamper) signature[0] ^= 1;
  return `${header}.${payload}.${Buffer.from(signature).toString('base64url')}`;
}

test('production verifier validates RS256 signature, claims and fails closed on mutations', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  Object.assign(jwk, { kid: 'key-1', alg: 'RS256', use: 'sig' });
  let calls = 0;
  const resolve = createGoogleJwksResolver({ transport: async () => { calls += 1; return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'cache-control': 'max-age=60' } }); }, now: () => 100000 });
  const claims = { iss: 'https://accounts.google.com', aud: 'client-id', sub: 'sub-1', exp: 101000, iat: 99950, nbf: 99950, nonce: 'bound', email: 'a@example.com', email_verified: true };
  const token = await signedToken(pair.privateKey, claims);
  assert.equal((await verifyGoogleIdToken(token, { clientId: 'client-id', nonce: 'bound', now: 100000, resolveJwks: resolve })).subject, 'sub-1');
  assert.equal(await verifyGoogleIdToken(await signedToken(pair.privateKey, claims, 'key-1', true), { clientId: 'client-id', nonce: 'bound', now: 100000, resolveJwks: resolve }), null);
  assert.equal(await verifyGoogleIdToken(token, { clientId: 'client-id', nonce: 'wrong', now: 100000, resolveJwks: resolve }), null);
  assert.equal(calls, 1);
});

test('JWKS cache expiry, kid miss, transport failure and unsupported algorithms fail closed', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey); Object.assign(jwk, { kid: 'key-1', alg: 'RS256', use: 'sig' });
  let clock = 100000; let calls = 0;
  const resolver = createGoogleJwksResolver({ now: () => clock * 1000, transport: async () => { calls += 1; if (calls > 1) throw new Error('offline'); return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'cache-control': 'max-age=1' } }); } });
  const claims = { iss: 'accounts.google.com', aud: 'client-id', sub: 's', exp: 101000, iat: 100000, nonce: 'n', email: 'a@example.com', email_verified: true };
  assert.ok(await verifyGoogleIdToken(await signedToken(pair.privateKey, claims), { clientId: 'client-id', nonce: 'n', now: clock, resolveJwks: resolver }));
  clock += 2;
  assert.equal(await verifyGoogleIdToken(await signedToken(pair.privateKey, claims), { clientId: 'client-id', nonce: 'n', now: clock, resolveJwks: resolver }), null);
  assert.equal(await resolver('unknown-kid'), null);
  assert.equal(await verifyGoogleIdToken(`${jwtPart({ alg: 'HS256', kid: 'key-1', typ: 'JWT' })}.${jwtPart(claims)}.AA`, { clientId: 'client-id', nonce: 'n', now: clock, resolveJwks: resolver }), null);
});
