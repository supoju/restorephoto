// Generated from the immutable backend offers. Run generate-restoration-plans.mjs.
export const OFFER_VERSION = "credits_20261130" as const;
export const RESTORATION_PLANS = [
  {
    "slug": "credits_starter",
    "name": "Starter",
    "amountCents": 299,
    "credits": 25,
    "restorations": 25,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$2.99 one-time",
    "creditsLabel": "25 credits",
    "photoCountLabel": "25 credits",
    "popular": false,
    "points": [
      "One-time payment",
      "No automatic renewal",
      "Valid for 12 months"
    ],
    "audience": "",
    "cta": "Buy Starter"
  },
  {
    "slug": "credits_family",
    "name": "Family",
    "amountCents": 599,
    "credits": 60,
    "restorations": 60,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$5.99 one-time",
    "creditsLabel": "60 credits",
    "photoCountLabel": "60 credits",
    "popular": true,
    "points": [
      "One-time payment",
      "No automatic renewal",
      "Valid for 12 months"
    ],
    "audience": "",
    "cta": "Buy Family"
  },
  {
    "slug": "credits_archive",
    "name": "Archive",
    "amountCents": 999,
    "credits": 120,
    "restorations": 120,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$9.99 one-time",
    "creditsLabel": "120 credits",
    "photoCountLabel": "120 credits",
    "popular": false,
    "points": [
      "One-time payment",
      "No automatic renewal",
      "Valid for 12 months"
    ],
    "audience": "",
    "cta": "Buy Archive"
  }
] as const;
