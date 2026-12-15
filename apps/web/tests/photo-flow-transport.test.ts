import {runInNewContext} from 'node:vm';
import {ANALYTICS_HEAD} from '@/lib/analytics-head';
import {trackEvent,GA_CONSENT_KEY} from '@/lib/analytics';
import {trackPlausibleFlow,PLAUSIBLE_FLOW_CONSENT_KEY} from '@/lib/photo-flow-analytics';
const win=window as any;
beforeEach(()=>{localStorage.clear();sessionStorage.clear();win.plausible=jest.fn();win.__fprAnalyticsTest=true;win.__fprGaReady=false;localStorage.setItem(GA_CONSENT_KEY,'granted');localStorage.setItem('restorephoto-plausible-flow-consent-v1','granted');history.replaceState({},'','/');});
afterEach(()=>{delete win.plausible;delete win.__fprAnalyticsTest;});
test('business event reaches Plausible independently of GA configuration, once with local-only key',()=>{
 delete process.env.GA4_MEASUREMENT_ID;
 expect(trackEvent('tool_complete',{},'complete:private-task')).toBe(true);
 trackEvent('tool_complete',{},'complete:private-task');
 expect(win.plausible).toHaveBeenCalledTimes(1);
 expect(win.plausible.mock.calls[0][0]).toBe('tool_complete');
 expect(win.plausible.mock.calls[0][1].props.test_mode).toBe('true');
 expect(JSON.stringify(win.plausible.mock.calls)).not.toContain('private-task');
});

test('home result outcomes send only allowed fields and enum values',()=>{
 const privateInput={filename:'private.png',image_url:'https://example.test/private.png',task_id:'private-task',account_id:'private-account',error_message:'private error',test_mode:'false'};
 expect(trackPlausibleFlow('home_restoration_started',{...privateInput,reason:'network_error'})).toBe(true);
 expect(trackPlausibleFlow('home_result_displayed',{...privateInput,reason:'network_error'})).toBe(true);
 expect(trackPlausibleFlow('home_result_not_displayed',{...privateInput,reason:'image_load_failed'})).toBe(true);
 expect(trackPlausibleFlow('home_result_not_displayed',{reason:'private error'})).toBe(true);
 expect(trackPlausibleFlow('home_result_not_displayed',{reason:'unknown'})).toBe(true);
 expect(win.plausible.mock.calls).toEqual([
  ['home_restoration_started',{props:{test_mode:'true'}}],
  ['home_result_displayed',{props:{test_mode:'true'}}],
  ['home_result_not_displayed',{props:{test_mode:'true',reason:'image_load_failed'}}],
  ['home_result_not_displayed',{props:{test_mode:'true'}}],
  ['home_result_not_displayed',{props:{test_mode:'true'}}]
 ]);
});

test.each([GA_CONSENT_KEY,PLAUSIBLE_FLOW_CONSENT_KEY])('home result outcomes require consent under %s',key=>{
 localStorage.removeItem(key);
 expect(trackPlausibleFlow('home_result_displayed',{})).toBe(false);
 expect(trackPlausibleFlow('home_result_not_displayed',{reason:'result_unavailable'})).toBe(false);
 expect(win.plausible).not.toHaveBeenCalled();
});
