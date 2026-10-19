import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {AnalyticsConsent,COOKIE_CHOICE_KEY,CLARITY_CHOICE_KEY} from '@/components/AnalyticsConsent';
import {GA_CONSENT_KEY} from '@/lib/analytics';
beforeEach(()=>{localStorage.clear();sessionStorage.clear();Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});});
afterEach(cleanup);
test('one compact notice has a single action; continued use never implies optional analytics consent',()=>{
 const {unmount}=render(<AnalyticsConsent/>);
 expect(screen.getAllByTestId('cookie-banner')).toHaveLength(1);
 expect(screen.getByRole('link',{name:'Cookie policy'})).toHaveAttribute('href','/cookies/');
 expect(screen.queryByRole('button',{name:'Accept optional cookies'})).toBeNull();
 expect(localStorage.getItem(GA_CONSENT_KEY)).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Got it'}));
 expect(localStorage.getItem(GA_CONSENT_KEY)).toBe('denied');
 expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBe('denied');
 expect(screen.queryByTestId('cookie-banner')).toBeNull();
 unmount();render(<AnalyticsConsent/>);
 expect(screen.queryByTestId('cookie-banner')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));
 expect(screen.getByRole('button',{name:'Save preferences'})).toBeInTheDocument();
});
test('settings allow explicit selective opt-in and withdrawal without inferring another provider permission',()=>{
 render(<AnalyticsConsent/>);
 fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));
 fireEvent.click(screen.getByLabelText('Visits and tool events — Plausible and Google Analytics (when configured)'));
 fireEvent.click(screen.getByRole('button',{name:'Save preferences'}));
 expect(localStorage.getItem(GA_CONSENT_KEY)).toBe('granted');
 expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBe('denied');
 fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));
 fireEvent.click(screen.getByRole('button',{name:'Essential only'}));
 expect(localStorage.getItem(GA_CONSENT_KEY)).toBe('denied');
 expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBe('denied');
});
test('legacy Clarity permission never silently opts users into new GA4',()=>{
 localStorage.setItem('restorephoto-clarity-consent-v1','granted');render(<AnalyticsConsent/>);
 expect(screen.getByTestId('cookie-banner')).toBeInTheDocument();
 expect(localStorage.getItem(GA_CONSENT_KEY)).toBeNull();
 expect(localStorage.getItem(CLARITY_CHOICE_KEY)).toBeNull();
});
test('GPC avoids nagging and keeps optional controls disabled',()=>{
 Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});render(<AnalyticsConsent/>);
 expect(screen.queryByTestId('cookie-banner')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));
 expect(screen.getByLabelText('Visits and tool events — Plausible and Google Analytics (when configured)')).toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Essential only'}));
 expect(localStorage.getItem(COOKIE_CHOICE_KEY)).toBe('saved');
});
