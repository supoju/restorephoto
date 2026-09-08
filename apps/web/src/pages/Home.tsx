// Homepage — Stage 12A-R1 archival-dark visual authority.
//
// Source of truth: docs/design/stage-12-current-stitch-authority-handoff.md
// (§4 tokens, §5 geometry, §6.2 12-section desktop map, §7 safe-hat
// placement, §8 risks).
// Placeholder policy: docs/compliance/stage-12-placeholder-resolution.md
// (0 placeholders are safe to auto-resolve now; 15 Owner-decision rows
// keep every legal-surface placeholder frozen).
//
// The Home body is wrapped in `.home-archival` so the dark palette is
// scoped to `/`. Shared chrome (Header / Footer from `Layout`) is the
// SOLE banner / contentinfo landmark on every route — Stage 12C-R2 (P0-2)
// deleted the page-local header/footer that duplicated it. The §7 safe-hat
// still renders twice inside the Home body (top strip + "What is" section)
// per the §7 placement binding, and the shared Footer carries the third,
// site-wide instance.

import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { homeMeta, FAQ_HOME, placeholderBrand } from '@/lib/page-meta';

const BRAND = placeholderBrand();

// Stage 12A-R1 §7 — global safe-hat (header + footer pair).
const SAFE_HAT_GLOBAL =
  'Designed to prioritize identity. AI may add plausible details not in the original.';

// Stage 12A-R1 §6.2 row 3 — full confirm-notice safe-hat (mobile + desktop
// must carry the complete sentence per §8 P0.2 binding).
const CONFIRM_NOTICE =
  'I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.';

// Stage 12A-R1 §6.2 row 3 + §8 P0.3 binding — verbatim cadence / single-time claim.
const HELPER_LINE =
  'One free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes';

// Honest-limits long-form block — full verbatim from
// claims-and-forbidden-language.md §5; added per §8 P0.3 binding.
const HONEST_LIMITS_LONG_FORM = [
  'Identity is prioritized, not guaranteed.',
  'Restoration is best-effort, not a forensic image.',
  'The Service is not for ID, legal, immigration, or forensic use.',
  'AI may add plausible details not in the original.'
];

export function HomePage() {
  const meta = homeMeta();
  // meta is consumed by the SSR entry-server for <title>, <meta>, and
  // JSON-LD. The component itself only renders the visible body.
  void meta;
  return <HomeBody />;
}

// Inline Before/After hero slider — dark-archival styled, using the
// local hero-restore-v2 assets per §5.4 + §8 P0.4 (Material Symbols are
// replaced with inline SVG chevrons). Keyboard-operable via the
// role=slider mirror; pointer/touch handlers update the overlay clip
// path on `oninput` per §5.3 binding.
interface ArchivalSliderProps {
  beforeSrc?: string;
  afterSrc?: string;
  beforeAlt?: string;
  afterAlt?: string;
  beforeLabel?: string;
  ariaLabel?: string;
  /** Only the first, above-the-fold comparison is fetched eagerly. */
  priority?: boolean;
}

function ArchivalHeroSlider({
  beforeSrc = '/assets/hero-restore-v2/before-simulated-degraded.png',
  afterSrc = '/assets/hero-restore-v2/after-fal-codeformer.png',
  beforeAlt = 'Before (illustrative simulated degradation)',
  afterAlt = 'After (best-effort restoration)',
  beforeLabel = 'Before · simulated',
  ariaLabel = 'Reveal before and after — drag to compare. Sample is illustrative simulated degradation, not a real customer input.',
  priority = false
}: ArchivalSliderProps = {}) {
  const [value, setValue] = React.useState(50);
  const beforeWebp = beforeSrc.endsWith('/before-simulated-degraded.png')
    ? '/assets/hero-restore-v2/before-simulated-degraded-960.webp'
    : null;
  const afterWebp = afterSrc.endsWith('/after-fal-codeformer.png')
    ? '/assets/hero-restore-v2/after-fal-codeformer-960.webp'
    : null;
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Math.max(0, Math.min(100, Number(e.target.value)));
    setValue(v);
  };
  const rightInset = 100 - value;
  const clipPath = `inset(0 ${rightInset}% 0 0)`;
  return (
    <div className="archival-ba" data-testid="archival-ba-slider">
      <picture className="archival-ba-image">
        {afterWebp && <source srcSet={afterWebp} type="image/webp" />}
        <img
          src={afterSrc || '/assets/hero-restore-v2/after-fal-codeformer.png'}
          alt={afterAlt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
        />
      </picture>
      <div
        className="archival-ba-overlay"
        style={{ clipPath }}
        data-testid="archival-ba-overlay"
      >
        <picture className="archival-ba-image">
          {beforeWebp && <source srcSet={beforeWebp} type="image/webp" />}
          <img
            src={beforeSrc || '/assets/hero-restore-v2/before-simulated-degraded.png'}
            alt={beforeAlt}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
          />
        </picture>
      </div>
      <div
        className="archival-ba-divider"
        style={{ left: value + '%' }}
        aria-hidden="true"
      >
        <div className="archival-ba-handle" data-testid="archival-ba-handle">
          <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="7 1 1 7 7 13" />
          </svg>
          <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="1 1 7 7 1 13" />
          </svg>
        </div>
      </div>
      <div className="archival-ba-tag before" aria-hidden="true">{beforeLabel}</div>
      <div className="archival-ba-tag after" aria-hidden="true">After</div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={onChange}
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0,
          cursor: 'ew-resize',
          zIndex: 10,
          margin: 0
        }}
      />
    </div>
  );
}

