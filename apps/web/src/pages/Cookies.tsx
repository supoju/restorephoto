import * as React from 'react';
import { LegalText } from '@/lib/legal-text';

export function CookiesPage() {
  return (
    <>
      <section className="page-hero page-hero-legal" aria-labelledby="cookies-h1" data-block="hero">
        <h1 id="cookies-h1" className="page-h1">Cookie Policy</h1>
        <p className="page-safehat">How RestorePhoto uses session cookies and service information.</p>
      </section>
      <div className="legal-body legal-body-standalone">
        <section className="legal-section"><h2 className="legal-h2">Essential session cookies</h2><LegalText text="RestorePhoto uses a secure, HttpOnly, SameSite session cookie to bind authenticated requests, OAuth state, and account access. The cookie is required for sign-in and billing actions and is not used for advertising." className="legal-p" /></section>
        <section className="legal-section"><h2 className="legal-h2">Service providers</h2><LegalText text="Payments are processed by Stripe. Google processes sign-in data for Google OAuth. Uploaded photos are processed by FAL/OpenAI under the disclosures in the Privacy Policy. Provider tokens are not retained by RestorePhoto." className="legal-p" /></section>
        <section className="legal-section"><h2 className="legal-h2">Your choices</h2><LegalText text="You can remove cookies in your browser settings. Removing or blocking essential cookies can sign you out and prevent access to your session, photos, or billing actions. It does not delete server-side records or cancel a subscription; contact /contact for help." className="legal-p" /></section>
        <section className="legal-section"><h2 className="legal-h2">Service measurement</h2><LegalText text="We use limited usage and error information to understand how the service is used. Traffic sources may be recorded as a broad category or referring website, without private photo links or photo contents. See /privacy for processing and retention details." className="legal-p" /></section>
      </div>
    </>
  );
}
export default CookiesPage;
