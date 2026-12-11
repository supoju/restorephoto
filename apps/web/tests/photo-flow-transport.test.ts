import {runInNewContext} from 'node:vm';
import {ANALYTICS_HEAD} from '@/lib/analytics-head';
import {trackEvent,GA_CONSENT_KEY} from '@/lib/analytics';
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
test('restoration milestones and errors send only allowlisted properties',()=>{
 const privateFields={file:'private-photo-bytes',filename:'private-photo.png',url:'/private-result.png',error_message:'private raw error'};
 const job='private-job';
 trackEvent('tool_start',{...privateFields,input_type:'file'},`start:${job}`);
 trackEvent('tool_start',{...privateFields,input_type:'file'},`start:${job}`);
 trackEvent('tool_complete',privateFields,`complete:${job}`);
 trackEvent('tool_error',{...privateFields,stage:'processing',reason:'provider_error'},'error:known');
 trackEvent('tool_error',{...privateFields,stage:'processing',reason:'private raw error'},'error:invalid');
 expect(win.plausible.mock.calls).toEqual([
  ['tool_start',{props:{test_mode:'true'}}],
  ['tool_complete',{props:{test_mode:'true'}}],
  ['tool_error',{props:{test_mode:'true',stage:'processing',reason:'provider_error'}}],
  ['tool_error',{props:{test_mode:'true',stage:'processing'}}]
 ]);
});
