import * as React from 'react';
import {render,screen,act} from '@testing-library/react';
import {GrowthPage} from '@/pages/Growth';
test('production old-photo page offers one paid old-photo upload and only matched fal examples',async()=>{
 const {container}=render(<GrowthPage path="/restore-old-family-photos"/>);
 expect(screen.getByLabelText('Upload an old photo')).toBeInTheDocument();
 expect(screen.getByLabelText('Paid restoration')).toBeChecked();
 expect(container.querySelectorAll('input[type=file]')).toHaveLength(1);
 expect(screen.queryByText(/PRIVATE PREVIEW/)).toBeNull();
 expect(screen.queryByRole('group',{name:'Compare restoration models'})).toBeNull();
 expect(container.querySelectorAll('[data-old-photo-case]')).toHaveLength(2);
 expect(container.querySelector('img[src*="photo-picnic"]')).toBeNull();
 expect(screen.getAllByRole('link',{name:'Restore an old photo'})).toHaveLength(2);
 for(const link of screen.getAllByRole('link',{name:'Restore an old photo'}))expect(link).toHaveAttribute('href','#restore-old-photo');
 await act(async()=>{});
});
test('gallery preserves three CodeFormer examples and adds two actual fal pairs without an uploader',()=>{
 const {container}=render(<GrowthPage path="/examples"/>);
 expect(container.querySelectorAll('[data-old-photo-case]')).toHaveLength(2);
 expect(container.querySelector('input[type=file]')).toBeNull();
 expect(screen.getByRole('heading',{name:'Three inputs. Three actual model outputs.'})).toBeInTheDocument();
});
