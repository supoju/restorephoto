// Tests for src/lib/cta-labels.ts — CTA label matrix.
// Must match docs/copy/site-copy-freeze.md §5 verbatim (canonical state-CTA contract).

import { labelForCta } from '@/lib/cta-labels';

describe('CTA labels (matches site-copy-freeze.md §5)', () => {
  test('idle home CTA = Try a free restoration', () => {
    expect(labelForCta({ surface: 'home', state: 'idle' })).toBe('Try a free restoration');
  });

  test('file_selected_valid home CTA = Restore this photo', () => {
    expect(labelForCta({ surface: 'home', state: 'file_selected_valid' })).toBe('Restore this photo');
  });

  test('file_rejected home CTA = Choose a JPG / PNG / WEBP under 20 MB (Stage 12B-R3)', () => {
    expect(labelForCta({ surface: 'home', state: 'file_rejected' }))
      .toBe('Choose a JPG / PNG / WEBP under 20 MB');
  });

  test('mid_generation home CTA = Restoring…', () => {
    expect(labelForCta({ surface: 'home', state: 'mid_generation' })).toBe('Restoring…');
  });

  test('succeeded home CTA = Compare before / after', () => {
    expect(labelForCta({ surface: 'home', state: 'succeeded' })).toBe('Compare before / after');
  });

  test('hd_click succeeded CTA = View download options (design-source label only)', () => {
    expect(labelForCta({ surface: 'home', state: 'succeeded_hd_click' })).toBe('View download options');
  });

  test('failed home CTA = Try another photo', () => {
    expect(labelForCta({ surface: 'home', state: 'failed' })).toBe('Try another photo');
  });

  test('pricing tier idle CTAs read Choose Starter/Standard/Family', () => {
    expect(labelForCta({ surface: 'pricing', state: 'idle_starter' })).toBe('Choose Starter');
    expect(labelForCta({ surface: 'pricing', state: 'idle_standard' })).toBe('Choose Standard');
    expect(labelForCta({ surface: 'pricing', state: 'idle_family' })).toBe('Choose Family');
  });

  test('pricing annual idle CTA = View current plans', () => {
    expect(labelForCta({ surface: 'pricing', state: 'idle_annual' })).toBe('View current plans');
  });

  test('contact form CTAs cycle Send message / Sending… / Thanks… / Failed', () => {
    expect(labelForCta({ surface: 'contact', state: 'idle' })).toBe('Send message');
    expect(labelForCta({ surface: 'contact', state: 'submitting' })).toBe('Sending…');
    expect(labelForCta({ surface: 'contact', state: 'submitted' })).toBe('Thanks — we received your message.');
    expect(labelForCta({ surface: 'contact', state: 'failed' })).toBe('We could not send that. Please try again or email us.');
  });
});
