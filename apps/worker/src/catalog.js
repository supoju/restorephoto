import { RESTORATION_OFFERS, RESTORATION_PLAN_CATALOG, HISTORICAL_CREDIT_PLAN_CATALOG, ALL_CREDIT_PLAN_CATALOG, OFFER_VERSION } from './restoration-offers.js';
export const R12_CATALOG_VERSION = 'r12_20260911';
export const R12_SPEC_VERSION = 'r12_pixels_v1';

const plans = [
  ['pack_small', 299, 150, 30, 'payment', 'STRIPE_PRICE_R12_PACK_SMALL'],
  ['pack_family', 899, 500, 100, 'payment', 'STRIPE_PRICE_R12_PACK_FAMILY'],
  ['sub_starter_monthly', 599, 375, 75, 'subscription', 'STRIPE_PRICE_R12_SUB_STARTER_MONTHLY'],
  ['sub_standard_monthly', 1499, 1000, 200, 'subscription', 'STRIPE_PRICE_R12_SUB_STANDARD_MONTHLY'],
];

export const R12_PLAN_CATALOG = Object.freeze(Object.fromEntries(plans.map(([plan, amountCents, credits, standardCount, mode, priceEnv]) => [plan, Object.freeze({ plan, amountCents, credits, standardCount, mode, priceEnv, catalogVersion: R12_CATALOG_VERSION, specVersion: R12_SPEC_VERSION, expirySeconds: mode === 'payment' ? 31536000 : null, recurringInterval: mode === 'subscription' ? 'month' : null, recurringIntervalCount: mode === 'subscription' ? 1 : null })])));
export const LEGACY_PLAN_CATALOG = Object.freeze({
  pack_small: { amountCents: 499, credits: 15 }, pack_family: { amountCents: 1499, credits: 75 },
  sub_starter_monthly: { amountCents: 799, credits: 60 }, sub_standard_monthly: { amountCents: 1499, credits: 250 },
});

// Keep the historical catalog available for existing grants/checkouts, while
// requiring callers to explicitly select R12 for every new purchase.
export const CATALOGS = Object.freeze({
  [R12_CATALOG_VERSION]: R12_PLAN_CATALOG,
  legacy_r11: LEGACY_PLAN_CATALOG,
});

export const ALL_R12_PLAN_CATALOG = Object.freeze({ ...R12_PLAN_CATALOG, ...ALL_CREDIT_PLAN_CATALOG });
export function publicCatalog({ checkoutAvailable = false, providerAvailable = false } = {}) {
  return { catalog_version: R12_CATALOG_VERSION, spec_version: R12_SPEC_VERSION, offer_version: OFFER_VERSION, currency: 'usd', plans: RESTORATION_OFFERS.map(p => ({ plan:p.plan, name:p.name, amount_cents:p.amountCents, credits:p.credits, standard_count:p.restorations, restorations:p.restorations, mode:p.mode })), checkout_available: Boolean(checkoutAvailable), provider_available: Boolean(providerAvailable) };
}

export function r12Plan(plan, catalogVersion = R12_CATALOG_VERSION) {
  return catalogVersion === R12_CATALOG_VERSION ? ALL_R12_PLAN_CATALOG[plan] || null : null;
}

export function planForVersion(plan, catalogVersion) {
  if (catalogVersion === R12_CATALOG_VERSION) return r12Plan(plan, catalogVersion);
  if (catalogVersion === 'legacy_r11' && LEGACY_PLAN_CATALOG[plan]) return {
    plan, ...LEGACY_PLAN_CATALOG[plan], catalogVersion: 'legacy_r11', specVersion: 'legacy_preserved',
  };
  return null;
}

export function verifiedR12Price({ plan, priceId, registry, env, liveMode = false }) {
  const item = r12Plan(plan);
  if (!item || typeof priceId !== 'string' || !/^price_[A-Za-z0-9_]+$/.test(priceId)) return null;
  const configured = env?.[item.priceEnv];
  if (configured !== priceId || !registry || registry.catalog_version !== R12_CATALOG_VERSION || registry.plan !== plan || registry.spec_version !== R12_SPEC_VERSION || registry.price_id !== priceId || !/^prod_[A-Za-z0-9_]+$/.test(registry.product_id || '') || registry.amount_cents !== item.amountCents || registry.credits !== item.credits || registry.currency !== 'usd' || registry.mode !== item.mode || registry.active !== 1 || registry.livemode !== (liveMode ? 1 : 0) || !Number.isSafeInteger(registry.verified_at) || registry.verified_at <= 0 || typeof registry.verification_source !== 'string' || registry.verification_source.length === 0 || (item.mode === 'subscription' && (registry.recurring_interval !== 'month' || registry.recurring_interval_count !== 1)) || (item.mode === 'payment' && (registry.recurring_interval !== null || registry.recurring_interval_count !== null))) return null;
  const cohort = RESTORATION_PLAN_CATALOG[plan] ? RESTORATION_PLAN_CATALOG : HISTORICAL_CREDIT_PLAN_CATALOG[plan] ? HISTORICAL_CREDIT_PLAN_CATALOG : R12_PLAN_CATALOG;
  const ids = Object.values(cohort).map((entry) => env?.[entry.priceEnv]);
  if (new Set(ids).size !== ids.length || ids.some((id) => typeof id !== 'string' || !/^price_[A-Za-z0-9_]+$/.test(id))) return null;
  const otherCohortIds = Object.values(ALL_R12_PLAN_CATALOG).filter(p=>!cohort[p.plan]).map(p=>env?.[p.priceEnv]).filter(Boolean);
  if (otherCohortIds.some(id=>ids.includes(id))) return null;
  const legacyIds = ['STRIPE_PRICE_PACK_SMALL', 'STRIPE_PRICE_PACK_FAMILY', 'STRIPE_PRICE_SUB_STARTER_MONTHLY', 'STRIPE_PRICE_SUB_STANDARD_MONTHLY']
    .map((name) => env?.[name]).filter((id) => typeof id === 'string' && id.length > 0);
  if (legacyIds.some((id) => ids.includes(id))) return null;
  return item;
}
