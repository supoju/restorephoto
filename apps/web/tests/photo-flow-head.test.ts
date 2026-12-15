import { configurePlausible } from '@/lib/analytics-head';

const oldEnv = process.env.NEXT_PUBLIC_BUILD_ENV;
afterEach(() => {
  if (oldEnv === undefined) delete process.env.NEXT_PUBLIC_BUILD_ENV;
  else process.env.NEXT_PUBLIC_BUILD_ENV = oldEnv;
});

function options(test=true,consent='granted',host='restorephoto.org',webdriver=false) {
  process.env.NEXT_PUBLIC_BUILD_ENV = 'production';
  const g:any = {location:{origin:'https://'+host,hostname:host,pathname:'/'},navigator:{webdriver},localStorage:{getItem:()=>consent}};
  if(test)g.__fprAnalyticsTest=true;
  expect(configurePlausible(g)).toBe(true);
  return g.plausible.o;
}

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
test.each(['preview','staging',''])('build %s cannot configure a tracker even with a test marker',env=>{
 process.env.NEXT_PUBLIC_BUILD_ENV=env;
 const g:any={__fprAnalyticsTest:true,location:{hostname:'restorephoto.org',pathname:'/'},navigator:{}};
 expect(configurePlausible(g)).toBe(false);
 expect(g.plausible).toBeUndefined();
});
