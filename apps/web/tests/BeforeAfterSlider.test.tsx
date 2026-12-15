// Tests for src/components/BeforeAfterSlider — accessible pointer/touch/keyboard slider
// Per task hard requirements: real slider, pointer/touch/keyboard, visible divider,
// handle >=44px, ARIA. Driven by aria-valuenow + role=slider.

import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BeforeAfterSlider } from '@/components/BeforeAfterSlider';
import { PhotoComparison } from '@/components/PhotoComparison';
import { OLD_PHOTO_EXAMPLES } from '@/lib/old-photo-demos';

afterEach(cleanup);

describe('Home PhotoComparison', () => {
  test.each(['mouse','touch'])('%s drag updates the divider and stops on release', pointerType => {
    render(<PhotoComparison example={OLD_PHOTO_EXAMPLES[0]} priority/>);
    const slider=screen.getByRole('slider',{name:/Compare original and restored/});
    const frame=slider.closest('.r9-comparison')!;
    Object.defineProperty(frame,'getBoundingClientRect',{value:()=>({left:20,width:200})});
    const capture=jest.fn();
    Object.defineProperty(slider,'setPointerCapture',{value:capture});
    const pointer=(type:string,clientX:number)=>{
      const event=new MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX});
      Object.defineProperties(event,{pointerType:{value:pointerType},pointerId:{value:7}});
      fireEvent(slider,event);
    };
    pointer('pointerdown',120);
    expect(capture).toHaveBeenCalledWith(7);
    expect(slider).toHaveFocus();
    pointer('pointermove',170);
    expect(slider).toHaveAttribute('aria-valuenow','75');
    expect(slider).toHaveStyle({left:'75%'});
    expect((frame.querySelector('.r9-comparison-after') as HTMLElement).style.clipPath).toContain('75%');
    pointer('pointermove',250);
    expect(slider).toHaveAttribute('aria-valuenow','100');
    pointer('pointerup',250);
    pointer('pointermove',20);
    expect(slider).toHaveAttribute('aria-valuenow','100');
    pointer('pointerdown',70);
    pointer('pointercancel',70);
    pointer('pointermove',180);
    expect(slider).toHaveAttribute('aria-valuenow','25');
  });

  test('keyboard steps, bounds and accessible instructions stay in sync',()=>{
    render(<PhotoComparison example={OLD_PHOTO_EXAMPLES[0]} priority/>);
    const slider=screen.getByRole('slider');
    expect(slider).toHaveAttribute('tabindex','0');
    expect(slider).toHaveAttribute('aria-orientation','horizontal');
    expect(slider).toHaveAccessibleDescription(/Use arrow keys when focused/);
    for(const [key,value] of [['ArrowRight',55],['ArrowLeft',50],['ArrowUp',55],['ArrowDown',50],['PageUp',60],['PageDown',50],['End',100],['ArrowRight',100],['Home',0],['ArrowLeft',0]] as const){
      fireEvent.keyDown(slider,{key});
      expect(slider).toHaveAttribute('aria-valuenow',String(value));
      expect(slider).toHaveAttribute('aria-valuetext',`${value}% original visible`);
    }
  });
});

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
