// Public product facts shared with FAQs. Amounts come from the backend-generated catalog.
import { R12_PLANS } from './r12-contract';
export const PRODUCT_FACTS = {
 freeLogin:'Sign in with Google to restore one photo free every 30 days. No card required.',
 freeCycle:'One successful free photo is shared across Face Enhancer and Old Photo Restoration. It becomes available again 30 days after your successful result is made available. Unused free photos do not accumulate.',
 freeQueue:'Free restorations enter a slower queue and wait at least 2 minutes before processing starts. Busy periods can take longer. Paid restorations do not have this minimum wait.',
 freeSize:'Free and paid photos use the same 4K input limit: photos above 4,096 pixels on the longest side are resized proportionally. Smaller photos keep their actual input dimensions. Review the processing and output dimensions before you confirm; size does not guarantee recovered detail.',
 billing:'Choose a monthly subscription for better value or a one-time credit pack. Face enhancement uses 1 credit; old-photo restoration uses 4.',
 caution:'AI restoration may reconstruct missing details and may not perfectly reproduce the original photo.',
 upload:'JPG, PNG or WebP · Max 20 MB',
 uploadDetails:'JPG, PNG or WebP · Max 20 MB. Any proposed resize is shown before you confirm processing.'
} as const;
export const PLAN_SUMMARY=R12_PLANS.map(p=>`${p.name}: ${p.priceLabel}, ${p.photoCountLabel.toLowerCase()}.`).join(' ');
const question=(name:string,text:string)=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}});
export const PRODUCT_FAQ=[
 question('What photos can I restore?','Try a faded family photo, scratched portrait, or wedding print with Old Photo Restoration. For a recognizable but softly focused face, use the separate Face Enhancer tool. AI cannot guarantee recovery of missing detail.'),
 question('Is the tool free to try?',`${PRODUCT_FACTS.freeLogin} ${PRODUCT_FACTS.freeCycle} ${PRODUCT_FACTS.freeQueue} ${PRODUCT_FACTS.freeSize}`),
 question('What image formats and sizes are supported?',PRODUCT_FACTS.uploadDetails),
 question('Which paid plans are available?',`${PRODUCT_FACTS.billing} ${PLAN_SUMMARY} Monthly credits expire at the billing-period end and do not roll over; one-time credits last 12 calendar months. Cancel subscription renewal anytime from Manage subscription on Pricing.`)
];
export const HOME_FAQ=[
 question('Can I restore an old photo for free?',`Yes. Sign in with Google to restore one photo free, available again 30 days after your successful result. The same free allowance covers either tool; no card is required. ${PRODUCT_FACTS.freeQueue}`),
 question('Will AI change the person’s face?','AI can change facial details, colors and textures. Compare the result with your original and keep the version you like. Restored details are not historical evidence.'),
 question('What photo formats are supported?',PRODUCT_FACTS.upload),
 question('How long are uploaded photos stored?','Photo access expires 24 hours after upload. Results may be available for less than 24 hours; save them promptly. Physical deletion may take longer. See Privacy for details.'),
 question('What happens if restoration fails?','Confirmed failed restorations do not use your free allowance or paid credits. If the result is not yet confirmed, check the existing job before starting again.')
];
