// Shared safe renderer for legal / about body text.
//
// Purpose:
//   - Render four token kinds from the legal freeze as semantic
//     <code> or <strong> elements (no replacement values injected):
//       1) {placeholder-with-hyphens-and-digits}  → Owner-pending <code>
//       2) /path/segments                          → in-product paths <code>
//       3) `` `backtick-wrapped-identifier` ``     → inline-code <code>
//       4) **strong**                              → <strong> emphasis
//     This is the standard Markdown → HTML convention for (3) and (4).
//   - Plain prose is rendered as text. We never replace placeholders
//     with concrete values — they stay literal pending Owner freeze
//     per site-copy-freeze.md §2 and claims-and-forbidden-language.md §5.
//   - Malformed / unclosed delimiters (e.g. `unclosed or **oops)
//     stay as literal text. No HTML is ever produced via
//     `dangerouslySetInnerHTML` — the React tree is built from
//     string parts so injection is impossible.
//
// Source-of-truth placeholders are NEVER substituted with concrete values
// here — they stay literal pending Owner freeze per site-copy-freeze.md §2
// and docs/compliance/claims-and-forbidden-language.md §5.
//
// Stage 09E (R3 supersession): per
// docs/copy/stage-09-unified-repair-copy-contract.md §3.3 + §5.3-§5.5,
// Privacy / Terms / Refund render the typed JSON freeze verbatim. The
// freeze uses Markdown `` ` `` markers around required processor
// disclosures (`job_id`, `generation_succeeded`, `OpenAI
// omni-moderation-latest`, `fal-ai/codeformer`, etc.) AND `**bold**`
// markers for emphasis (`**not** persisted`, `**never**`, etc.). Both
// markers render as semantic HTML elements so the inner text is verbatim
// from the freeze while no raw delimiter characters reach the rendered HTML.

import * as React from 'react';

// Token order matters: alternation is consumed left-to-right inside one
// global regex pass.
//
//   (1) `backtick-wrapped body`     — Markdown inline-code. Inner body
//                                     becomes the inner text of a single
//                                     <code> element (backticks stripped).
//                                     We do NOT re-segment the inner body
//                                     for `{...}` / `/path` to avoid
//                                     nesting <code> elements.
//   (2) **strong-wrapped body**     — Markdown bold. Inner body becomes
//                                     the inner text of a single <strong>.
//                                     Inner body may contain `` `...` ``
//                                     inline-code; we re-segment the inner
//                                     body so backticks inside strong still
//                                     become <code> children.
//   (3) {placeholder-with-hyphens}  — Owner-pending placeholder.
//   (4) /path/segments              — in-product paths like /contact.
//
// All four alternatives use non-overlapping character classes so the regex
// engine never produces ambiguity. Malformed inputs (unclosed delimiters)
// simply do not match — the original literal characters remain in the
// output as text.
//
// Inner-body token regex used for the strong re-segmentation. Backticks
// render as <code>; we deliberately do NOT support `{...}` / `/path`
// inside strong bodies because that would nest <code> elements; in
// practice the freeze does not place placeholders or paths inside a
// `**strong**` emphasis run.
const TOKEN_RE =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\{[A-Za-z0-9-]+\})|((\/[A-Za-z0-9._/-]+))/g;

const INNER_TOKEN_RE = /(`[^`\n]+`)/g;

export interface LegalTextProps {
  /** The body string. Markdown backticks around an identifier render
   *  as a <code> element wrapping the inner text (backticks stripped);
   *  `**bold**` renders as a <strong> element. No raw delimiters are
   *  emitted to the rendered HTML. */
  text: string;
  /** Optional extra class for the wrapper <p>. */
  className?: string;
}

function renderInlineCode(text: string, keyBase: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  INNER_TOKEN_RE.lastIndex = 0;
  let i = 0;
  while ((m = INNER_TOKEN_RE.exec(text)) !== null) {
    if (m.index > lastIndex) {
      nodes.push(text.slice(lastIndex, m.index));
    }
    nodes.push(
      <code key={`${keyBase}-ic-${i}`} className="legal-code legal-code-inline">
        {m[0].slice(1, -1)}
      </code>
    );
    lastIndex = m.index + m[0].length;
    i++;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function LegalText({ text, className }: LegalTextProps): React.ReactElement {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  // Reset state because TOKEN_RE is global.
  TOKEN_RE.lastIndex = 0;
  let i = 0;
  while ((match = TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const tok = match[0];
    if (tok.startsWith('`')) {
      // Strip the leading and trailing backtick; render the inner
      // identifier as a single <code> element. We do NOT re-segment the
      // inner body for `{...}` / `/path` / `**...**` because that would
      // nest <code> elements; the outer <code> already provides inline
      // styling, and the inner text is verbatim from the freeze
      // (placeholders stay literal as-is).
      const inner = tok.slice(1, -1);
      nodes.push(
        <code
          key={`c-${i}`}
          className="legal-code legal-code-inline"
        >
          {inner}
        </code>
      );
    } else if (tok.startsWith('**')) {
      // Strip the leading and trailing `**`; render the inner text as a
      // single <strong> element. If the inner body contains a backtick
      // pair (e.g. `**no \`low_confidence\` UI state**`), re-segment it
      // so the backticks become <code> children inside the <strong>.
      const inner = tok.slice(2, -2);
      const hasInnerBackticks = /`[^`\n]+`/.test(inner);
      nodes.push(
        <strong key={`s-${i}`} className="legal-strong">
          {hasInnerBackticks ? renderInlineCode(inner, `s-${i}`) : inner}
        </strong>
      );
    } else if (tok.startsWith('{')) {
      nodes.push(
        <code
          key={`c-${i}`}
          className="legal-code legal-code-placeholder"
        >
          {tok}
        </code>
      );
    } else {
      nodes.push(
        <code key={`c-${i}`} className="legal-code legal-code-path">
          {tok}
        </code>
      );
    }
    lastIndex = match.index + tok.length;
    i++;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  if (className) {
    return <p className={className}>{nodes}</p>;
  }
  return <>{nodes}</>;
}

export default LegalText;
