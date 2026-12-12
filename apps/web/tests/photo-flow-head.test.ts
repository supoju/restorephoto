import {plausibleOptions} from '@/lib/analytics-head';
import {GA_CONSENT_KEY} from '@/lib/analytics';
import {PLAUSIBLE_FLOW_CONSENT_KEY} from '@/lib/photo-flow-analytics';
const win=window as any;
afterEach(()=>{delete win.__fprAnalyticsTest;localStorage.clear();Object.defineProperty(navigator,'globalPrivacyControl',{value:false,configurable:true});});
function options(test=true,consent='granted',gpc=false){win.__fprAnalyticsTest=test;localStorage.setItem(GA_CONSENT_KEY,consent);localStorage.setItem(PLAUSIBLE_FLOW_CONSENT_KEY,consent);Object.defineProperty(navigator,'globalPrivacyControl',{value:gpc,configurable:true});return plausibleOptions();}
test('head preserves only fixed failure enums and enforced test marker on the wire',()=>{
 const o=options();
 const out=o.transformRequest({n:'tool_error',u:'https://restorephoto.org/?token=private',p:{stage:'processing',reason:'provider_error',test_mode:'false',filename:'private.png',job_id:'private'}});
 expect(out.p).toEqual({stage:'processing',reason:'provider_error',test_mode:'true'});
 expect(o.transformRequest({n:'tool_error',u:'https://restorephoto.org/',p:{stage:'private',reason:'raw private error'}}).p).toEqual({test_mode:'true'});
});
test('unmarked dev, GPC, denied business consent and unknown custom events fail closed',()=>{
 const event={n:'tool_complete',u:'https://restorephoto.org/'};
 expect(options(false).transformRequest({...event})).toBeNull();
 expect(options(true,'granted',true).transformRequest({...event})).toBeNull();
 expect(options(true,'denied').transformRequest({...event})).toBeNull();
 expect(options().transformRequest({...event,n:'private-event'})).toBeNull();
});
