const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export async function verifyTurnstile({ token, secret, remoteip, transport = (url, init) => fetch(url, init) } = {}) {
  if (!secret) throw new Error('Turnstile unavailable');
  if (!token) throw new Error('Turnstile rejected');
  const response = await transport(SITEVERIFY_URL, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ secret, response: token, ...(remoteip ? { remoteip } : {}) }) });
  const result = typeof response?.json === 'function' ? await response.json() : response;
  if (response?.ok === false || result.success !== true) throw new Error('Turnstile rejected');
  return result;
}