export function HomeBody() {
  return (
    <div className="home-archival">
      {/* Decorative archival grain + corner registration marks (§6.1). */}
      <div className="archival-grain" aria-hidden="true" />
      <div className="archival-corner tl" aria-hidden="true" />
      <div className="archival-corner tr" aria-hidden="true" />
      <div className="archival-corner bl" aria-hidden="true" />
      <div className="archival-corner br" aria-hidden="true" />

      {/* ─── §6.2 row 0 — page-local safe-hat strip ─────────────────────
          Stage 12C-R2 (P0-2): this used to be a second
          `<header role="banner">` carrying its own brand + nav, which
          duplicated the shared Layout <Header> and gave `/` TWO banner
          landmarks (independent QA t_985babce). The shared Header is now
          the sole banner; only the §7 safe-hat strip stays here, as a
          plain <div>/<p> that contributes no landmark. */}
      <div className="archival-topstrip">
        <p className="archival-topstrip-safehat">{SAFE_HAT_GLOBAL}</p>
      </div>

      <div className="home-shell">

        {/* ─── §6.2 row 2 — HERO ────────────────────────────────────── */}
        <section className="archival-hero" aria-labelledby="hero-h1" data-block="hero">
          <h1 id="hero-h1" className="archival-hero-h1">Restore Old Face Photos with AI</h1>
          <p className="archival-hero-subhead">
            Improve clarity in blurry, faded, or damaged faces — designed to
            prioritize identity preservation.
          </p>
          <div className="archival-hero-chips" aria-hidden="true">
            <span>Before</span>
            <span>·</span>
            <span>After</span>
            <span>·</span>
            <span>Sample restoration</span>
          </div>
          <p className="archival-hero-helper">
            Results are best-effort; identity is prioritized but not guaranteed.
          </p>
          <a href="#restore-photo" className="archival-hero-cta">
            Restore a photo
          </a>
        </section>

        {/* ─── §6.2 row 3 — RESTORE A PHOTO CARD ─────────────────────── */}
        <section
          id="restore-photo"
          className="archival-upload-section"
          aria-labelledby="upload-h2"
          data-block="upload-card"
        >
          <ArchivalHeroSlider priority />
          <div className="archival-upload-card">
            <h2 id="upload-h2" className="archival-upload-h2">Restore a photo</h2>
            <UploadTool />
            <p className="archival-upload-helper">{HELPER_LINE}</p>
            <p className="archival-upload-confirm">{CONFIRM_NOTICE}</p>
          </div>
        </section>

        {/* ─── §6.2 row 4 — SEE THE DIFFERENCE ───────────────────────── */}
        <section
          className="archival-section archival-ba-section"
          aria-labelledby="b4-h2"
          data-block="see-the-difference"
        >
          <h2 id="b4-h2" className="archival-section-h2">See the difference</h2>
          <p className="archival-section-body">
            Each example below is a synthetic, lab-validated, or
            partner-provided sample. AI restoration may add plausible
            details not in the original. Identity is prioritized but not
            guaranteed.
          </p>
          <ArchivalHeroSlider />
          <p className="archival-ba-figcaption">
            Illustrative simulated degradation, not a real customer
            input. Synthetic / lab-validated / partner-provided sample.
            Results are best-effort restoration; identity is prioritized
            but not guaranteed.
          </p>
          <div className="archival-example-secondary">
            <h3 className="archival-example-h3">Second synthetic restoration example</h3>
            <p className="archival-section-body">
              A generated archival garden scene, shown only to demonstrate the comparison control.
              No customer photo was used. This illustrative simulated sample is not a promise of a specific result.
            </p>
            <ArchivalHeroSlider
              beforeSrc="/assets/examples/synthetic-cottage-v2/before.png"
              afterSrc="/assets/examples/synthetic-cottage-v2/after.png"
              beforeAlt="Before (synthetic aged cottage-garden photograph)"
              afterAlt="After (synthetic restored cottage-garden photograph)"
              beforeLabel="Before · synthetic simulated"
              ariaLabel="Reveal the synthetic cottage-garden before and after example — drag to compare. No customer photo was used."
            />
          </div>
        </section>

        {/* ─── §6.2 row 5 — WHAT IS AN AI FACE PHOTO RESTORER? ──────── */}
        <section
          className="archival-section"
          aria-labelledby="b5-h2"
          data-block="what-is"
        >
          <h2 id="b5-h2" className="archival-section-h2">
            What is an AI face photo restorer?
          </h2>
          <p className="archival-section-body">
            An AI face photo restorer is a tool that uses a machine
            learning model to recover detail in human faces inside a
            digital photo. It works best on blurry, faded, scratched, or
            small faces that the eye can still recognize but the photo
            no longer renders clearly. {BRAND} is designed to improve
            clarity while prioritizing identity preservation. AI
            restoration may add plausible details not in the original.
          </p>
          <p className="archival-safehat">{SAFE_HAT_GLOBAL}</p>
        </section>

        {/* ─── §6.2 row 6 — HOW IT WORKS ────────────────────────────── */}
        <section
          className="archival-section"
          aria-labelledby="b6-h2"
          data-block="how-it-works"
        >
          <h2 id="b6-h2" className="archival-section-h2">How it works</h2>
          <ol className="archival-how">
            <li>
              <h3 className="archival-how-h3">1. Upload</h3>
              <p className="archival-how-p">
                Choose a JPG, PNG, or WEBP that contains a face. The
                one-time free preview works without an account.
              </p>
            </li>
            <li>
              <h3 className="archival-how-h3">2. We restore</h3>
              <p className="archival-how-p">
                The model is configured to prioritize identity
                preservation by default. AI restoration may add plausible
                details not in the original.
              </p>
            </li>
            <li>
              <h3 className="archival-how-h3">3. Compare</h3>
              <p className="archival-how-p">
                Slide between the two images. Failed or rejected
                restorations are never charged. To download HD without
                a watermark, see the planned payment options on the
                Pricing page when payments are enabled.
              </p>
            </li>
          </ol>
        </section>

        {/* ─── §6.2 row 7 — IDENTITY PRESERVATION, BY DESIGN ────────── */}
        <section
          className="archival-section"
          aria-labelledby="b7-h2"
          data-block="identity-tiers"
        >
          <h2 id="b7-h2" className="archival-section-h2">
            Identity preservation, by design
          </h2>
          <p className="archival-section-subhead">
            Default strength is Faithful — built to keep who the person
            looks like.
          </p>
          <div className="archival-tiers">
            <article className="archival-tier default">
              <h3 className="archival-tier-h3">
                Faithful <span className="archival-tier-tag">default</span>
              </h3>
              <p className="archival-tier-p">
                Prioritizes identity. Best for old family photos where
                who the person is matters most.
              </p>
            </article>
            <article className="archival-tier">
              <h3 className="archival-tier-h3">
                Balanced <span className="archival-tier-tag">planned</span>
              </h3>
              <p className="archival-tier-p">
                A middle ground between identity and surface detail.
                Available with a paid plan if benchmark thresholds
                permit.
              </p>
            </article>
            <article className="archival-tier">
              <h3 className="archival-tier-h3">
                Creative <span className="archival-tier-tag">planned</span>
              </h3>
              <p className="archival-tier-p">
                Prioritizes surface detail and may add plausible
                details not present in the original. Identity may drift.
                Use only when you are okay with that.
              </p>
            </article>
          </div>
          <p className="archival-safehat">{CONFIRM_NOTICE}</p>
        </section>

        {/* ─── §6.2 row 8 — COMMON USES ─────────────────────────────── */}
        <section
          className="archival-section"
          aria-labelledby="b8-h2"
          data-block="common-uses"
        >
          <h2 id="b8-h2" className="archival-section-h2">Common uses</h2>
          <ul className="archival-list">
            <li>Restoring a grandparent&apos;s wedding photo</li>
            <li>Cleaning up a faded childhood snapshot</li>
            <li>Improving a small face inside a larger group photo</li>
          </ul>
        </section>

        {/* ─── §6.2 row 9 — WHAT&apos;S COMING AFTER LAUNCH ──────────── */}
        <section
          className="archival-section"
          aria-labelledby="b9-h2"
          data-block="capability-preview"
        >
          <h2 id="b9-h2" className="archival-section-h2">
            What&apos;s coming after launch
          </h2>
          <p className="archival-section-body">
            Multi-face selection, per-face retry, and black-and-white
            preservation are planned for a later release. They are not
            part of the current release. When they ship, they will be
            backed by real benchmark results before we market them.
          </p>
          <ul className="archival-list">
            <li>Multi-face selection</li>
            <li>Per-face retry</li>
            <li>Black-and-white preservation</li>
          </ul>
        </section>

        {/* ─── §6.2 row 10 — YOUR PHOTO STAYS YOURS ──────────────────── */}
        <section
          className="archival-section"
          aria-labelledby="b10-h2"
          data-block="privacy"
        >
          <h2 id="b10-h2" className="archival-section-h2">
            Your photo stays yours
          </h2>
          <p className="archival-section-body">
            We do not use your uploaded or generated photos to train our
            or any third-party AI model. Photos uploaded to the free
            preview are automatically deleted within 24 hours, and you
            can request immediate deletion at any time from the result
            page or by using the form on the <a href="/contact">Contact page</a>.
          </p>
          <p className="archival-section-body">
            Read the full <a href="/privacy">Privacy Policy</a> and the <a href="/terms">Terms of Service</a>.
          </p>
        </section>

        {/* ─── §6.2 row 11 — HONEST LIMITS (long-form, per §8 P0.3) ── */}
        <section
          className="archival-section"
          aria-labelledby="b11-h2"
          data-block="honest-limits"
        >
          <h2 id="b11-h2" className="archival-section-h2">Honest limits</h2>
          <ul className="archival-list" data-testid="honest-limits-long">
            {HONEST_LIMITS_LONG_FORM.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <ul className="archival-list">
            <li>AI restoration may add plausible details not in the original.</li>
            <li>Severely blurry or damaged faces may be marked low confidence or refused rather than guessed at.</li>
            <li>The Service is best-effort restoration; it is not for ID, legal, immigration, or forensic use.</li>
          </ul>
        </section>

        {/* ─── §6.2 row 12 — FREQUENTLY ASKED QUESTIONS ──────────────── */}
        <section
          className="archival-section"
          aria-labelledby="b12-h2"
          data-block="faq"
        >
          <h2 id="b12-h2" className="archival-section-h2">
            Frequently asked questions
          </h2>
          <div className="archival-faq">
            {FAQ_HOME.map((q, i) => (
              <details key={i} className="archival-faq-item">
                <summary className="archival-faq-q">{q.name}</summary>
                <p className="archival-faq-a">{q.acceptedAnswer.text}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ─── §6.2 row 13 — PRICING TEASER ────────────────────────── */}
        <section
          className="archival-section"
          aria-labelledby="b13-h2"
          data-block="pricing-teaser"
        >
          <h2 id="b13-h2" className="archival-section-h2">
            Need more than the free preview?
          </h2>
          <p className="archival-section-body">
            One free preview, then choose a one-time pack or a monthly plan.
            Small Pack $4.99 · Family Pack $14.99 · Starter Monthly $7.99 /
            mo · Standard Monthly $14.99 / mo. Failed jobs are never
            charged.
          </p>
          <p>
            <a href="/pricing" className="archival-pricing-teaser-cta">
              See plans
            </a>
          </p>
        </section>

        {/* ─── §6.2 row 14 — KEY FACTS ──────────────────────────────── */}
        <section
          className="archival-section"
          aria-labelledby="b14-h2"
          data-block="key-facts"
        >
          <h2 id="b14-h2" className="archival-section-h2">Key facts</h2>
          <ul className="archival-list">
            <li>{BRAND} is an AI face photo restoration tool for blurry, faded, or damaged faces in old family photos.</li>
            <li>The default execution mode is designed to prioritize identity preservation.</li>
            <li>Users can compare the original and restored versions before downloading.</li>
            <li>One free preview per network address, no sign-up, up to 1024px with a small watermark. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence.</li>
            <li>Paid options: Small Pack $4.99 (15 credits, up to 3 restorations) and Family Pack $14.99 (75 credits, up to 15 restorations). Monthly: Starter $7.99/mo (60 credits every 30 days) and Standard $14.99/mo (250 credits every 30 days). Failed, timed-out, or rejected jobs are never charged.</li>
            <li>Supported formats, retention period, and technical limits are published on the <a href="/privacy">Privacy</a> and <a href="/terms">Terms</a> pages.</li>
            <li>We do not use your uploaded or generated photos to train our or any third-party AI model.</li>
          </ul>
        </section>

        {/* ─── §6.2 row 15 — FOOTER ───────────────────────────────────────
            Stage 12C-R2 (P0-2): the page-local `<footer role="contentinfo">`
            (3 columns + safe-hat + © line) is deleted. It duplicated the
            shared Layout <Footer> byte-for-byte, so `/` shipped TWO
            contentinfo landmarks and TWO copyright lines (independent QA
            t_985babce). The shared Footer — same Product / Support / Legal
            columns, same safe-hat, same `© 2026 RestorePhoto. All
            trademarks belong to their owners.` microcopy — is now the sole
            contentinfo on every route including `/`. */}

      </div>{/* /.home-shell */}
    </div>
  );
}

export default HomePage;