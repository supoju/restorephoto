import {configurePlausible} from '@/lib/analytics-head';
import {createElement} from 'react';
import {render,cleanup} from '@testing-library/react';
import {AnalyticsTags} from '@/components/AnalyticsTags';
import siteConfig from '../../../lib/site-config.json';
const oldBuildEnv=process.env.NEXT_PUBLIC_BUILD_ENV;
beforeEach(()=>{process.env.NEXT_PUBLIC_BUILD_ENV='production';});
afterEach(()=>{
 cleanup();document.querySelectorAll('[data-site-analytics]').forEach(s=>s.remove());
 for(const key of ['plausible','gtag','dataLayer','clarity'])delete (window as any)[key];
 if(oldBuildEnv===undefined)delete process.env.NEXT_PUBLIC_BUILD_ENV;else process.env.NEXT_PUBLIC_BUILD_ENV=oldBuildEnv;
});
function options(){const g:any={location:{origin:'https://restorephoto.org',hostname:'restorephoto.org',pathname:'/'},navigator:{}};expect(configurePlausible(g)).toBe(true);return g.plausible.o;}
test('owner tracker loads asynchronously exactly once through the client initializer',()=>{
 const first=render(createElement(AnalyticsTags));first.unmount();render(createElement(AnalyticsTags));
 const scripts=document.querySelectorAll<HTMLScriptElement>('script[data-site-analytics="plausible"]');
 expect(scripts).toHaveLength(1);expect(scripts[0].async).toBe(true);
 expect(scripts[0].src).toBe(siteConfig.analyticsTags.plausible.src);
 expect(scripts[0].dataset.domain).toBe(siteConfig.analyticsTags.plausible.domain);
});
test('retains safe campaign attribution and coarse referring origin without private values',()=>{const o=options();const e=o.transformRequest({n:'pageview',u:'https://restorephoto.org/pricing/?utm_source=newsletter&code=secret&email=person@example.com#private',r:'https://example.org/private?email=private',p:{photo:'private'},$:{amount:100}});expect(e.u).toBe('https://restorephoto.org/pricing?utm_source=newsletter');expect(e.r).toBe('https://example.org');expect(e.p).toEqual({test_mode:'false'});expect(e.$).toBeUndefined();});
test('never measures OAuth/API paths or arbitrary private 404 paths',()=>{const o=options();for(const path of ['/auth/complete?code=secret','/api/jobs/private'])expect(o.transformRequest({n:'pageview',u:'https://restorephoto.org'+path})).toBeNull();expect(o.transformRequest({n:'pageview',u:'https://restorephoto.org/private-user@example.org'}).u).toBe('https://restorephoto.org/404');});
test('growth routes retain their public paths rather than being reported as 404',()=>{for(const path of ['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos','/guides/how-to-restore-old-photos'])expect(options().transformRequest({n:'pageview',u:'https://restorephoto.org'+path+'/'}).u).toBe('https://restorephoto.org'+path);});
test('does not auto-collect form submissions, file links or outbound payment URLs',()=>{const o=options();expect(o.formSubmissions).toBe(false);expect(o.fileDownloads).toBe(false);expect(o.outboundLinks).toBe(false);});
