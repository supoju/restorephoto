// /faq noindex stub. Per docs/copy/site-copy-freeze.md §4.8 — the page is
// noindex today because its content is identical to /'s FAQ block. The body
// reuses the 10 Q&A from §4.1 Block 10 verbatim; the page is rendered as a
// standalone surface so future Copy re-opens can promote it to indexable
// without code changes (only the meta robots tag flips).

import * as React from 'react';
import { faqMeta, FAQ_HOME } from '@/lib/page-meta';

export function FaqPage() {
  return (
    <>
      <section className="page-hero page-hero-faq" aria-labelledby="faq-h1" data-block="hero">
        <h1 id="faq-h1" className="page-h1">Frequently asked questions</h1>
        <p className="page-safehat">
          AI restoration may add plausible details not in the original. The
          Service is not for ID, legal, immigration, or forensic use.
        </p>
        <p className="page-stub-marker">
          This page is a noindex stub. The FAQ block on the{' '}
          <a href="/">homepage</a> is the indexable surface; promotion to
          indexable requires a future Copy re-open that adds unique content.
        </p>
      </section>

      <section className="block block-faq-stub" aria-labelledby="faq-stub-h2" data-block="FAQ-body-reuse-from-home">
        <h2 id="faq-stub-h2" className="block-h2">Questions</h2>
        <div className="faq-list">
          {FAQ_HOME.map((q, i) => (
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

export default FaqPage;