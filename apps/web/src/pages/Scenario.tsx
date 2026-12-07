import * as React from 'react';
import {SCENARIOS,ScenarioPath} from '@/lib/scenario-content';
import {ScenarioLinks} from '@/components/ScenarioLinks';
import {ToolWorkspace} from '@/components/ToolWorkspace';
import {PRODUCT_FACTS} from '@/lib/product-facts';
export function ScenarioPage({path}:{path:ScenarioPath}){
 const p=SCENARIOS[path];
 return <article className="growth-page"><header className="growth-hero"><nav aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span><a href="/guides/">Guides</a><span aria-hidden="true"> / </span><span>{p.h1}</span></nav><p className="photo-eyebrow">RESTOREPHOTO · WHOLE-PHOTO RESTORATION</p><h1>{p.h1}</h1><p>{p.description}</p><a className="growth-cta" href="#restore-old-photo">Try your own photo</a></header>
  <section className="growth-copy" aria-labelledby="scene-answer"><h2 id="scene-answer">A useful starting point</h2><p>{p.answer}</p></section>
  <ToolWorkspace wholePhoto wholePhotoExampleIndex={p.exampleIndex}/>
  <section className="growth-copy"><p>The comparison above is a labeled synthetic demonstration with its corresponding actual restoration output. It is not a customer photo or a task-specific quality benchmark. <a href="/examples/">Explore the complete examples</a> before deciding what to try.</p></section>
  {p.sections.map(section=><section className="growth-copy" key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map(text=><p key={text}>{text}</p>)}</section>)}
  <section className="growth-copy"><h2>{p.checklistTitle}</h2><ul>{p.checklist.map(text=><li key={text}>{text}</li>)}</ul></section>
  <section className="growth-copy"><h2>Prepare, confirm, and keep a copy</h2><ol><li>Keep an untouched master. If needed, follow the <a href="/guides/how-to-scan-old-photos/">scanning guide</a> or <a href="/tools/crop-rotate-photo/">crop and rotate a duplicate locally</a>.</li><li>Choose a JPG, PNG, or WebP up to 20 MB, sign in when prompted, and review the tool, dimensions, and allowance before confirming. Selecting a file alone does not start a restoration.</li><li>Compare the result with the original and download the copy you want to keep. Photo access expires 24 hours after upload, so the result may be available for less than a full day.</li></ol><p>{PRODUCT_FACTS.freeSize}</p><p>{PRODUCT_FACTS.freeLogin} A successful paid whole-photo restoration uses 4 credits. A separate <a href="/restore-blurry-face-photo/">Face Enhancer</a> job uses 1 credit. <a href="/pricing/#credit-calculator">Estimate a mixed set of photos</a> before buying; confirmed failed restorations do not use your allowance, while unconfirmed outcomes stay held during reconciliation.</p></section>
  <section className="growth-copy" aria-labelledby="scene-faq"><h2 id="scene-faq">Before you restore this photo</h2>{p.faq.map(f=><div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>)}</section>
  <section className="growth-copy"><h2>Care for the original</h2><p>The <a href="https://www.archives.gov/publications/prologue/2015/fall/handling-photos.html" rel="noopener noreferrer">National Archives guide to preserving family photos</a> supports the handling advice here: avoid damaging an original to make a digital copy. It is not an endorsement of RestorePhoto or evidence that an AI output is accurate. Read <a href="/privacy/">Privacy</a> before uploading a personal photograph.</p><p>For the complete preparation and comparison workflow, see <a href="/guides/how-to-restore-old-photos/">How to restore old photos</a>. For groups and other album pictures, see <a href="/restore-old-family-photos/">Old family photos</a>.</p></section>
  <section className="growth-related"><h2>Choose another starting point</h2><ScenarioLinks current={path}/></section>
 </article>;
}
