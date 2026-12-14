import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {Layout} from '@/components/Layout';
import {HomePage} from '@/pages/Home';
import {PRODUCT_FACTS} from '@/lib/product-facts';
import userEvent from '@testing-library/user-event';
import {AnalyticsConsent,COOKIE_CHOICE_KEY,CLARITY_CHOICE_KEY} from '@/components/AnalyticsConsent';
import {GA_CONSENT_KEY} from '@/lib/analytics';
beforeEach(()=>localStorage.clear());
test.each([390,1280])('home first view at %ipx has one keyboard-operable primary photo action',async width=>{
 const previous=window.innerWidth;
 Object.defineProperty(window,'innerWidth',{configurable:true,writable:true,value:width});
 try {
  const user=userEvent.setup();
  const {container}=render(<HomePage/>);
  const hero=container.querySelector('[data-block="hero"]')!;
  const form=hero.querySelector('form')!;
  expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);
  expect(screen.getByRole('heading',{level:1,name:'Restore old photos'})).toBeInTheDocument();
  expect(hero.querySelector('.photo-eyebrow,.archival-hero-subhead')).toBeNull();
  expect(hero.nextElementSibling).toHaveAttribute('data-block','before-after');
  const button=screen.getByRole('button',{name:'Choose a photo'});
  expect(button).toHaveAttribute('type','button');
  expect(screen.getByTestId('upload-input')).not.toHaveAttribute('multiple');
  expect(form.querySelectorAll('button')).toHaveLength(1);
  expect(container.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
  expect(form.querySelector('input[type=checkbox], [aria-pressed], a[href^="/pricing"]')).toBeNull();
  expect(form).not.toHaveTextContent(PRODUCT_FACTS.freeLogin);
  expect(form).not.toHaveTextContent(PRODUCT_FACTS.upload);
  expect(form).not.toHaveTextContent(/30 days|daily availability|permission|right to upload|credits/i);
  expect(button).toHaveAccessibleDescription('Preview on your device without uploading. Sign in with Google to restore your photo.');
  expect(button).toBeEnabled();
  const open=jest.spyOn(screen.getByTestId('upload-input'),'click').mockImplementation(()=>{});
  try {button.focus();await user.keyboard('{Enter}');expect(open).toHaveBeenCalledTimes(1);}
  finally {open.mockRestore();}
 } finally {Object.defineProperty(window,'innerWidth',{configurable:true,writable:true,value:previous});}
});
test('home keeps direct privacy and terms links in the shared footer',()=>{
 const {container}=render(<Layout currentPath="/" jsonLd="{}"><HomePage/></Layout>);
 const footer=screen.getByRole('contentinfo');
 expect(footer.querySelector('a[href="/privacy/"]')).toHaveTextContent('Privacy');
 expect(footer.querySelector('a[href="/terms/"]')).toHaveTextContent('Terms');
 expect(container.querySelectorAll('main [data-primary-action]')).toHaveLength(1);
});
test('informational pages have one explicit first-view primary action without a new article',()=>{render(<Layout currentPath="/about" jsonLd="{}"><h1>About</h1></Layout>);expect(document.querySelector('[data-primary-action]')).toHaveTextContent('Upload a photo');});
test('compact cookie prompt still defaults optional analytics off; acknowledging does not grant',async()=>{render(<AnalyticsConsent/>);const banner=await screen.findByTestId('cookie-banner');expect(banner).toHaveAttribute('data-mode','notice');expect(localStorage.getItem(CLARITY_CHOICE_KEY)).not.toBe('granted');fireEvent.click(screen.getByRole('button',{name:'Got it'}));await waitFor(()=>expect(localStorage.getItem(COOKIE_CHOICE_KEY)).toBe('saved'));expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBe('denied');expect(localStorage.getItem(GA_CONSENT_KEY)).toBe('denied');fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));expect(await screen.findByTestId('cookie-banner')).toHaveAttribute('data-mode','settings');expect(screen.getAllByRole('checkbox').every((e:any)=>!e.checked)).toBe(true);});
