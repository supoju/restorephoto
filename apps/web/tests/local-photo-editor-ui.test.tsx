import React from 'react';
import {render,screen,fireEvent,act,waitFor,cleanup} from '@testing-library/react';
import {LocalPhotoEditor} from '@/components/LocalPhotoEditor';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false},loaded:true})}));
let draw:jest.Mock;
const png=()=>{const a=new Uint8Array(33);a.set([137,80,78,71,13,10,26,10]);a[11]=13;a.set([73,72,68,82],12);a[19]=80;a[23]=60;const f=new File([a],'private-name.png',{type:'image/png'});Object.defineProperty(f,'slice',{value:()=>({arrayBuffer:async()=>a.buffer})});return f;};
beforeEach(()=>{draw=jest.fn();Object.defineProperty(HTMLImageElement.prototype,'decode',{configurable:true,value:jest.fn(async()=>{})});Object.defineProperty(HTMLImageElement.prototype,'naturalWidth',{configurable:true,get:()=>80});Object.defineProperty(HTMLImageElement.prototype,'naturalHeight',{configurable:true,get:()=>60});jest.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({drawImage:draw,clearRect:jest.fn(),fillRect:jest.fn(),save:jest.fn(),restore:jest.fn(),translate:jest.fn(),rotate:jest.fn(),setTransform:jest.fn()} as any);jest.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation(function(cb,type){cb(new Blob(['exported'],{type}));});URL.createObjectURL=jest.fn(()=> 'blob:local-only');URL.revokeObjectURL=jest.fn();global.fetch=jest.fn(async()=>new Response(JSON.stringify({jobs:[]}))) as any;});
afterEach(()=>{cleanup();jest.restoreAllMocks();});
test('exports an actual downloadable copy; 90 degree rotation does not stretch the crop',async()=>{
 render(<LocalPhotoEditor/>);fireEvent.change(document.querySelector('input[type=file]')!,{target:{files:[png()]}});await screen.findByText(/Original:/);
 for(const [name,value]of [['x','4'],['y','4'],['width','72'],['height','52']])fireEvent.change(screen.getByLabelText('Crop '+name),{target:{value}});
 fireEvent.click(screen.getByText('Rotate 90° clockwise'));fireEvent.click(screen.getByText('Export PNG copy'));
 const link=await screen.findByRole('link',{name:/Download.*copy/i});expect(link).toHaveAttribute('download');expect(link).toHaveAttribute('href','blob:local-only');expect(draw.mock.calls.some(args=>args.slice(-4).join(',')==='-36,-26,72,52')).toBe(true);
 expect(screen.getByText(/52 × 72/)).toBeInTheDocument();expect(global.fetch).not.toHaveBeenCalled();
 fireEvent.change(screen.getByLabelText('Crop width'),{target:{value:'60'}});expect(screen.queryByRole('link',{name:/Download.*copy/i})).toBeNull();expect(screen.queryByRole('button',{name:/Use this copy/})).toBeNull();
});
test('canvas export failure leaves a retry/reset path and no stale download',async()=>{
 render(<LocalPhotoEditor/>);fireEvent.change(document.querySelector('input[type=file]')!,{target:{files:[png()]}});await screen.findByText(/Original:/);(HTMLCanvasElement.prototype.toBlob as jest.Mock).mockImplementation((cb:any)=>cb(null));fireEvent.click(screen.getByText('Export PNG copy'));expect(await screen.findByRole('alert')).toHaveTextContent(/export|memory/i);expect(screen.queryByRole('link',{name:/Download.*copy/i})).toBeNull();expect(screen.getByRole('button',{name:'Reset and choose another'})).toBeEnabled();
});
