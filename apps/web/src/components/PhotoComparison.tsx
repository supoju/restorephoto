import * as React from 'react';
export interface RestorationExample {
 id: string; title: string; base: string; before: string; after: string; caption: string;
 width?: number; height?: number; note?: string;
}
export function PhotoComparison({example,priority=false}:{example:RestorationExample;priority?:boolean}) {
 const [comparison,setComparison]=React.useState(50);
 const [ready,setReady]=React.useState(false);
 const frame=React.useRef<HTMLDivElement>(null);
 const dragging=React.useRef(false);
 const hint=React.useId();
 React.useEffect(()=>setReady(true),[]);
 const move=(clientX:number)=>{const rect=frame.current?.getBoundingClientRect();if(rect?.width)setComparison(Math.round(Math.max(0,Math.min(100,(clientX-rect.left)/rect.width*100))));};
 const key=(event:React.KeyboardEvent)=>{
  const changes:Record<string,number>={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:10,PageDown:-10};
  if(event.key==='Home'||event.key==='End'||event.key in changes){event.preventDefault();setComparison(v=>event.key==='Home'?0:event.key==='End'?100:Math.max(0,Math.min(100,v+changes[event.key])));}
 };
 return <figure className="archival-portrait-guide" data-example={example.id}>
  <h3>{example.title}</h3>
  <div className="r9-comparison" ref={frame}>
   <img src={example.before} srcSet={`${example.base}before-480.webp 480w, ${example.base}before-960.webp 960w`} sizes="(max-width: 800px) calc(100vw - 40px), 560px" loading={priority?'eager':'lazy'} decoding="async" alt={`Before: ${example.title} — synthetic input`} width={example.width||1536} height={example.height||1024} draggable={false}/>
   <img className="r9-comparison-after" src={example.after} srcSet={`${example.base}after-480.webp 480w, ${example.base}after-960.webp 960w`} sizes="(max-width: 800px) calc(100vw - 40px), 560px" loading={priority?'eager':'lazy'} decoding="async" alt={`After: ${example.title} — actual restoration output`} width={example.width||1536} height={example.height||1024} style={{clipPath:`inset(0 0 0 ${comparison}%)`}} draggable={false}/>
   <span className="r9-comparison-before-label">Before</span><span className="r9-comparison-after-label">After</span>
   <div role="slider" tabIndex={0} className="photo-divider-handle" style={{left:`${comparison}%`}} aria-label={`Compare original and restored: ${example.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={comparison} aria-valuetext={`${comparison}% original visible`} aria-orientation="horizontal" aria-describedby={hint} data-ready={ready?'true':'false'} onKeyDown={key}
    onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();dragging.current=true;e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture?.(e.pointerId);move(e.clientX);}}
    onPointerMove={e=>{if(dragging.current)move(e.clientX);}}
    onPointerUp={()=>{dragging.current=false;}} onPointerCancel={()=>{dragging.current=false;}} onLostPointerCapture={()=>{dragging.current=false;}}>
    <span className="photo-divider-line" aria-hidden="true"/><span className="photo-divider-grip" aria-hidden="true">‹ ›</span>
   </div>
  </div>
  <p className="photo-drag-hint" id={hint}>Drag the line to compare · Use arrow keys when focused</p>
  <figcaption>{example.caption}</figcaption>
  {example.note&&<p className="photo-example-note">{example.note}</p>}
 </figure>;
}
