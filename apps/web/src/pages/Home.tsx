// Homepage + core tool. Per docs/copy/site-copy-freeze.md §4.1 + design-handoff §2.
// 13 blocks: Hero, Before/After, What is, How it works, Identity preservation,
// Common uses, What's coming, Privacy/auto-delete, Honest limits, FAQ, Pricing
// CTA, Key facts, Footer (footer lives in Layout).

import * as React from 'react';
import { BeforeAfterSlider } from '@/components/BeforeAfterSlider';
import { UploadTool } from '@/components/UploadTool';
import { homeMeta, FAQ_HOME, placeholderBrand } from '@/lib/page-meta';

const BRAND = placeholderBrand();

// Helper line + safe-hat strings (frozen, verbatim)
const HELPER_LINE =
  '1 free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes';
const HERO_SAFEHAT =
  'AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.';

export function HomePage() {
  const meta = homeMeta();
  return (
    <>
      {/* SSR head injection happens via the entry-server; we just expose the
          meta as data so the server can place <title>, <meta>, <link>, and
          JSON-LD without a separate React tree. */}
      <HomeBody />
    </>
  );
}

// Pure presentational body. The head/meta are owned by the SSR entry.
export function HomeBody() {
  return (
    <>
      {/* ─── HERO (Block 1) ─────────────────────────────────────────────── */}
      <section className="hero" aria-labelledby="hero-h1" data-block="hero">
        <div className="hero-grid">
          <div className="hero-text">
            <h1 id="hero-h1" className="hero-h1">Restore Old Face Photos with AI</h1>
            <p className="hero-subhead">
              Improve clarity in blurry, faded, or damaged faces — designed to
              prioritize identity preservation.
            </p>
            <p className="hero-definition">
              {BRAND} is an AI face photo restorer that helps people improve
              clarity in blurry, faded, and damaged faces in old family photos.
              It is designed to prioritize identity preservation while keeping
              the original character of the photo.
            </p>
            <div className="hero-actions">
              <a href="#upload-tool" className="hero-cta hero-cta-primary">
                Try your one-time free preview
              </a>
              <a href="/pricing" className="hero-cta hero-cta-secondary">
                See monthly plans
              </a>
            </div>
            <p className="hero-helper">{HELPER_LINE}</p>
            <p className="hero-safehat">{HERO_SAFEHAT}</p>
          </div>
          <div className="hero-art" aria-hidden="true">
            {/* The Hero art is the deterministic before/after pair, rendered as
                a static teaser tile. The full interactive slider lives in
                Block 2 below. */}
            <figure className="hero-art-figure">
              <img
                src="/assets/hero-r3b/before-aligned.png"
                alt="Original faded family photo"
                width="512"
                height="279"
                loading="eager"
                decoding="async"
              />
              <img
                src="/assets/hero-r3b/after-deterministic.png"
                alt="After (best-effort restoration)"
                width="512"
                height="279"
                loading="eager"
                decoding="async"
                className="hero-art-after"
              />
              <figcaption className="hero-art-caption">
                Synthetic sample. Deterministic hero pair.
              </figcaption>
            </figure>
          </div>
        </div>
        <div id="upload-tool" className="hero-upload-anchor">
          <UploadTool />
        </div>
      </section>

      {/* ─── BLOCK 2 — Before / After examples ───────────────────────────── */}
      <section className="block block-before-after" aria-labelledby="b2-h2" data-block="before-after">
        <h2 id="b2-h2" className="block-h2">See the difference</h2>
        <p className="block-body">
          Each example below is a synthetic, lab-validated, or partner-provided
          sample. AI restoration may add plausible details not in the original.
          Identity is prioritized but not guaranteed.
        </p>
        <figure className="ba-figure" data-testid="ba-figure">
          <BeforeAfterSlider
            idHint="home"
            before={{
              src: '/assets/hero-r3b/before-aligned.png',
              label: 'Original',
              alt: 'Original faded family photo'
            }}
            after={{
              src: '/assets/hero-r3b/after-deterministic.png',
              label: 'After (best-effort restoration)',
              alt: 'After AI restoration'
            }}
            initial={50}
          />
          <figcaption className="ba-figcaption">
            Synthetic / lab-validated / partner-provided sample. Results are
            best-effort restoration; identity is prioritized but not guaranteed.
          </figcaption>
        </figure>
      </section>

      {/* ─── BLOCK 3 — What is an AI face photo restorer? ───────────────── */}
      <section className="block block-know" aria-labelledby="b3-h2" data-block="what-is">
        <h2 id="b3-h2" className="block-h2">What is an AI face photo restorer?</h2>
        <p className="block-body">
          An AI face photo restorer is a tool that uses a machine learning model
          to recover detail in human faces inside a digital photo. It works
          best on blurry, faded, scratched, or small faces that the eye can
          still recognize but the photo no longer renders clearly. {BRAND} is
          designed to prioritize identity preservation — the model&apos;s
          default mode tries to keep who the person looks like while improving
          how clearly the photo shows it. AI restoration may add plausible
          details not in the original, so the result is a best-effort
          restoration, not a forensic, ID, or legal image. The Service is for
          personal and family-photo use.
        </p>
      </section>

      {/* ─── BLOCK 4 — How it works ─────────────────────────────────────── */}
      <section className="block block-how" aria-labelledby="b4-h2" data-block="how-it-works">
        <h2 id="b4-h2" className="block-h2">How it works</h2>
        <ol className="how-steps">
          <li>
            <h3>Upload a photo</h3>
            <p>
              Choose a JPG, PNG, or WEBP that contains a face. The one-time
              free preview works without an account.
            </p>
          </li>
          <li>
            <h3>We restore the face</h3>
            <p>
              The model is configured to prioritize identity preservation by
              default. AI restoration may add plausible details not in the
              original.
            </p>
          </li>
          <li>
            <h3>Compare and download</h3>
            <p>
              Slide between the two images. Failed or rejected restorations
              are never charged. To download HD without a watermark, choose a
              monthly or annual plan on the Pricing page.
            </p>
          </li>
        </ol>
      </section>

      {/* ─── BLOCK 5 — Identity preservation, by design ─────────────────── */}
      <section className="block block-tiers" aria-labelledby="b5-h2" data-block="identity-tiers">
        <h2 id="b5-h2" className="block-h2">Identity preservation, by design</h2>
        <p className="block-subhead">
          Default strength is Faithful — built to keep who the person looks like.
        </p>
        <div className="tier-cards">
          <article className="tier-card tier-card-default">
            <h3 className="tier-name">Faithful <span className="tier-tag">default</span></h3>
            <p>Prioritizes identity. Best for old family photos where who the person is matters most.</p>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Balanced <span className="tier-tag">planned</span></h3>
            <p>A middle ground between identity and surface detail. Available with a paid plan if benchmark thresholds permit.</p>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Creative <span className="tier-tag">planned</span></h3>
            <p>Prioritizes surface detail and may add plausible details not present in the original. Identity may drift. Use only when you are okay with that.</p>
          </article>
        </div>
        <p className="block-safehat">
          AI restoration may add plausible details not in the original. Compare
          with the original before sharing. The Service is not for ID, legal,
          immigration, or forensic use.
        </p>
      </section>

      {/* ─── BLOCK 6 — Common uses ──────────────────────────────────────── */}
      <section className="block block-uses" aria-labelledby="b6-h2" data-block="common-uses">
        <h2 id="b6-h2" className="block-h2">Common uses</h2>
        <ul className="uses-list">
          <li>Restoring a grandparent&apos;s wedding photo</li>
          <li>Cleaning up a faded childhood snapshot</li>
          <li>Improving a small face inside a larger group photo</li>
          <li>Trying to read a face in a damaged print before deciding whether to send it to a professional restorer</li>
        </ul>
      </section>

      {/* ─── BLOCK 7 — What's coming after launch ───────────────────────── */}
      <section className="block block-future" aria-labelledby="b7-h2" data-block="capability-preview">
        <h2 id="b7-h2" className="block-h2">What&apos;s coming after launch</h2>
        <p className="block-body">
          Multi-face selection, per-face retry, and black-and-white preservation
          are planned for a later release. They are not part of the current
          release. When they ship, they will be backed by real benchmark
          results before we market them.
        </p>
      </section>

      {/* ─── BLOCK 8 — Your photo stays yours ────────────────────────────── */}
      <section className="block block-privacy" aria-labelledby="b8-h2" data-block="privacy">
        <h2 id="b8-h2" className="block-h2">Your photo stays yours</h2>
        <ul className="privacy-list">
          <li>We do not use your photos to train our or any third-party AI model.</li>
          <li>We collect only what the Privacy Policy explains, in plain language.</li>
          <li>You can delete your photo and result at any time from the result page or by using the form on the <a href="/contact">Contact page</a>.</li>
        </ul>
        <p className="block-body">
          Read the full <a href="/privacy">Privacy Policy</a> and the{' '}
          <a href="/terms">Terms of Service</a>. Both are linked in the footer.
        </p>
      </section>

      {/* ─── BLOCK 9 — Honest limits ────────────────────────────────────── */}
      <section className="block block-limits" aria-labelledby="b9-h2" data-block="honest-limits">
        <h2 id="b9-h2" className="block-h2">Honest limits</h2>
        <ul className="limits-list">
          <li>AI restoration may add plausible details not in the original.</li>
          <li>Identity is prioritized, not guaranteed.</li>
          <li>Severely blurry or damaged faces may be marked low confidence or refused rather than guessed at.</li>
          <li>The Service is best-effort restoration; it is not for ID, legal, immigration, or forensic use.</li>
        </ul>
      </section>

      {/* ─── BLOCK 10 — FAQ ─────────────────────────────────────────────── */}
      <section className="block block-faq" aria-labelledby="b10-h2" data-block="faq">
        <h2 id="b10-h2" className="block-h2">Frequently asked questions</h2>
        <div className="faq-list">
          {FAQ_HOME.map((q, i) => (
            <details key={i} className="faq-item">
              <summary className="faq-q">{q.name}</summary>
              <p className="faq-a">{q.acceptedAnswer.text}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ─── BLOCK 11 — Pricing CTA ─────────────────────────────────────── */}
      <section className="block block-pricing-cta" aria-labelledby="b11-h2" data-block="pricing-cta">
        <h2 id="b11-h2" className="block-h2">Need more than the free preview?</h2>
        <p className="block-body">
          Plans start at $4.99 per month. Credits refresh monthly and never
          roll over. Failed jobs are never charged. After your one-time free
          preview, choose a monthly or annual plan for more.
        </p>
        <p>
          <a href="/pricing" className="hero-cta hero-cta-primary">
            See plans
          </a>
        </p>
      </section>

      {/* ─── BLOCK 12 — AI-citable Key Facts ────────────────────────────── */}
      <section className="block block-keyfacts" aria-labelledby="b12-h2" data-block="key-facts">
        <h2 id="b12-h2" className="block-h2">Key facts</h2>
        <ul className="keyfacts-list">
          <li>{BRAND} is an AI face photo restoration tool for blurry, faded, or damaged faces in old family photos.</li>
          <li>The default execution mode is designed to prioritize identity preservation.</li>
          <li>Users can compare the original and restored versions before downloading.</li>
          <li>One free preview per IP, no sign-up, up to 1024px with a small watermark. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence.</li>
          <li>Monthly plans start at $4.99. Credits refresh monthly and never roll over. Failed, timed out, or rejected jobs are never charged.</li>
          <li>Supported formats, retention period, and technical limits are published on the <a href="/privacy">Privacy</a> and <a href="/terms">Terms</a> pages.</li>
          <li>We do not use your uploaded or generated photos to train our or any third-party AI model.</li>
        </ul>
      </section>
    </>
  );
}

export default HomePage;