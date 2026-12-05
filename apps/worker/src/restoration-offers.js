// Owner-approved public offers. Historical Stripe prices and accounting stay immutable.
export const OFFER_VERSION = 'shared_monthly_20261205';
export const RESTORATION_CREDIT_COST = 1;
export const WHOLE_PHOTO_CREDIT_COST = 4;
export const PAID_PROCESSING_LONG_SIDE = 1024;
export const HISTORICAL_CREDIT_OFFERS = Object.freeze([
  { plan: 'credits_starter', name: 'Starter', amountCents: 299, restorations: 25, mode: 'payment', priceEnv: 'STRIPE_PRICE_CREDITS_STARTER' },
  { plan: 'credits_family', name: 'Family', amountCents: 599, restorations: 60, mode: 'payment', priceEnv: 'STRIPE_PRICE_CREDITS_FAMILY', popular: true },
  { plan: 'credits_archive', name: 'Archive', amountCents: 999, restorations: 120, mode: 'payment', priceEnv: 'STRIPE_PRICE_CREDITS_ARCHIVE' },
].map(p => Object.freeze({ ...p, credits: p.restorations, standardCount: p.restorations, catalogVersion: 'r12_20260911', specVersion: 'r12_pixels_v1', offerVersion: 'credits_20261130', expiryMonths: 12, recurringInterval: null, recurringIntervalCount: null })));
export const RESTORATION_OFFERS = Object.freeze([
  { plan: 'monthly_family_20261205', name: 'Family', amountCents: 599, restorations: 120, mode: 'subscription', priceEnv: 'STRIPE_PRICE_MONTHLY_FAMILY_20261205', popular: true },
  { plan: 'monthly_archive_20261205', name: 'Archive', amountCents: 999, restorations: 240, mode: 'subscription', priceEnv: 'STRIPE_PRICE_MONTHLY_ARCHIVE_20261205' },
  { plan: 'oneoff_small_20261205', name: 'Small', amountCents: 299, restorations: 24, mode: 'payment', priceEnv: 'STRIPE_PRICE_ONEOFF_SMALL_20261205' },
  { plan: 'oneoff_album_20261205', name: 'Album', amountCents: 699, restorations: 64, mode: 'payment', priceEnv: 'STRIPE_PRICE_ONEOFF_ALBUM_20261205' },
].map(p => Object.freeze({ ...p, credits: p.restorations, standardCount: p.restorations,
  catalogVersion: 'r12_20260911', specVersion: 'r12_pixels_v1', offerVersion: OFFER_VERSION,
  expiryMonths: p.mode === 'payment' ? 12 : null,
  recurringInterval: p.mode === 'subscription' ? 'month' : null,
  recurringIntervalCount: p.mode === 'subscription' ? 1 : null })));
export const RESTORATION_PLAN_CATALOG = Object.freeze(Object.fromEntries(RESTORATION_OFFERS.map(p => [p.plan,p])));
export const HISTORICAL_CREDIT_PLAN_CATALOG = Object.freeze(Object.fromEntries(HISTORICAL_CREDIT_OFFERS.map(p => [p.plan,p])));
export const ALL_CREDIT_PLAN_CATALOG = Object.freeze({ ...HISTORICAL_CREDIT_PLAN_CATALOG, ...RESTORATION_PLAN_CATALOG });
export function packExpirySeconds(grantedAt, plan) {
  if (!ALL_CREDIT_PLAN_CATALOG[plan] && !['restore_starter','restore_family','restore_archive'].includes(plan)) return grantedAt + 365 * 86400;
  const date = new Date(grantedAt * 1000), day = date.getUTCDate();
  date.setUTCDate(1); date.setUTCFullYear(date.getUTCFullYear()+1);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,lastDay));
  return Math.floor(date.getTime()/1000);
}