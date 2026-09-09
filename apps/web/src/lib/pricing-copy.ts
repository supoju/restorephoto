// Exact English copy from docs/copy/r10-consumer-pricing-freeze.md.
export const CATALOG_TIERS = [
  {
    "slug": "free_one_time_trial",
    "name": "Free One-Time Trial",
    "priceLabel": "$0 — no subscription",
    "audience": "For trying AI restoration on one personal photo.",
    "paragraphs": [
      "One free preview, separate from paid credits. No sign-up is required. This is a one-time offer and does not renew. People using the same shared internet connection may share the allowance.",
      "Standard restoration is the current workflow. HD and Premium options are not available.",
      "A confirmed failed, timed-out or safety-rejected restoration does not use your free preview. If the result is still being checked, wait for confirmation before starting again.",
      "Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review the saved result alongside your original before sharing.",
      "Contact support if you need help with your preview. The free preview has no purchase payment to refund."
    ],
    "cadence": "trial",
    "cta": "Ask about your free preview"
  },
  {
    "slug": "pack_small",
    "name": "Small Pack",
    "priceLabel": "$4.99 one-time",
    "audience": "For a few individual photos without a monthly subscription.",
    "paragraphs": [
      "15 credits — up to 3 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.",
      "One payment, with no automatic renewal. Under the current pack policy, unused credits expire 365 days after they are added. If you already purchased a pack, the expiry terms of that purchase still apply; this wording does not shorten them.",
      "Standard restoration is the current workflow. HD and Premium options are not available.",
      "Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.",
      "Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.",
      "Contact support about your balance or eligible unused-credit refunds. See Refund for proportional refunds and your rights."
    ],
    "cadence": "one_time",
    "cta": "Ask about Small Pack"
  },
  {
    "slug": "pack_family",
    "name": "Family Pack",
    "priceLabel": "$14.99 one-time",
    "audience": "For a small family-photo collection you want to work through at your own pace.",
    "paragraphs": [
      "75 credits — up to 15 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.",
      "One payment, with no automatic renewal. Under the current pack policy, unused credits expire 365 days after they are added. If you already purchased a pack, the expiry terms of that purchase still apply; this wording does not shorten them.",
      "Standard restoration is the current workflow. HD and Premium options are not available.",
      "Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.",
      "Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.",
      "Contact support about your balance or eligible unused-credit refunds. See Refund for proportional refunds and your rights."
    ],
    "cadence": "one_time",
    "cta": "Ask about Family Pack"
  },
  {
    "slug": "sub_starter_monthly",
    "name": "Starter Monthly",
    "priceLabel": "$7.99 per month",
    "audience": "For a small photo-restoration project you return to regularly.",
    "paragraphs": [
      "60 credits per paid billing period — up to 12 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.",
      "A monthly subscription that renews automatically until cancelled. Unused subscription credits do not roll over into the next billing period. Check your billing information for your actual period dates.",
      "Cancellation stops future renewals once confirmed; it does not remove the rights for a billing period you have already paid for. Subscription credits are for that paid period. Contact support to request cancellation or check its status.",
      "Standard restoration is the current workflow. HD and Premium options are not available.",
      "Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.",
      "Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.",
      "Contact support about your balance or eligible unused-credit refunds. See Terms and Refund for current-period rights and proportional refunds."
    ],
    "cadence": "monthly",
    "cta": "Ask about Starter Monthly"
  },
  {
    "slug": "sub_standard_monthly",
    "name": "Standard Monthly",
    "priceLabel": "$14.99 per month",
    "audience": "For a larger photo-restoration project you work on regularly.",
    "paragraphs": [
      "250 credits per paid billing period — up to 50 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.",
      "A monthly subscription that renews automatically until cancelled. Unused subscription credits do not roll over into the next billing period. Check your billing information for your actual period dates.",
      "Cancellation stops future renewals once confirmed; it does not remove the rights for a billing period you have already paid for. Subscription credits are for that paid period. Contact support to request cancellation or check its status.",
      "Standard restoration is the current workflow. HD and Premium options are not available.",
      "Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.",
      "Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.",
      "Contact support about your balance or eligible unused-credit refunds. See Terms and Refund for current-period rights and proportional refunds."
    ],
    "cadence": "monthly",
    "cta": "Ask about Standard Monthly"
  }
] as const;
export const FAQ_PRICING = [
  {
    "@type": "Question",
    "name": "Is the free preview a subscription?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "No. It is a one-time free preview with no sign-up and no automatic renewal. It is separate from paid credits. People sharing an internet connection may share the allowance. Contact support if you need help checking eligibility."
    }
  },
  {
    "@type": "Question",
    "name": "How many photos do the paid plans cover?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "At 5 credits per successful Standard restoration, Small Pack covers up to 3 photos, Family Pack up to 15, Starter Monthly up to 12 per paid billing period, and Standard Monthly up to 50 per paid billing period. These counts use the listed credit balance; they are not extra credits or additional allowances."
    }
  },
  {
    "@type": "Question",
    "name": "Can I choose HD or Premium?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "No. Standard is the current restoration workflow. HD and Premium options are not available. We do not offer them as extra photo allowances with these plans."
    }
  },
  {
    "@type": "Question",
    "name": "Which plan suits an occasional photo project?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "A one-time pack avoids monthly renewal: Small Pack is for a few photos, and Family Pack is for a small collection. Monthly plans are for ongoing projects and renew automatically until cancelled. Family Pack and Standard Monthly both cost $14.99, but their credit allowances and renewal terms are different."
    }
  },
  {
    "@type": "Question",
    "name": "When do credits expire?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Under the current pack policy, unused pack credits expire 365 days after they are added. Existing purchases keep their applicable expiry terms; this wording does not shorten them. Subscription credits are for the paid billing period and do not roll over. Contact support about your balance, dates or any effect of maintenance."
    }
  },
  {
    "@type": "Question",
    "name": "How do I cancel a monthly plan?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Contact support to request cancellation and check its confirmation. Monthly subscriptions renew automatically until cancelled. Confirmed cancellation stops future renewals without removing the rights for the period already paid for. Pausing new purchases does not stop an existing subscription's renewal."
    }
  },
  {
    "@type": "Question",
    "name": "Do failed restorations use credits?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Confirmed failed, timed-out or safety-rejected restorations do not use paid credits or the free preview. A new successful restoration uses credits, even for the same photo. A retry that eventually succeeds is not an additional free restoration."
    }
  },
  {
    "@type": "Question",
    "name": "What if my result is still unconfirmed?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Wait for confirmation before starting again. A lost connection or a page that stops updating does not prove the restoration failed or that no credits were used. Check the same restoration's status if available, or contact support for help."
    }
  },
  {
    "@type": "Question",
    "name": "Does downloading again use credits?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "No. Downloading the same available result again uses no extra credits. Starting another restoration is different: a new successful restoration uses credits again. Save a local copy promptly because results are not stored long term."
    }
  },
  {
    "@type": "Question",
    "name": "How long can I keep my result here?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Storage is temporary, with the retention period measured from upload rather than completion. Save the result while it remains available. Pack validity does not mean your photos are stored for that period. Review your saved result alongside the original before sharing."
    }
  },
  {
    "@type": "Question",
    "name": "Can I request a refund?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Contact support about eligible unused-credit refunds; see Refund for proportional refunds and applicable rights. A submitted request does not mean a refund is approved or has reached your payment account. This process does not remove the rights from your existing purchase or your statutory rights."
    }
  },
  {
    "@type": "Question",
    "name": "What should I do after returning from checkout?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Check for payment and credit confirmation before purchasing again. Returning to this page does not by itself confirm payment or credits. If confirmation is unavailable, contact support. Leaving checkout does not prove that no payment was completed."
    }
  }
];
export const PRICING_COPY = {
  "page.intro": "RestorePhoto is an AI photo-restoration service for personal and family photos. Review the free preview, one-time packs and monthly plans below. AI may add plausible details that were not in the original. Not for ID, legal, immigration or forensic use.",
  "status.unverified": "Contact support for help with purchases or starting a restoration. The plan details below explain prices and allowances; they do not confirm that checkout or restoration is available right now.",
  "status.checkout_paused": "New purchases are temporarily unavailable while we improve credit accounting. Contact support about your plan or an existing purchase.",
  "status.restoration_paused": "New restorations are temporarily unavailable while we improve credit accounting. If a restoration is already in progress, check its status before starting again.",
  "rules.credits": "The prices and credit allowances shown here have not increased. Each listed photo count uses the same credit balance; it is not an extra allowance on top of your credits. Only Standard restoration is currently offered. HD and Premium counts are not included as additional benefits.",
  "rules.money": "Prices are in USD. See checkout and Terms for applicable taxes. Contact support about eligible unused-credit refunds; see Refund. A refund request is not a confirmation that money has reached your payment account. Your existing purchase terms and statutory rights still apply.",
  "rules.saving": "Save the result while it remains available, and review it alongside your original before sharing. Photo storage is temporary and measured from upload, not from completion. Your credit expiry date is not a photo-storage deadline. Downloading the same available result again uses no extra credits."
} as const;
