import type {RestorationExample} from '@/components/PhotoComparison';
export const RESTORATION_EXAMPLES: RestorationExample[] = [
 {id:'portrait',title:'A portrait, seen more clearly',base:'/assets/hero-restore-v2/r9-',before:'/assets/hero-restore-v2/r9-before-960.webp',after:'/assets/hero-restore-v2/r9-after-960.webp',caption:'AI-generated sample portrait · actual restoration output.',width:1536,height:1024},
 {id:'family',title:'Two familiar faces, one family memory',base:'/assets/examples/family-20260922/',before:'/assets/examples/family-20260922/before-960.webp',after:'/assets/examples/family-20260922/after-960.webp',caption:'AI-generated family scene · actual restoration output.',width:960,height:540},
 {id:'wedding',title:'A wedding portrait in black and white',base:'/assets/examples/wedding-20260922/',before:'/assets/examples/wedding-20260922/before-960.webp',after:'/assets/examples/wedding-20260922/after-960.webp',caption:'AI-generated wedding scene · actual restoration output.',width:960,height:540}
];
export const EXAMPLE_NOTES:Record<string,string>={
 portrait:'A single face makes it easier to compare eyes, skin texture, and the overall expression. A sharper-looking result is not proof that every reconstructed detail is accurate.',
 family:'Look at both faces, not just the sharper one. Facial edges and hair look more defined here, while the background stays soft. Each face can change differently.',
 wedding:'Compare the mouth and teeth as well as sharpness: facial details changed in this result. This is not a colorization example or a guarantee that every black-and-white input will keep its tones.'
};
