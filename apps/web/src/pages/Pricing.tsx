// Pricing page — Stage 1 four-offer frozen catalog.
//
// Sole authority: docs/pricing/stage-1-pricing-and-entitlement-contract.md
// (Stage 1 accepted by Pricing Gate per the Stage 1 manual acceptance
// record dated 2026-09-02 — see
// docs/gates/stage-1-pricing-compliance-manual-acceptance-2026-09-02.md).
//
// Frozen catalog — exactly these five plans, in display order:
//
//   1. Free One-Time Trial          $0.00       1 / IP / lifetime   Built-in (no CTA)
//   2. Small Pack (one-time)       $4.99      15 credits           Up to 3 restorations
//   3. Family Pack (one-time)     $14.99      75 credits           Up to 15 restorations
//   4. Starter Monthly            $7.99 / mo  60 credits / 30 days Up to 12 restorations
//   5. Standard Monthly          $14.99 / mo 250 credits / 30 days Up to 50 restorations
//
// Internal credit unit = `advertised_max_SD_restorations × 5`. The
// displayed "Up to X" count is the number of all-SD restorations a
// user could produce (each SD = 5 credits). Mixed SD/HD/HD-premium
// workloads (10 / 20 credits per output) consume credits faster and
// therefore produce fewer total restorations — by design.
//
// Charge semantics — by `generation_succeeded` (idempotent by `job_id`).
// The debit table is the single frozen ratio: SD 5 / HD 10 / HD-premium
// 20 credits. Failed, timed-out, rejected (input moderation),
// moderation-rejected, blocked-at-output, deleted, and
// cancelled-before-provider jobs are NEVER charged.
//
// CTA posture: paid CTAs submit the frozen plan slug to the same-origin
// checkout API. The Worker remains the only payment authority: it derives
// the allowlisted Price ID and amount, and may fail closed at any time.
//
// Plan slugs used as the `data-slug` attribute align with the frozen
// Worker catalog names (`pack_small`, `pack_family`,
// `sub_starter_monthly`, `sub_standard_monthly`) and the
// `stripe_price_id_env` mapping in the Stage 1 contract. They are
// NOT Stripe `price_...` IDs — the Worker owns the allowlisted
// Stripe Price IDs through private environment variables, so the
// browser can never choose an arbitrary amount or price.

import * as React from 'react';
import { pricingMeta, FAQ_PRICING } from '@/lib/page-meta';
import { ApiFetchResult, FetchLike, withSession } from '@/lib/api-client';

export interface PricingPageProps {
  /** Test-only fetch seam; production uses the browser's same-origin fetch. */
  apiFetcher?: FetchLike;
}

// Frozen Stage 1 catalog (mirror of contract §1.1; do NOT add tiers
// outside the authority of the contract).
interface CatalogTier {
  /** Frozen Worker catalog slug; this is what the runtime payment
   *  gate (and the env-pinned Stripe Price ID map) keys on. */
  slug: string;
  /** Visitor-facing display name. */
  name: string;
  /** 'one_time' for packs, 'monthly' for subscriptions, 'trial' for free. */
  cadence: 'one_time' | 'monthly' | 'trial';
  /** Visitor-facing price expression. */
  priceLabel: string;
  /** Visitor-facing credit-budget expression (per period for subscriptions). */
  creditsLabel: string;
  /** Visitor-facing "up to N" expression — see contract §1.2. */
  maxRestorationsLabel: string;
  /** Whether this tier is the visible Free One-Time Trial. It is the only
   *  always-built-in tier with no CTA button. */
  isTrial?: boolean;
}

