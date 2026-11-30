import * as React from 'react';
import {render,screen,within,act} from '@testing-library/react';
import {HomePage} from '@/pages/Home';
import {Header} from '@/components/Header';
test('homepage distinguishes current face processing from the private whole-photo preview',async()=>{
 await act(async()=>{render(<HomePage/>);});
 expect(screen.getByRole('heading',{name:'Choose the repair your photo needs'})).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Whole-photo repair preview'})).toHaveAttribute('href','/restore-old-family-photos/');
});

test('primary navigation exposes both tools, with secondary links in a mobile menu',()=>{
 render(<Header currentPath="/restore-old-family-photos"/>);
 const primary=screen.getByRole('navigation',{name:'Primary'});
 expect(within(primary).getByRole('link',{name:'Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(within(primary).getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('aria-current','page');
 expect(within(primary).getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('href','/restore-old-family-photos/');
 expect(within(primary).queryByRole('link',{name:'About'})).not.toBeInTheDocument();
 expect(screen.getByText('Menu',{selector:'summary'})).toBeInTheDocument();
});
