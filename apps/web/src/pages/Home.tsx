import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { FAQ_HOME } from '@/lib/page-meta';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { CATALOG_TIERS } from '@/lib/pricing-copy';

// Append verified input/output pairs here; never manufacture a before/after transformation.
export const RESTORATION_EXAMPLES = [{ id: 'portrait', title: 'A portrait, seen more clearly', base: '/assets/hero-restore-v2/r9-', before: '/assets/hero-restore-v2/r9-before-960.webp', after: '/assets/hero-restore-v2/r9-after-960.webp', caption: 'AI-generated sample portrait · actual restoration output.' }];
function PhotoComparison({ example }: { example: typeof RESTORATION_EXAMPLES[number] }) {
  const [comparison, setComparison] = React.useState(50);
  return <figure className="archival-portrait-guide">
    <h3>{example.title}</h3>
    <div className="r9-comparison">
      <img src={example.before} srcSet={`${example.base}before-480.webp 480w, ${example.base}before-960.webp 960w`} sizes="(max-width: 800px) calc(100vw - 40px), 560px" decoding="async" loading="lazy" alt="Before: sample portrait submitted for restoration" width="1536" height="1024" />
      <img className="r9-comparison-after" src={example.after} srcSet={`${example.base}after-480.webp 480w, ${example.base}after-960.webp 960w`} sizes="(max-width: 800px) calc(100vw - 40px), 560px" decoding="async" loading="lazy" alt="After: actual restoration output from the same portrait" width="1536" height="1024" style={{ clipPath: `inset(0 0 0 ${comparison}%)` }} />
      <span className="r9-comparison-before-label">Before</span><span className="r9-comparison-after-label">After</span>
      <span className="r9-comparison-divider" style={{ left: `${comparison}%` }} aria-hidden="true" />
    </div>
    <label className="r9-comparison-control">Slide to compare<input type="range" min="0" max="100" value={comparison} aria-label="Compare original portrait and restored output" onChange={e => setComparison(Number(e.target.value))} /></label>
    <figcaption>{example.caption}</figcaption>
  </figure>;
}
export function HomePage() { return <HomeBody />; }
export function HomeBody() {
  return <div className="home-archival"><div className="home-shell">
    <section className="archival-hero" aria-labelledby="hero-h1" data-block="hero">
      <p className="photo-eyebrow">Old photos. Familiar faces. Memories worth keeping.</p>
      <h1 id="hero-h1" className="archival-hero-h1">Restore Old Photos with AI</h1>
      <p className="archival-hero-subhead">Bring faded portraits and treasured family photos back into focus. Upload a photo, restore it, and compare the before and after.</p>
      <div className="photo-hero-actions"><a href="#restore-photo" data-analytics-cta="hero" data-analytics-destination="generator" className="archival-hero-cta">Try a free restoration</a><a href="#photo-examples" className="photo-secondary-cta">See before &amp; after</a></div>
      <p className="photo-free-note">{PRODUCT_FACTS.freeLogin}</p>
    </section>
    <section className="archival-upload-section" aria-labelledby="upload-h2" data-block="upload-card">
      <div id="restore-photo" className="archival-upload-card"><h2 id="upload-h2" className="archival-upload-h2">Start with a photo you love</h2><UploadTool /></div>
      <div id="photo-examples" className="photo-example-gallery" data-block="before-after" aria-label="Before and after photo examples">
        {RESTORATION_EXAMPLES.map(example => <PhotoComparison key={example.id} example={example} />)}
      </div>
    </section>
    <p className="photo-result-note">{PRODUCT_FACTS.caution}</p>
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
      <p className="archival-section-body">RestorePhoto is a face photo restorer built for old portraits and family photos where facial clarity matters most. Its AI face restoration process helps restore blurry faces and improve softly focused or faded facial details while keeping the original photo available for comparison. Use it for wedding portraits, childhood snapshots, scanned album photos, and other memories centered on recognizable people. Results can vary, and AI may reconstruct details that were not visible in the source. RestorePhoto focuses on face restoration and clarity; it does not currently offer scratch repair, tear reconstruction, or photo colorization.</p>
    </section>
    <section className="archival-section" aria-labelledby="how-h2" data-block="how-it-works">
      <h2 id="how-h2" className="archival-section-h2">From your album to a fresh look</h2>
      <ol className="archival-how">
        <li><h3 className="archival-how-h3">1. Upload</h3><p className="archival-how-p">Choose a JPG, PNG, or WebP photo. Sign in with Google to try it free.</p></li>
        <li><h3 className="archival-how-h3">2. Restore</h3><p className="archival-how-p">Confirm your photo. 1 photo = 1 restoration.</p></li>
        <li><h3 className="archival-how-h3">3. Keep &amp; share</h3><p className="archival-how-p">Compare your original and result, then download the photo you want to keep.</p></li>
      </ol>
    </section>
    <section className="archival-section" aria-labelledby="faq-h2" data-block="faq">
      <h2 id="faq-h2" className="archival-section-h2">A few things to know</h2>
      <div className="archival-faq">{FAQ_HOME.map(q => <details key={q.name} className="archival-faq-item"><summary className="archival-faq-q">{q.name}</summary><p className="archival-faq-a">{q.acceptedAnswer.text}</p></details>)}</div>
      <p><a href="/faq/">All questions, photo privacy &amp; restoration limits</a></p>
    </section>
    <section className="archival-section" aria-labelledby="plans-h2" data-block="pricing-teaser">
      <h2 id="plans-h2" className="archival-section-h2">One portrait or the whole album</h2>
      <p className="archival-section-body">{PRODUCT_FACTS.billing}</p>
      <div className="photo-plan-grid">{CATALOG_TIERS.map(tier => <article key={tier.slug}><h3>{tier.name}</h3><p><strong>{tier.priceLabel}</strong></p><p>{tier.photoCountLabel}</p></article>)}</div>
      <p className="photo-free-note">1 photo = 1 restoration. Failed restorations are not charged.</p>
      <a href="/pricing/" className="archival-pricing-teaser-cta">Compare plans</a>
    </section>
  </div></div>;
}
export default HomePage;