const CATALOG_TIERS: readonly CatalogTier[] = [
  {
    slug: 'free_one_time_trial',
    name: 'Free One-Time Trial',
    cadence: 'trial',
    priceLabel: '$0.00',
    creditsLabel: '1 preview / IP / lifetime · never refreshes',
    maxRestorationsLabel: '1 SD output (≤ 1024²), small watermark',
    isTrial: true
  },
  {
    slug: 'pack_small',
    name: 'Small Pack',
    cadence: 'one_time',
    priceLabel: '$4.99',
    creditsLabel: '15 credits',
    maxRestorationsLabel: 'Up to 3 SD restorations'
  },
  {
    slug: 'pack_family',
    name: 'Family Pack',
    cadence: 'one_time',
    priceLabel: '$14.99',
    creditsLabel: '75 credits',
    maxRestorationsLabel: 'Up to 15 SD restorations'
  },
  {
    slug: 'sub_starter_monthly',
    name: 'Starter Monthly',
    cadence: 'monthly',
    priceLabel: '$7.99 / mo',
    creditsLabel: '60 credits / 30 days',
    maxRestorationsLabel: 'Up to 12 restorations every month'
  },
  {
    slug: 'sub_standard_monthly',
    name: 'Standard Monthly',
    cadence: 'monthly',
    priceLabel: '$14.99 / mo',
    creditsLabel: '250 credits / 30 days',
    maxRestorationsLabel: 'Up to 50 restorations every month'
  }
] as const;

type CheckoutState =
  | { phase: 'idle' }
  | { phase: 'submitting'; plan: string }
  | { phase: 'error'; message: string; code: string };

function resolveFetcher(fetcher: FetchLike | undefined): FetchLike {
  if (fetcher) return fetcher;
  const browserFetch = (globalThis as { fetch?: FetchLike }).fetch;
  return typeof browserFetch === 'function'
    ? browserFetch.bind(globalThis)
    : async () => { throw new TypeError('fetch is unavailable in this runtime'); };
}

function checkoutError(result: ApiFetchResult): { code: string; message: string } {
  if (result.kind === 'network_error') return { code: 'NETWORK_ERROR', message: 'We could not reach the payment service. Please check your connection and try again.' };
  const code = result.kind === 'error' ? result.envelope?.error_code : undefined;
  if (code === 'PAYMENT_DISABLED') return { code, message: 'Payments are unavailable right now. No checkout was started.' };
  if (code === 'AUTH_REQUIRED') return { code, message: 'Please sign in before starting checkout.' };
  if (code === 'PROVIDER_UNAVAILABLE') return { code, message: 'The payment service is unavailable right now. No checkout was started.' };
  if (code === 'PAYMENT_PROVIDER_ERROR') return { code, message: 'The payment provider could not start checkout. No payment was completed.' };
  return { code: code || 'CHECKOUT_FAILED', message: 'Checkout could not be started. No payment was completed.' };
}

