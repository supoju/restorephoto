// Privacy page. Body is the verbatim text of docs/compliance/legal/privacy-draft.md §1-14.
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.3, the body
// is sourced from the typed `LEGAL_FREEZE.drafts.privacy.sections`
// (NOT from scraping Markdown at runtime). The build-time generator
// `apps/web/scripts/generate-legal-freeze.mjs` emits the typed copy
// into `apps/web/src/lib/legal-freeze.generated.ts` and pins the
// whole-JSON SHA-256 against the source freeze. The runtime trust
// gate `assertLegalFreezeEmbedded` (called below at module init) fails
// closed on any drift between the live source freeze and the typed
// artifact.
//
// Placeholder syntax in the body strings: substrings wrapped in {} (e.g.
// {Operator-Legal-Name}, {Jurisdiction}, {privacy-contact-pending-Owner},
// {legal-effective-date}, /contact, {min-age-pending-Owner-and-Legal}) are
// rendered as inline <code> elements for visual distinction via the shared
// LegalText helper. Plain prose is rendered as text. We never replace
// placeholders with concrete values — they stay literal pending Owner freeze
// per §2 of site-copy-freeze.md.

import * as React from 'react';
import {PlausibleFlowDisclosure} from '@/components/PlausibleFlowDisclosure';
import {ClarityDisclosure} from '@/components/ClarityDisclosure';
import {GoogleAnalyticsDisclosure} from '@/components/GoogleAnalyticsDisclosure';
import { privacyMeta, placeholderBrand } from '@/lib/page-meta';
import { LegalText } from '@/lib/legal-text';
import {
  LEGAL_FREEZE,
  assertLegalFreezeEmbedded
} from '@/lib/legal-freeze-trust';

const BRAND = placeholderBrand();

// Whole-artifact trust gate (§5.2 + §6.2): throws on any drift between the
// pinned whole-JSON SHA-256 and the live source freeze. Called at module
// init so the page fails closed before any HTML is emitted.
assertLegalFreezeEmbedded();

const SAFE_HAT_PRIVACY = `How ${BRAND} handles photos, accounts, and processing providers.`;

// Section list is the typed freeze, row-for-row. Each section renders as a
// <section> with the section title as H2 (level 2) and the typed blocks
// below. Block types: paragraph, list (ordered/unordered), table, code,
// blockquote. Headings and order are preserved by the freeze.
type FreezeBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; text: string }
  | {
      type: 'list';
      ordered: boolean;
      items: string[];
    }
  | {
      type: 'table';
      header: string[];
      rows: string[][];
    };
interface FreezeSection {
  id: string;
  level: string;
  number: string;
  title: string;
  blocks: FreezeBlock[];
}

const PRIVACY_DRAFT = LEGAL_FREEZE.drafts.privacy;
const EFFECTIVE_DATE_PLACEHOLDER = PRIVACY_DRAFT.effective_date_placeholder;
const SECTIONS: FreezeSection[] = PRIVACY_DRAFT.sections.map((s) => ({
  id: s.id,
  level: s.level,
  number: s.number,
  title: s.title,
  blocks: s.blocks as unknown as FreezeBlock[]
}));

function renderBlock(block: FreezeBlock, key: number): React.ReactNode {
  if (block.type === 'paragraph' || block.type === 'blockquote' || block.type === 'code') {
    return <LegalText key={key} text={block.text} className="legal-p" />;
  }
  if (block.type === 'list') {
    if (block.ordered) {
      return (
        <ol key={key} className="legal-ol">
          {block.items.map((it, i) => (
            <li key={i}><LegalText text={it} className="legal-p" /></li>
          ))}
        </ol>
      );
    }
    return (
      <ul key={key} className="legal-ul">
        {block.items.map((it, i) => (
          <li key={i}><LegalText text={it} className="legal-p" /></li>
        ))}
      </ul>
    );
  }
  if (block.type === 'table') {
    return (
      <table key={key} className="legal-table">
        <thead>
          <tr>
            {block.header.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}><LegalText text={cell} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  return null;
}

export function PrivacyPage() {
  return (
    <>
      <section className="page-hero page-hero-legal" aria-labelledby="privacy-h1" data-block="hero">
        <h1 id="privacy-h1" className="page-h1">Privacy Policy</h1>
        <p className="page-safehat">{SAFE_HAT_PRIVACY}</p>
        <p className="page-meta-line">
          Effective date: <code>{EFFECTIVE_DATE_PLACEHOLDER}</code>
        </p>
      </section>

      <ClarityDisclosure />
      <GoogleAnalyticsDisclosure />
      <PlausibleFlowDisclosure />
      <div className="legal-grid">
        <aside className="legal-toc" aria-label="Section navigation">
          <h2 className="legal-toc-heading">Contents</h2>
          <ol>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </aside>
        <div className="legal-body">
          {SECTIONS.map((s) => (
            <section
              key={`${s.number}-${s.id}`}
              id={s.id}
              className="legal-section"
              data-section-number={s.number}
            >
              <h2 className="legal-h2">{s.title}</h2>
              {s.blocks.map((b, i) => renderBlock(b, i))}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

export default PrivacyPage;
