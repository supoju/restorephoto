const encoder = new TextEncoder();
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unb64 = (value) => Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - value.length % 4) % 4)), (c) => c.charCodeAt(0));
const keyFor = (secret) => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const MAX_TTL_MS = 30 * 60 * 1000;

export async function deriveVisitorId({ ip = '', userAgent = '', secret, keyVersion = 'v1' }) {
  if (!secret) throw new TypeError('IP hash secret is required');
  const key = await keyFor(secret);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(`${ip}|${userAgent}|${keyVersion}`));
  return b64(new Uint8Array(digest)).slice(0, 22);
}
export async function signSession(visitorId, expiresAt, secret) {
  if (!secret) throw new TypeError('session secret is required');
  const key = await keyFor(secret);
  const payload = JSON.stringify({ visitor_id: visitorId, expires_at: expiresAt });
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return `${b64(encoder.encode(payload))}.${b64(new Uint8Array(sig))}`;
}
export async function verifySessionCookie(value, secret, now = Date.now()) {
  if (!secret) return null;
  try {
    const [payloadPart, signature, extra] = String(value || '').split('.');
    if (!payloadPart || !signature || extra) return null;
    const payloadText = new TextDecoder().decode(unb64(payloadPart));
    const payload = JSON.parse(payloadText);
    const expiresAt = Number(payload.expires_at);
    if (typeof payload.visitor_id !== 'string' || !payload.visitor_id || !Number.isSafeInteger(expiresAt) || expiresAt <= now || expiresAt > now + MAX_TTL_MS) return null;
    const key = await keyFor(secret);
    const valid = await crypto.subtle.verify('HMAC', key, unb64(signature), encoder.encode(payloadText));
    return valid ? { visitor_id: payload.visitor_id, expires_at: expiresAt } : null;
  } catch { return null; }
}
export function createSessionIssuer({ secret, sessionSecret = secret, ipHashSecret = secret, ttlSeconds = 1800, now = () => Date.now() } = {}) {
  return {
    async issue({ ip = '', userAgent = '', visitorId } = {}) {
      const visitor_id = visitorId || await deriveVisitorId({ ip, userAgent, secret: ipHashSecret });
      const expires_at = now() + ttlSeconds * 1000;
      const value = await signSession(visitor_id, expires_at, sessionSecret);
      const cookie = `__Host-fpr_session=${value}; Path=/; Max-Age=${ttlSeconds}; HttpOnly; Secure; SameSite=Lax`;
      return { visitor_id, expires_at, cookie };
    },
  };
}
export function sessionCookieValue(request) { return (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-fpr_session=([^;]+)/)?.[1] || null; }
