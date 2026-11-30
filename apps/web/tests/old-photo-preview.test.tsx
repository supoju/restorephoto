import * as React from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import {GrowthPage} from '@/pages/Growth';
test('old-photo preview never submits a face-only job under a whole-photo label',()=>{
 const {container}=render(<GrowthPage path="/restore-old-family-photos"/>);
 expect(screen.getByRole('heading',{name:'Whole-photo restoration preview'})).toBeInTheDocument();
 expect(container.querySelector('input[type=file]')).toBeNull();
 expect(screen.queryByRole('button',{name:'Prepare free restoration'})).not.toBeInTheDocument();
 expect(screen.getByText(/Processing is not enabled in this private preview/)).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Use the current Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 fireEvent.click(screen.getByRole('button',{name:'Color & detail repair'}));
 expect(screen.getByText(/different aspect ratio/)).toBeInTheDocument();
 expect(container.querySelectorAll('[data-old-photo-case]')).toHaveLength(3);
});
