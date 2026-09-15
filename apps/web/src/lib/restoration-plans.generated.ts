// Generated from the immutable backend offers. Run generate-restoration-plans.mjs.
export const OFFER_VERSION = "restorations_20260915" as const;
export const RESTORATION_PLANS = [
  {
    "slug": "restore_starter",
    "name": "Starter",
    "amountCents": 299,
    "restorations": 30,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$2.99 one-time",
    "creditsLabel": "150 credits",
    "photoCountLabel": "30 restorations",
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
    "slug": "restore_family",
    "name": "Family",
    "amountCents": 599,
    "restorations": 75,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$5.99 one-time",
    "creditsLabel": "375 credits",
    "photoCountLabel": "75 restorations",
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
    "slug": "restore_archive",
    "name": "Archive",
    "amountCents": 999,
    "restorations": 150,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$9.99 one-time",
    "creditsLabel": "750 credits",
    "photoCountLabel": "150 restorations",
    "popular": false,
    "points": [
      "One-time payment",
      "No automatic renewal",
      "Valid for 12 months"
    ],
    "audience": "",
    "cta": "Buy Archive"
  },
  {
    "slug": "restore_monthly",
    "name": "Monthly",
    "amountCents": 599,
    "restorations": 100,
    "group": "monthly",
    "cadence": "monthly",
    "priceLabel": "$5.99 per month",
    "creditsLabel": "500 credits per paid billing period",
    "photoCountLabel": "100 restorations/month",
    "popular": false,
    "points": [
      "Renews monthly",
      "Cancel anytime",
      "Unused restorations expire at the end of each billing period"
    ],
    "audience": "",
    "cta": "Buy Monthly"
  },
  {
    "slug": "restore_pro_monthly",
    "name": "Pro Monthly",
    "amountCents": 1499,
    "restorations": 300,
    "group": "monthly",
    "cadence": "monthly",
    "priceLabel": "$14.99 per month",
    "creditsLabel": "1,500 credits per paid billing period",
    "photoCountLabel": "300 restorations/month",
    "popular": false,
    "points": [
      "Renews monthly",
      "Cancel anytime",
      "Unused restorations expire at the end of each billing period"
    ],
    "audience": "",
    "cta": "Buy Pro Monthly"
  }
] as const;
