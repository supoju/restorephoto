import type {RestorationExample} from '@/components/PhotoComparison';
export type OldPhotoModel='dust'|'photo'|'recover';
export const OLD_PHOTO_MODELS:Record<OldPhotoModel,{label:string;name:string;note:string}>={
 dust:{label:'Dust & scratch cleanup',name:'Topaz Dust-Scratch V2',note:'A conservative cleanup of dust and fine scratches. Original fading and contrast mostly remain; this is not a full color repair.'},
 photo:{label:'Color & detail repair',name:'fal Photo Restoration',note:'Stronger color and contrast repair, with reconstructed details. Faces, textures and composition can change. Black-and-white input used color correction off.'},
 recover:{label:'Detail recovery',name:'Topaz Recover 3',note:'Detail recovery was modest on these inputs and left visible scratches. It is not selected as the default cleanup model.'}
};
export const OLD_PHOTO_CASES=[
 {id:'family',title:'A faded family photograph',width:1536,height:864},
 {id:'mono',title:'A scratched black-and-white portrait',width:1448,height:1086},
 {id:'picnic',title:'A creased picnic photograph',width:1536,height:1024}
] as const;
export function oldPhotoExample(model:OldPhotoModel,index:number):RestorationExample {
 const c=OLD_PHOTO_CASES[index],base=`/assets/old-photo-pilot/${model}-${c.id}/`;
 return {id:`old-${model}-${c.id}`,title:c.title,base,before:base+'before-960.webp',after:base+'after-960.webp',width:c.width,height:c.height,caption:`Synthetic input; actual ${OLD_PHOTO_MODELS[model].name} output. Not a customer photo.`,note:model==='dust'?'Fine marks are reduced across the frame; fading remains. Inspect faces and keep the original.':model==='photo'?'Colors and contrast are stronger, but details may have changed. This is a reconstruction, not recovered historical evidence.':'Some detail changes, but scratches remain visible. Shown for comparison, not as the preferred repair.'};
}
