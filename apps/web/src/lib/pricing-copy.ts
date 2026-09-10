// R11 compact pricing copy. Amounts, plan keys, and guarded CTAs remain
// display-only; the Worker remains the authority for entitlements and payment.
export type PricingGroup = 'one_time' | 'monthly';

export const FREE_PREVIEW = {
  slug: 'free_one_time_trial',
  name: 'Free preview',
  priceLabel: '$0',
  photoCountLabel: '1 preview',
  audience: 'Try the workflow on one personal photo.',
  points: [
    'No sign-up required.',
    'Separate from paid credits.',
    'Confirmed failures or safety rejections do not use it.',
  ],
  cta: 'Ask about your free preview',
} as const;

export const CATALOG_TIERS = [
  {
    slug: 'pack_small', group: 'one_time' as const, cadence: 'one_time' as const,
    name: 'Small Pack', priceLabel: '$4.99 one-time', photoCountLabel: 'Up to 3 Standard restorations',
    creditsLabel: '15 credits', audience: 'For a few individual photos.',
    points: ['One payment; no automatic renewal.', 'Unused pack credits expire 365 days after they are added.', 'Downloading the same available result again uses no extra credits.'],
    cta: 'Ask about Small Pack',
  },
  {
    slug: 'pack_family', group: 'one_time' as const, cadence: 'one_time' as const,
    name: 'Family Pack', priceLabel: '$14.99 one-time', photoCountLabel: 'Up to 15 Standard restorations',
    creditsLabel: '75 credits', audience: 'For a small family-photo collection.',
    points: ['One payment; no automatic renewal.', 'Unused pack credits expire 365 days after they are added.', 'Downloading the same available result again uses no extra credits.'],
    cta: 'Ask about Family Pack',
  },
  {
    slug: 'sub_starter_monthly', group: 'monthly' as const, cadence: 'monthly' as const,
    name: 'Starter Monthly', priceLabel: '$7.99 per month', photoCountLabel: 'Up to 12 Standard restorations per paid billing period',
    creditsLabel: '60 credits per paid billing period', audience: 'For a small project you return to regularly.',
    points: ['Renews automatically until cancelled.', 'Unused subscription credits do not roll over.', 'Confirmed cancellation stops future renewals.'],
    cta: 'Ask about Starter Monthly',
  },
  {
    slug: 'sub_standard_monthly', group: 'monthly' as const, cadence: 'monthly' as const,
    name: 'Standard Monthly', priceLabel: '$14.99 per month', photoCountLabel: 'Up to 50 Standard restorations per paid billing period',
    creditsLabel: '250 credits per paid billing period', audience: 'For a larger project you work on regularly.',
    points: ['Renews automatically until cancelled.', 'Unused subscription credits do not roll over.', 'Confirmed cancellation stops future renewals.'],
    cta: 'Ask about Standard Monthly',
  },
] as const;

