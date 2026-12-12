import {safePath,trackEvent,GA_CONSENT_KEY} from '@/lib/analytics';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const paths=['/examples','/guides','/restore-blurry-face-photo','/restore-old-family-photos','/guides/how-to-scan-old-photos'];
afterEach(()=>{delete (window as any).__fprAnalyticsTest;delete process.env.NEXT_PUBLIC_BUILD_ENV;history.replaceState({},'','/');localStorage.clear();sessionStorage.clear();});
test.each(paths)('growth route %s retains consent-gated, sanitized attribution',path=>{
 history.replaceState({},'',path+'/?code=private#private');expect(safePath()).toBe(path);
 process.env.NEXT_PUBLIC_BUILD_ENV='production';
 localStorage.setItem(GA_CONSENT_KEY,'granted');Object.defineProperty(document,'referrer',{value:'https://www.bing.com/search?q=private',configurable:true});
 const w=window as any;w.__fprAnalyticsTest=true;w.__fprGaReady=true;w.gtag=jest.fn();expect(trackEvent('page_view')).toBe(true);
 const p=w.gtag.mock.calls[0][2];expect(p.page_slug).toBe(path);expect(p.page_referrer).toBe('https://www.bing.com/');expect(JSON.stringify(p)).not.toContain('private');
 const clarity=readFileSync(resolve(__dirname,'../src/lib/analytics-head.ts'),'utf8');expect(clarity).toContain("'"+path+"'");
});
