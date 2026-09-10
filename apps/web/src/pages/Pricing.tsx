// R11 protected compact pricing catalog. Commercial reopening requires review.
import * as React from 'react';
import { FAQ_PRICING } from '@/lib/page-meta';
import { CATALOG_TIERS, FREE_PREVIEW, PRICING_COPY, PricingGroup } from '@/lib/pricing-copy';
import { FetchLike } from '@/lib/api-client';
import { useServiceGuard } from '@/lib/service-guard';

export interface PricingPageProps { apiFetcher?: FetchLike }

function PolicyText({ text }: { text: string }) {
  return <>{text.split(/\b(Refund|Terms)\b/g).map((part, i) =>
    part === 'Refund' || part === 'Terms' ? <a key={i} href={`/${part.toLowerCase()}/`}>{part}</a> : part
  )}</>;
}

function GuardMessage({ checkoutPaused, restorationPaused }: { checkoutPaused?: boolean; restorationPaused?: boolean }) {
  if (checkoutPaused && restorationPaused) return <p>{PRICING_COPY.statusBothPaused}</p>;
  if (checkoutPaused) return <p>{PRICING_COPY.statusCheckoutPaused}</p>;
  if (restorationPaused) return <p>{PRICING_COPY.statusRestorationPaused}</p>;
  return <p>{PRICING_COPY.statusUnverified}</p>;
}

export function PricingPage({ apiFetcher }: PricingPageProps = {}) {
  const { guard, loaded } = useServiceGuard(apiFetcher);
  const [group, setGroup] = React.useState<PricingGroup>('one_time');
  const [returned, setReturned] = React.useState<string | null>(null);
  const groups: PricingGroup[] = ['one_time', 'monthly'];
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const cards = CATALOG_TIERS.filter((tier) => tier.group === group);
  React.useEffect(() => { setReturned(new URLSearchParams(window.location.search).get('checkout')); }, []);
  const selectGroup = (nextGroup: PricingGroup, moveFocus = false) => {
    setGroup(nextGroup);
    if (moveFocus) {
      const nextIndex = groups.indexOf(nextGroup);
      window.requestAnimationFrame(() => tabRefs.current[nextIndex]?.focus());
    }
  };
  const moveGroup = (direction: -1 | 1) => {
    const current = groups.indexOf(group);
    selectGroup(groups[(current + direction + groups.length) % groups.length], true);
  };

  return <div className="pricing-consumer">
    <link rel="stylesheet" href="/assets/pricing-r10.css" />
    <section className="page-hero pricing-hero" aria-labelledby="pricing-h1" data-block="hero">
      <h1 id="pricing-h1" className="page-h1">Photo restoration pricing, at a glance</h1>
      <p className="page-subhead">{PRICING_COPY.heroSubhead}</p>
      <p className="page-safehat" data-testid="pricing-safehat">{PRICING_COPY.safety}</p>
      <div className="pricing-service-status" role="status" data-guard-loaded={String(loaded)}>
        <GuardMessage checkoutPaused={guard?.checkout_paused} restorationPaused={guard?.provider_submit_paused} />
        <a href="/contact/" className="hero-cta hero-cta-secondary">Get help with your plan</a>
      </div>
      {(returned === 'success' || returned === 'cancel') && <p className="pricing-return" role="status" data-testid="checkout-status">
        {returned === 'success' ? 'You have returned from checkout. This page cannot yet confirm your payment or credits. Contact support before purchasing again.' : 'You left checkout. If you are unsure whether a payment completed, contact support before trying again.'}
        {' '}<a href="/contact/">Contact support</a>
      </p>}
    </section>

    <section className="block pricing-offers" aria-labelledby="pricing-tiers-h2" data-block="tiers-r11" data-catalog="r11-compact-v1">
      <div className="pricing-free-entry" data-testid="tier-card-free_one_time_trial">
        <div><strong>{FREE_PREVIEW.name}</strong><span>{FREE_PREVIEW.priceLabel} · {FREE_PREVIEW.photoCountLabel}</span></div>
        <a href="/contact/" className="pricing-free-cta" data-testid="tier-cta-free_one_time_trial">{FREE_PREVIEW.cta}</a>
      </div>
      <h2 id="pricing-tiers-h2" className="block-h2">Plans at a glance</h2>
      <div className="pricing-group-tabs" role="tablist" aria-label="Plan type" aria-orientation="horizontal">
        {groups.map((value, index) => <button key={value} ref={(element) => { tabRefs.current[index] = element; }} type="button" role="tab" aria-selected={group === value} tabIndex={group === value ? 0 : -1} aria-controls={`pricing-group-${value}`} id={`pricing-tab-${value}`}
          onClick={() => selectGroup(value)} onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') { event.preventDefault(); moveGroup(-1); }
            if (event.key === 'ArrowRight') { event.preventDefault(); moveGroup(1); }
            if (event.key === 'Home') { event.preventDefault(); selectGroup(groups[0], true); }
            if (event.key === 'End') { event.preventDefault(); selectGroup(groups[groups.length - 1], true); }
          }}>
          {value === 'one_time' ? 'One-time packs' : 'Monthly plans'}
        </button>)}
      </div>
      <div className="pricing-card-grid" id={`pricing-group-${group}`} role="tabpanel" aria-labelledby={`pricing-tab-${group}`} data-testid="stage1-tier-grid">
        {cards.map((tier) => <article key={tier.slug} className="pricing-plan" data-slug={tier.slug} data-cadence={tier.cadence} data-testid={`tier-card-${tier.slug}`}>
          <h3 className="tier-name">{tier.name}</h3>
          <p className="pricing-price">{tier.priceLabel}</p>
          <p className="pricing-photo-count">{tier.photoCountLabel}</p>
          <p className="pricing-audience">{tier.audience}</p>
          <ul>{tier.points.map((point) => <li key={point}>{point}</li>)}</ul>
          <a href="/contact/" className="hero-cta hero-cta-secondary pricing-plan-cta" data-testid={`tier-cta-${tier.slug}`}>{tier.cta}</a>
        </article>)}
      </div>
    </section>

    <section className="block pricing-rules" aria-labelledby="pricing-charges-h2" data-block="charges">
      <details open><summary id="pricing-charges-h2" className="block-h2">How credits work</summary>
        <ul>{CATALOG_TIERS.map((tier) => <li key={tier.slug}><strong>{tier.name}:</strong> {tier.creditsLabel}.</li>)}</ul>
        {PRICING_COPY.sharedRules.map((rule) => <p key={rule}><PolicyText text={rule} /></p>)}
      </details>
    </section>
    <section className="block block-pricing-faq" aria-labelledby="pricing-faq-h2" data-block="pricing-FAQ">
      <h2 id="pricing-faq-h2" className="block-h2">Pricing questions</h2>
      <div className="faq-list">{FAQ_PRICING.map((q) => <details key={q.name} className="faq-item"><summary className="faq-q">{q.name}</summary><p className="faq-a">{q.acceptedAnswer.text}</p></details>)}</div>
    </section>
    <section className="block" aria-labelledby="pricing-help-h2"><h2 id="pricing-help-h2" className="block-h2">Get help with your plan</h2><div className="pricing-help-actions"><a href="/contact/" className="hero-cta hero-cta-secondary">Get help with your plan</a><a href="/refund/" className="hero-cta hero-cta-secondary">Read refund terms</a></div></section>
  </div>;
}
export default PricingPage;