import React from 'react';
import {render,screen,fireEvent,waitFor,act,cleanup} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
import * as pending from '@/lib/pending-photo';
import * as editor from '@/lib/local-photo-editor';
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
test('preparation locks the file, change-photo and submit controls until fresh quota resolves',async()=>{
 const f=fixture();const append=jest.spyOn(FormData.prototype,'append');const a=new File(['A'],'A.png',{type:'image/png'});render(<UploadTool apiFetcher={f.fetcher} restorationType="old_photo"/>);
 await waitFor(()=>expect(f.reads()).toBe(1));
 expect(screen.queryByText(/Your free restoration is ready/)).toBeNull();
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[a]}});
 await screen.findByText(/Your free restoration is ready/);
 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await waitFor(()=>expect(f.reads()).toBe(2));
 expect(screen.getByTestId('upload-input')).toBeDisabled();expect(screen.getByRole('button',{name:'Change photo'})).toBeDisabled();expect(screen.getByTestId('upload-cta')).toBeDisabled();
 await act(async()=>f.release());await screen.findByTestId('r12-quote');expect(f.prepared).toHaveLength(1);expect(append).toHaveBeenCalledWith('file',a);append.mockRestore();
});
test('a new explicit file handoff invalidates the earlier waiting request instead of uploading A with B preview',async()=>{
 const f=fixture();const a=new File(['A'],'A.png',{type:'image/png'}),b=new File(['B'],'B.png',{type:'image/png'});
 const {rerender}=render(<UploadTool apiFetcher={f.fetcher} restorationType="old_photo" initialFile={a}/>);
 await screen.findByText(/Your free restoration is ready/);fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await waitFor(()=>expect(f.reads()).toBe(2));
 rerender(<UploadTool apiFetcher={f.fetcher} restorationType="old_photo" initialFile={b}/>);
 expect(screen.getByTestId('upload-filename')).toHaveTextContent('B.png');expect(screen.queryByRole('checkbox')).toBeNull();
 await act(async()=>f.release());
 expect(f.prepared).toHaveLength(0);expect(screen.queryByTestId('r12-quote')).toBeNull();expect(screen.getByTestId('upload-filename')).toHaveTextContent('B.png');
});

