import {gaConfigured,GA_CONSENT_KEY,installAnalytics,setAnalyticsConsent,trackEvent,safeParams,startSignup,confirmLogin} from '@/lib/analytics';
import {createElement} from 'react';
import {render} from '@testing-library/react';
import {AnalyticsTags} from '@/components/AnalyticsTags';
import {SiteEvents} from '@/components/SiteEvents';
import siteConfig from '../../../lib/site-config.json';
const oldBuildEnv=process.env.NEXT_PUBLIC_BUILD_ENV;
const win=window as any;
beforeEach(()=>{win.__fprAnalyticsTest=true;process.env.NEXT_PUBLIC_BUILD_ENV='production';localStorage.clear();sessionStorage.clear();for(const k of ['__fprGaReady','__fprGaInitialized','__fprGaPageSent','__fprGaImpressionSent','dataLayer','gtag'])delete win[k];document.querySelectorAll('[data-site-analytics]').forEach(e=>e.remove());history.replaceState({},'', '/');Object.defineProperty(document,'referrer',{value:'https://www.google.com/search?q=private',configurable:true});Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});});
afterEach(()=>{delete win.__fprAnalyticsTest;document.querySelectorAll('[data-site-analytics]').forEach(e=>e.remove());delete win.plausible;if(oldBuildEnv===undefined)delete process.env.NEXT_PUBLIC_BUILD_ENV;else process.env.NEXT_PUBLIC_BUILD_ENV=oldBuildEnv;});
function ready(){localStorage.setItem(GA_CONSENT_KEY,'granted');win.__fprGaReady=true;win.gtag=jest.fn();}
test('site page view survives layout remount without duplication and export is counted per press',()=>{
 const previous=window.fetch;
 window.fetch=jest.fn().mockResolvedValue({ok:true,status:204});
 process.env.NEXT_PUBLIC_BUILD_ENV='preview';
 const button=document.createElement('button');button.setAttribute('data-shipsite-export','');document.body.appendChild(button);
 try{
  const first=render(createElement(SiteEvents));first.unmount();
  const second=render(createElement(SiteEvents));button.click();button.click();second.unmount();button.click();
  const calls=(window.fetch as jest.Mock).mock.calls;
  expect(calls.map(([url,init])=>[url,JSON.parse(init.body).name])).toEqual([['/api/_site/events','page_view'],['/api/_site/events','export'],['/api/_site/events','export']]);
  expect(JSON.parse(calls[0][1].body).props).toMatchObject({entrance:true,referrer:'www.google.com'});
 }finally{button.remove();window.fetch=previous;}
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