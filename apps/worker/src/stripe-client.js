const API_ORIGIN = 'https://api.stripe.com';
const LIVE_KEY = /^sk_live_/;
const TEST_KEY = /^sk_test_/;
const WEBHOOK_SECRET = /^whsec_/;

export const PLAN_CATALOG = Object.freeze({
  starter_monthly: { priceEnv: 'STRIPE_PRICE_STARTER_MONTHLY', credits: 100, mode: 'subscription' },
  standard_monthly: { priceEnv: 'STRIPE_PRICE_STANDARD_MONTHLY', credits: 250, mode: 'subscription' },
  family_monthly: { priceEnv: 'STRIPE_PRICE_FAMILY_MONTHLY', credits: 800, mode: 'subscription' },
  starter_annual: { priceEnv: 'STRIPE_PRICE_STARTER_ANNUAL', credits: 1200, mode: 'subscription' },
  standard_annual: { priceEnv: 'STRIPE_PRICE_STANDARD_ANNUAL', credits: 3000, mode: 'subscription' },
  family_annual: { priceEnv: 'STRIPE_PRICE_FAMILY_ANNUAL', credits: 9600, mode: 'subscription' },
});

const encoder = new TextEncoder();
const hex = (bytes) => [...new Uint8Array(bytes)].map((v) => v.toString(16).padStart(2, '0')).join('');
const timingSafeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
};

export class StripeClientError extends Error {
  constructor(code, message = code) { super(message); this.code = code; }
}

const id = (value) => typeof value === 'string' && value.length > 0 && value.length <= 255 ? value : null;
const objectId = (value) => id(typeof value === 'object' && value ? value.id : value);

