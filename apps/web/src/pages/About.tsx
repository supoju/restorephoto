import * as React from 'react';
import { PRODUCT_FACTS } from '@/lib/product-facts';
export function AboutPage() {
  return <>
    <section className="page-hero page-hero-about" aria-labelledby="about-h1" data-block="hero"><h1 id="about-h1" className="page-h1">About RestorePhoto</h1><p className="page-subhead">A fresh look at the photos that connect us.</p></section>
    <section className="block" aria-labelledby="about-what-h2" data-block="what-it-is"><h2 id="about-what-h2" className="block-h2">Made for familiar faces</h2><p>RestorePhoto is an AI photo restoration tool for old portraits and faded or softly focused faces in family photos. Upload a photo, compare the restored version with your original, and download the result you want to keep.</p><p>Start with a wedding portrait, a childhood snapshot, or a face from your family album. You do not need to learn a complex photo editor.</p></section>
    <section className="block" aria-labelledby="about-free-h2"><h2 id="about-free-h2" className="block-h2">Start with a free restoration</h2><p>{PRODUCT_FACTS.freeLogin}</p><p>{PRODUCT_FACTS.freeCycle}</p><p>{PRODUCT_FACTS.freeSize}</p><a href="/#restore-photo" className="hero-cta">Try a free restoration</a></section>
    <section className="block" aria-labelledby="about-plans-h2"><h2 id="about-plans-h2" className="block-h2">For one photo or a larger project</h2><p>{PRODUCT_FACTS.billing}</p><p><a href="/pricing/">See current plans and restoration counts</a>.</p></section>
    <section className="block" aria-labelledby="about-control-h2" data-block="how-operated"><h2 id="about-control-h2" className="block-h2">Your photos, your choice</h2><p>Compare before downloading and use Delete to remove stored photos and results. Photos are processed by third-party services; see <a href="/privacy/">Privacy</a> for retention and provider details.</p><p>{PRODUCT_FACTS.caution} See <a href="/faq/">FAQ</a> and <a href="/terms/">Terms</a> for detailed limits, or <a href="/contact/">contact us</a> for help.</p></section>
  </>;
}
export default AboutPage;
