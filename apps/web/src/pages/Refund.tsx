// Refund page. Per docs/copy/stage-09-unified-repair-copy-contract.md §5.5
// (R3), the body is sourced from the typed
// `LEGAL_FREEZE.drafts.refund.sections` — replacing the prior 7-section
// simplification. The build-time generator emits the typed copy and
// pins the whole-JSON SHA-256; `assertLegalFreezeEmbedded` (called
// below at module init) fails closed on any drift.

import * as React from 'react';
import { refundMeta } from '@/lib/page-meta';
import { LegalText } from '@/lib/legal-text';
import {
  LEGAL_FREEZE,
  assertLegalFreezeEmbedded
} from '@/lib/legal-freeze-trust';

assertLegalFreezeEmbedded();

const SAFE_HAT_REFUND =
  'Definitive failures and safety rejections do not use credits. Credits for unresolved or reconciling jobs remain held until the outcome is confirmed. AI restoration may add plausible details not in the original. The Service is not for ID, legal, immigration, or forensic use.';

type FreezeBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; header: string[]; rows: string[][] };
interface FreezeSection {
  id: string;
  level: string;
  number: string;
  title: string;
  blocks: FreezeBlock[];
}

const REFUND_DRAFT = LEGAL_FREEZE.drafts.refund;
const EFFECTIVE_DATE_PLACEHOLDER = REFUND_DRAFT.effective_date_placeholder;
const SECTIONS: FreezeSection[] = REFUND_DRAFT.sections.map((s) => ({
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

export function RefundPage() {
  return (
    <>
      <section className="page-hero page-hero-legal" aria-labelledby="refund-h1" data-block="hero">
        <h1 id="refund-h1" className="page-h1">Refund Policy</h1>
        <p className="page-safehat">{SAFE_HAT_REFUND}</p>
        <p className="page-meta-line">
          Effective date: <code>{EFFECTIVE_DATE_PLACEHOLDER}</code>
        </p>
      </section>

      <div className="legal-grid">
        <aside className="legal-toc" aria-label="Section navigation">
          <h2 className="legal-toc-heading">Contents</h2>
          <ol>
            {SECTIONS.map((s) => (
              <li key={`toc-${s.number}-${s.id}`}>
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

export default RefundPage;
