// R9 authority: docs/control/owner-product-reset-2026-09-09.md.
// No synthetic degradation is presented as a model input/output pair.
import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { FAQ_HOME } from '@/lib/page-meta';

export function HomePage() {
  return <HomeBody />;
}

export function HomeBody() {
  const [comparison, setComparison] = React.useState(50);
  return (
    <div className="home-archival">
      <div className="home-shell">
        <section className="archival-hero" aria-labelledby="hero-h1" data-block="hero">
          <h1 id="hero-h1" className="archival-hero-h1">Restore Old Face Photos with AI</h1>
          <p className="archival-hero-subhead">
            Upload an old or blurry portrait. Compare the result with your original before choosing a download.
          </p>
          <a href="#restore-photo" className="archival-hero-cta">Restore a photo</a>
        </section>

        <section id="restore-photo" className="archival-upload-section" aria-labelledby="upload-h2" data-block="upload-card">
          <div className="archival-upload-card">
            <h2 id="upload-h2" className="archival-upload-h2">Try your photo</h2>
            <UploadTool />
            <p className="archival-upload-helper">
              AI may add details or change facial features. Not for ID, legal, immigration, or forensic use.
              {' '}<a href="/terms/">Read the limits</a>.
            </p>
          </div>
          <figure className="archival-portrait-guide">
            <div className="r9-comparison">
              <img src="/assets/hero-restore-v2/r9-before-960.webp"
                srcSet="/assets/hero-restore-v2/r9-before-480.webp 480w, /assets/hero-restore-v2/r9-before-960.webp 960w"
                sizes="(max-width: 800px) calc(100vw - 40px), 560px" decoding="async" loading="lazy"
                alt="Before: AI-generated adult portrait submitted for restoration" width="1536" height="1024" />
              <img className="r9-comparison-after" src="/assets/hero-restore-v2/r9-after-960.webp"
                srcSet="/assets/hero-restore-v2/r9-after-480.webp 480w, /assets/hero-restore-v2/r9-after-960.webp 960w"
                sizes="(max-width: 800px) calc(100vw - 40px), 560px" decoding="async" loading="lazy"
                alt="After: actual model output from that portrait" width="1536" height="1024"
                style={{ clipPath: `inset(0 0 0 ${comparison}%)` }} />
              <span className="r9-comparison-before-label">Before</span><span className="r9-comparison-after-label">After</span>
              <span className="r9-comparison-divider" style={{ left: `${comparison}%` }} aria-hidden="true" />
            </div>
            <label className="r9-comparison-control">Slide to compare
              <input type="range" min="0" max="100" value={comparison}
                aria-label="Compare original portrait and restored output" onChange={e => setComparison(Number(e.target.value))} />
            </label>
            <figcaption>
              AI-generated portrait → actual AI restoration output, not a customer photo.
              The change in this example is subtle; results vary. Neither side has extra blur or enhancement added for this comparison.
            </figcaption>
          </figure>
        </section>

        <section className="archival-section" aria-labelledby="how-h2" data-block="how-it-works">
          <h2 id="how-h2" className="archival-section-h2">How it works</h2>
          <ol className="archival-how">
            <li><h3 className="archival-how-h3">1. Upload</h3><p className="archival-how-p">Choose a JPG, PNG, or WEBP portrait. Try one free preview without an account.</p></li>
            <li><h3 className="archival-how-h3">2. Restore</h3><p className="archival-how-p">Start restoration and wait for your result. If processing fails, try again or choose another photo.</p></li>
            <li><h3 className="archival-how-h3">3. Compare</h3><p className="archival-how-p">Compare your original and result. See <a href="/pricing/">plans and download options</a> when you need more than the free preview. Failed jobs are never charged.</p></li>
          </ol>
        </section>

        <section className="archival-section" aria-labelledby="uses-h2" data-block="common-uses">
          <h2 id="uses-h2" className="archival-section-h2">Start with a recognizable face</h2>
          <p className="archival-section-body">Try a faded family portrait, an old wedding photo, or a softly focused childhood snapshot. Results depend on the detail still visible in the original; a severely damaged face may not improve.</p>
        </section>

        <section className="archival-section" aria-labelledby="privacy-h2" data-block="privacy">
          <h2 id="privacy-h2" className="archival-section-h2">Control your photo</h2>
          <p className="archival-section-body">Use Delete on the result to remove the stored photo and result, or <a href="/contact/">contact support</a> for help. Photos are sent to third-party services for processing. See <a href="/privacy/">Privacy</a> for retention and provider details.</p>
        </section>

        <section className="archival-section" aria-labelledby="faq-h2" data-block="faq">
          <h2 id="faq-h2" className="archival-section-h2">Frequently asked questions</h2>
          <div className="archival-faq">
            {FAQ_HOME.map((q) => (
              <details key={q.name} className="archival-faq-item">
                <summary className="archival-faq-q">{q.name}</summary>
                <p className="archival-faq-a">{q.acceptedAnswer.text}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="archival-section" aria-labelledby="plans-h2" data-block="pricing-teaser">
          <h2 id="plans-h2" className="archival-section-h2">Need more than the free preview?</h2>
          <p className="archival-section-body">Small Pack $4.99 · Family Pack $14.99 · Starter Monthly $7.99 / mo · Standard Monthly $14.99 / mo.</p>
          <a href="/pricing/" className="archival-pricing-teaser-cta">See plans</a>
        </section>
      </div>
    </div>
  );
}

export default HomePage;