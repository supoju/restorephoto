// Contact page + form. Per docs/copy/site-copy-freeze.md §4.6.
// Frozen contract: topic list + image-attachment policy + deletion-request
// copy. Image attachments disabled. availableLanguage = ["en"] only.
//
//
// Stage 11C-FE — wired same-origin /api/contact slice.
//
// The Contact form now POSTs to `/api/contact` through the shared
// api-client (which attaches the Idempotency-Key automatically and
// transparently retries once on 401 via /api/session/start). The
// form is text-only — no image/file attachment is rendered or sent.
// Accessible loading / success / error states are emitted via aria-live
// regions so assistive tech picks up the transition.
//
// There is NO setTimeout / fake-network-success path; the only success
// state is the 202 response from the server with a `request_id`. The
// Stage 10-R1 "not connected in this private preview" notice is gone
// — the form is genuinely wired and the UI surfaces real server
// responses.
//
// Stage 12B-R3: `{Brand}` resolved to `RestorePhoto` (H1) and the
// hard-coded `{privacy-contact-pending-Owner}` literal in the "How
// to reach us" bullet is resolved to `support@restorephoto.org` per
// Owner decision (the single public contact mailbox is
// support@restorephoto.org only — no separate `privacy@` / `legal@` /
// `billing@` alias is published or accepted). See
// docs/compliance/stage-12b-r3-owner-decision-sync.md.
//
// Stage 1 R10 (2026-09-02 — support-mail smoke closeout): the prior
// "email routing is NOT yet active" and "until Owner records an
// inbound-delivery smoke test" disclaimers are REMOVED. The "How to
// reach us" bullet now states that Cloudflare Email Routing to
// `support@restorephoto.org` is operational and smoke-verified
// (Owner-performed inbound smoke on 2026-09-02; Cloudflare MX/DKIM
// resolve), and that the form below is an additional active route.
// No private Gmail address is published anywhere on this page.
// See docs/compliance/stage-1-paid-test-and-support-readiness.md §5.
//
// Sole authorities for this page:
//   - docs/pricing/stage-1-pricing-and-entitlement-contract.md (catalog)
//   - docs/gates/stage-1-pricing-compliance-manual-acceptance-2026-09-02.md
//   - docs/copy/legal-public-content-freeze.json (legal surface)

import * as React from 'react';
import { contactMeta } from '@/lib/page-meta';
import { withSession, ApiFetchResult, FetchLike } from '@/lib/api-client';

const TOPICS = [
  'Support',
  'Refund',
  'Deletion request',
  'Abuse report',
  'Copyright / privacy complaint'
] as const;
type Topic = typeof TOPICS[number];

export interface ContactPageProps {
  /**
   * Override the fetcher used by the api-client (test-only).
   * Production callers leave this undefined and the shared client
   * falls back to global fetch.
   */
  apiFetcher?: FetchLike;
}

type SubmitState =
  | { phase: 'idle' }
  | { phase: 'submitting' }
  | { phase: 'success'; requestId: string }
  | { phase: 'error'; code: string; message: string };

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

function mapContactError(result: ApiFetchResult): { code: string; message: string } {
  if (result.kind === 'network_error') {
    return {
      code: 'NETWORK_ERROR',
      message:
        'We could not reach the contact service. Please check your connection and try again.'
    };
  }
  if (result.kind === 'error') {
    const env = result.envelope;
    if (env?.error_code === 'MESSAGE_TOO_LONG') {
      return {
        code: 'MESSAGE_TOO_LONG',
        message: 'Your message exceeds the 2000-character limit. Please shorten it and try again.'
      };
    }
    if (env?.error_code === 'RATE_LIMITED') {
      return {
        code: 'RATE_LIMITED',
        message: 'You have sent too many messages recently. Please wait and try again later.'
      };
    }
    return {
      code: env?.error_code || 'CONTACT_FAILED',
      message: env
        ? `Your message could not be sent right now. (${env.error_code})`
        : 'Your message could not be sent right now. Please try again.'
    };
  }
  return { code: 'UNKNOWN_ERROR', message: 'Your message could not be sent right now.' };
}

