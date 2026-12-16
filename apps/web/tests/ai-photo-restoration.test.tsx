import * as React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server.node';
import { AiPhotoRestoration } from '@/pages/AiPhotoRestoration';
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { findBannedPhrases } from '@/lib/copy-guards';

function pageDocument() {
  return new DOMParser().parseFromString(renderToStaticMarkup(<AiPhotoRestoration />), 'text/html');
}

test('renders the shared whole-photo hero uploader once, before review guidance', () => {
  const page = pageDocument();
  expect(page.querySelectorAll('h1')).toHaveLength(1);
  expect(page.querySelector('h1')?.textContent).toBe('AI Photo Restoration');
  const hero = page.querySelector('article .home-shell > :first-child');
  expect(hero?.getAttribute('data-block')).toBe('hero');
  expect(page.querySelectorAll('input[type=file]')).toHaveLength(1);
  const picker = hero?.querySelector('#restore-photo [data-testid="upload-input"]');
  expect(picker).not.toBeNull();
  expect(picker?.hasAttribute('multiple')).toBe(false);
  expect(hero?.querySelector('a[href="/#restore-photo"]')).toBeNull();
  const shared = new DOMParser().parseFromString(
    renderToStaticMarkup(<UploadTool restorationType="old_photo" pickerPlacement="hero" />),
    'text/html'
  );
  expect(hero?.querySelector('#restore-photo')?.textContent).toBe(shared.body.textContent);
  expect(page.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
});

test('the primary action opens the existing file picker from the keyboard', async () => {
  const user = userEvent.setup();
  render(<AiPhotoRestoration />);
  const hero = screen.getByRole('region', { name: 'AI Photo Restoration' });
  const button = within(hero).getByRole('button', { name: 'Choose a photo' });
  const input = within(hero).getByTestId('upload-input');
  const open = jest.spyOn(input, 'click').mockImplementation(() => {});
  try {
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('type', 'button');
    button.focus();
    await user.keyboard('{Enter}');
    expect(open).toHaveBeenCalledTimes(1);
  } finally {
    open.mockRestore();
  }
});

test('explains likeness checks, reconstruction limits and accurate photo access terms', () => {
  const page = pageDocument();
  const review = page.querySelector('.ai-likeness-review');
  expect(Array.from(review?.querySelectorAll('h3') ?? [], h => h.textContent)).toEqual([
    'Eyes and gaze', 'Corners of the mouth', 'Facial contours'
  ]);
  expect(review?.textContent).toContain('same size');
  expect(review?.textContent).toContain('cannot guarantee an accurate reconstruction of missing details');
  const care = page.querySelector('.ai-restoration-care');
  expect(care?.textContent).toContain('Keep the original');
  expect(care?.textContent).toContain('different filename');
  expect(care?.textContent).toContain(PRODUCT_FACTS.uploadDetails);
  expect(care?.textContent).toContain('Photo access expires 24 hours after upload');
  expect(care?.textContent).toContain('Physical deletion may take longer');
  expect(care?.querySelector('a[href="/privacy/"]')).not.toBeNull();
  const copy = [page.querySelector('.ai-restoration-intro'), review, care].map(node => node?.textContent).join(' ');
  expect(findBannedPhrases(copy)).toEqual([]);
  expect(copy).not.toMatch(/cloud|on-device|runs locally|unblur|face enhancer/i);
});
