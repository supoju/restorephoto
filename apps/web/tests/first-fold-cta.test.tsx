import React from 'react';
import {act,render,screen,fireEvent,waitFor,within} from '@testing-library/react';
import {Layout} from '@/components/Layout';
import {HomePage} from '@/pages/Home';
import {AnalyticsConsent,COOKIE_CHOICE_KEY,CLARITY_CHOICE_KEY} from '@/components/AnalyticsConsent';
import {GA_CONSENT_KEY} from '@/lib/analytics';
beforeEach(()=>localStorage.clear());

test('home hero introduces portrait restoration and opens the existing uploader from its only action', async () => {
  await act(async () => { render(<HomePage />); });
  const hero = screen.getByRole('region', { name: 'Restore Old Photos with AI' });
  const heroContent = within(hero);
  expect(heroContent.getByText('Portrait restoration')).toBeInTheDocument();
  expect(heroContent.getByText(/use our face photo restorer/i)).toBeInTheDocument();
  expect(heroContent.getByText(/keep your original and compare the eyes, nose, and mouth/i)).toBeInTheDocument();
  const action = heroContent.getByRole('button', { name: 'Choose a photo to check' });
  expect(hero.querySelectorAll('button, a[href], input[type="file"]')).toHaveLength(1);
  expect(action).toHaveAttribute('data-primary-action', 'upload');
  const picker = screen.getByTestId('upload-input');
  const openPicker = jest.spyOn(picker, 'click').mockImplementation(() => {});
  fireEvent.click(action);
  expect(openPicker).toHaveBeenCalledTimes(1);
  openPicker.mockRestore();
});
test('informational pages have one explicit first-view primary action without a new article',()=>{render(<Layout currentPath="/about" jsonLd="{}"><h1>About</h1></Layout>);expect(document.querySelector('[data-primary-action]')).toHaveTextContent('Upload a photo');});
test('compact cookie prompt still defaults optional analytics off; acknowledging does not grant',async()=>{render(<AnalyticsConsent/>);const banner=await screen.findByTestId('cookie-banner');expect(banner).toHaveAttribute('data-mode','notice');expect(localStorage.getItem(CLARITY_CHOICE_KEY)).not.toBe('granted');fireEvent.click(screen.getByRole('button',{name:'Got it'}));await waitFor(()=>expect(localStorage.getItem(COOKIE_CHOICE_KEY)).toBe('saved'));expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBe('denied');expect(localStorage.getItem(GA_CONSENT_KEY)).toBe('denied');fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));expect(await screen.findByTestId('cookie-banner')).toHaveAttribute('data-mode','settings');expect(screen.getAllByRole('checkbox').every((e:any)=>!e.checked)).toBe(true);});
