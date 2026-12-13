import React from 'react';
import {render,screen,fireEvent,waitFor,act,cleanup} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
import * as pending from '@/lib/pending-photo';
import * as validation from '@/lib/upload-validation';
import type { FetchLike } from '@/lib/api-client';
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
 await screen.findByText(/Your free restoration is ready/);
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[a]}});fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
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

describe('home-only Google photo handoff', () => {
 const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
 const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
 const original = () => new File(['original bytes'], 'family.png', {type:'image/png'});
 const choose = (file: File) => fireEvent.change(screen.getByTestId('upload-input'), {target:{files:[file]}});
 const cta = () => screen.getByTestId('upload-cta');
 const historyReturn = () => {
   const event = new Event('pageshow');
   Object.defineProperty(event, 'persisted', {value:true});
   fireEvent(window, event);
 };
 beforeEach(() => {
   Object.defineProperty(URL, 'createObjectURL', {configurable:true,value:jest.fn(()=>'blob:local-preview')});
   Object.defineProperty(URL, 'revokeObjectURL', {configurable:true,value:jest.fn()});
   jest.spyOn(validation, 'decodePhotoLocally').mockResolvedValue(undefined);
 });
 afterEach(() => {
   if (originalCreate) Object.defineProperty(URL, 'createObjectURL', originalCreate); else Reflect.deleteProperty(URL,'createObjectURL');
   if (originalRevoke) Object.defineProperty(URL, 'revokeObjectURL', originalRevoke); else Reflect.deleteProperty(URL,'revokeObjectURL');
 });
 function homeFixture() {
   let signedIn = false;
   let saved: {id:string; expiresAt:number; file:File; mode:pending.PhotoMode} | null = null;
   let failPrepare = false;
   let held = false;
   const writes: string[] = [];
   const forms: FormData[] = [];
   const keys: Array<string | null> = [];
   const ticket = () => saved ? {id:saved.id,expiresAt:saved.expiresAt} : null;
   const seed = (file:File, mode:pending.PhotoMode = 'old_photo') => {
     saved = {id:'fixture-ticket',expiresAt:Date.now()+600000,file,mode};
     return ticket()!;
   };
   jest.spyOn(pending,'pendingPhotoTicket').mockImplementation(ticket);
   jest.spyOn(pending,'isCurrentPhotoTicket').mockImplementation(t=>t.id===saved?.id && t.expiresAt===saved?.expiresAt);
   const clear = jest.spyOn(pending,'clearPendingPhoto').mockImplementation(async expected=>{
     if(!expected || expected.id===saved?.id) saved=null;
   });
   const save = jest.spyOn(pending,'savePendingPhoto').mockImplementation(async(file,mode)=>seed(file,mode));
   const read = jest.spyOn(pending,'readPendingPhoto').mockImplementation(async t=>t.id===saved?.id?saved:null);
   const navigate = jest.spyOn(pending,'openPhotoSignIn').mockImplementation(()=>{});
   const fetcher:FetchLike = async (url,init) => {
     const path=String(url);
     if(init?.method && init.method!=='GET') writes.push(path);
     if(path==='/api/auth/account') return json({authenticated:signedIn,provider:'google'});
     if(path==='/api/quota') return json(held?{...allowance,reconciliation_required:true}:allowance);
     if(path==='/api/jobs') return json({jobs:[]});
     if(path==='/api/uploads/prepare') {
       forms.push(init!.body as FormData);
       keys.push(new Headers(init?.headers).get('idempotency-key'));
       if(failPrepare) throw new Error('offline');
       return json({quote_id:'home-quote',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',cost_credits:0,processing:{width:512,height:384},expected_output:{width:1024,height:768},resized:false,resize_consent:false});
     }
     if(path==='/api/uploads') throw new Error('confirmation response lost');
     throw new Error('Unexpected request');
   };
   function HomeFixture(){
     const [mode,setMode]=React.useState<pending.PhotoMode>('old_photo');
     return <UploadTool restorationType={mode} onRestoreHomeMode={setMode} apiFetcher={fetcher} pickerPlacement="hero" trackHomeFlow/>;
   }
   return {HomeFixture,seed,save,clear,read,navigate,writes,forms,keys,ticket,
     login:(value=true)=>{signedIn=value;},offline:(value=true)=>{failPrepare=value;},hold:(value=true)=>{held=value;}};
 }
 test('waits for local commit before Google, restores the same original and mode, and never auto-submits',async()=>{
   const f=homeFixture();const file=original();
   let finish!:()=>void;
   f.save.mockImplementationOnce((file,mode)=>new Promise(resolve=>{finish=()=>resolve(f.seed(file,mode));}));
   const view=render(<f.HomeFixture/>);
   choose(file);
   await screen.findByRole('button',{name:'Sign in with Google to continue'});
   expect(screen.getByAltText('Selected original photo')).toHaveAttribute('src','blob:local-preview');
   fireEvent.click(cta());fireEvent.click(cta());
   expect(f.save).toHaveBeenCalledTimes(1);
   expect(f.save).toHaveBeenCalledWith(file,'old_photo');
   expect(f.navigate).not.toHaveBeenCalled();expect(f.writes).toEqual([]);
   await act(async()=>finish());
   expect(f.navigate).toHaveBeenCalledTimes(1);
   view.unmount();f.login();
   const returned=render(<React.StrictMode><f.HomeFixture/></React.StrictMode>);
   await screen.findByRole('button',{name:'Confirm upload for review'});
   expect(validation.decodePhotoLocally).toHaveBeenLastCalledWith(file);
   expect(URL.createObjectURL).toHaveBeenCalledWith(file);
   expect(screen.getByTestId('upload-filename')).toHaveTextContent('family.png');
   expect(f.ticket()).toBeNull();
   fireEvent.submit(cta().closest('form')!);
   expect(f.writes).toEqual([]);
   returned.unmount();
   await act(async()=>{render(<f.HomeFixture/>);});
   expect(screen.queryByTestId('upload-filename')).toBeNull();expect(f.writes).toEqual([]);
 });
 test('restored face mode is bound to the original only after an explicit click; lost confirmation is not retried',async()=>{
   const f=homeFixture();const file=original();f.seed(file,'face');f.login();
   const append=jest.spyOn(FormData.prototype,'append');
   render(<f.HomeFixture/>);
   const review=await screen.findByRole('button',{name:'Confirm upload for review'});
   expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','face');
   expect(f.writes).toEqual([]);
   fireEvent.click(review);fireEvent.click(review);
   const confirm=await screen.findByRole('button',{name:'Confirm restoration'});
   expect(f.forms).toHaveLength(1);expect(f.forms[0].get('restoration_type')).toBe('face');
   expect(append).toHaveBeenCalledWith('file',file);
   expect(f.writes).toEqual(['/api/uploads/prepare']);
   fireEvent.click(confirm);fireEvent.click(confirm);
   await screen.findByText(/We could not confirm the restoration's status/);
   expect(f.writes).toEqual(['/api/uploads/prepare','/api/uploads']);
   expect(screen.queryByRole('button',{name:/retry upload|confirm restoration/i})).toBeNull();
 });
 test('save failure keeps the selection and retry uses the same File without uploading',async()=>{
   const f=homeFixture();f.save.mockRejectedValueOnce(new Error('blocked'));
   const file=original();render(<f.HomeFixture/>);choose(file);
   fireEvent.click(await screen.findByRole('button',{name:'Sign in with Google to continue'}));
   await screen.findByText(/could not save or open/);
   expect(f.navigate).not.toHaveBeenCalled();expect(screen.getByAltText('Selected original photo')).toBeInTheDocument();
   fireEvent.click(cta());await waitFor(()=>expect(f.navigate).toHaveBeenCalledTimes(1));
   expect(f.save).toHaveBeenLastCalledWith(file,'old_photo');expect(f.writes).toEqual([]);
 });
 test('cancelled login and history return offer recovery; clearing prevents an old browser entry from reviving the photo',async()=>{
   const f=homeFixture();render(<f.HomeFixture/>);choose(original());
   fireEvent.click(await screen.findByRole('button',{name:'Sign in with Google to continue'}));
   await waitFor(()=>expect(f.navigate).toHaveBeenCalledTimes(1));
   fireEvent(window,new Event('pagehide'));historyReturn();
   await screen.findByText(/Sign-in wasn’t confirmed/);
   expect(screen.queryByAltText('Selected original photo')).toBeNull();
   fireEvent.click(screen.getByRole('button',{name:'Clear photo'}));
   f.login();historyReturn();
   expect(f.ticket()).toBeNull();expect(screen.queryByTestId('upload-filename')).toBeNull();
   expect(cta()).toHaveTextContent('Choose an old photo');expect(f.writes).toEqual([]);
 });
 test('replacing a photo while recovery is reading invalidates its late result',async()=>{
   const f=homeFixture();const old=original();const ticket=f.seed(old,'face');f.login();
   let finish!:()=>void;
   f.read.mockImplementationOnce(()=>new Promise(resolve=>{finish=()=>resolve({...ticket,file:old,mode:'face'});}));
   render(<f.HomeFixture/>);await waitFor(()=>expect(f.read).toHaveBeenCalled());
   choose(new File(['new'],'replacement.png',{type:'image/png'}));
   await screen.findByRole('button',{name:'Confirm upload for review'});
   await act(async()=>finish());
   expect(screen.getByTestId('upload-filename')).toHaveTextContent('replacement.png');
   expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','old_photo');
   expect(f.ticket()).toBeNull();expect(f.writes).toEqual([]);
 });
 test('expired original is cleared before recovery or login',async()=>{
   const f=homeFixture();const ticket=f.seed(original());
   jest.spyOn(Date,'now').mockReturnValue(ticket.expiresAt);
   render(<f.HomeFixture/>);
   await screen.findByText(/saved photo expired/);
   expect(f.ticket()).toBeNull();expect(f.read).not.toHaveBeenCalled();
   expect(f.navigate).not.toHaveBeenCalled();expect(f.writes).toEqual([]);
 });
 test('a transient recovery error can be retried without uploading or losing the pending original',async()=>{
   const f=homeFixture();f.seed(original());f.login();
   f.read.mockRejectedValueOnce(new Error('storage unavailable'));
   render(<f.HomeFixture/>);
   fireEvent.click(await screen.findByRole('button',{name:'Retry recovery'}));
   await screen.findByRole('button',{name:'Confirm upload for review'});
   expect(screen.getByTestId('upload-filename')).toHaveTextContent('family.png');
   expect(f.writes).toEqual([]);
 });
 test('signed-in upload retry keeps the File and key, rechecks entitlement, and blocks duplicate clicks',async()=>{
   const f=homeFixture();f.login();f.offline();
   render(<f.HomeFixture/>);choose(original());
   const review=await screen.findByRole('button',{name:'Confirm upload for review'});
   expect(f.writes).toEqual([]);expect(f.save).not.toHaveBeenCalled();
   fireEvent.click(review);fireEvent.click(review);
   const retry=await screen.findByRole('button',{name:'Retry upload for review'});
   expect(f.forms).toHaveLength(1);expect(screen.getByTestId('upload-filename')).toHaveTextContent('family.png');
   f.offline(false);f.hold();fireEvent.click(retry);
   await screen.findByText(/allowance check is still in progress/);
   expect(f.forms).toHaveLength(1);
   f.hold(false);fireEvent.click(cta());fireEvent.click(cta());
   await screen.findByTestId('r12-quote');
   expect(f.forms).toHaveLength(2);expect(f.keys[0]).toBeTruthy();expect(f.keys[1]).toBe(f.keys[0]);
   expect(f.writes).toEqual(['/api/uploads/prepare','/api/uploads/prepare']);
 });
});
