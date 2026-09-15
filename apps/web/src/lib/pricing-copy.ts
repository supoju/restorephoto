import { R12_PLANS } from './r12-contract';
import { PRODUCT_FACTS } from './product-facts';
export type PricingGroup = 'one_time' | 'monthly';
export const FREE_PREVIEW = { slug:'free_preview',name:'Free restoration',priceLabel:'$0',photoCountLabel:'1 free restoration every 30 days',audience:PRODUCT_FACTS.freeLogin,points:[PRODUCT_FACTS.freeCycle,PRODUCT_FACTS.freeSize],cta:'Try it free' } as const;
export const CATALOG_TIERS = R12_PLANS;
const q=(name:string,text:string)=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}});
export const FAQ_PRICING = [
 q('Is a subscription required?', 'No. Try one free restoration every 30 days, buy a one-time pack, or choose a monthly plan. 1 photo = 1 restoration.'),
 q('Can I buy another one-time pack later?', 'Yes. Buy another pack whenever you need more restorations. Each purchase adds its own allowance and expiry date.'),
 q('Do one-time restorations expire?', 'Yes. Restorations from each new one-time pack are valid for 12 months from purchase. Monthly allowances expire at the end of their billing period and do not roll over. Existing purchases retain their original terms.'),
 q('What happens if a restoration fails?', 'Failed restorations are not charged. A successful restoration uses one allowance. If a job is still processing, check its status before submitting it again.'),
 q('Can I cancel a monthly plan anytime?', 'Yes. Cancel anytime using Manage subscription, or contact support for help. Cancellation stops future renewals; you keep unused restorations until the end of the period already paid for.')
];
// Operational errors remain available for the upload flow, not a permanent pricing-page banner.
export const PRICING_COPY = {
 heroSubhead:'One photo or a whole album. Choose what works for you.',
 safety:PRODUCT_FACTS.caution,
 statusUnverified:'Please try again shortly or contact support.',
 statusBothPaused:'Please try again shortly or contact support.',
 'status.unverified':'Please try again shortly or contact support.',
 'status.restoration_paused':'Photo restoration is temporarily paused. Your existing photos and balance are unchanged.',
 sharedRules:['1 photo = 1 restoration. Failed restorations are not charged.']
} as const;
