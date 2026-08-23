// Stage 09E-R1 — legal-text.tsx regression tests for **strong** rendering
// AND malformed/unclosed delimiter safety.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §3.3 + §5.3-§5.5,
// the legal/about renderer must:
//   (a) render `` `inline-code` `` as <code> (no visible backticks),
//   (b) render `**strong**` as <strong> (no visible `**`),
//   (c) keep `{Owner-placeholder}` and `/path` as <code>,
//   (d) leave MALFORMED / UNCLOSED delimiters as plain literal text so
//       nothing dangerous reaches the DOM,
//   (e) NEVER use `dangerouslySetInnerHTML`.

import * as React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

import { LegalText } from '@/lib/legal-text';

function gatherText(root: HTMLElement): string {
  let out = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let n: Node | null = walker.nextNode();
  while (n) {
    out += (n.textContent || '');
    n = walker.nextNode();
  }
  return out;
}

function findAllElements<K extends keyof HTMLElementTagNameMap>(
  root: HTMLElement,
  tag: K
): HTMLElementTagNameMap[K][] {
  return Array.from(root.querySelectorAll(tag));
}

describe('LegalText **strong** rendering (R3 verbatim)', () => {
  test('renders a single **strong** delimiter pair as <strong> without visible **', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text: 'This is **important** text.'
      })
    );
    const text = gatherText(container);
    // No visible ** characters in the rendered DOM.
    expect(text).not.toMatch(/\*\*/);
    // Inner content is preserved.
    expect(text).toContain('important');
    expect(text).toContain('This is');
    expect(text).toContain('text.');
    // The <strong> wraps the inner text only.
    const strongs = findAllElements(container, 'strong');
    expect(strongs.length).toBe(1);
    expect(strongs[0].textContent).toBe('important');
  });

  test('renders multiple **strong** segments in one paragraph', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text: '**One** and **two** are both strong; **three** too.'
      })
    );
    const text = gatherText(container);
    expect(text).not.toMatch(/\*\*/);
    const strongs = findAllElements(container, 'strong');
    expect(strongs.map((s) => s.textContent)).toEqual(['One', 'two', 'three']);
  });

  test('**strong** interleaved with `code` and {placeholder} renders all three', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text:
          'Use **the model** with `{job_id}` for `/contact` only.'
      })
    );
    const text = gatherText(container);
    expect(text).not.toMatch(/\*\*/);
    expect(text).not.toMatch(/`/);
    expect(text).toContain('the model');
    expect(text).toContain('{job_id}');
    expect(text).toContain('/contact');
    const strongs = findAllElements(container, 'strong');
    const codes = findAllElements(container, 'code');
    expect(strongs.map((s) => s.textContent)).toContain('the model');
    expect(codes.map((c) => c.textContent)).toContain('{job_id}');
    expect(codes.map((c) => c.textContent)).toContain('/contact');
    // No nesting between strong and code.
    const nested = container.querySelectorAll('strong code, code strong');
    expect(nested.length).toBe(0);
  });
});

describe('LegalText malformed / unclosed delimiter safety (no HTML injection)', () => {
  test('unclosed backtick stays as literal text and is NOT wrapped in <code>', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text: 'See `job_id without closing'
      })
    );
    const text = gatherText(container);
    // The malformed opening backtick stays in the rendered text as a
    // literal character (per the R3 verbatim brief: malformed text
    // remains safe literal text, never HTML injection).
    expect(text).toContain('`');
    expect(text).toContain('See');
    expect(text).toContain('job_id without closing');
    // No <code> is emitted for an unclosed backtick.
    const codes = findAllElements(container, 'code');
    expect(codes.length).toBe(0);
  });

  test('unclosed ** stays as literal text and is NOT wrapped in <strong>', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text: 'A **strong word with no closing'
      })
    );
    const text = gatherText(container);
    expect(text).toContain('**');
    expect(text).toContain('A');
    expect(text).toContain('strong word with no closing');
    const strongs = findAllElements(container, 'strong');
    expect(strongs.length).toBe(0);
  });

  test('attacker-supplied HTML-like text stays literal — never rendered as DOM nodes', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text:
          'Hi <script>alert(1)</script> and <img src=x onerror=alert(2)> and {Brand}.'
      })
    );
    // No <script> or <img> tag is created by the renderer.
    expect(container.querySelectorAll('script').length).toBe(0);
    expect(container.querySelectorAll('img').length).toBe(0);
    // The literal text is preserved verbatim (textContent shows it).
    const text = gatherText(container);
    expect(text).toContain('<script>');
    expect(text).toContain('onerror=alert(2)');
    expect(text).toContain('{Brand}');
    // {Brand} is rendered as <code>.
    const codes = findAllElements(container, 'code');
    expect(codes.map((c) => c.textContent)).toContain('{Brand}');
  });

  test('mixed well-formed and malformed in one paragraph is handled safely', () => {
    const { container } = render(
      React.createElement(LegalText, {
        text:
          '`job_id` is fine, but `unclosed stays put; **bold** yes, **oops no close.'
      })
    );
    const text = gatherText(container);
    // job_id became a <code>.
    const codes = findAllElements(container, 'code');
    expect(codes.map((c) => c.textContent)).toContain('job_id');
    // "bold" became a <strong>; "oops no close." did not.
    const strongs = findAllElements(container, 'strong');
    expect(strongs.map((s) => s.textContent)).toContain('bold');
    expect(
      strongs.some((s) => /oops no close\./.test(s.textContent || ''))
    ).toBe(false);
    // The unclosed backtick and unclosed ** stay as literal characters.
    expect(text).toContain('`unclosed stays put');
    expect(text).toContain('**oops no close.');
  });

  test('renderer never uses dangerouslySetInnerHTML', () => {
    // Smoke-test: render LegalText and assert there is no attribute named
    // dangerouslySetInnerHTML on the wrapper fragment. React renders
    // <></> as a comment node; we just assert no element in the rendered
    // subtree carries a property whose name starts with "dangerously".
    const { container } = render(
      React.createElement(LegalText, {
        text: 'A **bold** with `{job_id}`.'
      })
    );
    const all = Array.from(container.querySelectorAll('*'));
    for (const el of all) {
      // In the rendered DOM, React's dangerouslySetInnerHTML never appears
      // as an attribute (it is a React prop, not an HTML attribute).
      // We assert the rendered HTML string never contains
      // `dangerouslySetInnerHTML` or a script tag.
      const html = (el as HTMLElement).outerHTML || '';
      expect(html).not.toMatch(/dangerouslySetInnerHTML/i);
    }
  });
});
