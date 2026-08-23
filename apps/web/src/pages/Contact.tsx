// Contact page + form. Per docs/copy/site-copy-freeze.md §4.6.
// Frozen contract: topic list + image-attachment policy + deletion-request
// copy. Image attachments disabled. availableLanguage = ["en"] only.
//
// Stage 10-R1 — private-preview honesty:
//   - the Contact form is rendered for review (frozen text, fields visible)
//     but is NOT connected in this private preview.
//   - a visible notice tells the reviewer no message will be sent.
//   - form fields and submit are disabled so there is no reachable
//     submitted/success state.
//   - there is no setTimeout / fake-network success path. Stripe, email,
//     Contact API and any external service are not wired.

import * as React from 'react';
import { contactMeta } from '@/lib/page-meta';

const TOPICS = [
  'Support',
  'Refund',
  'Deletion request',
  'Abuse report',
  'Copyright / privacy complaint'
] as const;
type Topic = typeof TOPICS[number];

export function ContactPage() {
  // Form state is captured locally only. No submission ever leaves the page.
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [topic, setTopic] = React.useState<Topic>(TOPICS[0]);
  const [message, setMessage] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);

  // No-op handler: in the disabled private preview the form cannot be
  // submitted. We still call preventDefault if a user reaches it via dev
  // tools so the page does not navigate away.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  };

  return (
    <>
      <section className="page-hero page-hero-contact" aria-labelledby="contact-h1" data-block="hero">
        <h1 id="contact-h1" className="page-h1">Contact {'{Brand}'}</h1>
        <p className="page-subhead">
          Reach us for support, refund questions, abuse reports, and data
          deletion requests. The Contact form does not accept image attachments.
        </p>
      </section>

      {/* PRIVATE-PREVIEW NOTICE — form not connected ──────────────────── */}
      <section className="block block-contact-disabled" data-block="contact-disabled-notice">
        <p
          className="page-stub-marker"
          data-testid="contact-disconnected-notice"
          role="note"
        >
          The Contact form is not connected in this private preview. No
          message will be sent, no email is delivered, and no record of
          your input is stored. The form below is shown for layout and
          copy review only.
        </p>
      </section>

      <section className="block block-contact-topics" aria-labelledby="contact-topics-h2" data-block="topics">
        <h2 id="contact-topics-h2" className="block-h2">What you can reach us about</h2>
        <ul>
          <li>General support questions</li>
          <li>Refund and billing questions (see <a href="/refund">Refund</a> first)</li>
          <li>Data deletion requests (your photo, your result, your account)</li>
          <li>Abuse reports (without sending the image through this form)</li>
          <li>Copyright or privacy complaints</li>
        </ul>
      </section>

      <section className="block block-contact-reach" aria-labelledby="contact-reach-h2" data-block="reach-us">
        <h2 id="contact-reach-h2" className="block-h2">How to reach us</h2>
        <ul>
          <li>Email: <code>{'{privacy-contact-pending-Owner}'}</code></li>
          <li>Form: the support form below (no image attachments)</li>
          <li>For law-enforcement requests, follow the process in the <a href="/privacy">Privacy Policy</a></li>
        </ul>
      </section>

      <section className="block block-contact-deletion" aria-labelledby="contact-deletion-h2" data-block="deletion-requests">
        <h2 id="contact-deletion-h2" className="block-h2">Deletion requests</h2>
        <p>
          Use this form to request deletion of your uploaded photo, generated
          result, account, or all of the above. We honor verified deletion
          requests in line with the Privacy Policy. For verified CSAM or
          apparent-minor concerns, the Privacy Policy describes a separate
          restricted handling process; do not send those through this form.
        </p>
      </section>

      <section className="block block-contact-noimages" aria-labelledby="contact-noimages-h2" data-block="no-images-form">
        <h2 id="contact-noimages-h2" className="block-h2">What we will not do over this form</h2>
        <ul>
          <li>We will not process images through this form. Image attachments are disabled.</li>
          <li>We will not start a refund over chat. Refund requests use the <a href="/refund">Refund policy</a>.</li>
        </ul>
      </section>

      <section className="block block-contact-form" aria-labelledby="contact-form-h2" data-block="form-fields">
        <h2 id="contact-form-h2" className="block-h2">Send a message</h2>
        {/*
          Fieldset + legend is the cleanest way to disable every control in
          the form as a group: <fieldset disabled> disables every nested
          form control in one shot, so no individual control can produce a
          submitted/success path. The legend tells assistive tech why.
        */}
        <form className="contact-form" onSubmit={onSubmit} noValidate>
          {/*
            Two layers of defense so submission is not reachable in any
            runtime:
              1. <fieldset disabled> cascades `disabled` to descendants
                 in real browsers (and is the semantic, accessible way
                 to disable a group).
              2. Every individual control also carries `disabled` and
                 `aria-disabled="true"`, so SSR markup and runtimes
                 that don't honor the fieldset cascade (jsdom) still
                 cannot produce a submitted state. No timer, no fake
                 success — onSubmit is a no-op even if a developer
                 enables controls via devtools.
          */}
          <fieldset
            className="contact-fieldset"
            disabled
            aria-disabled="true"
            data-testid="contact-fieldset"
          >
            <legend className="contact-fieldset-legend">
              Form disabled in private preview
            </legend>
            <div className="form-row">
              <label htmlFor="contact-name">Your name (optional)</label>
              <input
                id="contact-name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                autoComplete="name"
                disabled
                aria-disabled="true"
              />
            </div>
            <div className="form-row">
              <label htmlFor="contact-email">Email (required)</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled
                aria-disabled="true"
              />
            </div>
            <div className="form-row">
              <label htmlFor="contact-topic">Topic</label>
              <select
                id="contact-topic"
                name="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as Topic)}
                disabled
                aria-disabled="true"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label htmlFor="contact-message">Message (required; ≤ 2000 chars; text only)</label>
              <textarea
                id="contact-message"
                name="message"
                required
                maxLength={2000}
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled
                aria-disabled="true"
              />
            </div>
            <div className="form-row form-row-checkbox">
              <label htmlFor="contact-confirm">
                <input
                  id="contact-confirm"
                  name="confirm"
                  type="checkbox"
                  required
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled
                  aria-disabled="true"
                />
                I confirm the information above is accurate.
              </label>
            </div>
            <div className="form-actions">
              <button
                type="submit"
                className="hero-cta hero-cta-primary"
                disabled
                aria-disabled="true"
              >
                Send message
              </button>
            </div>
            <p className="form-helper">We share only what is needed to respond. See <a href="/privacy">Privacy</a>.</p>
          </fieldset>
        </form>
      </section>
    </>
  );
}

export default ContactPage;