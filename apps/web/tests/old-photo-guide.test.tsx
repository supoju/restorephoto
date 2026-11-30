import * as React from 'react';
import {render,screen,act} from '@testing-library/react';
import {GrowthLinks,GrowthPage} from '@/pages/Growth';
import {GROWTH_PAGES,growthMeta} from '@/lib/growth-content';
test('phone workflow explains file choice, review and saving without promising new capabilities',async()=>{
 await act(async()=>{render(<GrowthPage path="/restore-blurry-face-photo"/>);});
 expect(screen.getByRole('heading',{name:'How to restore a blurry old photo on your phone'})).toBeInTheDocument();
 expect(screen.getByText(/Save the result to your phone/)).toBeInTheDocument();
});
test('guides offer a complete old-photo workflow rather than a synonym landing page',()=>{
 render(<GrowthLinks/>);
 expect(screen.getByRole('link',{name:/How to restore old photos/i})).toHaveAttribute('href','/guides/how-to-restore-old-photos/');
});
test('complete guide has a unique task-specific answer, tool choices, preservation steps and metadata',()=>{
 const path='/guides/how-to-restore-old-photos';
 // The route is deliberately expected before it exists.
 const page=GROWTH_PAGES[path as keyof typeof GROWTH_PAGES];
 expect(page).toBeDefined();
 render(<GrowthPage path={path as keyof typeof GROWTH_PAGES}/>);
 expect(screen.getByRole('heading',{level:1,name:'How to Restore Old Photos'})).toBeInTheDocument();
 expect(screen.getByRole('heading',{name:'Choose the repair your photo needs'})).toBeInTheDocument();
 expect(screen.getByRole('heading',{name:'Keep the original and the story'})).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(growthMeta(path as keyof typeof GROWTH_PAGES).canonical).toBe('https://restorephoto.org/guides/how-to-restore-old-photos/');
});
