// Pricing page. Per docs/copy/site-copy-freeze.md §4.2.
// Tabs: Monthly (default) / Annual. Tiers + business-waitlist + pricing FAQ.
// CTAs are design-source labels only (Stripe is NOT live).
//
// Stage 10-R1 — private-preview honesty: paid-plan CTAs are non-interactive
// disabled <button>s with a visible notice that paid checkout is not enabled
// in this preview. Plan names, prices, and accepted CTA labels are unchanged.

import * as React from 'react';
import { pricingMeta, FAQ_PRICING } from '@/lib/page-meta';

export function PricingPage() {
  return (
    <>
      {/* HERO ───────────────────────────────────────────────────────────── */}
      <section className="page-hero" aria-labelledby="pricing-h1" data-block="hero">
        <h1 id="pricing-h1" className="page-h1">Restore memories every month, your way.</h1>
        <p className="page-subhead">
          Choose a monthly or annual plan, or try your one-time free preview first.
        </p>
        <p className="page-safehat">
          Failed or rejected jobs are not charged. See Refund. AI restoration
          may add plausible details not in the original.
        </p>
      </section>

      {/* PRIVATE-PREVIEW NOTICE — paid checkout not enabled ─────────────── */}
      <section className="block block-pricing-disabled" data-block="pricing-disabled-notice">
        <p
          className="page-stub-marker"
          data-testid="pricing-checkout-notice"
          role="note"
        >
          Paid checkout is not enabled in this private preview. The buttons
          below are design-source labels only and will not subscribe, charge,
          or sign you up. No payment is taken and no card is requested.
        </p>
      </section>

      {/* MONTHLY TIER CARDS ─────────────────────────────────────────────── */}
      <section className="block block-tiers-monthly" aria-labelledby="pricing-tiers-h2" data-block="tiers-monthly">
        <h2 id="pricing-tiers-h2" className="block-h2">Monthly plans</h2>
        <p className="block-body">
          Each successful generation (high-quality output ready) costs 5, 10,
          or 20 credits depending on the output size (SD, HD, or HD-premium).
          Credits refresh every month. Unused credits don&apos;t roll over.
          Failed, timed out, or rejected jobs are never charged. See Refund.
        </p>
        <div className="tier-grid tier-grid-four">
          <article className="tier-card tier-card-free">
            <h3 className="tier-name">Free One-Time Trial</h3>
            <p className="tier-price">$0.00</p>
            <p className="tier-credits">1 preview / IP / lifetime (never refresh)</p>
            <p className="tier-detail">1 SD output (≤ 1024²), small watermark</p>
            <p className="tier-cta tier-cta-disabled" aria-disabled="true">Built-in</p>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Starter</h3>
            <p className="tier-price">$4.99 / mo</p>
            <p className="tier-credits">100 credits / mo</p>
            <p className="tier-detail">20 SD · 10 HD · 5 HD-premium</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              disabled
              aria-disabled="true"
            >
              Choose Starter
            </button>
          </article>
          <article className="tier-card tier-card-popular">
            <h3 className="tier-name">Standard <span className="tier-tag">Most popular</span></h3>
            <p className="tier-price">$9.99 / mo</p>
            <p className="tier-credits">250 credits / mo</p>
            <p className="tier-detail">50 SD · 25 HD · 12 HD-premium</p>
            <button
              type="button"
              className="hero-cta hero-cta-primary tier-cta"
              disabled
              aria-disabled="true"
            >
              Choose Standard
            </button>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Family</h3>
            <p className="tier-price">$19.99 / mo</p>
            <p className="tier-credits">800 credits / mo</p>
            <p className="tier-detail">160 SD · 80 HD · 40 HD-premium</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              disabled
              aria-disabled="true"
            >
              Choose Family
            </button>
          </article>
        </div>
      </section>

      {/* ANNUAL PLANS ───────────────────────────────────────────────────── */}
      <section className="block block-tiers-annual" aria-labelledby="pricing-annual-h2" data-block="tiers-annual">
        <h2 id="pricing-annual-h2" className="block-h2">Save 17% with annual</h2>
        <div className="tier-grid tier-grid-three">
          <article className="tier-card">
            <h3 className="tier-name">Starter annual</h3>
            <p className="tier-price">$49.99 / year</p>
            <p className="tier-credits">1200 credits</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              disabled
              aria-disabled="true"
            >
              Save 17% with annual
            </button>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Standard annual</h3>
            <p className="tier-price">$99.99 / year</p>
            <p className="tier-credits">3000 credits</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              disabled
              aria-disabled="true"
            >
              Save 17% with annual
            </button>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Family annual</h3>
            <p className="tier-price">$199.99 / year</p>
            <p className="tier-credits">9600 credits</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              disabled
              aria-disabled="true"
            >
              Save 17% with annual
            </button>
          </article>
        </div>
        <p className="block-body">
          Annual plans are paid up-front and unlock 12 months of credits.
          Annual plans charge once and don&apos;t roll over month to month.
          Annual refunds, if any, follow the Refund policy.
        </p>
      </section>

      {/* WHAT YOU GET ───────────────────────────────────────────────────── */}
      <section className="block block-whatyouget" aria-labelledby="pricing-what-h2" data-block="what-you-get">
        <h2 id="pricing-what-h2" className="block-h2">What you get</h2>
        <ul>
          <li>One free preview per IP, one-time only, no sign-up, up to 1024px with a small watermark. The free preview does not refresh weekly, monthly, or on any recurring cadence.</li>
          <li>Monthly credits that refresh on the same day each month</li>
          <li>Standard / HD / HD-premium output choices (SD 5 credits, HD 10 credits, HD-premium 20 credits)</li>
          <li>Compare before / after; download without watermark on paid plans</li>
          <li>Failed or rejected jobs are never charged</li>
          <li>One credit deduction per successful generation; downloads and re-downloads never deduct credits (idempotent debit bound to the generation job)</li>
        </ul>
      </section>

      {/* WHAT'S NOT IN SCOPE ────────────────────────────────────────────── */}
      <section className="block block-notinscope" aria-labelledby="pricing-not-h2" data-block="what-not-in-scope">
        <h2 id="pricing-not-h2" className="block-h2">What&apos;s not in scope</h2>
        <ul>
          <li>The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool</li>
          <li>No &quot;unlimited&quot; plan; the largest tier is Family at 800 credits per month</li>
          <li>No business / enterprise tier today; contact us if you need bulk processing for a project</li>
          <li>AI restoration may add plausible details not in the original</li>
        </ul>
      </section>

      {/* BUSINESS / BULK ────────────────────────────────────────────────── */}
      <section className="block block-business" aria-labelledby="pricing-biz-h2" data-block="business-waitlist">
        <h2 id="pricing-biz-h2" className="block-h2">Business or bulk?</h2>
        <p className="block-body">
          Business and enterprise plans are not part of the current release. If
          you have a project that needs more than 800 credits per month,
          contact us and we will add you to the waitlist.
        </p>
        <p>
          <a href="/contact" className="hero-cta hero-cta-secondary">Contact us for bulk or business needs</a>
        </p>
      </section>

      {/* PRICING FAQ ────────────────────────────────────────────────────── */}
      <section className="block block-pricing-faq" aria-labelledby="pricing-faq-h2" data-block="pricing-FAQ">
        <h2 id="pricing-faq-h2" className="block-h2">Pricing questions</h2>
        <div className="faq-list">
          {FAQ_PRICING.map((q, i) => (
            <details key={i} className="faq-item">
              <summary className="faq-q">{q.name}</summary>
              <p className="faq-a">{q.acceptedAnswer.text}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

export default PricingPage;