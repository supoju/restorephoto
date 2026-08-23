// Tests for src/components/BeforeAfterSlider — accessible pointer/touch/keyboard slider
// Per task hard requirements: real slider, pointer/touch/keyboard, visible divider,
// handle >=44px, ARIA. Driven by aria-valuenow + role=slider.

import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BeforeAfterSlider } from '@/components/BeforeAfterSlider';

afterEach(cleanup);

describe('BeforeAfterSlider', () => {
  const beforeImg = { src: '/before-aligned.png', label: 'Original' };
  const afterImg = { src: '/after-deterministic.png', label: 'After (best-effort restoration)' };

  test('renders with role=slider and aria-valuemin/max/now', () => {
    render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={50} />);
    const slider = screen.getByRole('slider');
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuemin', '0');
    expect(slider).toHaveAttribute('aria-valuemax', '100');
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
  });

  test('handle has data-handle attribute (≥44px target enforced by CSS)', () => {
    const { container } = render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={50} />);
    const handle = container.querySelector('[data-testid="slider-handle"]') || container.querySelector('[data-handle]');
    expect(handle).toBeTruthy();
    // In production CSS, .slider-handle has width/height 48px (>= 44px tap target). Sanity check.
  });

  test('keyboard ArrowRight increases value, ArrowLeft decreases', () => {
    render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={50} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(Number(slider.getAttribute('aria-valuenow'))).toBeGreaterThan(50);
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    // After one right then one left, should be 50 again
    expect(Number(slider.getAttribute('aria-valuenow'))).toBe(50);
  });

  test('keyboard Home jumps to 0, End jumps to 100', () => {
    render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={50} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider.getAttribute('aria-valuenow')).toBe('0');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
  });

  test('value is clamped to [0,100]', () => {
    render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={0} />);
    const slider = screen.getByRole('slider');
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(slider.getAttribute('aria-valuenow')).toBe('0');
  });

  test('aria-label describes what the slider does', () => {
    render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={50} />);
    const slider = screen.getByRole('slider');
    const label = slider.getAttribute('aria-label') || '';
    expect(label.toLowerCase()).toContain('before');
    expect(label.toLowerCase()).toContain('after');
  });

  test('renders both before/after images with alt', () => {
    const { container } = render(<BeforeAfterSlider before={beforeImg} after={afterImg} initial={50} />);
    const imgs = container.querySelectorAll('img');
    expect(imgs.length).toBeGreaterThanOrEqual(2);
    expect(imgs[0]).toHaveAttribute('alt');
    expect(imgs[1]).toHaveAttribute('alt');
  });
});