export const FAQ_PRICING = [
  { '@type': 'Question', name: 'Is the free preview a subscription?', acceptedAnswer: { '@type': 'Answer', text: 'No. It is a one-time free preview with no sign-up and no automatic renewal. It is separate from paid credits. Confirmed failures or safety rejections do not use the preview.' } },
  { '@type': 'Question', name: 'How many photos do the paid plans cover?', acceptedAnswer: { '@type': 'Answer', text: 'At 5 credits per successful Standard restoration, Small Pack covers up to 3 photos, Family Pack up to 15, Starter Monthly up to 12 per paid billing period, and Standard Monthly up to 50 per paid billing period. These counts use the listed credit balance; they are not extra credits or additional allowances.' } },
  { '@type': 'Question', name: 'Can I choose HD or Premium?', acceptedAnswer: { '@type': 'Answer', text: 'No. Standard is the current restoration workflow. HD and Premium options are not available. We do not offer them as extra photo allowances with these plans.' } },
  { '@type': 'Question', name: 'What is the difference between one-time and monthly plans?', acceptedAnswer: { '@type': 'Answer', text: 'One-time packs do not renew automatically and their unused credits expire 365 days after they are added. Monthly plans renew automatically until cancelled; unused subscription credits do not roll over into the next paid billing period.' } },
  { '@type': 'Question', name: 'When do credits expire?', acceptedAnswer: { '@type': 'Answer', text: 'Under the current pack policy, unused pack credits expire 365 days after they are added. Existing purchases keep their applicable terms and statutory rights. Subscription credits are for the paid billing period and do not roll over.' } },
  { '@type': 'Question', name: 'Can I cancel a monthly plan?', acceptedAnswer: { '@type': 'Answer', text: 'Contact support to request cancellation and check its confirmation. Monthly subscriptions renew automatically until cancelled. Confirmed cancellation stops future renewals without removing rights for the period already paid for. Pausing new purchases does not stop existing renewals.' } },
  { '@type': 'Question', name: 'Do failed restorations use credits?', acceptedAnswer: { '@type': 'Answer', text: 'Confirmed failures or safety rejections do not use paid credits or the free preview. A connection timeout does not confirm failure. Wait for confirmation before starting again.' } },
  { '@type': 'Question', name: 'What if my result is still unconfirmed?', acceptedAnswer: { '@type': 'Answer', text: 'Wait for confirmation before starting again. A lost connection or a page that stops updating does not prove the restoration failed or that no credits were used. Check the same restoration status if available, or contact support for help.' } },
  { '@type': 'Question', name: 'Does downloading again use credits?', acceptedAnswer: { '@type': 'Answer', text: 'No. Downloading the same available result again uses no extra credits. Starting another restoration is different: a new successful restoration uses credits again. Save a local copy promptly because results are not stored long term.' } },
  { '@type': 'Question', name: 'How long can I keep my result here?', acceptedAnswer: { '@type': 'Answer', text: 'Storage is temporary, with the retention period measured from upload rather than completion. Save the result while it remains available. Pack validity does not mean your photos are stored for that period.' } },
  { '@type': 'Question', name: 'Can I request a refund?', acceptedAnswer: { '@type': 'Answer', text: 'Contact support about eligible refunds and see Refund for the applicable rules. A submitted request does not mean a refund is approved or has reached your payment account. This process does not remove rights from an existing purchase or statutory rights.' } },
  { '@type': 'Question', name: 'What should I do after returning from checkout?', acceptedAnswer: { '@type': 'Answer', text: 'Check for payment and credit confirmation before purchasing again. Returning to this page does not by itself confirm payment or credits. If confirmation is unavailable, contact support. Leaving checkout does not prove that no payment was completed.' } },
] as const;

export const PRICING_COPY = {
  heroSubhead: 'Choose a one-time pack for occasional photos, or a monthly plan for an ongoing project.',
  safety: 'AI may add plausible details that were not in the original. Not for ID, legal, immigration or forensic use.',
  statusUnverified: 'Contact support for help with a plan or restoration. The prices and allowances below do not confirm that checkout or restoration is available right now.',
  statusCheckoutPaused: 'New purchases are temporarily paused.',
  statusRestorationPaused: 'New restorations are temporarily paused.',
  statusBothPaused: 'New purchases and restorations are temporarily paused.',
  // Compatibility aliases consumed by the guarded upload surface.
  'status.unverified': 'Contact support for help with a plan or restoration. The prices and allowances below do not confirm that checkout or restoration is available right now.',
  'status.restoration_paused': 'New restorations are temporarily paused.',
  sharedRules: [
    'Photo counts are estimates based on Standard restoration at 5 credits per successful restoration. The listed credits are one shared balance; counts are not additive.',
    'Confirmed failures or safety rejections do not use paid credits. A connection timeout does not confirm failure; wait for confirmation before starting again.',
    'Existing purchases keep their applicable terms and statutory rights.',
    'Results are stored temporarily. Save a local copy while the result remains available; credit validity is not a photo-storage deadline.',
    'Prices are in USD. See checkout and Terms for applicable taxes. Contact support about eligible refund questions.',
  ],
} as const;