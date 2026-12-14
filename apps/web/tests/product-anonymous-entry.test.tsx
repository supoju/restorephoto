import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { imageHeaderDimensions } from '@/lib/local-photo-editor';
jest.mock('@/lib/local-photo-editor', () => ({
 ...jest.requireActual('@/lib/local-photo-editor'), imageHeaderDimensions: jest.fn()
}));
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import type { FetchLike } from '@/lib/api-client';
jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED:true, useServiceGuard: () => ({ guard: { provider_submit_paused:false, checkout_paused:false }, loaded:true }) }));
test('anonymous 401 is a sign-in entry state, never a failed restoration queue',async()=>{
 const calls:string[]=[];
 const fetcher:FetchLike=async(url)=>{calls.push(String(url));return new Response(JSON.stringify({error_code:'AUTH_REQUIRED',user_message_key:'error.auth_required'}),{status:401,headers:{'content-type':'application/json'}});};
 await act(async()=>{render(<UploadTool apiFetcher={fetcher}/>);});
 expect(calls).toContain('/api/jobs');expect(screen.queryByText('Your restorations')).toBeNull();
 expect(screen.queryByRole('alert')).toBeNull();expect(screen.queryByText(/Your available free photo is applied automatically/)).toBeNull();
 expect(screen.getByRole('button',{name:'Check my photo'})).toBeDisabled();
});

