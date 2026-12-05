import * as React from 'react';
import {PhotoComparison} from '@/components/PhotoComparison';
import {OLD_PHOTO_EXAMPLES} from '@/lib/old-photo-demos';
import {ToolWorkspace} from '@/components/ToolWorkspace';
export function OldPhotoPreview({upload=false}:{upload?:boolean}){
 return <section id="old-photo-examples" className="old-photo-preview">
 {upload&&<ToolWorkspace wholePhoto/>}
 <section className="growth-copy"><h2>Whole-photo restoration: actual examples</h2><p>These synthetic inputs are not customer photos. Each After is the actual corresponding fal Photo Restoration output from its Before. Web-sized previews show the complete matching frame. Results vary; reconstructed faces, textures and colors can change.</p></section>
 <div className="old-photo-case-list">{(upload?OLD_PHOTO_EXAMPLES.slice(1):OLD_PHOTO_EXAMPLES).map(e=><section data-old-photo-case={e.id} key={e.id}><PhotoComparison example={e}/></section>)}</div>
 <section className="growth-copy"><h2>Before working through an album</h2><ol><li>Keep an untouched scan and work on a duplicate. <a href="/guides/how-to-scan-old-photos/">Make a better scan</a> first if needed.</li><li>Remove an unwanted border or rotate a copy using the <a href="/tools/crop-rotate-photo/">local crop and rotate tool</a>.</li><li>Try one photo. Review every face, clothing, background and frame edges.</li><li>Save the result separately. Reconstructed detail is not identity or historical evidence.</li></ol><p>Whole-photo restoration can improve fading and some visible damage, but does not guarantee scratch removal or recovery of missing detail. Severe tears and missing faces may need a specialist.</p><a href="/guides/how-to-restore-old-photos/">Read the complete old-photo restoration guide →</a></section>
 {upload&&<p className="growth-copy">Need credits? <a href="/pricing/">Compare plans and packs</a>. For a face-only task, <a href="/restore-blurry-face-photo/">try Face Enhancer</a>.</p>}
 </section>;
}
