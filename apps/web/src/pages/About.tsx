// About page. Per docs/copy/site-copy-freeze.md §4.7.
// "third-party model" wording — CodeFormer is NEVER named in user-facing copy.
//
// Stage 12B-R3: `{Brand}` resolved to `RestorePhoto`, and the operator
// identity / jurisdiction sentence in the "How it is operated" section
// is rewritten so that NO operator legal name or registration
// jurisdiction is published on the public body (per Owner direction).
// `{Operator-Legal-Name}` and `{Jurisdiction}` literals are gone from
// this page. See docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';
import { aboutMeta, placeholderBrand } from '@/lib/page-meta';
import { LegalText } from '@/lib/legal-text';

const BRAND = placeholderBrand();

const SAFE_HAT_ABOUT =
  `${BRAND} is designed to prioritize identity preservation. It is not for forensic, ID, or legal use. AI restoration may add plausible details not in the original.`;

export function AboutPage() {
  return (
    <>
      <section className="page-hero page-hero-about" aria-labelledby="about-h1" data-block="hero">
        <h1 id="about-h1" className="page-h1">About {BRAND}</h1>
        <p className="page-safehat">{SAFE_HAT_ABOUT}</p>
      </section>

      <section className="block block-about-what" aria-labelledby="about-what-h2" data-block="what-it-is">
        <h2 id="about-what-h2" className="block-h2">What {BRAND} is</h2>
        <p>
          {BRAND} is an AI face photo restorer for blurry, faded, or damaged
          faces in old family photos. The default execution mode is designed to
          prioritize identity preservation. Users can compare the original and
          restored versions before downloading. One free preview per IP, no
          sign-up, up to 1024px with a small watermark. The free preview is
          one-time only and does not refresh weekly, monthly, or on any
          recurring cadence.
        </p>
      </section>

      <section className="block block-about-not" aria-labelledby="about-not-h2" data-block="what-it-is-not">
        <h2 id="about-not-h2" className="block-h2">What {BRAND} is not</h2>
        <ul>
          <li>Not a forensic-grade, ID-grade, immigration-grade, or legal-grade tool.</li>
          <li>Not an unconstrained or cost-free service. The largest tier is Family at 800 credits per month.</li>
          <li>Not a face-swap or avatar-generation product.</li>
          <li>Not a Photoshop-style editor.</li>
          <li>Not a business / enterprise plan today; contact us if you need bulk.</li>
        </ul>
      </section>

      <section className="block block-about-operated" aria-labelledby="about-operated-h2" data-block="how-operated">
        <h2 id="about-operated-h2" className="block-h2">How it is operated</h2>
        <LegalText text={`${BRAND} is operated by the operator of the Service (legal-entity name and registration jurisdiction are not published). The Service runs on Cloudflare edge. AI restoration is performed by a third-party model. We do not use your uploaded or generated photos to train our or any third-party AI model.`} className="legal-p" />
        <p>
          <a href="/privacy">Privacy</a>,{' '}
          <a href="/terms">Terms</a>, and <a href="/refund">Refund</a> policies apply and
          are linked from the footer.
        </p>
      </section>

      <section className="block block-about-independent" aria-labelledby="about-independent-h2" data-block="independent-review">
        <h2 id="about-independent-h2" className="block-h2">Independent review and limitations</h2>
        <p>
          This page does not advertise independent endorsements. Third-party
          logos or endorsements, if any, are clearly labeled on the surface
          where they appear. {BRAND} is best-effort restoration; results are
          not guaranteed.
        </p>
      </section>
    </>
  );
}

export default AboutPage;