import * as React from 'react';
import {render,screen,act} from '@testing-library/react';
import {GrowthPage} from '@/pages/Growth';
test('production old-photo page offers one automatic-allowance old-photo upload and only matched fal examples',async()=>{
 const {container}=render(<GrowthPage path="/restore-old-family-photos"/>);
 expect(screen.getByRole('button',{name:'Upload an old photo'})).toBeInTheDocument();
 expect(screen.getByLabelText('Photo file')).toHaveAttribute('hidden');
 expect(screen.queryByRole('radio')).toBeNull();
 expect(container.querySelectorAll('input[type=file]')).toHaveLength(1);
 expect(screen.queryByText(/PRIVATE PREVIEW/)).toBeNull();
 expect(screen.queryByRole('group',{name:'Compare restoration models'})).toBeNull();
 expect(container.querySelectorAll('[data-old-photo-case]')).toHaveLength(3);
 expect(container.querySelector('img[src*="photo-picnic"]')).toBeNull();
 expect(screen.queryAllByRole('link',{name:'Restore an old photo'})).toHaveLength(0);
 expect(container.querySelector('.tool-workspace-demo [data-example="old-photo-garden-family"]')).not.toBeNull();
 await act(async()=>{});
});
test('gallery preserves three CodeFormer examples and adds three actual fal pairs without an uploader',()=>{
 const {container}=render(<GrowthPage path="/examples"/>);
 expect(container.querySelectorAll('[data-old-photo-case]')).toHaveLength(3);
 expect(container.querySelector('input[type=file]')).toBeNull();
 expect(screen.getByRole('heading',{name:'Three inputs. Three actual model outputs.'})).toBeInTheDocument();
});