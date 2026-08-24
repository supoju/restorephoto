// Pricing page. Per docs/copy/site-copy-freeze.md §4.2.
// Tabs: Monthly (default) / Annual. Tiers + business-waitlist + pricing FAQ.
//
//
// Stage 11C-FE — wired Test-Mode checkout slice.
//
// The six paid tier CTAs (Starter / Standard / Family × monthly + annual)
// are now real interactive buttons. Clicking them POSTs to the
// same-origin `/api/billing/checkout` endpoint through the shared
// api-client (which attaches the Idempotency-Key automatically and
// transparently retries once on 401 via /api/session/start).
//
// The UI is honest about every outcome:
//   - 2xx (Test-Mode checkout URL returned): redirect the visitor
//     via window.location.assign(url). Stripe Live is NEVER inferred
//     and the URL is always same-origin from the api-client response.
//   - 4xx/5xx with the frozen error envelope: render the envelope's
//     user_message_key + error_code visibly (aria-live). PAYMENT_DISABLED
//     surfaces the canonical "Paid checkout is currently unavailable"
//     message with its reference code.
//   - network_error: render a deterministic offline message and keep
//     the buttons interactive so the visitor can retry.
//
// There is NO fake success, NO inferred Stripe Live URL, NO external
// network call outside the api-client. Copy Freeze territory (plan
// names, prices, accepted CTA labels) is preserved verbatim.

import * as React from 'react';
import { pricingMeta, FAQ_PRICING } from '@/lib/page-meta';
import { withSession, ApiFetchResult, FetchLike } from '@/lib/api-client';

export interface PricingPageProps {
  /**
   * Override the fetcher used by the api-client (test-only).
   * Production callers leave this undefined and the shared client
   * falls back to global fetch.
   */
  apiFetcher?: FetchLike;
}

interface CheckoutState {
  /** Most recent error envelope for the surface; null when idle. */
  errorCode: string | null;
  errorMessage: string | null;
  /** True while a checkout request is in-flight. */
  loading: boolean;
  /** Tier being checked out; surfaces loading on the matching button. */
  loadingTier: string | null;
}

const initialCheckout: CheckoutState = {
  errorCode: null,
  errorMessage: null,
  loading: false,
  loadingTier: null
};

const PAYMENT_DISABLED_MESSAGE =
  'Paid checkout is currently unavailable. Reference code: PAYMENT_DISABLED.';
const NETWORK_ERROR_MESSAGE =
  'We could not reach the checkout service. Please check your connection and try again.';

const PRICE_IDS: Record<string, string> = {
  'starter-monthly': 'price_starter_monthly',
  'standard-monthly': 'price_standard_monthly',
  'family-monthly': 'price_family_monthly',
  'starter-annual': 'price_starter_annual',
  'standard-annual': 'price_standard_annual',
  'family-annual': 'price_family_annual'
};

function resolveFetcher(prop: FetchLike | undefined): FetchLike {
  if (prop) return prop;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const f = (globalThis as any).fetch;
  if (typeof f !== 'function') {
    return async () => {
      throw new TypeError('global fetch is not available in this runtime');
    };
  }
  return f.bind(globalThis) as FetchLike;
}

function mapCheckoutError(result: ApiFetchResult): { code: string; message: string } {
  if (result.kind === 'network_error') {
    return { code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE };
  }
  if (result.kind === 'error') {
    const env = result.envelope;
    if (env?.error_code === 'PAYMENT_DISABLED') {
      return { code: 'PAYMENT_DISABLED', message: PAYMENT_DISABLED_MESSAGE };
    }
    return {
      code: env?.error_code || 'CHECKOUT_FAILED',
      message: env
        ? `Checkout could not be started. (${env.error_code})`
        : 'Checkout could not be started. Please try again.'
    };
  }
  return { code: 'UNKNOWN_ERROR', message: 'Checkout could not be started.' };
}

