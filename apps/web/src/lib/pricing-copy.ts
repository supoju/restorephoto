import { R12_PLANS } from './r12-contract';
import { PRODUCT_FACTS } from './product-facts';
export type PricingGroup = 'one_time' | 'monthly';
export const FREE_PREVIEW = { slug:'free_preview',name:'Free restoration',priceLabel:'$0',photoCountLabel:'1 free restoration every 30 days',audience:PRODUCT_FACTS.freeLogin,points:[PRODUCT_FACTS.freeCycle,PRODUCT_FACTS.freeSize],cta:'Try it free' } as const;
export const CATALOG_TIERS = R12_PLANS;
const q=(name:string,text:string)=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}});
export const FAQ_PRICING = [
 q('Is a subscription required?', 'No. Try one free face enhancement every 30 days or buy a one-time credit pack. Face enhancement uses 1 credit; whole-photo restoration uses 4 credits.'),
 q('Can I buy another one-time pack later?', 'Yes. Buy another pack whenever you need more restorations. Each purchase adds its own allowance and expiry date.'),
 q('Do one-time restorations expire?', 'Yes. Credits from each one-time pack are valid for 12 calendar months from purchase. Packs do not renew automatically.'),
 q('What happens if a restoration fails?', 'Failed restorations are not charged. A successful face enhancement uses 1 credit; a whole-photo restoration uses 4 credits. If a job is still processing, check its status before submitting it again.'),
 q('Is whole-photo restoration free?', 'No. Free eligibility applies only to face enhancement. Whole-photo restoration requires 4 paid credits per successful result.')
];
// Operational errors remain available for the upload flow, not a permanent pricing-page banner.
export const PRICING_COPY = {
 heroSubhead:'One photo or a whole album. Choose what works for you.',
 safety:PRODUCT_FACTS.caution,
 statusUnverified:'Please try again shortly or contact support.',
 statusBothPaused:'Please try again shortly or contact support.',
 'status.unverified':'Please try again shortly or contact support.',
 'status.restoration_paused':'Photo restoration is temporarily paused. Your existing photos and balance are unchanged.',
 sharedRules:['Face enhancement: 1 credit. Whole-photo restoration: 4 credits. Failed restorations are not charged.']
} as const;
