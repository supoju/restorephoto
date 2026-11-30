import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { FAQ_HOME } from '@/lib/page-meta';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { CATALOG_TIERS } from '@/lib/pricing-copy';

// Append verified input/output pairs here; never manufacture a before/after transformation.
import { RESTORATION_EXAMPLES } from '@/lib/restoration-examples';
export { RESTORATION_EXAMPLES };
import { GrowthLinks } from '@/pages/Growth';
import { PhotoComparison } from '@/components/PhotoComparison';
export function HomePage() { return <HomeBody />; }
export function HomeBody() {
  return <div className="home-archival"><div className="home-shell">
    <section className="archival-hero growth-home-hero" aria-labelledby="hero-h1" data-block="hero"><div>
      <p className="photo-eyebrow">Old photos. Familiar faces. Memories worth keeping.</p>
      <h1 id="hero-h1" className="archival-hero-h1">Restore Old Photos with AI</h1>
      <p className="archival-hero-subhead">Bring faded portraits and treasured family photos back into focus. Upload a photo, restore it, and compare the before and after.</p>
      <div className="photo-hero-actions"><button type="button" data-analytics-cta="hero" data-analytics-destination="generator" className="archival-hero-cta" data-primary-action="upload" onClick={()=>window.dispatchEvent(new Event('restorephoto:choose-file'))}>Upload a photo to enhance</button><a className="archival-hero-cta" href="/restore-blurry-face-photo/">Face Enhancer · 1 credit</a><a className="archival-hero-cta" href="/restore-old-family-photos/">Old Photo Restoration · 4 credits</a></div>
      <p className="photo-free-note">{PRODUCT_FACTS.freeLogin}</p></div><PhotoComparison example={RESTORATION_EXAMPLES[0]} priority/>
    </section>
    <section className="archival-upload-section" aria-labelledby="upload-h2" data-block="upload-card">
      <div id="restore-photo" className="archival-upload-card"><h2 id="upload-h2" className="archival-upload-h2">Start with a photo you love</h2><UploadTool /></div>
      <div id="photo-examples" className="photo-example-gallery" data-block="before-after" aria-label="Before and after photo examples">
        <h2 className="archival-section-h2">More faces. More memories.</h2>{RESTORATION_EXAMPLES.slice(1).map(example => <PhotoComparison key={example.id} example={example} />)}<a href="/examples/">Explore all before &amp; after examples →</a>
      </div>
    </section>
    <p className="photo-result-note">{PRODUCT_FACTS.caution}</p>
    <section className="archival-section" aria-labelledby="repair-choice-h2"><h2 id="repair-choice-h2" className="archival-section-h2">Choose the repair your photo needs</h2><div className="photo-value-grid"><article><h3>Blurry faces</h3><p>Improve the clarity of a recognizable face. The current upload flow uses face enhancement, not whole-print scratch removal.</p><a href="/restore-blurry-face-photo/">Face Enhancer</a></article><article><h3>Scratches and faded prints</h3><p>Try whole-photo restoration for fading and visible damage. Review the quote first; 4 credits are charged only for a successful result.</p><a href="/restore-old-family-photos/">Old Photo Restoration</a></article><article><h3>Start with a good copy</h3><p>Digitize safely, keep a master, and choose a repair for the damage you have.</p><a href="/guides/how-to-restore-old-photos/">Old-photo restoration guide</a></article></div></section>
    <section className="archival-section" aria-labelledby="uses-h2" data-block="common-uses">
      <h2 id="uses-h2" className="archival-section-h2">For the photos you want to keep</h2>
      <div className="photo-value-grid">
        <article><span aria-hidden="true">01</span><h3>Old portraits</h3><p>Give a faded or softly focused face another look, without starting from scratch in a photo editor.</p></article>
        <article><span aria-hidden="true">02</span><h3>Family memories</h3><p>Revisit wedding portraits, childhood snapshots, and the people in your family album.</p></article>
        <article><span aria-hidden="true">03</span><h3>Photos to share</h3><p>Compare the result, save the version you like, and share a familiar face with someone who remembers.</p></article>
      </div>
    </section>
    <section className="archival-section" aria-labelledby="face-restoration-h2" data-block="face-restoration-seo">
      <h2 id="face-restoration-h2" className="archival-section-h2">AI Face Restoration for Old Photos</h2>
      <p className="archival-section-body">RestorePhoto is a face photo restorer built for old portraits and family photos where facial clarity matters most. Its AI face restoration process helps restore blurry faces and improve softly focused or faded facial details while keeping the original photo available for comparison. Use it for wedding portraits, childhood snapshots, scanned album photos, and other memories centered on recognizable people. Results can vary, and AI may reconstruct details that were not visible in the source. Choose Face Enhancer for facial clarity or Old Photo Restoration for whole-photo fading and visible damage. Neither guarantees removal of every scratch or recovery of missing detail.</p>
    </section>
    <section className="archival-section" aria-labelledby="how-h2" data-block="how-it-works">
      <h2 id="how-h2" className="archival-section-h2">From your album to a fresh look</h2>
      <ol className="archival-how">
        <li><h3 className="archival-how-h3">1. Upload</h3><p className="archival-how-p">Choose a JPG, PNG, or WebP photo. Sign in with Google to try it free.</p></li>
        <li><h3 className="archival-how-h3">2. Restore</h3><p className="archival-how-p">Confirm your photo. Face enhancement: 1 credit. Whole-photo restoration: 4 credits.</p></li>
        <li><h3 className="archival-how-h3">3. Keep &amp; share</h3><p className="archival-how-p">Compare your original and result, then download the photo you want to keep.</p></li>
      </ol>
    </section>
    <section className="archival-section" aria-labelledby="faq-h2" data-block="faq">
      <h2 id="faq-h2" className="archival-section-h2">A few things to know</h2>
      <div className="archival-faq">{FAQ_HOME.map(q => <details key={q.name} className="archival-faq-item"><summary className="archival-faq-q">{q.name}</summary><p className="archival-faq-a">{q.acceptedAnswer.text}</p></details>)}</div>
      <p><a href="/faq/">All questions, photo privacy &amp; restoration limits</a></p>
    </section>
    <section className="archival-section" aria-labelledby="guides-h2"><h2 id="guides-h2" className="archival-section-h2">Get more from your photo</h2><GrowthLinks/><p><a href="/tools/crop-rotate-photo/">Crop or rotate a working copy locally →</a></p><p><a href="/guides/">All restoration guides →</a></p></section>
    <section className="archival-section" aria-labelledby="plans-h2" data-block="pricing-teaser">
      <h2 id="plans-h2" className="archival-section-h2">One portrait or the whole album</h2>
      <p className="archival-section-body">{PRODUCT_FACTS.billing}</p>
      <div className="photo-plan-grid">{CATALOG_TIERS.map(tier => <article key={tier.slug}><h3>{tier.name}</h3><p><strong>{tier.priceLabel}</strong></p><p>{tier.photoCountLabel}</p></article>)}</div>
      <p className="photo-free-note">Face enhancement: 1 credit. Whole-photo restoration: 4 credits. Failed restorations are not charged.</p>
      <a href="/pricing/" className="archival-pricing-teaser-cta">Compare plans</a>
    </section>
  </div></div>;
}
export default HomePage;