import {runInNewContext} from 'node:vm';
import {ANALYTICS_HEAD} from '@/lib/analytics-head';
function options(test=true,consent='granted',host='restorephoto.org',webdriver=false){const g:any={URL,location:{origin:'https://'+host,hostname:host},navigator:{webdriver},localStorage:{getItem:()=>consent}};g.window=g;if(test)g.__fprAnalyticsTest=true;runInNewContext(ANALYTICS_HEAD.match(/<script>\s*([\s\S]*?)<\/script>/)![1],g);return g.plausible.o;}
test('head preserves only fixed failure enums and enforced test marker on the wire',()=>{
 const o=options();
 const out=o.transformRequest({n:'tool_error',u:'https://restorephoto.org/?token=private',p:{stage:'processing',reason:'provider_error',test_mode:'false',filename:'private.png',job_id:'private'}});
 expect(out.p).toEqual({stage:'processing',reason:'provider_error',test_mode:'true'});
 expect(o.transformRequest({n:'tool_error',u:'https://restorephoto.org/',p:{stage:'private',reason:'raw private error'}}).p).toEqual({test_mode:'true'});
});
test('unmarked dev, automation even on production, denied business consent and unknown custom events fail closed',()=>{
 const event={n:'tool_complete',u:'https://restorephoto.org/'};
 expect(options(false,'granted','localhost').transformRequest({...event})).toBeNull();
 expect(options(false,'granted','restorephoto.org',true).transformRequest({...event})).toBeNull();
 expect(options(false,'denied').transformRequest({...event})).toBeNull();
 expect(options().transformRequest({...event,n:'private-event'})).toBeNull();
});
