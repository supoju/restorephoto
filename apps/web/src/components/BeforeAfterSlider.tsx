// Real accessible Before/After slider.
// - Pointer / touch / keyboard input (drag + tap-to-position)
// - Visible coral divider + 48px circular CSS-only handle (tap target >= 44px)
// - role=slider + aria-valuemin/max/now + aria-label
//
// Geometry is measured from `event.currentTarget` (the .ba-slider div itself),
// not via a React `ref`, because React 18's vm-modules test runner treats
// ref+forwardRef combinations here as string refs.

import * as React from 'react';

export interface SliderImage {
  src: string;
  label: string;
  alt?: string;
}

export interface BeforeAfterSliderProps {
  before: SliderImage;
  after: SliderImage;
  initial?: number; // 0..100
  ariaLabel?: string;
  onChange?: (value: number) => void;
  idHint?: string;
}

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

const percentFromEvent = (
  clientX: number,
  target: Element
): number => {
  const rect = target.getBoundingClientRect();
  if (rect.width === 0) return 50;
  return clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
};

export function BeforeAfterSlider({
  before,
  after,
  initial = 50,
  ariaLabel,
  onChange,
  idHint
}: BeforeAfterSliderProps) {
  const [value, setValue] = React.useState(clamp(initial, 0, 100));

  const update = React.useCallback(
    (next: number) => {
      const v = clamp(Math.round(next), 0, 100);
      setValue(v);
      if (onChange) onChange(v);
    },
    [onChange]
  );

  // We avoid any React ref that could be misinterpreted by the test runner.
  const draggingRef = React.useRef(false);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    update(percentFromEvent(e.clientX, e.currentTarget));
    const target = e.currentTarget;
    const onMove = (ev: MouseEvent) => {
      if (!draggingRef.current) return;
      ev.preventDefault();
      update(percentFromEvent(ev.clientX, target));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    const clientX = e.touches[0]?.clientX ?? 0;
    update(percentFromEvent(clientX, e.currentTarget));
    const target = e.currentTarget;
    const onMove = (ev: TouchEvent) => {
      if (!draggingRef.current) return;
      const cx = ev.touches[0]?.clientX ?? 0;
      update(percentFromEvent(cx, target));
    };
    const onEnd = () => {
      draggingRef.current = false;
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
    window.addEventListener('touchmove', onMove, { passive: false } as AddEventListenerOptions);
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    update(percentFromEvent(e.clientX, e.currentTarget));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = value - 1;
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = value + 1;
        break;
      case 'PageDown':
        next = value - 10;
        break;
      case 'PageUp':
        next = value + 10;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = 100;
        break;
    }
    if (next !== null) {
      e.preventDefault();
      update(next);
    }
  };

  const computedLabel =
    ariaLabel ?? `Drag to compare before and after. ${before.label} vs ${after.label}.`;

  return (
    <div
      className="ba-slider"
      data-testid="ba-slider"
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {/* ARIA slider sits invisibly on top so screen-readers/keys land here */}
      <div
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label={computedLabel}
        aria-controls={`${idHint ?? 'ba'}-before`}
        onKeyDown={handleKeyDown}
        className="ba-slider-input"
        data-testid="slider-handle-aria"
      />
      {/* Base image = "before" (original) */}
      <img
        src={before.src}
        alt={before.alt ?? before.label}
        className="ba-img ba-img-base"
        draggable={false}
        loading="eager"
        decoding="async"
        data-image-role="before"
      />
      {/* Overlay = "after" (restored) clipped to value% from left */}
      <img
        src={after.src}
        alt={after.alt ?? after.label}
        className="ba-img ba-img-overlay"
        draggable={false}
        loading="eager"
        decoding="async"
        data-image-role="after"
        style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
      />
      {/* Divider line + handle */}
      <div className="ba-divider" aria-hidden="true" style={{ left: value + '%' }}>
        <div className="ba-handle" data-slider-handle="true" data-testid="slider-handle">
          <span className="ba-handle-chevron ba-handle-chevron-left" aria-hidden="true" />
          <span className="ba-handle-chevron ba-handle-chevron-right" aria-hidden="true" />
        </div>
      </div>
      {/* Visible labels */}
      <span className="ba-label ba-label-before" aria-hidden="true">
        {before.label}
      </span>
      <span className="ba-label ba-label-after" aria-hidden="true">
        {after.label}
      </span>
    </div>
  );
}

export default BeforeAfterSlider;
