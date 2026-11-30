import type {RestorationExample} from '@/components/PhotoComparison';
// Only matching, owner-approved fal photo-restoration pairs are public.
// photo-picnic is excluded: its output changed aspect ratio.
export const OLD_PHOTO_EXAMPLES: RestorationExample[] = [
 {id:'family',title:'A faded family photograph',width:1536,height:864},
 {id:'mono',title:'A scratched black-and-white portrait',width:1448,height:1086}
].map(c => {
 const base=`/assets/old-photo-pilot/photo-${c.id}/`;
 return {...c,id:`old-photo-${c.id}`,base,before:base+'before-960.webp',after:base+'after-960.webp',caption:'Synthetic input; actual corresponding fal Photo Restoration output. Not a customer photo.',note:'Colors, contrast and detail may change. This is a reconstruction, not recovered historical evidence.'};
});
