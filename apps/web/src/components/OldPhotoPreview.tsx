import * as React from 'react';
import {PhotoComparison} from '@/components/PhotoComparison';
import {OLD_PHOTO_CASES,OLD_PHOTO_MODELS,oldPhotoExample,OldPhotoModel} from '@/lib/old-photo-demos';
export function OldPhotoPreview(){
 const [model,setModel]=React.useState<OldPhotoModel>('dust');
 return <section id="old-photo-preview" className="old-photo-preview">
 <div className="preview-notice"><p className="photo-eyebrow">PRIVATE PREVIEW · NOT LIVE</p><h2>Whole-photo restoration preview</h2><p>Processing is not enabled in this private preview. These are completed model tests, not a new upload service. Your existing account balance and plans are unchanged.</p><a href="/restore-blurry-face-photo/">Use the current Face Enhancer</a></div>
 <section className="growth-copy"><h2>Choose the kind of repair</h2><p>A soft face, surface scratches and faded colors need different treatment. Compare the actual outputs below before choosing a production model.</p><div className="repair-models" role="group" aria-label="Compare restoration models">{(Object.keys(OLD_PHOTO_MODELS) as OldPhotoModel[]).map(key=><button type="button" key={key} aria-pressed={key===model} onClick={()=>setModel(key)}>{OLD_PHOTO_MODELS[key].label}</button>)}</div><p role="status">{OLD_PHOTO_MODELS[model].name}: {OLD_PHOTO_MODELS[model].note}</p></section>
 <div className="old-photo-case-list">{OLD_PHOTO_CASES.map((c,i)=>{
 const e=oldPhotoExample(model,i);const mismatch=model==='photo'&&c.id==='picnic';
 return <section data-old-photo-case={c.id} key={c.id}>
 {mismatch?<div className="rejected-pair"><h3>{c.title}</h3><p>The output has a different aspect ratio (3:2 input, 4:3 output). This candidate is not approved for a comparison slider. The images below keep their own proportions; no crop hides the mismatch.</p><div className="unmatched-pair"><figure><img src={e.before} width="960" height="640" loading="lazy" alt="Synthetic picnic input, original 3:2 composition"/><figcaption>Before · synthetic input</figcaption></figure><figure><img src={e.after} width="960" height="720" loading="lazy" alt="Actual fal repair output with changed 4:3 composition"/><figcaption>After · actual model output, composition changed</figcaption></figure></div></div>:<PhotoComparison key={model+c.id} example={e}/>}
 </section>;
 })}</div>
 <section className="growth-copy"><h2>Before working through an album</h2><ol><li>Keep the untouched scan and work on a duplicate. <a href="/guides/how-to-scan-old-photos/">Make a better scan</a> first if needed.</li><li>Remove an unwanted border or rotate a copy using the <a href="/tools/crop-rotate-photo/">local crop and rotate tool</a>.</li><li>Try one photo. Review every face as well as clothing, background and frame edges.</li><li>Save an enhanced copy separately. Never use reconstructed detail as identity or historical evidence.</li></ol><p>Heavy tears, missing faces and badly damaged originals may need manual work or a specialist. None of these examples proves that missing details can be recovered exactly.</p><a href="/guides/how-to-restore-old-photos/">Read the complete old-photo restoration guide →</a></section>
 </section>;
}
