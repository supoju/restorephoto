const oldBuildEnv=process.env.NEXT_PUBLIC_BUILD_ENV;
import {trackEvent,GA_CONSENT_KEY,createJobMeasurement} from '@/lib/analytics';
import {trackPlausibleFlow,PLAUSIBLE_FLOW_CONSENT_KEY} from '@/lib/photo-flow-analytics';
const win=window as any;
const originalFetch=window.fetch;
beforeEach(()=>{window.fetch=jest.fn(async()=>({status:202,ok:true}) as Response);});
afterEach(()=>{window.fetch=originalFetch;});
beforeEach(()=>{process.env.NEXT_PUBLIC_BUILD_ENV='production';localStorage.clear();sessionStorage.clear();win.plausible=jest.fn();win.__fprAnalyticsTest=true;win.__fprGaReady=false;localStorage.setItem(GA_CONSENT_KEY,'granted');localStorage.setItem('restorephoto-plausible-flow-consent-v1','granted');history.replaceState({},'','/');});
afterEach(()=>{delete win.plausible;delete win.__fprAnalyticsTest;delete win.gtag;if(oldBuildEnv===undefined)delete process.env.NEXT_PUBLIC_BUILD_ENV;else process.env.NEXT_PUBLIC_BUILD_ENV=oldBuildEnv;});

test.each(['staging',''])('isolated build %s blocks both transports despite consent and test marker',env=>{
 process.env.NEXT_PUBLIC_BUILD_ENV=env;
 win.gtag=jest.fn();win.__fprGaReady=true;
 expect(trackEvent('tool_complete',{},'preview-attempt')).toBe(false);
 expect(trackPlausibleFlow('home_result_displayed',{},'preview-result')).toBe(false);
 expect(win.plausible).not.toHaveBeenCalled();
 expect(win.gtag).not.toHaveBeenCalled();
 expect(trackEvent('task_complete',{duration_ms:123},'preview-completion')).toBe(false);
 expect(window.fetch).not.toHaveBeenCalled();
 expect(sessionStorage.getItem('fpr-plausible-flow:home_result_displayed:preview-result')).toBeNull();
});
test('preview sends only first-party job events, even with vendor consent and a test marker',()=>{
 process.env.NEXT_PUBLIC_BUILD_ENV='preview';win.gtag=jest.fn();win.__fprGaReady=true;
 const job=createJobMeasurement('cloud');job.start('image/png');job.finish('error','timeout');job.next('retry');
 expect(trackPlausibleFlow('home_result_displayed',{})).toBe(false);
 expect(win.gtag).not.toHaveBeenCalled();expect(win.plausible).not.toHaveBeenCalled();
 const bodies=win.fetch.mock.calls.map(([url,init]:[string,RequestInit])=>{
  expect(url).toBe('/api/_site/events');expect(init.method).toBe('POST');
  return JSON.parse(init.body as string);
 });
 expect(bodies.map((v:any)=>v.name)).toEqual(['task_start','task_error','tool_job']);
 expect(bodies[1].props).toEqual({lane:'cloud',reason:'timeout'});
 expect(bodies[2].props).toEqual({lane:'cloud',outcome:'error',reason:'timeout',fmt:'png',ms:expect.any(Number),next:'retry'});
 expect(bodies.every((v:any)=>v.sid==='')).toBe(true);
});
test('a real job reports one start, one outcome and one subsequent action without replay',()=>{
 const job=createJobMeasurement('cloud');
 expect(job.finish('ok')).toBe(false);
 job.start('image/jpeg',false,3000000);
 job.start('image/jpeg',false,3000000);
 expect(job.finish('ok')).toBe(true);
 expect(job.finish('ok')).toBe(false);
 job.next('download');
 job.next('leave');
 trackEvent('export',{lane:'cloud',file_format:'png'});
 const requests=win.fetch.mock.calls.map(([url,init]:[string,RequestInit])=>{
  expect(url).toBe('/api/_site/events');
  expect(init.method).toBe('POST');
  return JSON.parse(init.body as string);
 });
 expect(requests.map((v:any)=>v.name)).toEqual(['task_start','task_complete','tool_job','export']);
 expect(requests[2].props).toEqual({next:'download',outcome:'ok',lane:'cloud',ms:expect.any(Number),fmt:'jpeg',megapixels:3});
 expect(requests.every((v:any)=>v.sid===''&&v.path==='/')).toBe(true);
});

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
