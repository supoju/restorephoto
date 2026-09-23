import type {RestorationExample} from '@/components/PhotoComparison';
export const RESTORATION_EXAMPLES: RestorationExample[] = [
 {id:'portrait',title:'A portrait, seen more clearly',base:'/assets/hero-restore-v2/r9-',before:'/assets/hero-restore-v2/r9-before-960.webp',after:'/assets/hero-restore-v2/r9-after-960.webp',caption:'AI-generated sample portrait · actual restoration output.',width:1536,height:1024},
 {id:'family',title:'Two familiar faces, one family memory',base:'/assets/examples/family-20260923/',before:'/assets/examples/family-20260923/before-960.webp',after:'/assets/examples/family-20260923/after-960.webp',caption:'AI-generated sample, intentionally softened · actual restoration output.',width:960,height:540},
 {id:'wedding',title:'A wedding portrait in black and white',base:'/assets/examples/wedding-20260923/',before:'/assets/examples/wedding-20260923/before-960.webp',after:'/assets/examples/wedding-20260923/after-960.webp',caption:'AI-generated sample, intentionally softened · actual restoration output.',width:960,height:540}
];
export const EXAMPLE_NOTES:Record<string,string>={
 portrait:'Compare the eyes, skin texture, and expression as you drag the divider. The face looks clearer, though small details may change.',
 family:'Drag across both faces: eyes, expressions, and hair look clearer, while the garden remains softer. Small details may have changed.',
 wedding:'Compare the eyes, hair, and smiles: the faces look clearer while the portrait remains black and white. Some details may have changed.'
};