export function PricingPage({ apiFetcher }: PricingPageProps = {}) {
  const [checkout, setCheckout] = React.useState<CheckoutState>({ phase: 'idle' });
  const startCheckout = async (plan: string) => {
    if (checkout.phase === 'submitting') return;
    setCheckout({ phase: 'submitting', plan });
    const result = await withSession(resolveFetcher(apiFetcher), '/api/billing/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ plan })
    });
    if (result.kind === 'ok') {
      const checkoutUrl = (result.body as { checkout_url?: unknown } | null)?.checkout_url;
      if (typeof checkoutUrl === 'string' && checkoutUrl.length > 0) {
        window.location.assign(checkoutUrl);
        return;
      }
    }
    const error = checkoutError(result);
    setCheckout({ phase: 'error', ...error });
  };
  return (
    <>
      {/* HERO ───────────────────────────────────────────────────────────── */}
      <section className="page-hero" aria-labelledby="pricing-h1" data-block="hero">
        <h1 id="pricing-h1" className="page-h1">Pay only when you need more than the free preview.</h1>
        <p className="page-subhead">
          One free preview per network address, no sign-up. Add a one-time pack
          or a monthly plan when you need more. Failed or rejected jobs are
          never charged.
        </p>
        <p className="page-safehat" data-testid="pricing-safehat">
          AI restoration may add plausible details that were not in the
          original. The Service is not for ID, legal, immigration, or forensic
          use. See Privacy and Terms.
        </p>
      </section>

      {/* STAGE 1 FOUR-OFFER CATALOG ──────────────────────────────────────── */}
      <section
        className="block block-tiers-monthly"
        aria-labelledby="pricing-tiers-h2"
        data-block="tiers-stage1"
        data-catalog="stage-1-frozen-v1"
      >
        <h2 id="pricing-tiers-h2" className="block-h2">Choose a plan</h2>
        <p className="block-body">
          Authenticated users can start live Stripe Checkout through the Service. Stripe confirms payment; checkout may fail or be unavailable. Pack credits are consumed FIFO and expire 12 months after grant; eligible unused credits follow the pro-rata refund pathway. Failed or rejected jobs are never charged.
        </p>

        <div className="tier-grid tier-grid-five" data-testid="stage1-tier-grid">
          {CATALOG_TIERS.map((tier) => {
            if (tier.isTrial) {
              return (
                <article
                  key={tier.slug}
                  className="tier-card tier-card-free"
                  data-slug={tier.slug}
                  data-cadence={tier.cadence}
                  data-testid={`tier-card-${tier.slug}`}
                >
                  <h3 className="tier-name">{tier.name}</h3>
                  <p className="tier-price">{tier.priceLabel}</p>
                  <p className="tier-credits">{tier.creditsLabel}</p>
                  <p className="tier-detail">{tier.maxRestorationsLabel}</p>
                  <p
                    className="tier-cta tier-cta-disabled"
                    aria-disabled="true"
                    data-testid="tier-cta-built-in"
                  >
                    Built-in
                  </p>
                </article>
              );
            }
            return (
              <article
                key={tier.slug}
                className="tier-card"
                data-slug={tier.slug}
                data-cadence={tier.cadence}
                data-testid={`tier-card-${tier.slug}`}
              >
                <h3 className="tier-name">{tier.name}</h3>
                <p className="tier-price">{tier.priceLabel}</p>
                <p className="tier-credits">{tier.creditsLabel}</p>
                <p className="tier-detail">{tier.maxRestorationsLabel}</p>
                <button
                  type="button"
                  className="hero-cta hero-cta-secondary tier-cta"
                  data-slug={tier.slug}
                  data-testid={`tier-cta-${tier.slug}`}
                  disabled={checkout.phase === 'submitting'}
                  aria-busy={checkout.phase === 'submitting' && checkout.plan === tier.slug}
                  onClick={() => void startCheckout(tier.slug)}
                >
                  {checkout.phase === 'submitting' && checkout.plan === tier.slug
                    ? 'Starting checkout…'
                    : `Continue with ${tier.name}`}
                </button>
              </article>
            );
          })}
        </div>

        <p
          className="block-body"
          data-testid="checkout-status"
          role="status"
          aria-live="polite"
        >
          {checkout.phase === 'idle' && 'Checkout requests use RestorePhoto’s secure payment service. Availability is confirmed by the server.'}
          {checkout.phase === 'submitting' && 'Requesting checkout…'}
          {checkout.phase === 'error' && <><strong>{checkout.message}</strong>{' '}Reference code: {checkout.code}</>}
        </p>
      </section>

      {/* HOW CHARGES WORK — 5/10/20 DEBIT + ZERO-DEBIT ON FAILURE ──────── */}
      <section
        className="block block-charges"
        aria-labelledby="pricing-charges-h2"
        data-block="charges"
      >
        <h2 id="pricing-charges-h2" className="block-h2">How charges work</h2>
        <p className="block-body">
          Each successful generation debits credits exactly once on the
          durable <code>generation_succeeded</code> event. The debit is
          idempotent — a single <code>job_id</code> can debit at most once.
          Downloads, re-downloads, and signed-URL regeneration never debit.
          Failed jobs are never charged.
        </p>
        <table className="debit-table" data-testid="stage1-debit-table">
          <thead>
            <tr>
              <th scope="col">Output size</th>
              <th scope="col">Credits per success</th>
              <th scope="col">When the debit happens</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Standard (SD)</th>
              <td>5 credits</td>
              <td rowSpan={3}>
                Only on a durable <code>generation_succeeded</code> result.
                Failed, timed-out, rejected, moderation-rejected,
                blocked-at-output, deleted, and cancelled-before-provider
                jobs do <strong>not</strong> debit credits.
              </td>
            </tr>
            <tr>
              <th scope="row">High (HD)</th>
              <td>10 credits</td>
            </tr>
            <tr>
              <th scope="row">High premium (HD-premium)</th>
              <td>20 credits</td>
            </tr>
          </tbody>
        </table>
        <p className="block-body">
          The credit grant at purchase equals <code>advertised maximum SD
          restorations × 5</code> — so a 15-credit Small Pack covers exactly
          three SD restorations end-to-end. The advertised "Up to N"
          number is the all-SD count; a mixed SD + HD + HD-premium workload
          uses credits faster and yields fewer total restorations. That is by
          design, not a defect.
        </p>
        <ul className="charges-list">
          <li>
            <strong>Idempotent by <code>job_id</code>.</strong> A retry that
            creates a new <code>job_id</code> and reaches a durable{' '}
            <code>generation_succeeded</code> is a new debit event; a retry
            that fails never debits.
          </li>
          <li>
            <strong>Zero-debit on failure.</strong> Failed, timed-out,
            rejected (input moderation), moderation-rejected,
            blocked-at-output, and cancelled-before-provider jobs do not
            debit credits and do not consume the free trial.
          </li>
          <li>
            <strong>No charge on download.</strong> Re-downloading the same
            output or regenerating its signed URL does <strong>not</strong>{' '}
            debit again.
          </li>
          <li>
            <strong>Monthly refreshes.</strong> Starter and Standard monthly
            plan credits refresh every 30 days. Unused credits do not roll
            over.
          </li>
        </ul>
      </section>

      {/* WHAT YOU GET ───────────────────────────────────────────────────── */}
      <section className="block block-whatyouget" aria-labelledby="pricing-what-h2" data-block="what-you-get">
        <h2 id="pricing-what-h2" className="block-h2">What you get</h2>
        <ul>
          <li>
            One free preview per network address, no sign-up, up to 1024px
            with a small watermark. The free preview is one-time only and
            does not refresh on any weekly, monthly, or recurring cadence.
          </li>
          <li>
            SD (5 credits), HD (10 credits), and HD-premium (20 credits)
            output choices from any paid plan. HD and HD-premium outputs
            use more credits per generation than SD outputs.
          </li>
          <li>
            Compare before / after; download without watermark on paid
            plans. Re-downloads and signed-URL regeneration never debit
            credits (idempotent by <code>job_id</code>).
          </li>
          <li>
            Failed or rejected jobs are <strong>never</strong> charged and
            do not consume the free preview.
          </li>
          <li>
            Monthly plans refresh every 30 days. Unused monthly credits do
            not roll over. One-time pack credits last until used or
            expired per Terms. Pack credits expire 12 months after a durable
            Remaining Pack credits expire 12 months after a successful grant;
                        subscriptions are excluded. Unused eligible credits follow the
                        pro-rata refund pathway.
          </li>
        </ul>
      </section>

      {/* WHAT'S NOT IN SCOPE ────────────────────────────────────────────── */}
      <section className="block block-notinscope" aria-labelledby="pricing-not-h2" data-block="what-not-in-scope">
        <h2 id="pricing-not-h2" className="block-h2">What&apos;s not in scope</h2>
        <ul>
          <li>
            The Service is best-effort restoration, not a forensic, ID,
            legal, or immigration tool.
          </li>
          <li>The largest planned tier is Standard Monthly at 250 credits per 30 days.</li>
          <li>
            No business / enterprise tier today; contact us if you need
            bulk processing for a project.
          </li>
          <li>AI restoration may add plausible details not in the original.</li>
        </ul>
      </section>

      {/* BUSINESS / BULK ────────────────────────────────────────────────── */}
      <section className="block block-business" aria-labelledby="pricing-biz-h2" data-block="business-waitlist">
        <h2 id="pricing-biz-h2" className="block-h2">Business or bulk?</h2>
        <p className="block-body">
          Business and enterprise plans are not part of the current release.
          If you have a project that needs more than 250 credits per 30
          days, contact us and we will add you to the waitlist.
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
