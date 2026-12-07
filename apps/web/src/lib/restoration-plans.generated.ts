// Generated from the immutable backend offers. Run generate-restoration-plans.mjs.
export const OFFER_VERSION = "shared_monthly_20261205" as const;
export const TOOL_CREDIT_COST = {"face":1,"old_photo":4} as const;
export const RESTORATION_PLANS = [
  {
    "slug": "monthly_family_20261205",
    "name": "Family",
    "amountCents": 599,
    "credits": 120,
    "restorations": 120,
    "group": "monthly",
    "cadence": "monthly",
    "priceLabel": "$5.99 per month",
    "creditsLabel": "120 credits per paid billing period",
    "photoCountLabel": "120 credits",
    "popular": true,
    "points": [
      "Renews monthly",
      "Cancel anytime",
      "Unused restorations expire at the end of each billing period"
    ],
    "audience": "",
    "cta": "Buy Family"
  },
  {
    "slug": "monthly_archive_20261205",
    "name": "Archive",
    "amountCents": 999,
    "credits": 240,
    "restorations": 240,
    "group": "monthly",
    "cadence": "monthly",
    "priceLabel": "$9.99 per month",
    "creditsLabel": "240 credits per paid billing period",
    "photoCountLabel": "240 credits",
    "popular": false,
    "points": [
      "Renews monthly",
      "Cancel anytime",
      "Unused restorations expire at the end of each billing period"
    ],
    "audience": "",
    "cta": "Buy Archive"
  },
  {
    "slug": "oneoff_small_20261205",
    "name": "Small",
    "amountCents": 299,
    "credits": 24,
    "restorations": 24,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$2.99 one-time",
    "creditsLabel": "24 credits",
    "photoCountLabel": "24 credits",
    "popular": false,
    "points": [
      "One-time payment",
      "No automatic renewal",
      "Valid for 12 months"
    ],
    "audience": "",
    "cta": "Buy Small"
  },
  {
    "slug": "oneoff_album_20261205",
    "name": "Album",
    "amountCents": 699,
    "credits": 64,
    "restorations": 64,
    "group": "one_time",
    "cadence": "one_time",
    "priceLabel": "$6.99 one-time",
    "creditsLabel": "64 credits",
    "photoCountLabel": "64 credits",
    "popular": false,
    "points": [
      "One-time payment",
      "No automatic renewal",
      "Valid for 12 months"
    ],
    "audience": "",
    "cta": "Buy Album"
  }
] as const;