export function extractStripeInvoiceIdentity(event, allowlistedPrices) {
  if (event?.type !== 'invoice.paid' || event.livemode !== false) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const invoice = event.data?.object;
  if (!invoice || typeof invoice !== 'object') throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const current = invoice.parent?.type === 'subscription_details' ? invoice.parent.subscription_details : null;
  const legacy = !current && invoice.subscription_details && typeof invoice.subscription_details === 'object' ? invoice.subscription_details : null;
  const details = current || legacy;
  const metadata = details?.metadata;
  const visitorId = id(metadata?.visitor_id);
  const plan = id(metadata?.plan);
  const priceId = id(metadata?.price_id);
  const subscriptionId = objectId(details?.subscription) || objectId(invoice.subscription);
  const customerId = objectId(invoice.customer);
  if (!visitorId || !plan || !priceId || !subscriptionId || !customerId || allowlistedPrices?.[plan] !== priceId || !PLAN_CATALOG[plan]) {
    throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  }
  const payments = Array.isArray(invoice.payments?.data) ? invoice.payments.data : [];
  const paymentIntentId = objectId(payments.find((row) => row?.payment?.payment_intent)?.payment.payment_intent) || objectId(invoice.payment_intent);
  const chargeId = objectId(payments.find((row) => row?.payment?.charge)?.payment.charge) || objectId(invoice.charge);
  if (!paymentIntentId && !chargeId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const invoiceId = id(invoice.id);
  if (!invoiceId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  return { visitorId, plan, priceId, subscriptionId, customerId, paymentIntentId, chargeId, invoiceId, periodStart: invoice.period_start || null, periodEnd: invoice.period_end || null, metadataShape: current ? 'parent.subscription_details.metadata' : 'subscription_details.metadata' };
}

export async function verifyStripeWebhookSignature(rawBody, signature, secret, { tolerance = 300, now = () => Math.floor(Date.now() / 1000) } = {}) {
  if (typeof rawBody !== 'string' || !signature || !WEBHOOK_SECRET.test(secret || '')) throw new StripeClientError('WEBHOOK_SIGNATURE_INVALID');
  const values = new Map();
  for (const segment of signature.split(',')) {
    const match = segment.trim().match(/^([^=\s]+)=([^=\s]+)$/);
    if (!match) throw new StripeClientError('WEBHOOK_SIGNATURE_INVALID');
    const [, key, value] = match;
    values.set(key, [...(values.get(key) || []), value]);
  }
  const timestamps = values.get('t') || [];
  const signatures = values.get('v1') || [];
  if (timestamps.length !== 1 || signatures.length < 1 || !/^\d+$/.test(timestamps[0])) throw new StripeClientError('WEBHOOK_SIGNATURE_INVALID');
  const timestamp = Number(timestamps[0]);
  if (!Number.isSafeInteger(timestamp) || Math.abs(now() - timestamp) > tolerance) throw new StripeClientError('WEBHOOK_SIGNATURE_INVALID');
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`)));
  if (!signatures.some((candidate) => /^[a-f0-9]{64}$/i.test(candidate) && timingSafeEqual(expected, candidate.toLowerCase()))) throw new StripeClientError('WEBHOOK_SIGNATURE_INVALID');
  try { return JSON.parse(rawBody); } catch { throw new StripeClientError('WEBHOOK_SIGNATURE_INVALID'); }
}

export function createStripeClient({
  apiKey = '', webhookSecret = '', paymentEnabled = false, liveMode = false, webhookLive = false,
  origin = '', priceIds = {}, transport = globalThis.fetch,
} = {}) {
  if (LIVE_KEY.test(apiKey)) throw new StripeClientError('STRIPE_LIVE_KEY_FORBIDDEN');
  if (liveMode || webhookLive) throw new StripeClientError('STRIPE_LIVE_MODE_FORBIDDEN');
  const allowlistedPrices = Object.fromEntries(Object.keys(PLAN_CATALOG).map((name) => [name, priceIds[name] || '']));
  const safe = Boolean(paymentEnabled && TEST_KEY.test(apiKey) && WEBHOOK_SECRET.test(webhookSecret) && origin && /^https:/.test(origin) && typeof transport === 'function');
  const requireSafe = () => { if (!safe) throw new StripeClientError('PAYMENT_DISABLED'); };
  async function request(path, params, idempotencyKey) {
    requireSafe();
    const response = await transport(`${API_ORIGIN}${path}`, { method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/x-www-form-urlencoded', ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) }, body: new URLSearchParams(params) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
    return data;
  }
  return {
    paymentEnabled: safe, stripe_live_mode: false, stripe_webhook_live: false,
    webhookSecret,
    async createCheckoutSession({ plan, visitorId, idempotencyKey }) {
      requireSafe();
      const catalog = PLAN_CATALOG[plan]; if (!catalog || !/^price_[A-Za-z0-9_]+$/.test(allowlistedPrices[plan] || '')) throw new StripeClientError('INVALID_REQUEST');
      const priceId = allowlistedPrices[plan];
      const data = await request('/v1/checkout/sessions', {
        mode: 'subscription', 'line_items[0][price]': priceId, 'line_items[0][quantity]': '1',
        success_url: `${origin}/pricing?checkout=success`, cancel_url: `${origin}/pricing?checkout=cancel`,
        'metadata[visitor_id]': visitorId, 'metadata[plan]': plan, 'metadata[price_id]': priceId,
        'subscription_data[metadata][visitor_id]': visitorId,
        'subscription_data[metadata][plan]': plan,
        'subscription_data[metadata][price_id]': priceId,
      }, idempotencyKey);
      return { checkout_url: data.url, session_id: data.id };
    },
    async createPortalSession({ customerId, returnUrl = `${origin}/account`, idempotencyKey }) {
      if (!customerId) throw new StripeClientError('PAYMENT_CUSTOMER_REQUIRED');
      const data = await request('/v1/billing_portal/sessions', { customer: customerId, return_url: returnUrl }, idempotencyKey);
      return { portal_url: data.url };
    },
    signWebhook: async (rawBody, timestamp = Math.floor(Date.now() / 1000)) => {
      const key = await crypto.subtle.importKey('raw', encoder.encode(webhookSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      return `t=${timestamp},v1=${hex(await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`)))}`;
    },
    verifyWebhook: (rawBody, signature, options) => verifyStripeWebhookSignature(rawBody, signature, webhookSecret, options),
    invoiceIdentity: (event) => extractStripeInvoiceIdentity(event, allowlistedPrices),
  };
}

export default createStripeClient;
