// Public product facts. Pricing presentation comes from the runtime-matched R12 catalog.
import { R12_PLANS } from './r12-contract';
export const PRODUCT_FACTS = {
  freeLogin: 'Sign in with Google to try a free restoration. No payment required.',
  freeCycle: 'One successful free restoration at a time. Available again 30 days after a successful result is made available; unused free restorations do not accumulate.',
  freeSize: 'Free restorations process your photo at up to 512 pixels on its longest side. Larger photos are resized proportionally with your approval.',
  billing: 'Choose a one-time pack or a monthly subscription. There is no annual plan.',
  caution: 'AI restoration may reconstruct missing details and may not perfectly reproduce the original photo.',
  upload: 'JPG, PNG or WebP · Max 20 MB',
  uploadDetails: 'JPG, PNG or WebP. For processing, use a file at most 20,000,000 bytes (20 MB), with no side over 8,192 pixels and no more than 16,777,216 pixels in total.'
} as const;
export const PLAN_SUMMARY = R12_PLANS.map(p => `${p.name}: ${p.priceLabel}, ${p.photoCountLabel.toLowerCase()}.`).join(' ');
const question = (name: string, text: string) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } });
export const PRODUCT_FAQ = [
  question('What photos can I restore?', 'Try an old family portrait, a faded wedding photo, or a softly focused snapshot. Start with a photo where the face is still recognizable, then compare the result with your original.'),
  question('Is the tool free to try?', `${PRODUCT_FACTS.freeLogin} ${PRODUCT_FACTS.freeCycle} ${PRODUCT_FACTS.freeSize}`),
  question('What image formats and sizes are supported?', PRODUCT_FACTS.uploadDetails),
  question('Which paid plans are available?', `${PRODUCT_FACTS.billing} ${PLAN_SUMMARY} 1 photo = 1 restoration. No subscription is required.`)
];

// Homepage answers stay short; eligibility and dimensions belong to /faq/.
export const HOME_FAQ = [
  question('Can I restore a photo for free?', 'Yes. Sign in with Google for one free restoration, available again 30 days after your successful result becomes available. No payment required.'),
  question('Will AI change the person’s face?', 'AI can change facial details. Compare the result with your original and keep the version you like.'),
  question('What photo formats are supported?', PRODUCT_FACTS.upload),
  question('How long are uploaded photos stored?', 'Photo access expires 24 hours after upload. Deletion may take longer; see Privacy for details.'),
  question('What happens if restoration fails?', 'Failed restorations are not charged and do not use your free restoration. If a photo is still processing, check its status before trying again.')
];
