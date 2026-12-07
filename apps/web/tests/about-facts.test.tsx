import React from 'react';
import {render,screen,cleanup} from '@testing-library/react';
import {AboutPage} from '@/pages/About';
import {aboutMeta} from '@/lib/page-meta';
afterEach(cleanup);
test('About explains and links both actual tools and the live credit calculator',()=>{
 render(<AboutPage/>);
 expect(screen.getByRole('link',{name:'Old Photo Restoration'})).toHaveAttribute('href','/#restore-photo');
 expect(screen.getByRole('link',{name:'Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(screen.getByRole('link',{name:'estimate the credits for your photos'})).toHaveAttribute('href','/pricing/#credit-calculator');
 expect(screen.getByText(/1 credit per successful paid photo; whole-photo restoration uses 4/)).toBeInTheDocument();
});
test('public operator and support are stated without invented professional credentials or biography',()=>{
 const {container}=render(<AboutPage/>);
 expect(screen.getByText('suhunter')).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'support@restorephoto.org'})).toHaveAttribute('href','mailto:support@restorephoto.org');
 expect(container.textContent).not.toMatch(/certified|award-winning|founded in|years of experience|trusted by \d/i);
});
test('trust copy preserves privacy, synthetic-example and AI limitation boundaries',()=>{
 render(<AboutPage/>);
 expect(screen.getByText(/Where we use synthetic demonstration photos, we label them/)).toBeInTheDocument();
 expect(screen.getByText(/A clearer result is not historical evidence/)).toBeInTheDocument();
 expect(screen.getByText(/Photo access expires 24 hours after upload/)).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Privacy'})).toHaveAttribute('href','/privacy/');
});
test('About metadata and schema reflect both tools instead of the old face-only positioning',()=>{
 const meta=aboutMeta();expect(meta.title).toContain('Old Photo Restoration & Face Enhancement');expect(meta.description).toContain('suhunter');
 const graph=JSON.parse(meta.jsonLd)['@graph'];expect(graph.some((n:any)=>n['@type']==='AboutPage'&&n.name===meta.title)).toBe(true);
});
