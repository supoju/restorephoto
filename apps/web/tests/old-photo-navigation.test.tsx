import * as React from 'react';
import {render,screen,within,act} from '@testing-library/react';
import {HomePage} from '@/pages/Home';
import {Header} from '@/components/Header';
test('homepage exposes only old-photo processing with one primary upload',async()=>{
 await act(async()=>{render(<HomePage/>);});
 expect(screen.getByRole('button',{name:'Upload an old photo'})).toBeInTheDocument();
 expect(screen.queryByRole('radio')).toBeNull();expect(screen.queryByRole('link',{name:'Face Enhancer'})).toBeNull();
});

test('primary navigation exposes both tools under one Tools menu',()=>{
 render(<Header currentPath="/"/>);
 const primary=screen.getByRole('navigation',{name:'Primary'});
 expect(within(primary).getByRole('link',{name:'Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(within(primary).getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('aria-current','page');
 expect(within(primary).getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('href','/');
 expect(within(primary).queryByRole('link',{name:'About'})).not.toBeInTheDocument();
 expect(screen.getByText('Tools',{selector:'summary'})).toBeInTheDocument();
});