import React from 'react';
import {render,screen,fireEvent,waitFor,act,cleanup} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false}})}));
afterEach(()=>{cleanup();jest.restoreAllMocks();});
const json=(b:any)=>new Response(JSON.stringify(b),{status:200});
const allowance={credits:0,balances_by_version:[{catalog_version:'r12_20260911',spendable:0}],free:{available:true,state:'eligible',daily_state:'available'}};
function fixture(){
 let release!:(v:Response)=>void;let reads=0;const prepared:FormData[]=[];
 const pending=new Promise<Response>(resolve=>{release=resolve;});
 const fetcher=async(u:any,i?:RequestInit)=>{
  if(String(u)==='/api/quota')return ++reads===2?pending:json(allowance);
  if(String(u)==='/api/jobs')return json({jobs:[]});
  if(String(u)==='/api/uploads/prepare'){prepared.push(i!.body as FormData);return json({quote_id:'bound',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',restoration_type:'old_photo',mode:'free',cost_credits:0,processing:{width:512,height:384},expected_output:{width:1024,height:768},resized:false,resize_consent:false});}
  return json({});
 };
 return {fetcher,prepared,release:()=>release(json(allowance)),reads:()=>reads};
}
test('preparation locks the file and consent controls until fresh quota resolves',async()=>{
 const f=fixture();const append=jest.spyOn(FormData.prototype,'append');const a=new File(['A'],'A.png',{type:'image/png'});render(<UploadTool apiFetcher={f.fetcher} restorationType="old_photo"/>);
 await screen.findByText(/Your free restoration is ready/);
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[a]}});fireEvent.click(screen.getByTestId('upload-consent'));fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await waitFor(()=>expect(f.reads()).toBe(2));
 expect(screen.getByTestId('upload-input')).toBeDisabled();expect(screen.getByTestId('upload-consent')).toBeDisabled();
 await act(async()=>f.release());await screen.findByTestId('r12-quote');expect(f.prepared).toHaveLength(1);expect(append).toHaveBeenCalledWith('file',a);append.mockRestore();
});
test('a new explicit file handoff invalidates the earlier waiting request instead of uploading A with B preview',async()=>{
 const f=fixture();const a=new File(['A'],'A.png',{type:'image/png'}),b=new File(['B'],'B.png',{type:'image/png'});
 const {rerender}=render(<UploadTool apiFetcher={f.fetcher} restorationType="old_photo" initialFile={a}/>);
 await screen.findByText(/Your free restoration is ready/);fireEvent.click(screen.getByTestId('upload-consent'));fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await waitFor(()=>expect(f.reads()).toBe(2));
 rerender(<UploadTool apiFetcher={f.fetcher} restorationType="old_photo" initialFile={b}/>);
 expect(screen.getByTestId('upload-filename')).toHaveTextContent('B.png');expect(screen.getByTestId('upload-consent')).not.toBeChecked();
 await act(async()=>f.release());
 expect(f.prepared).toHaveLength(0);expect(screen.queryByTestId('r12-quote')).toBeNull();expect(screen.getByTestId('upload-filename')).toHaveTextContent('B.png');
});
