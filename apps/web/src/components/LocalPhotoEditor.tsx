import * as React from 'react';
import {canvasBlob,checkDimensions,clampRect,cropDimensions,imageHeaderDimensions,Rect,Dimensions} from '@/lib/local-photo-editor';
import {UploadTool} from '@/components/UploadTool';
import {createJobMeasurement,trackEvent} from '@/lib/analytics';

type Source={file:File;url:string;image:HTMLImageElement;width:number;height:number};
type Output={file:File;url:string;width:number;height:number};
const EMPTY:Rect={x:0,y:0,width:1,height:1};
/** Draw a crop at its original scale, then rotate. Never stretch swapped output axes. */
function paint(c:HTMLCanvasElement,s:Source,r:Rect,rotation:number,jpeg=false,preview=false){
 const out=cropDimensions(r,rotation),scale=preview?Math.min(1,800/Math.max(out.width,out.height)):1;
 c.width=Math.max(1,Math.round(out.width*scale));c.height=Math.max(1,Math.round(out.height*scale));
 const x=c.getContext('2d');if(!x)throw new Error('Your browser cannot edit this photo. Try another browser or a smaller copy.');
 x.setTransform(scale,0,0,scale,0,0);
 if(jpeg){x.fillStyle='#fff';x.fillRect(0,0,out.width,out.height);}
 x.translate(out.width/2,out.height/2);x.rotate(rotation*Math.PI/180);
 x.drawImage(s.image,r.x,r.y,r.width,r.height,-r.width/2,-r.height/2,r.width,r.height);
}
export function LocalPhotoEditor(){
 const measurement=React.useMemo(()=>createJobMeasurement('device'),[]);
 const input=React.useRef<HTMLInputElement>(null),frame=React.useRef<HTMLDivElement>(null),preview=React.useRef<HTMLCanvasElement>(null);
 const source=React.useRef<Source|null>(null),outputRef=React.useRef<Output|null>(null),revision=React.useRef(0),loadingRevision=React.useRef(0);
 const drag=React.useRef<{x:number;y:number;pointer:number}|null>(null),exports=React.useRef(new Set<HTMLCanvasElement>());
 const [s,setSource]=React.useState<Source|null>(null),[rect,setRect]=React.useState<Rect>(EMPTY),[rotation,setRotation]=React.useState(0);
 const [output,setOutput]=React.useState<Output|null>(null),[handoff,setHandoff]=React.useState<File|null>(null);
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState<string|null>(null),[ready,setReady]=React.useState(false);
 const clearOutput=()=>{revision.current++;if(outputRef.current)URL.revokeObjectURL(outputRef.current.url);outputRef.current=null;setOutput(null);setHandoff(null);};
 const clearSource=()=>{if(source.current){URL.revokeObjectURL(source.current.url);source.current.image.src='';}source.current=null;setSource(null);};
 React.useEffect(()=>{setReady(true);return()=>{loadingRevision.current++;revision.current++;if(source.current){URL.revokeObjectURL(source.current.url);source.current.image.src='';}if(outputRef.current)URL.revokeObjectURL(outputRef.current.url);for(const c of exports.current){c.width=1;c.height=1;}exports.current.clear();};},[]);
 React.useEffect(()=>{if(!s||!preview.current)return;try{paint(preview.current,s,rect,rotation,false,true);}catch{setError('The preview could not be drawn. Reset or choose a smaller working copy.');}},[s,rect,rotation]);
 const reset=()=>{loadingRevision.current++;clearOutput();clearSource();setRect(EMPTY);setRotation(0);setBusy(false);setError(null);if(input.current)input.current.value='';};
 const choose=async(e:React.ChangeEvent<HTMLInputElement>)=>{
  const next=e.target.files?.[0];if(!next)return;
  measurement.next('another');
  // Synchronous stop precedes all private DOM and programmatic handoffs.
  window.dispatchEvent(new Event('restorephoto:private-preview'));
  const ticket=++loadingRevision.current;clearOutput();clearSource();setBusy(true);setError(null);let url:string|null=null;
  try{await imageHeaderDimensions(next);if(ticket!==loadingRevision.current)return;
   url=URL.createObjectURL(next);const image=new Image();image.src=url;await image.decode();
   if(ticket!==loadingRevision.current){URL.revokeObjectURL(url);image.src='';return;}
   const d=checkDimensions({width:image.naturalWidth,height:image.naturalHeight});
   // natural dimensions include the browser's EXIF orientation; crop coordinates use these axes.
   const loaded={file:next,url,image,...d};source.current=loaded;setSource(loaded);setRect({x:0,y:0,...d});setRotation(0);url=null;
  }catch(err){if(url)URL.revokeObjectURL(url);if(ticket===loadingRevision.current)setError(err instanceof Error?err.message:'This photo could not be opened. Choose a smaller copy or another format.');}
  finally{if(ticket===loadingRevision.current)setBusy(false);}
 };
 const edit=(r:Rect)=>{if(!s)return;measurement.next('adjust');clearOutput();setError(null);setRect(clampRect(r,s));};
 const rotate=()=>{measurement.next('adjust');clearOutput();setError(null);setRotation(v=>(v+90)%360);};
 const point=(e:React.PointerEvent)=>{const b=frame.current!.getBoundingClientRect();return {x:Math.max(0,Math.min(s!.width,(e.clientX-b.left)/b.width*s!.width)),y:Math.max(0,Math.min(s!.height,(e.clientY-b.top)/b.height*s!.height))};};
 const pointerDown=(e:React.PointerEvent<HTMLDivElement>)=>{if(!s||busy||e.button!==0)return;e.preventDefault();const p=point(e);drag.current={...p,pointer:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);edit({x:Math.floor(p.x),y:Math.floor(p.y),width:1,height:1});};
 const pointerMove=(e:React.PointerEvent<HTMLDivElement>)=>{const start=drag.current;if(!s||!start||start.pointer!==e.pointerId)return;const p=point(e);edit({x:Math.floor(Math.min(start.x,p.x)),y:Math.floor(Math.min(start.y,p.y)),width:Math.max(1,Math.round(Math.abs(p.x-start.x))),height:Math.max(1,Math.round(Math.abs(p.y-start.y)))});};
 const exportCopy=async(type:'image/png'|'image/jpeg')=>{
  if(!s||busy)return;clearOutput();const ticket=revision.current;setBusy(true);setError(null);const c=document.createElement('canvas');exports.current.add(c);
  measurement.start(s.file.type,Boolean(output),s.width*s.height);
  try{paint(c,s,rect,rotation,type==='image/jpeg');const blob=await canvasBlob(c,type);if(ticket!==revision.current)return;
   const file=new File([blob],`photo-prepared.${type==='image/png'?'png':'jpg'}`,{type:blob.type});const out={file,url:URL.createObjectURL(file),...cropDimensions(rect,rotation)};
   outputRef.current=out;setOutput(out);measurement.finish('ok');
  }catch(err){if(ticket===revision.current){measurement.finish('error','provider_error');setError(err instanceof Error?err.message:'Export failed. Reset or choose a smaller working copy.');}}
  finally{c.width=1;c.height=1;exports.current.delete(c);if(ticket===revision.current)setBusy(false);}
 };
 const out=cropDimensions(rect,rotation);
 return <section className="local-editor" aria-label="Local photo editor" data-editor-ready={ready?'true':'false'} data-clarity-mask="true">
  <input ref={input} className="local-editor-file" aria-label="Choose photo for local editing" type="file" accept="image/jpeg,image/png,image/webp" onChange={choose}/>
  {!s&&<button type="button" className="growth-cta" data-primary-action="local-edit" onClick={()=>input.current?.click()} disabled={!ready||busy}>{busy?'Opening photo…':'Choose a photo to crop or rotate'}</button>}
  <p className="local-privacy-note">Local editing only. Your photo is not uploaded. Keep your original; exports are new copies.</p>
  {error&&<p role="alert" className="local-error">{error} You can reset or choose another photo.</p>}
  {s&&<>
   <p data-testid="local-original">Original: {s.width} × {s.height} px · {s.file.size.toLocaleString('en-US')} bytes. Your original stays unchanged.</p>
   <p id="crop-instructions">Drag a rectangle over the photo to crop. For precise or keyboard control, set the pixel coordinates below. Rotation applies to the selected area.</p>
   <div className="local-crop-frame" ref={frame} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} aria-describedby="crop-instructions">
    <img src={s.url} alt="Private local photo with crop selection" draggable={false} width={s.width} height={s.height}/>
    <div className="local-crop-box" aria-hidden="true" style={{left:`${rect.x/s.width*100}%`,top:`${rect.y/s.height*100}%`,width:`${rect.width/s.width*100}%`,height:`${rect.height/s.height*100}%`}}/>
   </div>
   <fieldset className="local-editor-controls" disabled={busy}><legend>Crop coordinates in pixels</legend>{(['x','y','width','height'] as const).map(k=><label key={k}>{k==='x'?'Left':k==='y'?'Top':k==='width'?'Width':'Height'}<input aria-label={`Crop ${k}`} type="number" min={k==='x'||k==='y'?0:1} max={k==='x'||k==='width'?s.width:s.height} step="1" value={rect[k]} onChange={e=>edit({...rect,[k]:e.currentTarget.valueAsNumber})}/></label>)}</fieldset>
   <div className="local-actions"><button type="button" disabled={busy} onClick={rotate}>Rotate 90° clockwise</button><button type="button" disabled={busy} onClick={()=>{edit({x:0,y:0,width:s.width,height:s.height});setRotation(0);}}>Reset edits</button></div>
   <p>Result preview · Rotation: {rotation}° clockwise</p><canvas ref={preview} className="local-output-preview" aria-label="Private preview of the cropped and rotated copy"/>
   <p data-testid="local-output">Output: {out.width} × {out.height} px{output?` · ${output.file.size.toLocaleString('en-US')} bytes`:' · file size available after export'}</p>
   <div className="local-actions"><button type="button" className="growth-cta" disabled={busy} onClick={()=>void exportCopy('image/png')}>Export PNG copy</button><button type="button" disabled={busy} onClick={()=>void exportCopy('image/jpeg')}>Export JPEG copy</button></div>
   <p>PNG keeps transparency. JPEG uses a white background and lossy compression. Exporting does not recover missing image detail.</p>
  </>}
  {(s||error||busy)&&<button type="button" className="local-reset" onClick={reset}>Reset and choose another</button>}
  {output&&<section className="local-export" aria-label="Exported local copy"><p>Your edited copy is ready. Download it before leaving or signing in.</p><a className="growth-cta" href={output.url} download={output.file.name} onClick={()=>{measurement.next('download');trackEvent('export',{lane:'device',file_format:output.file.type==='image/png'?'png':'jpeg'});}}>Download edited copy</a><p>AI enhancement is optional and sends a photo to our processing services only after the usual upload and confirmation steps.</p><button type="button" onClick={()=>{window.dispatchEvent(new Event('restorephoto:private-preview'));setHandoff(output.file);}}>Use this copy for AI enhancement</button></section>}
  {handoff&&<section id="restore-photo" className="local-ai-handoff"><h2>Optional AI enhancement</h2><p>No restoration has started. Review your copy and the cost below. If you need to sign in, your copy is saved in this browser for up to 10 minutes.</p><UploadTool initialFile={handoff}/></section>}
 </section>;
}
