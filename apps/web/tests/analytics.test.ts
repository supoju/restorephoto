import {gaConfigured,GA_CONSENT_KEY,installAnalytics,setAnalyticsConsent,trackEvent,safeParams,startSignup,confirmLogin} from '@/lib/analytics';
import {createElement} from 'react';
import {render} from '@testing-library/react';
import {AnalyticsTags} from '@/components/AnalyticsTags';
import siteConfig from '../../../lib/site-config.json';
const oldBuildEnv=process.env.NEXT_PUBLIC_BUILD_ENV;
const win=window as any;
const originalFetch=window.fetch;
beforeEach(()=>{window.fetch=jest.fn(async()=>({ok:true,status:202}) as Response);delete win.__fprSitePageSent;delete win.__shipsiteEvents;});
afterEach(()=>{window.fetch=originalFetch;delete win.__fprSitePageSent;delete win.__shipsiteEvents;});
beforeEach(()=>{win.__fprAnalyticsTest=true;process.env.NEXT_PUBLIC_BUILD_ENV='production';localStorage.clear();sessionStorage.clear();for(const k of ['__fprGaReady','__fprGaInitialized','__fprGaPageSent','__fprGaImpressionSent','dataLayer','gtag'])delete win[k];document.querySelectorAll('[data-site-analytics]').forEach(e=>e.remove());history.replaceState({},'', '/');Object.defineProperty(document,'referrer',{value:'https://www.google.com/search?q=private',configurable:true});Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});});
afterEach(()=>{delete win.__fprAnalyticsTest;document.querySelectorAll('[data-site-analytics]').forEach(e=>e.remove());delete win.plausible;if(oldBuildEnv===undefined)delete process.env.NEXT_PUBLIC_BUILD_ENV;else process.env.NEXT_PUBLIC_BUILD_ENV=oldBuildEnv;});
function ready(){localStorage.setItem(GA_CONSENT_KEY,'granted');win.__fprGaReady=true;win.gtag=jest.fn();}
test.each(['staging','',undefined])('isolated build %s has no event delivery or backend request',env=>{
 if(env===undefined)delete process.env.NEXT_PUBLIC_BUILD_ENV;else process.env.NEXT_PUBLIC_BUILD_ENV=env;
 ready();win.plausible=jest.fn();render(createElement(AnalyticsTags));const dispose=installAnalytics();
 expect(trackEvent('task_start',{lane:'cloud'})).toBe(false);
 expect(trackEvent('export',{lane:'device'})).toBe(false);
 expect(window.fetch).not.toHaveBeenCalled();expect(win.__shipsiteEvents).toBeUndefined();
 expect(win.gtag).not.toHaveBeenCalled();expect(win.plausible).not.toHaveBeenCalled();
 expect(document.querySelectorAll('[data-site-analytics]')).toHaveLength(0);dispose();
});
test('explicit preview delivers anonymous events to its own Worker without activating vendors',()=>{
 process.env.NEXT_PUBLIC_BUILD_ENV='preview';ready();win.plausible=jest.fn();
 render(createElement(AnalyticsTags));const dispose=installAnalytics();
 expect(trackEvent('task_start',{lane:'cloud'})).toBe(true);
 expect(trackEvent('export',{lane:'device'})).toBe(true);
 expect(win.fetch.mock.calls.map(([url,init]:[string,RequestInit])=>{
  expect(url).toBe('/api/_site/events');expect(init.credentials).toBe('omit');
  return JSON.parse(init.body as string).name;
 })).toEqual(['page_view','task_start','export']);
 expect(win.gtag).not.toHaveBeenCalled();expect(win.plausible).not.toHaveBeenCalled();
 expect(document.querySelectorAll('[data-site-analytics]')).toHaveLength(0);dispose();
});
test('anonymous entrance is sent once across remounts without leaking URL values',()=>{
 history.replaceState({},'','/pricing/?utm_source=chatgpt.com&code=secret&email=private@example.com#private');
 installAnalytics()();installAnalytics()();
 expect(window.fetch).toHaveBeenCalledTimes(1);
 const [url,init]=win.fetch.mock.calls[0];expect(url).toBe('/api/_site/events');
 expect(init).toEqual(expect.objectContaining({method:'POST',mode:'same-origin',redirect:'error',keepalive:true,credentials:'omit',referrerPolicy:'origin'}));
 expect(JSON.parse(init.body)).toEqual({name:'page_view',path:'/pricing',sid:'',props:{entrance:true,referrer:'www.google.com',utm_source:'chatgpt.com'}});
 expect(win.__shipsiteEvents).toEqual([{name:'page_view',path:'/pricing',at:expect.any(String)}]);
 expect(sessionStorage.length).toBe(0);expect(localStorage.length).toBe(0);
});
test('one keyed occurrence produces one POST even on a rejected transport',()=>{
 win.fetch.mockRejectedValue(new Error('offline'));
 const input={lane:'cloud',reason:'timeout',filename:'private.png',sid:'private',attempt_id:'secret',ref:'private'};
 trackEvent('task_error',input,'isolated-job');trackEvent('task_error',input,'isolated-job');
 expect(window.fetch).toHaveBeenCalledTimes(1);
 expect(JSON.parse(win.fetch.mock.calls[0][1].body)).toEqual({name:'task_error',path:'/',sid:'',props:{lane:'cloud',reason:'timeout'}});
 trackEvent('task_error',input,'another-job');expect(window.fetch).toHaveBeenCalledTimes(2);
});
test('home visit uses the shared anonymous transport once without a vendor or saved consent',()=>{
 history.replaceState({},'','/?code=private&email=private@example.com');
 const input={filename:'private.png',account_id:'private',sid:'private',attempt_id:'private'};
 expect(trackEvent('home_visit',input,'home')).toBe(true);
 expect(trackEvent('home_visit',input,'home')).toBe(false);
 expect(window.fetch).toHaveBeenCalledTimes(1);
 expect(JSON.parse(win.fetch.mock.calls[0][1].body)).toEqual({name:'home_visit',path:'/',props:{},sid:''});
 expect(win.__shipsiteEvents).toEqual([{name:'home_visit',path:'/',at:expect.any(String)}]);
 expect(localStorage.length).toBe(0);expect(sessionStorage.length).toBe(0);
 history.replaceState({},'','/pricing/');
 expect(trackEvent('home_visit')).toBe(false);
});
test('QA probe is preserved without forwarding identifiers or arbitrary caller data',()=>{
 trackEvent('task_start',{lane:'cloud',retry:true,probe:1,attempt_id:'private',ref:'private'});
 expect(JSON.parse(win.fetch.mock.calls[0][1].body)).toEqual({name:'task_start',path:'/',props:{lane:'cloud',retry:true,probe:1},sid:''});
});
test('GPC also blocks anonymous homepage and task delivery',()=>{
 Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});
 installAnalytics()();
 expect(trackEvent('home_visit')).toBe(false);expect(trackEvent('task_start')).toBe(false);
 expect(window.fetch).not.toHaveBeenCalled();expect(win.__shipsiteEvents).toBeUndefined();
});
test('the browser cannot report verified payment or checkout outcomes',()=>{
 for(const name of ['purchase','refund','checkout_started','checkout_completed'])expect(trackEvent(name)).toBe(false);
 expect(window.fetch).not.toHaveBeenCalled();
});
test('a preview build does not send GA events',()=>{process.env.NEXT_PUBLIC_BUILD_ENV='preview';expect(gaConfigured()).toBe(false);ready();expect(trackEvent('tool_start',{input_type:'file'})).toBe(false);expect(win.gtag).not.toHaveBeenCalled();});
test('the tag loads with collection disabled until opt-in; withdrawal stops further events',()=>{render(createElement(AnalyticsTags));const cleanup=installAnalytics();const flag=`ga-disable-${siteConfig.analyticsTags.ga4}`;expect(document.querySelector('[data-site-analytics="ga4"]')).not.toBeNull();expect(win[flag]).toBe(true);expect(trackEvent('tool_start')).toBe(false);setAnalyticsConsent(true);expect(win.dataLayer.filter((a:any)=>a[0]==='event'&&a[1]==='page_view')).toHaveLength(1);setAnalyticsConsent(false);expect(trackEvent('tool_start')).toBe(false);expect(win[flag]).toBe(true);cleanup();});
test('page_view is emitted once even if the controller is remounted',()=>{render(createElement(AnalyticsTags));localStorage.setItem(GA_CONSENT_KEY,'granted');installAnalytics()();installAnalytics()();expect(win.dataLayer.filter((a:any)=>a[0]==='event'&&a[1]==='page_view')).toHaveLength(1);});
test('GPC blocks GA event delivery even with a stored grant',()=>{Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true});ready();const cleanup=installAnalytics();expect(trackEvent('tool_submit')).toBe(false);expect(win.gtag).not.toHaveBeenCalled();cleanup();});
test('payload strips private parameters and URL secrets but retains Google attribution',()=>{ready();history.replaceState({},'', '/pricing/?code=secret&email=test@example.com#private');trackEvent('tool_error',{error_code:'provider leaked test@example.com',error_message:'secret body',stage:'processing',user_id:'private',filename:'family.jpg',url:'https://signed/private'});const params=win.gtag.mock.calls[0][2];expect(params.error_code).toBe('OTHER');expect(params.referrer).toBe('www.google.com');expect(params.page_slug).toBe('/pricing');expect(params.page_location).toBe(location.origin+'/pricing/');expect(params.page_referrer).toBe('https://www.google.com/');expect(JSON.stringify(params)).not.toMatch(/test@|secret|family|signed|search\?q/);});
test('no fabricated money or unavailable feature events from browser',()=>{ready();for(const name of ['payment_success','purchase','payment_failed','refund','cancel','result_copy','result_share','result_regenerate'])expect(trackEvent(name)).toBe(false);expect(win.gtag).not.toHaveBeenCalled();});
test('checkout maps once to GA4 begin_checkout with catalog price, not caller money',()=>{ready();trackEvent('checkout_start',{plan:'oneoff_small_20261205',price:99999,amount:888});expect(win.gtag).toHaveBeenCalledWith('event','begin_checkout',expect.objectContaining({value:2.99,currency:'USD',items:[expect.objectContaining({item_id:'oneoff_small_20261205',quantity:1,price:2.99})]}));});
test('completion dedup is local and its private key never enters payload',()=>{ready();expect(trackEvent('tool_complete',{duration_ms:1234,resumed:false},'complete:private-job')).toBe(true);expect(trackEvent('tool_complete',{duration_ms:9999},'complete:private-job')).toBe(false);expect(JSON.stringify(win.gtag.mock.calls)).not.toContain('private-job');});
test('login completes only after a tracked start and confirmed account, once',()=>{ready();confirmLogin(true);expect(win.gtag).not.toHaveBeenCalled();startSignup('header');confirmLogin(false);expect(win.gtag.mock.calls.map((c:any)=>c[1])).toEqual(['signup_start']);confirmLogin(true);confirmLogin(true);expect(win.gtag.mock.calls.map((c:any)=>c[1])).toEqual(['signup_start','login']);});
test('invalid numbers, arbitrary attributes and unknown file type cannot leak',()=>{expect(safeParams('tool_start',{input_type:'file',input_size:Infinity,input_format:'secret',filename:'private'})).toEqual({input_type:'file',tool_name:'photo_restorer'});});