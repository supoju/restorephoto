import * as React from 'react';
import {PhotoComparison} from '@/components/PhotoComparison';
import {OLD_PHOTO_EXAMPLES} from '@/lib/old-photo-demos';
import {UploadTool} from '@/components/UploadTool';
export function OldPhotoPreview({upload=false}:{upload?:boolean}){
 return <section id="old-photo-examples" className="old-photo-preview">
 {upload&&<section id="restore-old-photo" className="growth-copy"><h2>Restore your old photo</h2><p>Whole-photo restoration uses 4 credits per successful result. Paid processing uses a longest side of up to 1024 pixels; the output is twice the processing width and height, with the same aspect ratio. Review the exact dimensions and cost before confirming.</p><UploadTool restorationType="old_photo"/><p>Want a free face-only preview? <a href="/restore-blurry-face-photo/">Try Face Enhancer</a>.</p></section>}
 <section className="growth-copy"><h2>Whole-photo restoration: actual examples</h2><p>These synthetic inputs are not customer photos. Each After is the actual corresponding fal Photo Restoration output from its Before. Web-sized previews show the complete matching frame. Results vary; reconstructed faces, textures and colors can change.</p></section>
 <div className="old-photo-case-list">{OLD_PHOTO_EXAMPLES.map(e=><section data-old-photo-case={e.id} key={e.id}><PhotoComparison example={e}/></section>)}</div>
 <section className="growth-copy"><h2>Before working through an album</h2><ol><li>Keep an untouched scan and work on a duplicate. <a href="/guides/how-to-scan-old-photos/">Make a better scan</a> first if needed.</li><li>Remove an unwanted border or rotate a copy using the <a href="/tools/crop-rotate-photo/">local crop and rotate tool</a>.</li><li>Try one photo. Review every face, clothing, background and frame edges.</li><li>Save the result separately. Reconstructed detail is not identity or historical evidence.</li></ol><p>Whole-photo restoration can improve fading and some visible damage, but does not guarantee scratch removal or recovery of missing detail. Severe tears and missing faces may need a specialist.</p><a href="/guides/how-to-restore-old-photos/">Read the complete old-photo restoration guide →</a></section>
 {upload&&<aside className="growth-start"><h2>Try one photo before the whole album</h2><p>4 credits per successful whole-photo result. Failed restorations are not charged.</p><a className="growth-cta" href="#restore-old-photo">Restore an old photo</a><a href="/pricing/">Compare credit packs</a></aside>}
 </section>;
}
