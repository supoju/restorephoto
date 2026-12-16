import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server.node';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { AiPhotoRestoration } from '@/pages/AiPhotoRestoration';
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { findBannedPhrases } from '@/lib/copy-guards';

function pageDocument() {
  return new DOMParser().parseFromString(renderToStaticMarkup(<AiPhotoRestoration />), 'text/html');
}

test('the first section contains the shared whole-photo hero uploader, not a redirect or example result', () => {
  const page = pageDocument();
  expect(page.querySelectorAll('h1')).toHaveLength(1);
  expect(page.querySelector('h1')?.textContent).toBe('AI Photo Restoration');
  const hero = page.querySelector('article .home-shell > :first-child');
  expect(hero?.getAttribute('data-block')).toBe('hero');
  expect(page.querySelectorAll('input[type="file"]')).toHaveLength(1);
  expect(hero?.querySelector('#restore-photo input[type="file"]')).not.toBeNull();
  expect(hero?.querySelector('a[href="/#restore-photo"]')).toBeNull();
  expect(page.querySelector('[data-example]')).toBeNull();
  const shared = new DOMParser().parseFromString(
    renderToStaticMarkup(<UploadTool restorationType="old_photo" pickerPlacement="hero" />),
    'text/html'
  );
  expect(hero?.querySelector('#restore-photo')?.textContent).toBe(shared.body.textContent);
  expect(hero?.textContent).toContain(PRODUCT_FACTS.upload);
});

test('the photo picker opens from the keyboard on this page', async () => {
  const user = userEvent.setup();
  render(<AiPhotoRestoration />);
  const picker = screen.getByRole('button', { name: 'Choose a photo' });
  expect(picker).toBeEnabled();
  expect(picker).toHaveAttribute('type', 'button');
  const input = screen.getByTestId('upload-input');
  expect(input).not.toHaveAttribute('multiple');
  const open = jest.spyOn(input, 'click').mockImplementation(() => {});
  try {
    picker.focus();
    await user.keyboard('{Enter}');
    expect(open).toHaveBeenCalledTimes(1);
  } finally {
    open.mockRestore();
  }
});

test('likeness checks, original preservation, reconstruction limits and retention are explicit', () => {
  const page = pageDocument();
  const review = page.querySelector('[aria-labelledby="likeness-title"]');
  const items = Array.from(review?.querySelectorAll('li') ?? [], item => item.textContent);
  expect(items).toHaveLength(3);
  expect(items[0]).toMatch(/eyes and gaze.*same direction/i);
  expect(items[1]).toMatch(/corners of the mouth.*smile/i);
  expect(items[2]).toMatch(/facial contours.*jaw and chin/i);
  expect(review?.textContent).toContain('Keep the original print and untouched scan');
  expect(review?.textContent).toContain('cannot guarantee an accurate reconstruction of missing details');
  const privacy = page.querySelector('[aria-labelledby="ai-photo-privacy"]');
  expect(privacy?.querySelector('a')?.getAttribute('href')).toBe('/privacy/');
  expect(privacy?.textContent).toContain('Photo access expires 24 hours after upload');
  expect(privacy?.textContent).toContain('Physical deletion may take longer');
  expect(findBannedPhrases(page.body.textContent ?? '')).toEqual([]);
});
