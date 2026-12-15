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
  const visitRecorded = React.useRef(false);
  React.useEffect(() => {
    if (visitRecorded.current) return;
    visitRecorded.current = true;
    trackPlausibleFlow('home_visit', {});
  }, []);
  return <div className="home-archival home-restoration"><div className="home-shell">
    <section className="restoration-hero" aria-labelledby="hero-h1" data-block="hero">
      <h1 id="hero-h1" className="archival-hero-h1">Restore old photos</h1>
      <div id="restore-photo" className="archival-upload-card" data-block="upload-card">
        <UploadTool restorationType="old_photo" pickerPlacement="hero" trackHomeFlow/>
      </div>
    </section>
    <section className="restoration-gallery archival-section" aria-labelledby="examples-h2" data-block="before-after">
      <h2 id="examples-h2" className="archival-section-h2">Before and after</h2>
      <div className="restoration-gallery-grid">
        {OLD_PHOTO_EXAMPLES.map((example,index)=>(
          <PhotoComparison key={example.id} example={{...example,note:undefined}} priority={index===0}/>
        ))}
      </div>
      <p className="archival-section-body">These examples use synthetic photographs of fictional people and actual AI repair results from those exact inputs. Your result may differ.</p>
    </section>
    <ToolCreditGuide/>
    <section className="archival-section" aria-labelledby="how-h2" data-block="how-it-works"><h2 id="how-h2" className="archival-section-h2">From an old print to a photo you can share</h2><ol className="archival-how"><li><h3>1. Choose a photo</h3><p>Scan or photograph your print, then choose a JPG, PNG or WebP to preview on your device.</p></li><li><h3>2. Restore your photo</h3><p>Sign in with Google and review the processing details before confirming restoration.</p></li><li><h3>3. Save your photo</h3><p>Download the restored copy before photo access expires.</p></li></ol><p className="photo-result-note">{PRODUCT_FACTS.caution} Severe tears or missing areas may need a specialist.</p></section>
    <section className="archival-section" aria-labelledby="scenario-links-title"><h2 id="scenario-links-title" className="archival-section-h2">Choose a starting point for your photo</h2><ScenarioLinks/></section>
    <section className="archival-section" aria-labelledby="faq-h2" data-block="faq"><h2 id="faq-h2" className="archival-section-h2">Before you restore</h2><div className="archival-faq">{FAQ_HOME.map(q=><details key={q.name} className="archival-faq-item"><summary className="archival-faq-q">{q.name}</summary><p className="archival-faq-a">{q.acceptedAnswer.text}</p></details>)}</div><p><a href="/faq/">All questions & restoration limits</a></p></section>
    <section className="restoration-next archival-section"><div><h2 className="archival-section-h2">Working through a family album?</h2><p>Monthly plans offer more value for an ongoing project. One-time packs are there when you only need a few more photos.</p><a href="/pricing/">Explore plans →</a></div><div><h2 className="archival-section-h2">Start with a better scan</h2><p>A careful copy gives your photograph the best starting point. Protect fragile prints and keep a master.</p><a href="/guides/how-to-restore-old-photos/">Read the restoration guide →</a></div></section>
  </div></div>;
}
export default HomePage;
