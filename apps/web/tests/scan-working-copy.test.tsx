/** @jest-environment node */
import render from '@/entry-server';
import {checkDimensions,LOCAL_MAX_BYTES,LOCAL_MAX_PIXELS,LOCAL_MAX_EDGE} from '@/lib/local-photo-editor';
const guide='/guides/how-to-scan-old-photos';
const tool='/tools/crop-rotate-photo';
for(const path of [guide,tool])test(`${path}: explains all input limits and a separate working copy`,()=>{
 const html=render(path);
 for(const text of ['20 MB','12 megapixels','8,192 pixels per side','before cropping','7,200 × 4,800','34.56 megapixels','3,600 × 2,400','8.64 megapixels','Keep the high-resolution master unchanged','does not resize an oversized input','check the exported file size'])expect(html).toContain(text);
 expect(html).toContain(path===guide?'href="/tools/crop-rotate-photo/"':'href="/guides/how-to-scan-old-photos/"');
});
test('documented example agrees with actual predecode limits, not compression alone',()=>{
 expect(LOCAL_MAX_BYTES).toBe(20*1024*1024);
 expect(LOCAL_MAX_PIXELS).toBe(12_000_000);expect(LOCAL_MAX_EDGE).toBe(8192);
 expect(7200*4800/1e6).toBe(34.56);expect(3600*2400/1e6).toBe(8.64);
 expect(()=>checkDimensions({width:7200,height:4800})).toThrow(/limit/);
 expect(checkDimensions({width:3600,height:2400})).toEqual({width:3600,height:2400});
 expect(()=>checkDimensions({width:8193,height:1})).toThrow(/limit/);
});
