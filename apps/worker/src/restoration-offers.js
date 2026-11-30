// Owner-approved credit catalog. One face enhancement = 1 credit; whole-photo repair = 4.
export const OFFER_VERSION = 'credits_20261130';
export const RESTORATION_CREDIT_COST = 1;
export const WHOLE_PHOTO_CREDIT_COST = 4;
export const PAID_PROCESSING_LONG_SIDE = 1024;
export const RESTORATION_OFFERS = Object.freeze([
  { plan: 'credits_starter', name: 'Starter', amountCents: 299, restorations: 25, mode: 'payment', priceEnv: 'STRIPE_PRICE_CREDITS_STARTER' },
  { plan: 'credits_family', name: 'Family', amountCents: 599, restorations: 60, mode: 'payment', priceEnv: 'STRIPE_PRICE_CREDITS_FAMILY', popular: true },
  { plan: 'credits_archive', name: 'Archive', amountCents: 999, restorations: 120, mode: 'payment', priceEnv: 'STRIPE_PRICE_CREDITS_ARCHIVE' },
].map(p => Object.freeze({ ...p, credits: p.restorations, standardCount: p.restorations, catalogVersion: 'r12_20260911', specVersion: 'r12_pixels_v1', offerVersion: OFFER_VERSION, expiryMonths: 12, recurringInterval: null, recurringIntervalCount: null })));
export const RESTORATION_PLAN_CATALOG = Object.freeze(Object.fromEntries(RESTORATION_OFFERS.map(p => [p.plan,p])));
export function packExpirySeconds(grantedAt, plan) {
  if (!RESTORATION_PLAN_CATALOG[plan] && !['restore_starter','restore_family','restore_archive'].includes(plan)) return grantedAt + 365 * 86400;
  const date = new Date(grantedAt * 1000), day = date.getUTCDate();
  date.setUTCDate(1); date.setUTCFullYear(date.getUTCFullYear()+1);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,lastDay));
  return Math.floor(date.getTime()/1000);
}
