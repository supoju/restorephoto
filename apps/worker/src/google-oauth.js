const encoder = new TextEncoder();
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
const GOOGLE_ALGORITHM = 'RS256';
const CLOCK_TOLERANCE_SECONDS = 60;
const MAX_JWKS_CACHE_SECONDS = 3600;
const DEFAULT_JWKS_CACHE_SECONDS = 300;
const OAUTH_CIPHER_VERSION = 'v1';
const OAUTH_NONCE_BYTES = 12;
export const GOOGLE_OIDC_SCOPES = 'openid email profile';
export const GOOGLE_CALLBACK_PATH = '/api/auth/google/callback';
export const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
export const GOOGLE_JWKS_URI = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_OAUTH_TTL_SECONDS = 600;

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const randomBytes = (size) => { const bytes = new Uint8Array(size); crypto.getRandomValues(bytes); return bytes; };
const sha256 = async (value) => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
const hmac = async (value, secret) => b64url(new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), encoder.encode(value))));
const decode = (value) => { const normalized = value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - value.length % 4) % 4); return Uint8Array.from(atob(normalized), (c) => c.charCodeAt(0)); };
const parseJsonPart = (value) => JSON.parse(new TextDecoder().decode(decode(value)));

function secretKey(secret) {
  if (typeof secret !== 'string' || new TextEncoder().encode(secret).byteLength < 32) throw new Error('oauth transaction secret unavailable');
  return crypto.subtle.digest('SHA-256', encoder.encode(secret)).then((digest) => crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']));
}
function oauthAad(transaction) {
  return encoder.encode(JSON.stringify({ transactionId: transaction.transactionId, provider: transaction.provider || 'google', visitorId: transaction.visitorId, sessionBinding: transaction.sessionBinding, expiresAt: transaction.expiresAt }));
}
export async function encryptOAuthVerifier(transaction, secret) {
  if (!transaction?.transactionId || !transaction.visitorId || !transaction.sessionBinding || !Number.isInteger(transaction.expiresAt) || typeof transaction.codeVerifier !== 'string') throw new Error('oauth transaction invalid');
  const nonce = randomBytes(OAUTH_NONCE_BYTES);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: oauthAad(transaction) }, await secretKey(secret), encoder.encode(transaction.codeVerifier)));
  return `${OAUTH_CIPHER_VERSION}.${b64url(nonce)}.${b64url(ciphertext)}`;
}
export async function decryptOAuthVerifier(transaction, secret) {
  try {
    const parts = String(transaction?.codeVerifierCiphertext || '').split('.');
    if (parts.length !== 3 || parts[0] !== OAUTH_CIPHER_VERSION) return null;
    const nonce = decode(parts[1]); const ciphertext = decode(parts[2]);
    if (nonce.byteLength !== OAUTH_NONCE_BYTES || ciphertext.byteLength < 17) return null;
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce, additionalData: oauthAad(transaction) }, await secretKey(secret), ciphertext);
    return new TextDecoder().decode(plaintext);
  } catch { return null; }
}