export function ContactPage({ apiFetcher }: ContactPageProps = {}) {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [topic, setTopic] = React.useState<Topic>(TOPICS[0]);
  const [message, setMessage] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [submit, setSubmit] = React.useState<SubmitState>({ phase: 'idle' });

  // The submit handler prevents default, runs client-side validation,
  // and posts to /api/contact via the shared api-client. Every
  // transition is announced through the aria-live region below.
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submit.phase === 'submitting') return;
    // Client-side validation: email is required + non-empty, message is
    // required + non-empty, consent must be checked. The api-client
    // will also surface server-side validation as an error envelope.
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    if (!trimmedEmail || !trimmedMessage || !confirmed) {
      setSubmit({
        phase: 'error',
        code: 'VALIDATION_FAILED',
        message:
          'Please fill in your email, message, and confirm the information is accurate.'
      });
      return;
    }
    setSubmit({ phase: 'submitting' });
    const fetcher = resolveFetcher(apiFetcher);
    const result = await withSession(fetcher, '/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        topic,
        name: name.trim() || null,
        email: trimmedEmail,
        message: trimmedMessage,
        confirm: confirmed
      })
    });
    if (result.kind === 'ok') {
      const body = (result.body as { request_id?: string }) || {};
      if (!body.request_id) {
        setSubmit({
          phase: 'error',
          code: 'BAD_RESPONSE',
          message:
            'The contact service returned an unexpected response. Please try again.'
        });
        return;
      }
      setSubmit({ phase: 'success', requestId: body.request_id });
      return;
    }
    setSubmit({ ...mapContactError(result), phase: 'error' });
  };

  // Submission locked once a success has been recorded. The form
  // remains visible (frozen text fields for review) but the submit
  // button switches to a "Send another message" reset path so a
  // visitor can compose a second message without reloading.
  const onReset = () => {
    setName('');
    setEmail('');
    setMessage('');
    setConfirmed(false);
    setTopic(TOPICS[0]);
    setSubmit({ phase: 'idle' });
  };

  const isSubmitting = submit.phase === 'submitting';

  return (
    <>
      <section className="page-hero page-hero-contact" aria-labelledby="contact-h1" data-block="hero">
        <h1 id="contact-h1" className="page-h1">Contact RestorePhoto</h1>
        <p className="page-subhead">
          Reach us for support, refund questions, abuse reports, and data
          deletion requests. The Contact form does not accept image attachments.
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
        <ul data-testid="contact-reach-list">
          <li>
            <a href="mailto:support@restorephoto.org" data-testid="contact-mailbox-link">support@restorephoto.org</a>
            {' '}— the single public contact mailbox for every category
            (support, privacy, legal, billing, deletion, takedown). Cloudflare
            Email Routing to this mailbox is <strong>operational and
            smoke-verified</strong> (inbound-delivery smoke performed by the
            Owner on 2026-09-02; Cloudflare MX/DKIM records resolve). No
            operator Gmail is published.
          </li>
          <li>Form: the support form below (no image attachments).</li>
          <li>
            Authenticated users can start live Stripe Checkout. Server availability is confirmed at request time; checkout may fail or be unavailable. The four offers are Small Pack ($4.99 one-time, 15 credits), Family Pack ($14.99 one-time, 75 credits), Starter Monthly ($7.99/month, 60 credits), and Standard Monthly ($14.99/month, 250 credits).
          </li>
          <li>For law-enforcement requests, follow the process in the <a href="/privacy">Privacy Policy</a>.</li>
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
        <form className="contact-form" onSubmit={onSubmit} noValidate aria-describedby="contact-status">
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
              disabled={isSubmitting}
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
              disabled={isSubmitting}
              aria-invalid={submit.phase === 'error' && submit.code === 'VALIDATION_FAILED' ? true : undefined}
            />
          </div>
          <div className="form-row">
            <label htmlFor="contact-topic">Topic</label>
            <select
              id="contact-topic"
              name="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value as Topic)}
              disabled={isSubmitting}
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
              disabled={isSubmitting}
              aria-invalid={submit.phase === 'error' && submit.code === 'MESSAGE_TOO_LONG' ? true : undefined}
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
                disabled={isSubmitting}
              />
              I confirm the information above is accurate.
            </label>
          </div>
          <div className="form-actions">
            <button
              type="submit"
              className="hero-cta hero-cta-primary"
              data-testid="contact-submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? 'Sending…' : 'Send message'}
            </button>
          </div>
          <p className="form-helper">We share only what is needed to respond. See <a href="/privacy">Privacy</a>.</p>
          {/* Live region: every submit-state transition is announced here
              so assistive tech picks it up without scrolling. */}
          <div
            id="contact-status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="contact-status"
            data-testid="contact-status"
          >
            {submit.phase === 'submitting' && (
              <p data-testid="contact-loading">Sending your message…</p>
            )}
            {submit.phase === 'success' && (
              <p data-testid="contact-thanks">
                Thanks — we received your message. (Reference: {submit.requestId})
              </p>
            )}
            {submit.phase === 'error' && (
              <p data-testid="contact-error" className="contact-status-error">
                {submit.message} (Reference code: {submit.code})
              </p>
            )}
          </div>
        </form>
        {submit.phase === 'success' && (
          <p className="contact-after-success">
            <button
              type="button"
              className="hero-cta hero-cta-secondary"
              data-testid="contact-reset"
              onClick={onReset}
            >
              Send another message
            </button>
          </p>
        )}
      </section>
    </>
  );
}

export default ContactPage;