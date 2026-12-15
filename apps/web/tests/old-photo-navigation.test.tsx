import * as React from 'react';
import {render,screen,within,act} from '@testing-library/react';
import {HomePage} from '@/pages/Home';
import {Header} from '@/components/Header';
test('homepage exposes only old-photo processing with one primary upload',async()=>{
 await act(async()=>{render(<HomePage/>);});
 expect(screen.getByRole('button',{name:'Choose a photo'})).toHaveAttribute('data-primary-action','upload');
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','old_photo');
 expect(screen.queryByRole('button',{name:/Face Enhancer|Old Photo Restoration|Check my photo/})).toBeNull();
 expect(screen.queryByRole('radio')).toBeNull();expect(screen.queryByRole('link',{name:'Face Enhancer'})).toBeNull();
});

test('primary navigation exposes both tools under one Tools menu',()=>{
 render(<Header currentPath="/"/>);
 const primary=screen.getByRole('navigation',{name:'Primary'});
 expect(within(primary).getByRole('link',{name:'Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(within(primary).getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('aria-current','page');
 expect(within(primary).getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('href','/');
 expect(within(primary).getByRole('link',{name:'About'})).toHaveAttribute('href','/about/');
 expect(within(primary).getByRole('link',{name:'Contact'})).toHaveAttribute('href','/contact/');
 expect(primary.querySelectorAll('details')).toHaveLength(2);
 expect(screen.getByText('More',{selector:'summary'})).toBeInTheDocument();
 for(const name of ['Pricing','Examples','Guides'])expect(within(primary).getByRole('link',{name})).toBeInTheDocument();
 expect(screen.getByText('Tools',{selector:'summary'})).toBeInTheDocument();
});