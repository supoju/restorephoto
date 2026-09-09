// R10 protected consumer catalog. Commercial reopening requires a separate review.
import * as React from 'react';
import { FAQ_PRICING } from '@/lib/page-meta';
import { CATALOG_TIERS, PRICING_COPY } from '@/lib/pricing-copy';
import { FetchLike } from '@/lib/api-client';
import { useServiceGuard } from '@/lib/service-guard';


export interface PricingPageProps { apiFetcher?: FetchLike }

function PolicyText({ text }: { text: string }) {
  return <>{text.split(/\b(Refund|Terms)\b/g).map((part, i) =>
    part === 'Refund' || part === 'Terms'
      ? <a key={i} href={`/${part.toLowerCase()}/`}>{part}</a> : part
  )}</>;
}

export function PricingPage({ apiFetcher }: PricingPageProps = {}) {
  const { guard, loaded } = useServiceGuard(apiFetcher);
  const [returned, setReturned] = React.useState<string | null>(null);
  React.useEffect(() => {
    setReturned(new URLSearchParams(window.location.search).get('checkout'));
  }, []);
  return <div className="pricing-consumer">
    <link rel="stylesheet" href="/assets/pricing-r10.css" />
    <section className="page-hero" aria-labelledby="pricing-h1" data-block="hero">
      <h1 id="pricing-h1" className="page-h1">Photo restoration plans, explained</h1>
      <p className="page-subhead" data-testid="pricing-safehat">{PRICING_COPY['page.intro']}</p>
      <div className="pricing-service-status" role="status" data-guard-loaded={String(loaded)}>
        {(!guard || !guard.checkout_paused || !guard.provider_submit_paused) && <p>{PRICING_COPY['status.unverified']}</p>}
        {guard?.checkout_paused && <p>{PRICING_COPY['status.checkout_paused']}</p>}
        {guard?.provider_submit_paused && <p>{PRICING_COPY['status.restoration_paused']}</p>}
        <a href="/contact/" className="hero-cta hero-cta-secondary">Get help with your plan</a>
      </div>
      {(returned === 'success' || returned === 'cancel') && <p className="pricing-return" role="status" data-testid="checkout-status">
        {returned === 'success'
          ? 'You have returned from checkout. This page cannot yet confirm your payment or credits. Contact support before purchasing again.'
          : 'You left checkout. If you are unsure whether a payment completed, contact support before trying again.'}
        {' '}<a href="/contact/">Contact support</a>
      </p>}
    </section>
    <section className="block" aria-labelledby="pricing-tiers-h2" data-block="tiers-stage1" data-catalog="stage-1-frozen-v1">
      <h2 id="pricing-tiers-h2" className="block-h2">Plans at a glance</h2>
      <div className="pricing-card-grid" data-testid="stage1-tier-grid">
        {CATALOG_TIERS.map(tier => <article key={tier.slug} className="pricing-plan" data-slug={tier.slug} data-cadence={tier.cadence} data-testid={`tier-card-${tier.slug}`}>
          <h3 className="tier-name">{tier.name}</h3>
          <p className="pricing-price">{tier.priceLabel}</p>
          <p className="pricing-audience">{tier.audience}</p>
          {tier.paragraphs.map((text, i) => <p key={i}><PolicyText text={text} /></p>)}
          <a href="/contact/" className="hero-cta hero-cta-secondary pricing-plan-cta" data-testid={`tier-cta-${tier.slug}`}>{tier.cta}</a>
        </article>)}
      </div>
    </section>
    <section className="block" aria-labelledby="pricing-charges-h2" data-block="charges">
      <h2 id="pricing-charges-h2" className="block-h2">How credits work</h2>
      <p>{PRICING_COPY['rules.credits']}</p>
      <p><PolicyText text={PRICING_COPY['rules.money']} /></p>
    </section>
    <section className="block" aria-labelledby="pricing-save-h2">
      <h2 id="pricing-save-h2" className="block-h2">Save your result</h2>
      <p>{PRICING_COPY['rules.saving']}</p>
      <p><a href="/privacy/">Privacy</a></p>
    </section>
    <section className="block block-pricing-faq" aria-labelledby="pricing-faq-h2" data-block="pricing-FAQ">
      <h2 id="pricing-faq-h2" className="block-h2">Pricing questions</h2>
      <div className="faq-list">{FAQ_PRICING.map(q => <details key={q.name} className="faq-item">
        <summary className="faq-q">{q.name}</summary><p className="faq-a">{q.acceptedAnswer.text}</p>
      </details>)}</div>
    </section>
    <section className="block" aria-labelledby="pricing-help-h2">
      <h2 id="pricing-help-h2" className="block-h2">Get help with your plan</h2>
      <div className="pricing-help-actions"><a href="/contact/" className="hero-cta hero-cta-secondary">Get help with your plan</a>
        <a href="/refund/" className="hero-cta hero-cta-secondary">Read refund terms</a></div>
    </section>
  </div>;
}
export default PricingPage;