describe('homepage local photo preparation',()=>{
 const originalCreate=Object.getOwnPropertyDescriptor(URL,'createObjectURL');
 const originalRevoke=Object.getOwnPropertyDescriptor(URL,'revokeObjectURL');
 const originalDecode=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'decode');
 const header=jest.mocked(imageHeaderDimensions);
 const decode=jest.fn<Promise<void>,[]>();
 const revoke=jest.fn();
 const create=jest.fn((file:File)=>`blob:local-${file.name}`);
 const restore=(target:object,key:string,descriptor?:PropertyDescriptor)=>{
  if(descriptor)Object.defineProperty(target,key,descriptor);else Reflect.deleteProperty(target,key);
 };
 beforeEach(()=>{
  header.mockReset().mockResolvedValue({width:800,height:600});
  decode.mockReset().mockImplementation(function(this:HTMLImageElement){
   Object.defineProperties(this,{naturalWidth:{configurable:true,value:800},naturalHeight:{configurable:true,value:600}});
   return Promise.resolve();
  });
  create.mockClear();revoke.mockClear();
  Object.defineProperty(URL,'createObjectURL',{configurable:true,value:create});
  Object.defineProperty(URL,'revokeObjectURL',{configurable:true,value:revoke});
  Object.defineProperty(HTMLImageElement.prototype,'decode',{configurable:true,value:decode});
 });
 afterEach(()=>{
  restore(URL,'createObjectURL',originalCreate);restore(URL,'revokeObjectURL',originalRevoke);
  restore(HTMLImageElement.prototype,'decode',originalDecode);
 });
 const photo=(name='original.png')=>new File(['original bytes'],name,{type:'image/png'});
 function workspace(authenticated=false){
  const calls:{path:string;method:string;body:RequestInit['body']}[]=[];
  const fetcher:FetchLike=async(url,init)=>{
   const path=String(url);calls.push({path,method:init?.method||'GET',body:init?.body});
   const body=path==='/api/auth/account'?{authenticated,provider:authenticated?'google':undefined}:
    path==='/api/quota'?{free:{available:true,state:'eligible'},balances_by_version:[]}:{jobs:[]};
   return new Response(JSON.stringify(body));
  };
  const view=render(<UploadTool pickerPlacement="hero" restorationType="old_photo" apiFetcher={fetcher}/>);
  const input=screen.getByTestId('upload-input') as HTMLInputElement;
  const pick=(file:File)=>fireEvent.change(input,{target:{files:[file]}});
  const localOnly=()=>{
   expect(calls.length).toBeGreaterThan(0);
   for(const call of calls){
    expect(['/api/quota','/api/jobs','/api/auth/account']).toContain(call.path);
    expect(call.method).toBe('GET');expect(call.body).toBeUndefined();
   }
  };
  return {input,pick,localOnly,calls,...view};
 }
 test('anonymous selection checks and previews locally before sign-in, never preparing an upload',async()=>{
  const {input,pick,localOnly,unmount}=workspace();
  expect(screen.queryByText(PRODUCT_FACTS.upload)).toBeNull();
  expect(screen.queryByText(PRODUCT_FACTS.freeLogin)).toBeNull();
  expect(screen.queryByText(/right to upload/)).toBeNull();
  const primary=screen.getByRole('button',{name:'Choose a photo'});
  expect(primary).toHaveAccessibleDescription(/Preview on your device without uploading.*Sign in with Google/i);
  expect(screen.getByTestId('upload-tool')).not.toHaveTextContent(/credits|free restoration|check each face/i);
  expect(input.multiple).toBe(false);
  const open=jest.spyOn(input,'click').mockImplementation(()=>{});
  try {fireEvent.click(primary);expect(open).toHaveBeenCalledTimes(1);localOnly();}
  finally {open.mockRestore();}
  const file=photo();pick(file);
  expect(primary).toHaveTextContent('Checking your photo');expect(primary).toBeDisabled();
  expect(header).toHaveBeenCalledWith(file);
  fireEvent.submit(input.closest('form')!);
  expect(await screen.findByRole('button',{name:'Sign in with Google to continue'})).toBe(primary);
  expect(screen.getByRole('img',{name:/Local preview/})).toHaveAttribute('src','blob:local-original.png');
  expect(screen.getByText(/Photo checked in this browser/)).toBeInTheDocument();
  expect(screen.getByText(PRODUCT_FACTS.upload)).toBeVisible();
  expect(screen.getByText(PRODUCT_FACTS.freeLogin)).toBeVisible();
  expect(screen.getByText(/Daily availability applies/)).toHaveTextContent(PRODUCT_FACTS.freeCycle);
  expect(screen.queryByText(/right to upload|own or have permission|check each face/i)).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
  fireEvent.submit(input.closest('form')!);localOnly();
  fireEvent.click(screen.getByRole('button',{name:'Clear photo'}));
  expect(screen.queryByRole('img')).toBeNull();expect(screen.queryByTestId('upload-filename')).toBeNull();
  expect(revoke).toHaveBeenCalledWith('blob:local-original.png');
  expect(primary).toHaveTextContent('Choose a photo');
  expect(screen.queryByText(PRODUCT_FACTS.freeLogin)).toBeNull();
  expect(screen.queryByText(/right to upload/)).toBeNull();
  pick(file);await screen.findByRole('img');expect(header).toHaveBeenCalledTimes(2);
  unmount();expect(revoke).toHaveBeenCalledTimes(2);localOnly();
 });
 test('a verified Google session still waits for explicit upload confirmation',async()=>{
  const {pick,localOnly,unmount}=workspace(true);pick(photo());
  const confirm=await screen.findByRole('button',{name:'Upload and review details'});
  expect(confirm).toBeEnabled();expect(confirm).toHaveAttribute('type','submit');
  expect(confirm).toHaveAccessibleDescription(/30 days after your successful result/);
  expect(screen.getByText(PRODUCT_FACTS.freeLogin)).toBeVisible();
  expect(screen.getByText(/Daily availability applies/)).toHaveTextContent(PRODUCT_FACTS.freeCycle);
  expect(screen.getByText(/4,096 pixels/)).toBeVisible();
  expect(screen.getByText(/4 credits per successful paid photo/)).toBeVisible();
  expect(screen.queryByText(/right to upload|own or have permission|check each face/i)).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(screen.getByRole('img')).toBeInTheDocument();localOnly();unmount();
 });
 test('replacement and cancellation invalidate outstanding checks and release stale previews',async()=>{
  let finish!:(d:{width:number;height:number})=>void;
  header.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  const {pick,localOnly,unmount}=workspace();pick(photo('slow.png'));
  expect(screen.getByRole('button',{name:'Replace photo'})).toBeEnabled();
  pick(photo('new.png'));
  expect(await screen.findByRole('img')).toHaveAttribute('src','blob:local-new.png');
  await act(async()=>{finish({width:800,height:600});});
  expect(screen.getByTestId('upload-filename')).toHaveTextContent('new.png');
  expect(create).toHaveBeenCalledTimes(1);
  let reject!:(reason:Error)=>void;
  decode.mockImplementationOnce(()=>new Promise<void>((_,fail)=>{reject=fail;}));
  pick(photo('cancel.png'));
  await waitFor(()=>expect(decode).toHaveBeenCalledTimes(2));
  expect(revoke).toHaveBeenCalledWith('blob:local-new.png');
  fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
  await act(async()=>{reject(new Error('late decode failure'));});
  expect(revoke).toHaveBeenCalledWith('blob:local-cancel.png');
  expect(screen.queryByTestId('upload-issue')).toBeNull();expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByRole('button',{name:'Choose a photo'})).toBeEnabled();localOnly();unmount();
 });
 test('invalid formats and decode failures are recoverable without submitting the form',async()=>{
  const {pick,localOnly,unmount}=workspace();
  pick(new File(['bad'],'bad.pdf',{type:'application/pdf'}));
  expect(screen.getByTestId('upload-issue')).toHaveTextContent('UNSUPPORTED_MEDIA_TYPE');
  expect(screen.getByText(PRODUCT_FACTS.upload)).toBeVisible();
  expect(screen.queryByText(/right to upload/)).toBeNull();
  expect(screen.getByTestId('upload-issue')).toHaveAttribute('aria-live','polite');
  expect(header).not.toHaveBeenCalled();expect(create).not.toHaveBeenCalled();
  expect(screen.getByRole('button',{name:'Choose a different file'})).toBeEnabled();
  decode.mockRejectedValueOnce(new Error('damaged'));
  pick(photo('broken.png'));
  await screen.findByText(/Reference: UPLOAD_REJECTED/);
  expect(revoke).toHaveBeenCalledWith('blob:local-broken.png');expect(screen.queryByRole('img')).toBeNull();
  pick(photo());await screen.findByRole('img');expect(screen.queryByTestId('upload-issue')).toBeNull();
  localOnly();unmount();
 });
});