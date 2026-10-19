import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {AnalyticsConsent} from '@/components/AnalyticsConsent';
import {PlausibleFlowDisclosure} from '@/components/PlausibleFlowDisclosure';
import {PrivacyPage} from '@/pages/Privacy';
import {CookiesPage} from '@/pages/Cookies';
import {trackEvent,GA_CONSENT_KEY,setAnalyticsConsent} from '@/lib/analytics';
import {flowReason} from '@/lib/photo-flow-analytics';
const win=window as any;
beforeEach(()=>{localStorage.clear();sessionStorage.clear();win.__fprAnalyticsTest=true;win.plausible=jest.fn();win.__fprGaReady=false;history.replaceState({},'','/');});
afterEach(()=>{cleanup();delete win.__fprAnalyticsTest;delete win.plausible;});
test('the existing settings explicitly name Plausible; consent and withdrawal gate both attempts',()=>{
 render(<AnalyticsConsent/>);fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));
 const choice=screen.getByRole('checkbox',{name:/Visits and tool events.*Plausible/});expect(choice).not.toBeChecked();
 expect(trackEvent('tool_complete',{},'complete:fixture')).toBe(false);
 fireEvent.click(choice);fireEvent.click(screen.getByRole('button',{name:'Save preferences'}));
 expect(trackEvent('tool_complete',{},'complete:fixture')).toBe(true);
 setAnalyticsConsent(false);expect(trackEvent('tool_complete',{},'complete:second')).toBe(false);
 setAnalyticsConsent(true);expect(trackEvent('tool_complete',{},'complete:fixture')).toBe(false);
 expect(win.plausible).toHaveBeenCalledTimes(1);
});
test('a blocked deduplication store suppresses telemetry rather than risking replay',()=>{
 localStorage.setItem(GA_CONSENT_KEY,'granted');localStorage.setItem('restorephoto-plausible-flow-consent-v1','granted');const spy=jest.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('blocked');});
 try{expect(trackEvent('tool_complete',{},'complete:fixture')).toBe(false);expect(win.plausible).not.toHaveBeenCalled();}finally{spy.mockRestore();}
});
test.each([['UNSUPPORTED_MEDIA_TYPE','unsupported_format'],['UPLOAD_TOO_LARGE','file_too_large'],['PROVIDER_TIMEOUT','timeout'],['RATE_LIMITED','rate_limited'],['PROVIDER_ERROR','provider_error'],['ASSET_EXPIRED','result_unavailable'],['NETWORK_ERROR','network_error'],['untrusted free text','unknown']])('fixed reason mapping %s', (code,reason)=>{expect(flowReason(code)).toBe(reason);});
test('privacy and cookies disclose the optional event boundary without requiring GA configuration',()=>{
 for(const Page of [PrivacyPage,CookiesPage]){const v=render(<Page/>);expect(screen.getByRole('heading',{name:'Optional tool measurement with Plausible'})).toBeInTheDocument();expect(screen.getByText(/Result-link actions do not prove/)).toBeInTheDocument();v.unmount();}
 render(<PlausibleFlowDisclosure/>);expect(screen.getByText(/Task identifiers used to prevent repeat counting remain/)).toBeInTheDocument();
});