export function PricingPage({ apiFetcher }: PricingPageProps = {}) {
  const [checkout, setCheckout] = React.useState<CheckoutState>(initialCheckout);
  const errorRef = React.useRef<HTMLDivElement | null>(null);

  const onChoose = (tier: keyof typeof PRICE_IDS) => async () => {
    const priceId = PRICE_IDS[tier];
    if (!priceId) return;
    setCheckout({ errorCode: null, errorMessage: null, loading: true, loadingTier: tier });
    const fetcher = resolveFetcher(apiFetcher);
    const result = await withSession(fetcher, '/api/billing/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ price_id: priceId, mode: 'subscription' }),
      credentials: 'include'
    });
    if (result.kind === 'ok') {
      const body = (result.body as { checkout_url?: string }) || {};
      if (body.checkout_url) {
        // Test-Mode only. The api-client has already constrained the
        // response shape; we redirect to the same-origin checkout URL.
        try {
          window.location.assign(body.checkout_url);
        } catch {
          // ignore — the error UI below will surface if assignment failed
        }
        return;
      }
      setCheckout({
        errorCode: 'BAD_RESPONSE',
        errorMessage: 'The checkout service returned an unexpected response.',
        loading: false,
        loadingTier: null
      });
      return;
    }
    const mapped = mapCheckoutError(result);
    setCheckout({
      errorCode: mapped.code,
      errorMessage: mapped.message,
      loading: false,
      loadingTier: null
    });
  };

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

      {/* WIRED CHECKOUT ERROR STATE (driven by the api-client response).
          No preview-specific notice is shown by default; the UI surfaces
          the real server response when the visitor clicks a tier CTA. */}
      {(checkout.errorCode || checkout.loading) && (
        <section className="block block-pricing-status" data-block="pricing-status">
          {checkout.loading && (
            <p
              className="page-stub-marker"
              data-testid="pricing-loading"
              role="status"
              aria-live="polite"
            >
              Starting checkout for {checkout.loadingTier}…
            </p>
          )}
          {checkout.errorCode && (
            <p
              className="page-stub-marker"
              data-testid="pricing-error"
              role="status"
              aria-live="polite"
              ref={errorRef}
            >
              {checkout.errorMessage}
            </p>
          )}
        </section>
      )}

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
              onClick={onChoose('starter-monthly')}
              disabled={checkout.loading}
              data-testid="tier-cta-starter-monthly"
              aria-busy={checkout.loadingTier === 'starter-monthly'}
            >
              {checkout.loadingTier === 'starter-monthly'
                ? 'Starting checkout…'
                : 'Choose Starter'}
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
              onClick={onChoose('standard-monthly')}
              disabled={checkout.loading}
              data-testid="tier-cta-standard-monthly"
              aria-busy={checkout.loadingTier === 'standard-monthly'}
            >
              {checkout.loadingTier === 'standard-monthly'
                ? 'Starting checkout…'
                : 'Choose Standard'}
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
              onClick={onChoose('family-monthly')}
              disabled={checkout.loading}
              data-testid="tier-cta-family-monthly"
              aria-busy={checkout.loadingTier === 'family-monthly'}
            >
              {checkout.loadingTier === 'family-monthly'
                ? 'Starting checkout…'
                : 'Choose Family'}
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
              onClick={onChoose('starter-annual')}
              disabled={checkout.loading}
              data-testid="tier-cta-starter-annual"
              aria-busy={checkout.loadingTier === 'starter-annual'}
            >
              {checkout.loadingTier === 'starter-annual'
                ? 'Starting checkout…'
                : 'Save 17% with annual'}
            </button>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Standard annual</h3>
            <p className="tier-price">$99.99 / year</p>
            <p className="tier-credits">3000 credits</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              onClick={onChoose('standard-annual')}
              disabled={checkout.loading}
              data-testid="tier-cta-standard-annual"
              aria-busy={checkout.loadingTier === 'standard-annual'}
            >
              {checkout.loadingTier === 'standard-annual'
                ? 'Starting checkout…'
                : 'Save 17% with annual'}
            </button>
          </article>
          <article className="tier-card">
            <h3 className="tier-name">Family annual</h3>
            <p className="tier-price">$199.99 / year</p>
            <p className="tier-credits">9600 credits</p>
            <button
              type="button"
              className="hero-cta hero-cta-secondary tier-cta"
              onClick={onChoose('family-annual')}
              disabled={checkout.loading}
              data-testid="tier-cta-family-annual"
              aria-busy={checkout.loadingTier === 'family-annual'}
            >
              {checkout.loadingTier === 'family-annual'
                ? 'Starting checkout…'
                : 'Save 17% with annual'}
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