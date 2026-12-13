import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {Layout} from '@/components/Layout';
import {HomePage} from '@/pages/Home';
import {PRODUCT_FACTS} from '@/lib/product-facts';
import {within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {AnalyticsConsent,COOKIE_CHOICE_KEY,CLARITY_CHOICE_KEY} from '@/components/AnalyticsConsent';
import {GA_CONSENT_KEY} from '@/lib/analytics';
beforeEach(()=>localStorage.clear());
test.each([390,1280])('home has one keyboard-accessible first action at %i px',async width=>{
 const original=Object.getOwnPropertyDescriptor(window,'innerWidth');
 Object.defineProperty(window,'innerWidth',{configurable:true,value:width});
 try {
  const user=userEvent.setup();
  const {container}=render(<HomePage/>);
  const hero=container.querySelector<HTMLElement>('[data-block="hero"]')!;
  const chooser=within(hero).getByRole('button',{name:'Choose an old photo'});
  expect(container.querySelectorAll('[data-primary-action]')).toHaveLength(1);
  expect(hero.querySelectorAll('form button')).toHaveLength(1);
  expect(hero.querySelector('select,input[type=radio],input[type=checkbox],a[href^="/pricing"]')).toBeNull();
  expect(chooser).toHaveAttribute('type','button');
  expect(chooser).toBeEnabled();
  expect(hero).toHaveTextContent(PRODUCT_FACTS.freeLogin);
  expect(hero).toHaveTextContent(/30 days after a successful free result/);
  expect(hero).toHaveTextContent(/Nothing is uploaded and no free photo or credits are used/);
  expect(hero).toHaveTextContent(/Only upload photos you own or have permission to use/);
  expect(chooser).toHaveAccessibleDescription(/Sign in with Google/);
  const open=jest.spyOn(screen.getByTestId('upload-input'),'click').mockImplementation(()=>{});
  try {chooser.focus();await user.keyboard('{Enter}');expect(open).toHaveBeenCalledTimes(1);} finally {open.mockRestore();}
 } finally {if(original)Object.defineProperty(window,'innerWidth',original);}
});
test('informational pages have one explicit first-view primary action without a new article',()=>{render(<Layout currentPath="/about" jsonLd="{}"><h1>About</h1></Layout>);expect(document.querySelector('[data-primary-action]')).toHaveTextContent('Upload a photo');});
test('compact cookie prompt still defaults optional analytics off; acknowledging does not grant',async()=>{render(<AnalyticsConsent/>);const banner=await screen.findByTestId('cookie-banner');expect(banner).toHaveAttribute('data-mode','notice');expect(localStorage.getItem(CLARITY_CHOICE_KEY)).not.toBe('granted');fireEvent.click(screen.getByRole('button',{name:'Got it'}));await waitFor(()=>expect(localStorage.getItem(COOKIE_CHOICE_KEY)).toBe('saved'));expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBe('denied');expect(localStorage.getItem(GA_CONSENT_KEY)).toBe('denied');fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));expect(await screen.findByTestId('cookie-banner')).toHaveAttribute('data-mode','settings');expect(screen.getAllByRole('checkbox').every((e:any)=>!e.checked)).toBe(true);});
