// Tests for src/components/UploadTool — local component that maps all Stage 07 states.
// Tests must not require a network: pure-logic component using local config.

import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { UploadTool } from '@/components/UploadTool';

afterEach(cleanup);

function makeFile(name: string, type: string, sizeBytes: number) {
  return new File([new Uint8Array(sizeBytes)], name, { type });
}

describe('UploadTool', () => {
  test('idle renders the CTA from §5 (Try your one-time free preview)', () => {
    render(<UploadTool />);
    expect(screen.getByRole('button', { name: /try your one-time free preview/i })).toBeInTheDocument();
  });

  test('helper line clearly distinguishes one free preview from paid credits', () => {
    const { container } = render(<UploadTool />);
    expect(container.textContent).toContain('One free preview, separate from paid credits. No sign-up is required.');
  });

  test('upload rights confirmation appears once; risk detail belongs to the page', () => {
    const { container } = render(<UploadTool />);
    expect(container.textContent?.match(/I confirm I have the right to upload and process this image\./g)).toHaveLength(1);
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.getByRole('button', { name: /try your one-time free preview/i })).toBeDisabled();
  });

  test('does NOT mention weekly / monthly refresh', () => {
    const { container } = render(<UploadTool />);
    const txt = container.textContent || '';
    expect(txt.toLowerCase()).not.toMatch(/weekly (free )?preview/);
    expect(txt.toLowerCase()).not.toMatch(/monthly free preview/);
    expect(txt.toLowerCase()).not.toMatch(/recurring refresh/);
  });

  test('selecting a too-large file shows a corrective CTA and accurate configured limit', () => {
    const file = makeFile('big.png', 'image/png', 1024 * 1024 + 1);
    render(<UploadTool maxBytes={1024 * 1024} />);
    const input = screen.getByLabelText(/upload a photo/i, { selector: 'input' }) || screen.getByTestId('upload-input') || document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByRole('button', { name: 'Choose another image' })).toBeDisabled();
    expect(screen.getByText(/UPLOAD_TOO_LARGE/)).toBeInTheDocument();
  });

  test('selecting a PDF shows the safe-hat error and UNSUPPORTED_MEDIA_TYPE text', () => {
    const file = makeFile('bad.pdf', 'application/pdf', 1024);
    render(<UploadTool />);
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });
    // The component shows the error label and reference code
    expect(screen.getByText(/Reference: UNSUPPORTED_MEDIA_TYPE/)).toBeInTheDocument();
  });

  test('selecting a valid PNG transitions to file-selected state with "Restore this photo" CTA', () => {
    const file = makeFile('face.png', 'image/png', 1024);
    render(<UploadTool />);
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });
    expect(screen.getByRole('button', { name: /restore this photo/i })).toBeInTheDocument();
  });

  test('disabled state (provider_disabled) is honest: shows a clear "Provider unavailable" notice', () => {
    render(<UploadTool simulatedState="blocked_at_output" />);
    expect(screen.getByText(/provider unavailable/i)).toBeInTheDocument();
    // The CTA must NOT be the "Restore" button when provider is disabled
    const restoreBtn = screen.queryByRole('button', { name: /restore this photo/i });
    expect(restoreBtn).toBeNull();
    expect(screen.getByText(/PROCESSING_UNAVAILABLE/)).toBeInTheDocument();
  });

  test('failed state shows "Try another photo" CTA', () => {
    render(<UploadTool simulatedState="failed" />);
    expect(screen.getByRole('button', { name: /try another photo/i })).toBeInTheDocument();
  });

  test('succeeded simulated state recommends saving without inventing a personal comparison', () => {
    render(<UploadTool simulatedState="succeeded" />);
    expect(screen.getByRole('link', { name: 'Contact support' })).toHaveAttribute('href', '/contact/');
    expect(screen.queryByRole('link', { name: /compare before/i })).toBeNull();
    expect(screen.getByText(/Save the result while it remains available/)).toBeInTheDocument();
  });

  test('trial_exhausted state shows paywall + TRIAL_EXHAUSTED notice, NO "Restore" button', () => {
    render(<UploadTool simulatedState="trial_exhausted" />);
    expect(screen.getByText(/TRIAL_EXHAUSTED/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /restore this photo/i })).toBeNull();
    const planLink = screen.getByRole('link', { name: /view payment availability/i });
    expect(planLink).toBeInTheDocument();
  });

  test('idle plan link navigates to Pricing rather than starting checkout', () => {
    render(<UploadTool />);
    // The availability link goes to /pricing — not a fake Stripe URL or a
    // purchase invitation while collection is disabled.
    const planLink = screen.getByRole('link', { name: /view plans/i });
    expect(planLink).toHaveAttribute('href', '/pricing/');
  });
});
