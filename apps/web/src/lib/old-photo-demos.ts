import type {RestorationExample} from '@/components/PhotoComparison';
// Exact OpenAI GPT Image 2 synthetic inputs and matching actual fal outputs.
// Provenance: assets/home-refresh/gpt-image2/manifest.json. Never a separately generated After.
export const OLD_PHOTO_EXAMPLES:RestorationExample[]=[
 {id:'garden-family',title:'A family afternoon, remembered'},
 {id:'wedding-couple',title:'A wedding photograph, kept for years'},
 {id:'american-portrait',title:'A familiar face in a faded portrait'}
].map(c=>{
 const base=`/assets/old-photo-western/${c.id}/`;
 return {...c,id:`old-photo-${c.id}`,width:1024,height:768,base,before:base+'before-960.webp',after:base+'after-960.webp',caption:'Synthetic old photograph; actual AI restoration of this input. Not a customer photo.',note:'AI can change faces, colors and details. Compare carefully and keep your original.'};
});
