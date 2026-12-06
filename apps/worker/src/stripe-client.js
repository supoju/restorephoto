import { RESTORATION_PLAN_CATALOG, RESTORATION_OFFERS, HISTORICAL_CREDIT_PLAN_CATALOG, ALL_CREDIT_PLAN_CATALOG } from './restoration-offers.js';
import { hydrateR12StripeEvent } from './stripe-event-hydration.js';
import { R12_CATALOG_VERSION, ALL_R12_PLAN_CATALOG as R12_PLAN_CATALOG, R12_SPEC_VERSION, verifiedR12Price } from './catalog.js';

const API_ORIGIN = 'https://api.stripe.com';
const RESTRICTED_LIVE_KEY = /^rk_live_/;
const UNRESTRICTED_LIVE_KEY = /^sk_live_/;
const TEST_KEY = /^sk_test_/;
const WEBHOOK_SECRET = /^whsec_/;

export const PLAN_CATALOG = Object.freeze({
  pack_small: { priceEnv: 'STRIPE_PRICE_PACK_SMALL', amountCents: 499, credits: 15, mode: 'payment' },
  pack_family: { priceEnv: 'STRIPE_PRICE_PACK_FAMILY', amountCents: 1499, credits: 75, mode: 'payment' },
  sub_starter_monthly: { priceEnv: 'STRIPE_PRICE_SUB_STARTER_MONTHLY', amountCents: 799, credits: 60, mode: 'subscription' },
  sub_standard_monthly: { priceEnv: 'STRIPE_PRICE_SUB_STANDARD_MONTHLY', amountCents: 1499, credits: 250, mode: 'subscription' },
});
export { R12_PLAN_CATALOG };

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

