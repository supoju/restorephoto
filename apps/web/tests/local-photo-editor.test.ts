import {clampRect,cropDimensions,imageHeaderDimensions} from '@/lib/local-photo-editor';
function file(bytes:number[],type='image/webp'):File { const b=Uint8Array.from(bytes);return {type,size:b.length,slice:()=>({arrayBuffer:async()=>b.buffer})} as unknown as File; }
const riff=(kind:string,payload:number[])=>[82,73,70,70,12+payload.length,0,0,0,87,69,66,80,...Array.from(kind).map(c=>c.charCodeAt(0)),payload.length,0,0,0,...payload];
describe('local editor geometry and predecode bounds (synthetic fixture)',()=>{
 test('clamps crop and swaps only output axes',()=>{expect(clampRect({x:90,y:90,width:30,height:30},{width:100,height:100})).toEqual({x:70,y:70,width:30,height:30});expect(cropDimensions({x:0,y:0,width:40,height:20},90)).toEqual({width:20,height:40});});
 test('rejects non-finite numeric crop input instead of passing NaN to canvas',()=>{expect(clampRect({x:NaN,y:Infinity,width:NaN,height:-5},{width:80,height:60})).toEqual({x:0,y:0,width:1,height:1});});
 test('reads lossless WebP dimensions with the VP8L packed bit layout',async()=>{const bits=(79|(59<<14))>>>0;const f=file(riff('VP8L',[47,bits&255,(bits>>>8)&255,(bits>>>16)&255,(bits>>>24)&255,0]));await expect(imageHeaderDimensions(f)).resolves.toEqual({width:80,height:60});});
 test('rejects animated extended WebP before decoding',async()=>{const f=file(riff('VP8X',[2,0,0,0,79,0,0,59,0,0]));await expect(imageHeaderDimensions(f)).rejects.toThrow(/still|animated/i);});
 test('rejects huge dimensions before decoding',async()=>{const f=file(riff('VP8X',[0,0,0,0,255,255,0,255,255,0]));await expect(imageHeaderDimensions(f)).rejects.toThrow(/limit|megapixel/i);});
});
