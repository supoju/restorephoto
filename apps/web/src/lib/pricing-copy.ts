import {R12_PLANS} from './r12-contract';
import {PRODUCT_FACTS} from './product-facts';
export type PricingGroup='one_time'|'monthly';
export const FREE_PREVIEW={slug:'free_preview',name:'Free',priceLabel:'$0',photoCountLabel:'1 photo every 30 days',audience:PRODUCT_FACTS.freeLogin,points:[PRODUCT_FACTS.freeCycle,PRODUCT_FACTS.freeSize],cta:'Try it free'} as const;
export const CATALOG_TIERS=R12_PLANS;
const q=(name:string,text:string)=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}});
export const FAQ_PRICING=[
 q('How does the free plan work?','Sign in with Google for one successful photo every 30 days. Face Enhancer and Old Photo Restoration share this allowance. It becomes available again 30 days after a successful result, does not accumulate, and needs no card.'),
 q('Why choose a monthly plan?','Monthly plans provide more credits per dollar than one-time packs. Family includes 120 credits for $5.99 per month; Archive includes 240 for $9.99 per month. These cover up to 30 or 60 old-photo restorations, or a mix of both tools.'),
 q('Can I cancel my subscription?','Yes. Use Manage subscription below to cancel renewal. Your paid allowance remains usable until the current billing period ends. Monthly credits expire then and do not roll over. See Refund for refund requests.'),
 q('Do one-time credits expire?','Yes. Small is $2.99 for 24 credits; Album is $6.99 for 64. Each pack is valid for 12 calendar months from purchase and does not renew. You can buy a pack without subscribing.'),
 q('What happens if a restoration fails?','Confirmed failures, timeouts and safety rejections do not use your allowance. An unconfirmed result remains on hold while checked; check its saved status before submitting again.'),
 q('What does each tool use?','A successful paid Face Enhancer job uses 1 credit; Old Photo Restoration uses 4. The free photo can be used with either tool. Both plans use the same 4K input limit. Photos larger than 4,096 pixels on the longest side are resized proportionally; smaller photos are not enlarged before processing. Results vary.')
];
export const PRICING_COPY={
 heroSubhead:'One photo or a whole album. Choose what works for you.',safety:PRODUCT_FACTS.caution,
 statusUnverified:'Please try again shortly or contact support.',statusBothPaused:'Please try again shortly or contact support.',
 'status.unverified':'Please try again shortly or contact support.',
 'status.restoration_paused':'Photo restoration is temporarily paused. Your existing photos and balance are unchanged.',
 sharedRules:['Face enhancement: 1 credit. Old-photo restoration: 4 credits. Confirmed failed restorations are not charged.']
} as const;
