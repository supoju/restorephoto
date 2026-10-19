import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {runInNewContext} from 'node:vm';
import {AnalyticsConsent} from '@/components/AnalyticsConsent';
import {trackEvent,GA_CONSENT_KEY} from '@/lib/analytics';
import {ANALYTICS_HEAD} from '@/lib/analytics-head';
const win=window as any;
const PLAUSIBLE_KEY='restorephoto-plausible-flow-consent-v1';
function transform(){const g:any={URL,location:{origin:'https://restorephoto.org',hostname:'restorephoto.org'},navigator,localStorage,__fprAnalyticsTest:true};g.window=g;runInNewContext(ANALYTICS_HEAD.match(/<script>\s*([\s\S]*?)<\/script>/)![1],g);return g.plausible.o.transformRequest;}
function attempt(id:string){return trackEvent('tool_complete',{},'complete:'+id);}
function wire(){return transform()({n:'tool_complete',u:'https://restorephoto.org/'});}
beforeEach(()=>{localStorage.clear();sessionStorage.clear();win.__fprAnalyticsTest=true;win.__fprGaReady=false;win.plausible=jest.fn();history.replaceState({},'','/');Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});localStorage.setItem('restorephoto-cookie-choice-v2','saved');localStorage.setItem(GA_CONSENT_KEY,'granted');});
afterEach(()=>{cleanup();delete win.__fprAnalyticsTest;delete win.plausible;Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});});
test('legacy saved/granted never authorizes Plausible in application or page transform',()=>{
 render(<AnalyticsConsent/>);expect(attempt('old')).toBe(false);expect(win.plausible).not.toHaveBeenCalled();expect(wire()).toBeNull();expect(localStorage.getItem(PLAUSIBLE_KEY)).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));expect(screen.getByRole('checkbox',{name:/Visits and tool events.*Plausible/})).not.toBeChecked();
});
test('saving settings without selecting the new choice does not inherit legacy GA permission',()=>{
 render(<AnalyticsConsent/>);fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));fireEvent.click(screen.getByRole('button',{name:'Save preferences'}));expect(attempt('unchecked')).toBe(false);expect(wire()).toBeNull();expect(localStorage.getItem(PLAUSIBLE_KEY)).toBe('denied');
});
test('explicit current selection allows events; withdrawal and GPC block application and queued SDK transforms',()=>{
 render(<AnalyticsConsent/>);fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));fireEvent.click(screen.getByRole('checkbox',{name:/Visits and tool events.*Plausible/}));fireEvent.click(screen.getByRole('button',{name:'Save preferences'}));
 expect(localStorage.getItem(PLAUSIBLE_KEY)).toBe('granted');expect(attempt('explicit')).toBe(true);const queuedTransform=transform();expect(wire()).not.toBeNull();
 Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});expect(attempt('gpc')).toBe(false);expect(wire()).toBeNull();
 Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});fireEvent.click(screen.getByRole('button',{name:'Cookie settings'}));fireEvent.click(screen.getByRole('button',{name:'Essential only'}));
 expect(attempt('withdrawn')).toBe(false);expect(queuedTransform({n:'tool_complete',u:'https://restorephoto.org/'})).toBeNull();expect(win.plausible).toHaveBeenCalledTimes(1);
});