export function extractStripeInvoiceIdentity(event, allowlistedPrices, { liveMode = false } = {}) {
  if (event?.type !== 'invoice.paid' || event.livemode !== liveMode) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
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

export function extractStripePackIdentity(event, checkout, { liveMode = false } = {}) {
  if (event?.type !== 'checkout.session.completed' || event.livemode !== liveMode) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const session = event.data?.object;
  if (!session || typeof session !== 'object' || session.mode !== 'payment' || session.payment_status !== 'paid') throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const sessionId = id(session.id);
  const visitorId = id(checkout?.visitorId);
  const plan = id(checkout?.plan);
  const priceId = id(checkout?.priceId);
  const paymentIntentId = objectId(session.payment_intent);
  const customerId = objectId(session.customer);
  const catalog = PLAN_CATALOG[plan];
  const metadata = session.metadata;
  if (!sessionId || !visitorId || !plan || !priceId || !paymentIntentId || !catalog || catalog.mode !== 'payment'
    || checkout?.sessionId !== sessionId || checkout?.mode !== 'payment'
    || metadata?.visitor_id !== visitorId || metadata?.plan !== plan || metadata?.price_id !== priceId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  return { sessionId, visitorId, plan, priceId, credits: catalog.credits, amountPaidMinor: catalog.amountCents, currency: 'usd', paymentIntentId, customerId };
}

// R12 grants never derive from browser-controlled amount/credits or the legacy
// mutable catalog. This validates a persisted Price registry plus one complete
// Stripe line item; callers can exercise it using local synthetic fixtures.
export function verifyR12StripeSnapshot({ event, checkout, registry, env = {}, liveMode = false } = {}) {
  const session = event?.data?.object;
  const plan = checkout?.plan;
  const item = verifiedR12Price({ plan, priceId: checkout?.priceId, registry, env, liveMode });
  if (!item || event?.livemode !== liveMode || !session || session.mode !== item.mode || session.payment_status !== 'paid'
    || checkout?.catalogVersion !== R12_CATALOG_VERSION || checkout?.specVersion !== R12_SPEC_VERSION
    || session.metadata?.catalog_version !== R12_CATALOG_VERSION || session.metadata?.spec_version !== R12_SPEC_VERSION
    || session.metadata?.plan !== plan || session.metadata?.price_id !== checkout.priceId || session.metadata?.visitor_id !== checkout.visitorId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const lines = Array.isArray(session.line_items?.data) ? session.line_items.data : [];
  if (lines.length !== 1) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const line = lines[0]; const price = typeof line.price === 'object' ? line.price : null;
  const productId = typeof price?.product === 'object' ? price.product.id : price?.product;
  if (line.quantity !== 1 || price?.id !== registry.price_id || productId !== registry.product_id || price.currency !== 'usd'
    || price.unit_amount !== item.amountCents || price.livemode !== liveMode) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  if ((item.mode === 'subscription' && (price.recurring?.interval !== 'month' || price.recurring?.interval_count !== 1)) || (item.mode === 'payment' && price.recurring != null)) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  return { plan, catalogVersion: R12_CATALOG_VERSION, specVersion: R12_SPEC_VERSION, credits: item.credits, amountCents: item.amountCents, mode: item.mode };
}

// Local callers provide a persisted checkout and registry row. These helpers
// reject every mismatch before returning an identity that can grant credits.
export function extractR12StripePackIdentity(event, checkout, registry, options = {}) {
  const snapshot = verifyR12StripeSnapshot({ event, checkout, registry, ...options });
  if (snapshot.mode !== 'payment' || event?.type !== 'checkout.session.completed') throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const session = event.data.object;
  const sessionId = id(session.id); const paymentIntentId = objectId(session.payment_intent); const customerId = objectId(session.customer);
  if (!sessionId || !paymentIntentId || !customerId || checkout?.sessionId !== sessionId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  return { ...snapshot, sessionId, visitorId: checkout.visitorId, priceId: checkout.priceId, paymentIntentId, customerId, amountPaidMinor: snapshot.amountCents, currency: 'usd' };
}

export function extractR12StripeInvoiceIdentity(event, checkout, registry, options = {}) {
  if (event?.type !== 'invoice.paid') throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const invoice = event.data?.object;
  const details = invoice?.parent?.subscription_details || invoice?.subscription_details;
  const syntheticSession = { mode: 'subscription', payment_status: 'paid', metadata: details?.metadata, line_items: invoice?.lines };
  const snapshot = verifyR12StripeSnapshot({ event: { ...event, data: { object: syntheticSession } }, checkout, registry, ...options });
  const subscriptionId = objectId(details?.subscription) || objectId(invoice?.subscription);
  const customerId = objectId(invoice?.customer); const invoiceId = id(invoice?.id);
  const periodStart = invoice?.period_start; const periodEnd = invoice?.period_end;
  if (snapshot.mode !== 'subscription' || !subscriptionId || !customerId || !invoiceId || !Number.isSafeInteger(periodStart) || !Number.isSafeInteger(periodEnd) || periodEnd <= periodStart) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  const payments = Array.isArray(invoice.payments?.data) ? invoice.payments.data : [];
  const paymentIntentId = objectId(payments.find((row) => row?.payment?.payment_intent)?.payment.payment_intent) || objectId(invoice.payment_intent);
  const chargeId = objectId(payments.find((row) => row?.payment?.charge)?.payment.charge) || objectId(invoice.charge);
  if (!paymentIntentId && !chargeId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
  return { ...snapshot, sessionId: checkout.sessionId, checkoutSessionId: checkout.sessionId, visitorId: checkout.visitorId, priceId: checkout.priceId, subscriptionId, customerId, invoiceId, periodStart, periodEnd, paymentIntentId, chargeId };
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
  origin = '', priceIds = {}, portalConfigurationId = '', registryLookup, transport = globalThis.fetch,
} = {}) {
  if (UNRESTRICTED_LIVE_KEY.test(apiKey)) throw new StripeClientError('STRIPE_LIVE_KEY_FORBIDDEN');
  const liveConfiguration = liveMode === true && webhookLive === true && paymentEnabled === true;
  const testConfiguration = liveMode === false && webhookLive === false && TEST_KEY.test(apiKey);
  const keyMatchesMode = liveConfiguration ? RESTRICTED_LIVE_KEY.test(apiKey) : testConfiguration;
  const allowlistedPrices = Object.fromEntries(Object.keys(PLAN_CATALOG).map((name) => [name, priceIds[name] || '']));
  const safe = Boolean(keyMatchesMode && WEBHOOK_SECRET.test(webhookSecret) && origin && /^https:/.test(origin) && typeof transport === 'function');

  const requireSafe = () => { if (!safe) throw new StripeClientError('PAYMENT_DISABLED'); };
  async function readStripe(path) {
    requireSafe();
    const response = await transport(`${API_ORIGIN}${path}`, { method: 'GET', headers: { authorization: `Bearer ${apiKey}` } });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.id) throw new StripeClientError('PAYMENT_PROVIDER_ERROR', `stripe_read_http_${response.status}`);
    return data;
  }
  async function request(path, params, idempotencyKey) {
    requireSafe();
    const response = await transport(`${API_ORIGIN}${path}`, { method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/x-www-form-urlencoded', ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) }, body: new URLSearchParams(params) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
    return data;
  }
  return {
    paymentEnabled: safe, stripe_live_mode: liveMode === true, stripe_webhook_live: webhookLive === true,

    isExpectedEventMode: (event) => Boolean(event && event.livemode === (liveMode === true)),
    webhookSecret,
    simpleOffersConfigured: RESTORATION_OFFERS.some(p=>Boolean(priceIds[p.priceEnv])),
    async currentCatalogReady() {
      if (!safe || !registryLookup) return false;
      try { for (const item of RESTORATION_OFFERS) {
        if (!verifiedR12Price({plan:item.plan,priceId:priceIds[item.priceEnv],registry:await registryLookup(item.plan),env:priceIds,liveMode})) return false;
      } return true; } catch { return false; }
    },
    priceIdForPlan: (plan, catalogVersion = 'legacy_r11') => catalogVersion === R12_CATALOG_VERSION
      ? (priceIds[R12_PLAN_CATALOG[plan]?.priceEnv] || null)
      : (allowlistedPrices[plan] || null),
    async createCheckoutSession({ plan, visitorId, idempotencyKey, catalogVersion = 'legacy_r11' }) {
      requireSafe();
      const isR12 = catalogVersion === R12_CATALOG_VERSION;
      if (RESTORATION_OFFERS.some(p=>Boolean(priceIds[p.priceEnv])) && (!isR12 || !RESTORATION_PLAN_CATALOG[plan])) throw new StripeClientError('CATALOG_UNAVAILABLE');
      const catalog = isR12 ? R12_PLAN_CATALOG[plan] : PLAN_CATALOG[plan];
      const priceId = isR12 ? priceIds[catalog?.priceEnv] : allowlistedPrices[plan];
      if (!catalog || !/^price_[A-Za-z0-9_]+$/.test(priceId || '')) throw new StripeClientError(isR12 ? 'CATALOG_UNAVAILABLE' : 'INVALID_REQUEST');
      if (isR12) {
        const registry = typeof registryLookup === 'function' ? await registryLookup(plan) : null;
        const verificationEnv = { ...priceIds };
        for (const entry of Object.values(R12_PLAN_CATALOG)) verificationEnv[entry.priceEnv] = priceIds[entry.priceEnv];
        if (!verifiedR12Price({ plan, priceId, registry, env: verificationEnv, liveMode })) throw new StripeClientError('CATALOG_UNAVAILABLE');
        const ids = Object.values(R12_PLAN_CATALOG).filter(entry => RESTORATION_PLAN_CATALOG[plan] ? RESTORATION_PLAN_CATALOG[entry.plan] : HISTORICAL_CREDIT_PLAN_CATALOG[plan] ? HISTORICAL_CREDIT_PLAN_CATALOG[entry.plan] : !ALL_CREDIT_PLAN_CATALOG[entry.plan]).map((entry) => priceIds[entry.priceEnv]);
        const legacyIds = Object.values(PLAN_CATALOG).map((entry) => allowlistedPrices[entry.plan]);
        if (ids.some((id) => !/^price_[A-Za-z0-9_]+$/.test(id)) || new Set(ids).size !== ids.length || ids.some((id) => legacyIds.includes(id))) throw new StripeClientError('CATALOG_UNAVAILABLE');
      }
      const metadata = {
        'metadata[visitor_id]': visitorId, 'metadata[plan]': plan, 'metadata[price_id]': priceId,
        ...(isR12 ? { 'metadata[catalog_version]': R12_CATALOG_VERSION, 'metadata[spec_version]': R12_SPEC_VERSION } : {}),
      };
      const subscriptionMetadata = catalog.mode === 'subscription' ? {
        'subscription_data[metadata][visitor_id]': visitorId,
        'subscription_data[metadata][plan]': plan,
        'subscription_data[metadata][price_id]': priceId,
        ...(isR12 ? { 'subscription_data[metadata][catalog_version]': R12_CATALOG_VERSION, 'subscription_data[metadata][spec_version]': R12_SPEC_VERSION } : {}),
      } : {};
      const data = await request('/v1/checkout/sessions', {
        mode: catalog.mode, ...(catalog.mode === 'payment' ? { customer_creation: 'always' } : {}), 'line_items[0][price]': priceId, 'line_items[0][quantity]': '1',
        success_url: `${origin}/pricing?checkout=success`, cancel_url: `${origin}/pricing?checkout=cancel`, ...metadata, ...subscriptionMetadata,
      }, idempotencyKey);
      return { checkout_url: data.url, session_id: data.id, ...(isR12 ? { catalog_version: R12_CATALOG_VERSION } : {}) };
    },
    async confirmCheckoutExpired(resource) {
      if(!/^cs_[A-Za-z0-9_]+$/.test(resource.id || ''))return false;
      const session=await readStripe(`/v1/checkout/sessions/${encodeURIComponent(resource.id)}`);
      return session.id===resource.id && session.livemode===(liveMode===true)
        && session.mode===resource.mode && session.status==='expired' && session.payment_status==='unpaid'
        && session.payment_intent===null && session.subscription===null
        && session.metadata?.visitor_id===resource.visitorId && session.metadata?.plan===resource.plan
        && session.metadata?.price_id===resource.priceId && session.metadata?.catalog_version===R12_CATALOG_VERSION
        && session.metadata?.spec_version===R12_SPEC_VERSION;
    },
    async confirmSubscriptionTerminal(resource) {
      // Stripe terminal statuses are irreversible. A passed expires_at,
      // cancel_at_period_end, missing object, or failed read is NOT evidence.
      const bound = (object) => object?.livemode === (liveMode === true)
        && object.metadata?.visitor_id === resource.visitorId
        && object.metadata?.plan === resource.plan
        && object.metadata?.price_id === resource.priceId;
      const terminalSubscription = async (subscriptionId, customerId) => {
        if (!/^sub_[A-Za-z0-9_]+$/.test(subscriptionId || '') || !customerId) return false;
        const subscription = await readStripe(`/v1/subscriptions/${encodeURIComponent(subscriptionId)}`);
        const items = subscription.items?.data;
        return Boolean(subscription.id === subscriptionId && bound(subscription)
          && objectId(subscription.customer) === customerId
          && ['canceled','incomplete_expired'].includes(subscription.status)
          && Number.isSafeInteger(subscription.ended_at) && subscription.ended_at > 0
          && Array.isArray(items) && items.length === 1 && !subscription.items.has_more
          && items[0].quantity === 1 && objectId(items[0].price) === resource.priceId);
      };
      if (['r12_subscription','legacy_subscription'].includes(resource.kind)) {
        return terminalSubscription(resource.id, resource.customerId);
      }
      if (!['r12_checkout','legacy_checkout'].includes(resource.kind) || !/^cs_[A-Za-z0-9_]+$/.test(resource.id || '')) return false;
      const session = await readStripe(`/v1/checkout/sessions/${encodeURIComponent(resource.id)}`);
      if (session.id !== resource.id || session.mode !== 'subscription' || !bound(session)) return false;
      if (session.status === 'expired' && session.subscription === null) return true;
      if (session.status !== 'complete' || !objectId(session.subscription)) return false;
      return terminalSubscription(objectId(session.subscription), objectId(session.customer));
    },
    async createPortalSession({ customerId, returnUrl = `${origin}/pricing/`, idempotencyKey }) {
      if (!customerId) throw new StripeClientError('PAYMENT_CUSTOMER_REQUIRED');
      if (portalConfigurationId && !/^bpc_[A-Za-z0-9]+$/.test(portalConfigurationId)) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
      const data = await request('/v1/billing_portal/sessions', { customer: customerId, return_url: returnUrl, ...(portalConfigurationId ? { configuration: portalConfigurationId } : {}) }, idempotencyKey);
      return { portal_url: data.url };
    },
    async createRefund({ paymentIntentId, amountMinor, idempotencyKey }) {
      if (!paymentIntentId || !Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new StripeClientError('INVALID_REQUEST');
      const data = await request('/v1/refunds', { payment_intent: paymentIntentId, amount: String(amountMinor) }, idempotencyKey);
      return { refund_id: data.id, status: data.status || 'unknown', amount_minor: data.amount, payment_intent_id: typeof data.payment_intent==='string'?data.payment_intent:data.payment_intent?.id };
    },
    async retrieveRefund(refundId) {
      requireSafe();
      if(typeof refundId!=='string' || !/^re_[A-Za-z0-9_]+$/.test(refundId)) throw new StripeClientError('INVALID_REQUEST');
      const response=await transport(`${API_ORIGIN}/v1/refunds/${encodeURIComponent(refundId)}`,{method:'GET',headers:{authorization:`Bearer ${apiKey}`}});
      const data=await response.json().catch(()=>({}));
      if(!response.ok || data.id!==refundId) throw new StripeClientError('PAYMENT_PROVIDER_ERROR');
      return {refund_id:data.id,status:data.status || 'unknown',amount_minor:data.amount,payment_intent_id:typeof data.payment_intent==='string'?data.payment_intent:data.payment_intent?.id};
    },
    signWebhook: async (rawBody, timestamp = Math.floor(Date.now() / 1000)) => {
      const key = await crypto.subtle.importKey('raw', encoder.encode(webhookSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      return `t=${timestamp},v1=${hex(await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`)))}`;
    },
    verifyWebhook: (rawBody, signature, options) => verifyStripeWebhookSignature(rawBody, signature, webhookSecret, options),
    invoiceIdentity: (event) => extractStripeInvoiceIdentity(event, allowlistedPrices, { liveMode: liveMode === true }),
    packIdentity: (event, checkout) => extractStripePackIdentity(event, checkout, { liveMode: liveMode === true }),
    r12PackIdentity: async (event, checkout) => extractR12StripePackIdentity(await hydrateR12StripeEvent(event, readStripe), checkout, await registryLookup?.(checkout?.plan), { env: Object.fromEntries(Object.values(R12_PLAN_CATALOG).map((entry) => [entry.priceEnv, priceIds[entry.priceEnv]])), liveMode: liveMode === true }),
    r12InvoiceIdentity: async (event, checkout) => extractR12StripeInvoiceIdentity(await hydrateR12StripeEvent(event, readStripe), checkout, await registryLookup?.(checkout?.plan), { env: Object.fromEntries(Object.values(R12_PLAN_CATALOG).map((entry) => [entry.priceEnv, priceIds[entry.priceEnv]])), liveMode: liveMode === true }),
  };
}

export default createStripeClient;
