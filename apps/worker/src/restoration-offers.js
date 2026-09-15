// New purchase identities are append-only: never overwrite the four historical R12 prices.
// Internal 5-credit units reuse the settled ledger; the ordinary flow always costs ONE restoration.
export const OFFER_VERSION = 'restorations_20260915';
export const RESTORATION_CREDIT_COST = 5;
export const PAID_PROCESSING_LONG_SIDE = 1024;
export const RESTORATION_OFFERS = Object.freeze([
  { plan: 'restore_starter', name: 'Starter', amountCents: 299, restorations: 30, mode: 'payment', priceEnv: 'STRIPE_PRICE_RESTORE_STARTER' },
  { plan: 'restore_family', name: 'Family', amountCents: 599, restorations: 75, mode: 'payment', priceEnv: 'STRIPE_PRICE_RESTORE_FAMILY', popular: true },
  { plan: 'restore_archive', name: 'Archive', amountCents: 999, restorations: 150, mode: 'payment', priceEnv: 'STRIPE_PRICE_RESTORE_ARCHIVE' },
  { plan: 'restore_monthly', name: 'Monthly', amountCents: 599, restorations: 100, mode: 'subscription', priceEnv: 'STRIPE_PRICE_RESTORE_MONTHLY' },
  { plan: 'restore_pro_monthly', name: 'Pro Monthly', amountCents: 1499, restorations: 300, mode: 'subscription', priceEnv: 'STRIPE_PRICE_RESTORE_PRO_MONTHLY' },
].map(p => Object.freeze({ ...p, credits: p.restorations * RESTORATION_CREDIT_COST, standardCount: p.restorations, catalogVersion: 'r12_20260911', specVersion: 'r12_pixels_v1', offerVersion: OFFER_VERSION, expiryMonths: p.mode === 'payment' ? 12 : null, recurringInterval: p.mode === 'subscription' ? 'month' : null, recurringIntervalCount: p.mode === 'subscription' ? 1 : null })));
export const RESTORATION_PLAN_CATALOG = Object.freeze(Object.fromEntries(RESTORATION_OFFERS.map(p => [p.plan,p])));
export function packExpirySeconds(grantedAt, plan) {
  if (!RESTORATION_PLAN_CATALOG[plan]) return grantedAt + 365 * 86400;
  const date = new Date(grantedAt * 1000), day = date.getUTCDate();
  date.setUTCDate(1); date.setUTCFullYear(date.getUTCFullYear()+1);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,lastDay));
  return Math.floor(date.getTime()/1000);
}
