import * as React from 'react';
import {UploadTool} from '@/components/UploadTool';
import {PhotoComparison} from '@/components/PhotoComparison';
import {RESTORATION_EXAMPLES,EXAMPLE_NOTES} from '@/lib/restoration-examples';
import {OLD_PHOTO_EXAMPLES} from '@/lib/old-photo-demos';
export function ToolWorkspace({wholePhoto=false,wholePhotoExampleIndex=0,qualityEnhancer=false}:{wholePhoto?:boolean;wholePhotoExampleIndex?:number;qualityEnhancer?:boolean}){
 if(qualityEnhancer) return <section id="restore-photo" className="archival-upload-card quality-workspace" aria-label="Photo quality enhancement workspace">
  <UploadTool pickerPlacement="hero" qualityEnhancer/>
 </section>;
 const portrait=RESTORATION_EXAMPLES[0];
 const example=wholePhoto?(OLD_PHOTO_EXAMPLES[wholePhotoExampleIndex]||OLD_PHOTO_EXAMPLES[0]):{...portrait,caption:'Synthetic portrait; actual corresponding face-enhancement output. Not a customer photo.',note:EXAMPLE_NOTES[portrait.id]};
 return <section className="tool-workspace" aria-label="Photo restoration workspace">
  <section id={wholePhoto?'restore-old-photo':'restore-photo'} className="tool-workspace-input" aria-labelledby="tool-upload-title">
   <h2 id="tool-upload-title">{wholePhoto?'Restore your old photo':'Enhance your photo'}</h2>
   <p className="tool-workspace-intro">{wholePhoto?'Bring faded and damaged photographs back into view.':'Use this face photo restorer to sharpen a recognizable face. AI cannot guarantee recovery of missing details.'}</p>
   <UploadTool restorationType={wholePhoto?'old_photo':'face'}/>
   <p className="tool-workspace-footnote">Choose a file to begin. Selecting it does not start processing. Review the dimensions and cost before confirming.</p>
  </section>
  <aside className="tool-workspace-demo" data-old-photo-case={wholePhoto?example.id:undefined} aria-label={wholePhoto?'Whole-photo repair example':'Face enhancement example'}>
   <p className="photo-eyebrow">{wholePhoto?'WHOLE-PHOTO REPAIR':'FACE ENHANCEMENT'} · BEFORE & AFTER</p>
   <PhotoComparison example={example} priority/>
   <p className="tool-workspace-footnote">Your result may differ.</p>
  </aside>
 </section>;
}
