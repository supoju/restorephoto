// Stage 09E — legal verbatim rendering of backtick-wrapped inline-code
// identifiers. Per docs/copy/stage-09-unified-repair-copy-contract.md
// §3.3 + §5.3-§5.5 + §6.4, the R3 verbatim-render path for Privacy /
// Terms / Refund renders `` `inline` `` Markdown backtick markers as
// semantic <code> elements (with the backticks stripped and the inner
// text as the code content). This is the standard Markdown→HTML
// convention and preserves the binding verbatim text from the typed
// JSON freeze (the identifiers inside the backticks are required
// processor disclosures: `job_id`, `generation_succeeded`,
// `OpenAI omni-moderation-latest`, etc.).
//
// These tests pin the behaviour at the LegalText component layer so a
// future regression cannot silently fall back to either (a) raw
// backticks leaking into rendered HTML, or (b) silently dropping the
// backtick-wrapped identifiers.

import * as React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LegalText } from '@/lib/legal-text';

function gatherText(root: HTMLElement): string {
  if (!root) return '';
  let out = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let n: Node | null = walker.nextNode();
  while (n) {
    out += (n.textContent || '');
    n = walker.nextNode();
  }
  return out;
}

function findCodeContents(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('code')).map((c) =>
    (c.textContent || '').trim()
  );
}

describe('LegalText backtick-wrapped inline-code identifiers (R3 verbatim)', () => {
  test('renders a single backtick-wrapped identifier as <code> without raw backticks', () => {
    const { container } = render(
      React.createElement(LegalText, { text: 'See `job_id` for details.' })
    );
    const text = gatherText(container);
    expect(text).not.toMatch(/`/);
    expect(text).toContain('See');
    expect(text).toContain('job_id');
    expect(text).toContain('for details.');
    const codes = findCodeContents(container);
    expect(codes).toContain('job_id');
  });

  test('renders multiple backtick-wrapped identifiers in one paragraph', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text:
          'A job transitions to `generation_succeeded` and produces the `job_id` once.'
      })
    );
    const text = gatherText(container);
    expect(text).not.toMatch(/`/);
    const codes = findCodeContents(container);
    expect(codes).toContain('generation_succeeded');
    expect(codes).toContain('job_id');
  });

  test('renders backtick-wrapped owner-placeholder literal as plain text (no replacement)', () => {
    // Per §5.3, {Owner-pending} placeholders stay literal. The renderer
    // wraps them in <code> already; verify they are NOT replaced and
    // remain visible as the literal token. The legal freeze mixes
    // `{Owner-pending}` and `` `{Owner-pending}` ``-style backticks; the
    // renderer must treat both correctly.
    const { container } = render(
      React.createElement(LegalText, {
        text: 'Reach us at `{privacy-contact-pending-Owner}`.'
      })
    );
    const text = gatherText(container);
    expect(text).toContain('{privacy-contact-pending-Owner}');
    const codes = findCodeContents(container);
    expect(codes).toContain('{privacy-contact-pending-Owner}');
  });

  test('renders backtick-wrapped path /contact as <code>', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text: 'For appeals, see `/contact`.'
      })
    );
    const text = gatherText(container);
    expect(text).toContain('/contact');
    const codes = findCodeContents(container);
    expect(codes).toContain('/contact');
  });

  test('does not nest <code> elements (no <code><code>...</code></code>)', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text: 'Mix of `job_id`, {privacy-contact-pending-Owner}, `/contact`.'
      })
    );
    const nested = container.querySelectorAll('code code');
    expect(nested.length).toBe(0);
    const fences = container.querySelectorAll('pre');
    expect(fences.length).toBe(0);
  });
});
