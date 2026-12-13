import * as React from 'react';
import {ToolCreditGuide} from '@/components/ToolCreditGuide';
import {ScenarioLinks} from '@/components/ScenarioLinks';
import { UploadTool } from '@/components/UploadTool';
import { trackPlausibleFlow } from '@/lib/photo-flow-analytics';
import { FAQ_HOME } from '@/lib/page-meta';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { OLD_PHOTO_EXAMPLES } from '@/lib/old-photo-demos';
import { PhotoComparison } from '@/components/PhotoComparison';
// Historical face examples stay on their own tool and /examples/, never on this tool workspace.
export { RESTORATION_EXAMPLES } from '@/lib/restoration-examples';
export function HomePage() { return <HomeBody />; }
export function HomeBody() {
  const [restorationType, setRestorationType] = React.useState<'old_photo' | 'face'>('old_photo');
  const visitRecorded = React.useRef(false);
  React.useEffect(() => {
    if (visitRecorded.current) return;
    visitRecorded.current = true;
    trackPlausibleFlow('home_visit', {});
  }, []);
  return <div className="home-archival home-restoration"><div className="home-shell">
    <section className="restoration-hero" aria-labelledby="hero-h1" data-block="hero">
      <p className="photo-eyebrow">OLD PHOTOS. REAL CONNECTIONS.</p>
      <h1 id="hero-h1" className="archival-hero-h1">Restore old photos.<br/>Keep the memories.</h1>
      <p className="archival-hero-subhead">Repair fading and scratches, or use our face photo restorer to sharpen a recognizable face.</p>
      <div className="restoration-hero-mode" role="group" aria-label="Restoration mode">
        <button type="button" aria-pressed={restorationType === 'old_photo'} onClick={()=>setRestorationType('old_photo')}>Old Photo Restoration</button>
        <button type="button" aria-pressed={restorationType === 'face'} onClick={()=>setRestorationType('face')}>Face Enhancer</button>
      </div>
      <button type="button" data-analytics-cta="hero" data-analytics-destination="generator" className="archival-hero-cta" data-primary-action="upload" onClick={()=>window.dispatchEvent(new Event('restorephoto:choose-file'))}>{restorationType === 'face' ? 'Upload a photo' : 'Upload an old photo'}</button>
      <p className="photo-free-note">One photo free every 30 days · Google sign-in · No card required</p>
    </section>
    <section className="restoration-workspace" aria-label="Old photo restoration">
      <div id="restore-photo" className="archival-upload-card" data-block="upload-card"><h2 className="archival-upload-h2">Your photo, ready for another look</h2><UploadTool restorationType={restorationType} pickerPlacement="hero" trackHomeFlow/><p className="tool-workspace-footnote">Choose your photo, review the details, then confirm. Selecting a file does not start processing. <a href="/privacy/">Photo privacy</a></p></div>
      {/* Use this comparison slot for the real portrait only once its provenance is verified. */}
      <aside className="restoration-featured-example" aria-labelledby="portrait-comparison-title">
        <h2 id="portrait-comparison-title" className="archival-section-h2">What to check after face enhancement</h2>
        <p className="tool-workspace-footnote">Keep your original and compare the eyes, nose, and mouth with the restored photo before saving. Face Enhancer can sharpen a recognizable face, but it cannot reliably reconstruct missing features.</p>
      </aside>
    </section>
    <ToolCreditGuide/>
    <section className="restoration-gallery archival-section" aria-labelledby="examples-h2" data-block="before-after"><h2 id="examples-h2" className="archival-section-h2">A new look at an old memory</h2><p className="archival-section-body">Fictional people, synthetic old photographs, and actual AI repair results from those exact inputs. Not customer photos. Drag to compare; your result may differ.</p><div className="restoration-gallery-grid">{OLD_PHOTO_EXAMPLES.map(example=><PhotoComparison key={example.id} example={example}/>)}</div></section>
    <section className="archival-section" aria-labelledby="how-h2" data-block="how-it-works"><h2 id="how-h2" className="archival-section-h2">From an old print to a photo you can share</h2><ol className="archival-how"><li><h3>1. Choose a copy</h3><p>Scan or photograph your print. Keep an untouched original, then upload a JPG, PNG or WebP.</p></li><li><h3>2. Restore & compare</h3><p>Confirm the processing details. Compare faces, clothing and backgrounds with your original.</p></li><li><h3>3. Save what you love</h3><p>Download the restored copy before photo access expires. Keep the original alongside it.</p></li></ol><p className="photo-result-note">{PRODUCT_FACTS.caution} Severe tears or missing areas may need a specialist.</p></section>
    <section className="archival-section" aria-labelledby="scenario-links-title"><h2 id="scenario-links-title" className="archival-section-h2">Choose a starting point for your photo</h2><ScenarioLinks/></section>
    <section className="archival-section" aria-labelledby="faq-h2" data-block="faq"><h2 id="faq-h2" className="archival-section-h2">Before you restore</h2><div className="archival-faq">{FAQ_HOME.map(q=><details key={q.name} className="archival-faq-item"><summary className="archival-faq-q">{q.name}</summary><p className="archival-faq-a">{q.acceptedAnswer.text}</p></details>)}</div><p><a href="/faq/">All questions & restoration limits</a></p></section>
    <section className="restoration-next archival-section"><div><h2 className="archival-section-h2">Working through a family album?</h2><p>Monthly plans offer more value for an ongoing project. One-time packs are there when you only need a few more photos.</p><a href="/pricing/">Explore plans →</a></div><div><h2 className="archival-section-h2">Start with a better scan</h2><p>A careful copy gives your photograph the best starting point. Protect fragile prints and keep a master.</p><a href="/guides/how-to-restore-old-photos/">Read the restoration guide →</a></div></section>
  </div></div>;
}
export default HomePage;
