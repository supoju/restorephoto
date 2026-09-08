import * as React from 'react';
import { LegalText } from '@/lib/legal-text';

export function CookiesPage() {
  return (
    <>
      <section className="page-hero page-hero-legal" aria-labelledby="cookies-h1" data-block="hero">
        <h1 id="cookies-h1" className="page-h1">Cookie Policy</h1>
        <p className="page-safehat">This page describes the session cookies used by RestorePhoto. It is not a promise that an email notice has been sent.</p>
      </section>
      <div className="legal-body legal-body-standalone">
        <section className="legal-section"><h2 className="legal-h2">Essential session cookies</h2><LegalText text="RestorePhoto uses a secure, HttpOnly, SameSite session cookie to bind authenticated requests, OAuth state, and account access. The cookie is required for sign-in and billing actions and is not used for advertising." className="legal-p" /></section>
        <section className="legal-section"><h2 className="legal-h2">Service providers</h2><LegalText text="Payments are processed by Stripe. Google processes sign-in data for Google OAuth. Uploaded photos are processed by FAL/OpenAI under the disclosures in the Privacy Policy. Provider tokens are not retained by RestorePhoto." className="legal-p" /></section>
        <section className="legal-section"><h2 className="legal-h2">Notice eligibility</h2><LegalText text="Where a pre-expiry notice is available, the system records eligibility and delivery attempts. An eligibility record is not evidence that an email was sent." className="legal-p" /></section>
      </div>
    </>
  );
}
export default CookiesPage;