export function googleOAuthConfig(env = {}) {
  return {
    enabled: env.GOOGLE_OAUTH_ENABLED === true || env.GOOGLE_OAUTH_ENABLED === 'true',
    clientId: String(env.GOOGLE_OAUTH_CLIENT_ID || ''),
    clientSecret: String(env.GOOGLE_OAUTH_CLIENT_SECRET || ''),
    stateSecret: String(env.GOOGLE_OAUTH_STATE_SECRET || ''),
    transactionSecret: String(env.GOOGLE_OAUTH_TRANSACTION_SECRET || ''),
    redirectUri: String(env.GOOGLE_OAUTH_REDIRECT_URI || 'https://restorephoto.org/api/auth/google/callback'),
  };
}
export function googleOAuthReady(env = {}) { const c = googleOAuthConfig(env); return c.enabled && Boolean(c.clientId && c.clientSecret && c.stateSecret.length >= 32 && c.transactionSecret.length >= 32 && c.redirectUri === 'https://restorephoto.org/api/auth/google/callback'); }
export function pkceChallenge(verifier) { return sha256(verifier); }
export async function createOAuthTransaction({ visitorId, sessionBinding, env = {}, now = Math.floor(Date.now() / 1000), transactionId = crypto.randomUUID() } = {}) {
  const config = googleOAuthConfig(env);
  if (!googleOAuthReady(env) || !visitorId || !sessionBinding) return null;
  const state = b64url(randomBytes(32)); const verifier = b64url(randomBytes(32));
  return { transactionId, state, stateDigest: await hmac(state, config.stateSecret), codeVerifier: verifier, codeChallenge: await pkceChallenge(verifier), visitorId, sessionBinding, redirectUri: config.redirectUri, expiresAt: now + GOOGLE_OAUTH_TTL_SECONDS, createdAt: now };
}
export async function stateDigest(state, env = {}) { const secret = googleOAuthConfig(env).stateSecret; return secret ? hmac(state, secret) : null; }
export function authorizationUrl(transaction, env = {}) {
  if (!transaction || !googleOAuthReady(env)) return null;
  const c = googleOAuthConfig(env); const url = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
  url.search = new URLSearchParams({ client_id: c.clientId, redirect_uri: transaction.redirectUri, response_type: 'code', scope: GOOGLE_OIDC_SCOPES, state: transaction.state, nonce: transaction.stateDigest, code_challenge: transaction.codeChallenge, code_challenge_method: 'S256', access_type: 'online', prompt: 'select_account' }).toString();
  return url.toString();
}
export async function verifyGoogleIdTokenClaims(claims, { clientId, now = Math.floor(Date.now() / 1000), nonce } = {}) {
  const audience = Array.isArray(claims?.aud) ? claims.aud : [claims?.aud];
  if (!claims || typeof claims !== 'object' || !clientId || !GOOGLE_ISSUERS.has(claims.iss) || !audience.includes(clientId) || (audience.length > 1 && claims.azp !== clientId) || typeof claims.sub !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(claims.sub) || !Number.isInteger(claims.exp) || claims.exp <= now - CLOCK_TOLERANCE_SECONDS || !Number.isInteger(claims.iat) || claims.iat > now + CLOCK_TOLERANCE_SECONDS || (claims.nbf !== undefined && (!Number.isInteger(claims.nbf) || claims.nbf > now + CLOCK_TOLERANCE_SECONDS)) || (nonce === undefined ? typeof claims.nonce !== 'string' : claims.nonce !== nonce) || claims.email_verified !== true || typeof claims.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(claims.email) || claims.email.length > 254) return null;
  return { subject: claims.sub, email: claims.email, emailVerified: true, profileName: typeof claims.name === 'string' ? claims.name.slice(0, 200) : null };
}

function cacheSeconds(response) {
  const cacheControl = response.headers?.get?.('cache-control') || '';
  if (/no-store|no-cache/i.test(cacheControl)) return 0;
  const match = cacheControl.match(/(?:^|,)\s*max-age=(\d+)/i);
  const seconds = match ? Number(match[1]) : DEFAULT_JWKS_CACHE_SECONDS;
  return Math.max(0, Math.min(MAX_JWKS_CACHE_SECONDS, Number.isFinite(seconds) ? seconds : DEFAULT_JWKS_CACHE_SECONDS));
}

export function createGoogleJwksResolver({ transport = globalThis.fetch, now = () => Date.now(), maxCacheSeconds = MAX_JWKS_CACHE_SECONDS } = {}) {
  let cached = null;
  return async function resolve(kid) {
    const current = now();
    if (cached && cached.expiresAt > current && cached.keys.has(kid)) return cached.keys.get(kid);
    let response;
    try { response = await transport(GOOGLE_JWKS_URI, { headers: { accept: 'application/json' } }); } catch { return null; }
    if (!response?.ok) return null;
    let body;
    try { body = await response.json(); } catch { return null; }
    if (!Array.isArray(body?.keys) || body.keys.length > 20) return null;
    const keys = new Map(body.keys.filter((key) => key && key.kty === 'RSA' && key.alg === GOOGLE_ALGORITHM && typeof key.kid === 'string' && key.use === 'sig').map((key) => [key.kid, key]));
    if (!keys.size || !keys.has(kid)) { cached = null; return null; }
    const ttl = Math.min(maxCacheSeconds, MAX_JWKS_CACHE_SECONDS, cacheSeconds(response));
    if (ttl > 0) cached = { keys, expiresAt: current + ttl * 1000 };
    else cached = null;
    return keys.get(kid);
  };
}

export async function verifyGoogleIdToken(token, { clientId, nonce, now = Math.floor(Date.now() / 1000), resolveJwks = createGoogleJwksResolver({}) } = {}) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header; let claims; let signature;
  try { header = parseJsonPart(parts[0]); claims = parseJsonPart(parts[1]); signature = decode(parts[2]); } catch { return null; }
  if (!header || header.typ !== 'JWT' || header.alg !== GOOGLE_ALGORITHM || typeof header.kid !== 'string' || !header.kid || !signature.length) return null;
  const jwk = await resolveJwks(header.kid);
  if (!jwk) return null;
  try {
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, encoder.encode(`${parts[0]}.${parts[1]}`));
    return valid ? verifyGoogleIdTokenClaims(claims, { clientId, nonce, now }) : null;
  } catch { return null; }
}
export function googleAccountContract({ authenticated = false, identity = null } = {}) { return { authenticated, provider: authenticated ? 'google' : null, identity: authenticated && identity ? { email: identity.email, email_verified: true, name: identity.profileName || null } : null, link_policy: 'explicit_only_no_email_auto_merge' }; }