describe('home sign-in handoff',()=>{
 const original=new File(['original bytes'],'family.png',{type:'image/png'});
 const ticket={id:'a'.repeat(32),key:Array(32).fill(1),expiresAt:Date.now()+600000};
 const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;
 const pick=(file:File)=>fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[file]}});
 const button=(name:string)=>screen.findByRole('button',{name});
 const login='Sign in with Google to continue',upload='Upload and review details';
 let saved:typeof ticket|null;
 let authenticated:boolean;
 let calls:string[];
 let failPrepare:boolean;
 const api=async(u:RequestInfo|URL,i?:RequestInit)=>{
  const path=String(u);calls.push(`${i?.method||'GET'} ${path}`);
  if(path==='/api/auth/account')return json({authenticated,provider:'google'});
  if(path==='/api/quota')return json(allowance);
  if(path==='/api/jobs')return json({jobs:[]});
  if(path==='/api/uploads/prepare'){
   if(failPrepare)throw Error('offline');
   return json({quote_id:'bound',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',restoration_type:'face',mode:'free',cost_credits:0,processing:{width:512,height:384},expected_output:{width:1024,height:768},resized:false,resize_consent:false});
  }
  throw Error('unexpected mutation');
 };
 const mount=()=>render(<UploadTool pickerPlacement="hero" restorationType="old_photo" apiFetcher={api}/>);
 beforeEach(()=>{
  saved=null;authenticated=false;calls=[];failPrepare=false;
  jest.spyOn(pending,'sweepPendingPhotos').mockResolvedValue(undefined);
  jest.spyOn(pending,'pendingPhotoTicket').mockImplementation(()=>saved);
  jest.spyOn(pending,'clearPendingPhoto').mockImplementation(()=>{saved=null;});
  jest.spyOn(pending,'readPendingPhoto').mockResolvedValue({file:original,mode:'face'});
  jest.spyOn(editor,'imageHeaderDimensions').mockResolvedValue({width:10,height:10});
  URL.createObjectURL=jest.fn(()=> 'blob:synthetic');URL.revokeObjectURL=jest.fn();
  jest.spyOn(window,'Image').mockImplementation(()=>Object.assign(document.createElement('img'),{decode:async()=>{}}));
  jest.spyOn(HTMLImageElement.prototype,'naturalWidth','get').mockReturnValue(10);
  jest.spyOn(HTMLImageElement.prototype,'naturalHeight','get').mockReturnValue(10);
 });
 afterEach(()=>{URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;});
 test('failed browser save keeps the original and allows retry; cancel and replacement invalidate a pending save',async()=>{
  let release!:(t:typeof ticket)=>void;
  const save=jest.spyOn(pending,'savePendingPhoto').mockRejectedValueOnce(Error('quota')).mockImplementation(()=>new Promise(resolve=>{release=resolve;}));
  mount();pick(original);
  fireEvent.click(await button(login));
  await screen.findByText(/could not save your photo/);
  expect(save).toHaveBeenCalledWith(original,'old_photo');
  expect(screen.getByTestId('upload-filename')).toHaveTextContent('family.png');
  fireEvent.click(await button(login));
  expect(await button('Saving in this browser…')).toBeDisabled();
  fireEvent.click(await button('Cancel'));
  expect(await button(login)).toBeEnabled();
  pick(new File(['new'],'other.png',{type:'image/png'}));
  await act(async()=>release(ticket));
  expect(screen.getByTestId('upload-filename')).toHaveTextContent('other.png');
  fireEvent.click(await button('Clear photo'));
  expect(await button('Choose a photo')).toBeEnabled();
  expect(calls.every(c=>c.startsWith('GET '))).toBe(true);
 });
 test('anonymous return is recoverable, clear and remount never replay a consumed photo',async()=>{
  saved=ticket;const view=mount();
  expect(await button(login)).toBeEnabled();
  expect(screen.getByAltText('Local preview of your selected photo')).toBeInTheDocument();
  expect(saved).toBeNull();
  fireEvent.click(await button('Clear photo'));view.unmount();mount();
  expect(await button('Choose a photo')).toBeEnabled();
  expect(screen.queryByTestId('upload-filename')).toBeNull();
  expect(calls.every(c=>c.startsWith('GET '))).toBe(true);
 });
 test('an already signed-in selection still waits for an explicit upload and rechecks a lost session',async()=>{
  authenticated=true;mount();pick(original);
  const primary=await button(upload);
  expect(calls.every(c=>c.startsWith('GET '))).toBe(true);
  authenticated=false;fireEvent.click(primary);
  expect(await button(login)).toBeEnabled();
  expect(calls.every(c=>c.startsWith('GET '))).toBe(true);
 });
 test('restored mode and original are rechecked; only explicit clicks prepare, retry and review a quote',async()=>{
  saved=ticket;authenticated=true;failPrepare=true;
  const append=jest.spyOn(FormData.prototype,'append');mount();
  const primary=await button(upload);
  expect(editor.imageHeaderDimensions).toHaveBeenCalledWith(original);
  expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','face');
  expect(screen.getByAltText('Local preview of your selected photo')).toHaveAttribute('src','blob:synthetic');
  expect(calls.every(c=>c.startsWith('GET '))).toBe(true);
  fireEvent.click(primary);fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
  await screen.findByText(/Check your connection and upload again/);
  expect(calls.filter(c=>c.startsWith('POST'))).toEqual(['POST /api/uploads/prepare']);
  failPrepare=false;fireEvent.click(await button(upload));
  await screen.findByTestId('r12-quote');
  expect(append).toHaveBeenCalledWith('file',original);
  expect(append).toHaveBeenCalledWith('restoration_type','face');
  expect(append.mock.calls.some(([key])=>key==='consent')).toBe(false);
  expect(screen.getByTestId('r12-quote')).toHaveTextContent('No credits will be charged.');
  expect(screen.getByTestId('r12-quote')).not.toHaveTextContent(/right to upload|permission|check each face/i);
  expect(calls.filter(c=>c.startsWith('POST'))).toEqual(['POST /api/uploads/prepare','POST /api/uploads/prepare']);
  expect(screen.getByRole('button',{name:'Confirm restoration'})).toBeEnabled();
 });
});
