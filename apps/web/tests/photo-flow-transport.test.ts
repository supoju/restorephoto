import {track,entranceProps} from '@/lib/shipsite-events';
import {usePhotoJob} from '@/lib/site-events';
import {act,renderHook} from '@testing-library/react';
import {trackEvent,GA_CONSENT_KEY} from '@/lib/analytics';
import {trackPlausibleFlow,PLAUSIBLE_FLOW_CONSENT_KEY} from '@/lib/photo-flow-analytics';
const win=window as any;
beforeEach(()=>{localStorage.clear();sessionStorage.clear();win.plausible=jest.fn();win.__fprAnalyticsTest=true;win.__fprGaReady=false;localStorage.setItem(GA_CONSENT_KEY,'granted');localStorage.setItem('restorephoto-plausible-flow-consent-v1','granted');history.replaceState({},'','/');});
afterEach(()=>{delete win.plausible;delete win.__fprAnalyticsTest;});
describe('first-party aggregate transport',()=>{
 const originalFetch=window.fetch;
 const originalEnv=process.env.NEXT_PUBLIC_BUILD_ENV;
 beforeEach(()=>{
  process.env.NEXT_PUBLIC_BUILD_ENV='preview';
  window.fetch=jest.fn().mockResolvedValue({ok:true,status:204});
  delete win.__shipsiteEvents;
  localStorage.clear();sessionStorage.clear();
 });
 afterEach(()=>{
  window.fetch=originalFetch;
  delete win.__shipsiteEvents;
  if(originalEnv===undefined)delete process.env.NEXT_PUBLIC_BUILD_ENV;else process.env.NEXT_PUBLIC_BUILD_ENV=originalEnv;
 });
 test.each(['preview','production'])('posts one sanitized event in %s without a session',env=>{
  process.env.NEXT_PUBLIC_BUILD_ENV=env;
  history.replaceState({},'','/pricing/?email=private@example.test#secret');
  track('task_error',{reason:'timeout',probe:1,filename:'private.jpg',attempt_id:'private',sid:'private',ref:'private',message:'private'});
  expect(window.fetch).toHaveBeenCalledTimes(1);
  const [url,init]=(window.fetch as jest.Mock).mock.calls[0];
  expect(url).toBe('/api/_site/events');
  expect(init).toMatchObject({method:'POST',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'});
  expect(JSON.parse(init.body)).toEqual({name:'task_error',path:'/pricing',props:{reason:'timeout',probe:1},sid:''});
  expect(win.__shipsiteEvents).toEqual([{name:'task_error',path:'/pricing',at:expect.any(String)}]);
  expect(localStorage.length).toBe(0);expect(sessionStorage.length).toBe(0);
  expect(win.plausible).not.toHaveBeenCalled();
 });
 test('does not accept browser payment facts',()=>{
  for(const name of ['purchase','refund','checkout_started','checkout_completed'])track(name as any,{});
  expect(window.fetch).not.toHaveBeenCalled();
 });
 test('entrance uses only a referring host and short campaign fields',()=>{
  const previous=Object.getOwnPropertyDescriptor(document,'referrer');
  try{
   Object.defineProperty(document,'referrer',{value:'https://search.example/private?q=secret',configurable:true});
   history.replaceState({},'','/?utm_source=search&utm_medium=link&utm_campaign=spring&utm_content=hero&code=private');
   expect(entranceProps()).toEqual({entrance:true,referrer:'search.example',utm_source:'search',utm_medium:'link',utm_campaign:'spring',utm_content:'hero'});
  }finally{if(previous)Object.defineProperty(document,'referrer',previous);else delete (document as any).referrer;}
 });
 test('only a started job can finish, and repeated image callbacks cannot count twice',()=>{
  const {result,unmount}=renderHook(()=>usePhotoJob('cloud'));
  act(()=>{
   result.current.finish('ok');
   result.current.start('image/png',{width:1000,height:1000});
   result.current.finish('ok');result.current.finish('ok');
   result.current.next('download');result.current.next('download');
   result.current.start(undefined,undefined,'retry');
   result.current.finish('error','timeout');result.current.next('another');
  });
  unmount();
  const rows=(window.fetch as jest.Mock).mock.calls.map(([,init])=>JSON.parse(init.body));
  expect(rows.map(row=>row.name)).toEqual(['task_start','task_complete','tool_job','task_start','task_error','tool_job']);
  expect(rows[2].props).toMatchObject({outcome:'ok',lane:'cloud',next:'download',fmt:'png',megapixels:1});
  expect(rows[3].props).toEqual({retry:true});
  expect(rows[5].props).toMatchObject({outcome:'error',reason:'timeout'});
 });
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
