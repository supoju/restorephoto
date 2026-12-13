import * as React from 'react';
import {render,screen,act,within} from '@testing-library/react';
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
test('complete guide orders the preservation, preparation, repair and review steps',()=>{
 const path='/guides/how-to-restore-old-photos';
 expect(GROWTH_PAGES[path]).toBeDefined();
 render(<GrowthPage path={path}/>);
 const article=within(screen.getByRole('article'));
 expect(article.getByRole('heading',{level:1,name:'How to Restore Old Photos'})).toBeInTheDocument();
 const steps=[
  'Quick answer',
  '1. Protect and digitize the original',
  '2. Make a separate working copy',
  '3. Choose a repair that matches the problem',
  '4. Restore one photo, compare it, and save it separately'
 ];
 expect(article.getAllByRole('heading',{level:2}).slice(0,steps.length).map(h=>h.textContent)).toEqual(steps);
 const [quick,digitize,copy,modes,review]=steps.map(name=>within(article.getByRole('region',{name})));
 expect(quick.getByText(/scan and restore old photos/i)).toBeInTheDocument();
 const items=quick.getAllByRole('listitem');
 expect(items).toHaveLength(3);
 expect(items[0]).toHaveTextContent(/keep the original/i);
 expect(items[1]).toHaveTextContent(/check the copy/i);
 expect(items[2]).toHaveTextContent(/restore and compare/i);
 expect(digitize.getByText(/before uploading/i)).toHaveTextContent(/glare.*sharp.*edges.*cropping/i);
 expect(copy.getByText(/untouched master/i)).toHaveTextContent(/JPG, PNG, or WebP.*larger than 20 MB, save a smaller copy/i);
 const [face,whole]=modes.getAllByRole('listitem');
 expect(face).toHaveTextContent(/Face Enhancer:.*face is soft or blurry/i);
 expect(whole).toHaveTextContent(/Old Photo Restoration:.*whole photo has faded/i);
 expect(modes.getByRole('link',{name:'blurry-face guide'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(review.getByText(/compare the result with your untouched digital master/i)).toHaveTextContent(/facial features.*clothing.*background.*decide whether to keep/i);
 expect(review.getByRole('link',{name:'Open the upload tool and restore one photo'})).toHaveAttribute('href','/#restore-photo');
 expect(article.queryByText(/pricing|credit cost|subscription|free photo/i)).not.toBeInTheDocument();
 expect(growthMeta(path).canonical).toBe('https://restorephoto.org/guides/how-to-restore-old-photos/');
});
