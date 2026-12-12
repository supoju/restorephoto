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
test.each(['tool_start','tool_complete'])('%s filters reasons and private fields in both transports',event=>{
 const oldId=process.env.GA4_MEASUREMENT_ID,oldEnhanced=process.env.GA4_ENHANCED_MEASUREMENT_DISABLED;
 process.env.GA4_MEASUREMENT_ID='G-TEST12345';process.env.GA4_ENHANCED_MEASUREMENT_DISABLED='true';
 win.__fprGaReady=true;win.gtag=jest.fn();
 try{
  const privateFields={image:'private-image',filename:'private.png',url:'/private-result.png',task_id:'private-task',account_id:'private-account',error_message:'private-error',input_size:123};
  localStorage.setItem(GA_CONSENT_KEY,'denied');
  expect(trackEvent(event,privateFields,'denied:private-task')).toBe(false);
  expect(win.gtag).not.toHaveBeenCalled();expect(win.plausible).not.toHaveBeenCalled();
  localStorage.setItem(GA_CONSENT_KEY,'granted');
  trackEvent(event,{...privateFields,reason:'timeout'},'allowed:private-task');
  trackEvent(event,{...privateFields,reason:'private-error'},'filtered:private-task');
  trackEvent(event,{},'absent:private-task');
  trackEvent(event,{reason:'unknown'},'unknown:private-task');
  expect(win.plausible.mock.calls.map((c:any)=>c[1].props)).toEqual([{test_mode:'true',reason:'timeout'},...Array.from({length:3},()=>({test_mode:'true'}))]);
  const params=win.gtag.mock.calls.map((c:any)=>c[2]);
  expect(params.map((p:any)=>p.reason)).toEqual(['timeout',undefined,undefined,undefined]);
  expect(params.every((p:any)=>p.page_slug==='/'&&!('input_size' in p))).toBe(true);
  expect(JSON.stringify(params)).not.toContain('private');
 }finally{
  if(oldId===undefined)delete process.env.GA4_MEASUREMENT_ID;else process.env.GA4_MEASUREMENT_ID=oldId;
  if(oldEnhanced===undefined)delete process.env.GA4_ENHANCED_MEASUREMENT_DISABLED;else process.env.GA4_ENHANCED_MEASUREMENT_DISABLED=oldEnhanced;
  win.__fprGaReady=false;delete win.gtag;
 }
});
