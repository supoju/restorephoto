import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { HomePage } from '@/pages/Home';
afterEach(cleanup);

test('comparison selects responsive webp derivatives, not original PNG or fabricated blur', () => {
  const {container} = render(<HomePage/>);
  const images = Array.from(container.querySelectorAll('.r9-comparison img'));
  expect(images).toHaveLength(6);
  for(const image of images) {
    expect(image.getAttribute('src')).toMatch(/[/\-](before|after)-960\.webp$/);
    expect(image.getAttribute('srcset')).toMatch(/480w.*960w/);
    expect(image.getAttribute('sizes')).toBeTruthy();
    const pair=image.closest('.r9-comparison')!.querySelectorAll('img');
    expect(pair[0].getAttribute('width')).toBe(pair[1].getAttribute('width'));
    expect(pair[0].getAttribute('height')).toBe(pair[1].getAttribute('height'));
  }
});

test('derivatives retain input/output source hashes and symmetric encoding', () => {
  const root = resolve(__dirname, '../../..');
  const ledger = JSON.parse(readFileSync(resolve(root, 'docs/design/r9-image-derivatives.json'),'utf8'));
  expect(ledger.transforms).toEqual({widths:[480,960],resample:'LANCZOS',format:'WEBP',quality:90,method:6,enhancement:false});
  expect(ledger.sources.map((s:any)=>s.sha256)).toEqual(['7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f','cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c']);
  for(const item of [...ledger.sources,...ledger.derivatives]) {
    const bytes=readFileSync(resolve(root,item.path));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    expect(bytes.length).toBe(item.bytes);
  }
  expect(ledger.derivatives).toHaveLength(4);
  expect(ledger.derivatives.filter((d:any)=>d.width===480).reduce((n:number,d:any)=>n+d.bytes,0)).toBeLessThan(200000);
});
