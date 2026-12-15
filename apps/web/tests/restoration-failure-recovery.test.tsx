import React from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import {UploadTool} from '@/components/UploadTool';
import type {FetchLike} from '@/lib/api-client';

jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false,checkout_paused:false}})}));
const id='job_0123456789abcdef0123456789abcdef';
const base={job_id:id,state:'queued',phase:'waiting',mode:'free',cancelable:true,retryable:false,result_available:false,poll_after_ms:250,error_code:null};
const quote={quote_id:'quote_fixture',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',processing:{width:512,height:256},expected_output:{width:1024,height:512},cost_credits:0,standard_equivalent:0,resized:false,resize_consent:false,expires_at:2000,retention_deadline_at:87400};
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const terminal=(state:string,error_code:string|null=null)=>({...base,state,error_code,phase:'terminal',cancelable:false});
const unknown={...base,state:'processing',phase:'reconciling',reconciliation_required:true,cancelable:false,retryable:true};
function fixture(initial:unknown[], checks:unknown[]=[]){
 const calls:string[]=[];
 const fetcher:FetchLike=async(url,init)=>{
  const path=String(url);calls.push(`${init?.method||'GET'} ${path}`);
  if(path==='/api/quota')return json({free:{available:true,state:'eligible'},balances_by_version:[]});
  if(path==='/api/jobs')return json({jobs:initial});
  if(path==='/api/uploads/prepare')return json(quote,201);
  if(path==='/api/uploads')throw Error('synthetic connection failure');
  if(path===`/api/jobs/${id}/download`)return json({url:'/fixture-result.png',debit_outcome:'zero'});
  if(path===`/api/jobs/${id}`){const next=checks.shift();return next instanceof Response?next:json(next??unknown);}
  throw Error('Unexpected fixture request');
 };
 return {calls,fetcher};
}
beforeEach(()=>sessionStorage.clear());
afterEach(()=>{cleanup();sessionStorage.clear();});
async function openSaved(job:unknown,checks:unknown[]=[]){
 const api=fixture([job],checks);
 render(<UploadTool apiFetcher={api.fetcher} pickerPlacement="hero"/>);
 fireEvent.click(await screen.findByRole('button',{name:'Check restoration status'}));
 return api;
}
function primary(){return document.querySelector<HTMLElement>('[data-primary-action="recovery"]')!;}
function secondary(){expect(screen.getByRole('link',{name:'Contact support'})).toHaveClass('upload-tool-link');expect(screen.getByRole('link',{name:'Contact support'})).not.toHaveClass('upload-tool-cta');}

test.each([360,1366])('recovery actions are keyboard accessible at %ipx',async width=>{
 const previous=window.innerWidth;Object.defineProperty(window,'innerWidth',{value:width,configurable:true});
 try{
  const user=userEvent.setup();
  for(const [job,view,label] of [
   [terminal('failed','GENERATION_FAILED'),'failure','Try another photo'],
   [terminal('blocked_at_output','MODERATION_REJECTED'),'moderation_failure','Choose a different photo'],
   [terminal('failed','INSUFFICIENT_CREDITS'),'paywall','View balance'],
   [terminal('timed_out','PROVIDER_TIMEOUT'),'timeout','Check restoration status'],
   [unknown,'unknown','Check restoration status']
  ] as const){
   const api=await openSaved(job);
   expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view',view);
   expect(primary()).toHaveTextContent(label);secondary();
   expect(screen.getByText(/Reference: .*89abcdef/)).toBeInTheDocument();
   expect(document.body.textContent).not.toContain(id);
   primary().focus();expect(primary()).toHaveFocus();
   if(view==='paywall')expect(primary()).toHaveAttribute('href','/auth/complete/');
   else {
    await user.keyboard('{Enter}');
    if(view==='failure'||view==='moderation_failure')expect(screen.getByRole('button',{name:'Choose a photo'})).toBeEnabled();
    else expect(api.calls.filter(c=>c===`GET /api/jobs/${id}`)).toHaveLength(1);
   }
   expect(api.calls.filter(c=>!c.startsWith('GET '))).toEqual([]);
   cleanup();sessionStorage.clear();
  }
 }finally{Object.defineProperty(window,'innerWidth',{value:previous,configurable:true});}
});

test.each(['success','failed','unknown','mismatch','unauthorized'])('checking an existing job: %s never repeats creation',async outcome=>{
 const response=outcome==='success'?{...base,state:'succeeded',phase:'complete',result_available:true}:outcome==='failed'?terminal('failed','GENERATION_FAILED'):outcome==='mismatch'?{...terminal('failed'),job_id:'other'}:outcome==='unauthorized'?json({},401):unknown;
 const api=await openSaved(unknown,[response]);
 const button=primary();
 await act(async()=>{button.click();button.click();button.click();});
 expect(api.calls.filter(c=>c===`GET /api/jobs/${id}`)).toHaveLength(1);
 expect(api.calls.filter(c=>!c.startsWith('GET '))).toEqual(outcome==='success'?[`POST /api/jobs/${id}/download`]:[]);
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view',outcome==='success'?'comparison':outcome==='failed'?'failure':'unknown');
 if(outcome==='success')expect(screen.getByRole('img',{name:'Restored photo'})).toHaveAttribute('src','/fixture-result.png');
 if(outcome!=='success'&&outcome!=='failed')expect(document.body.textContent).not.toMatch(/not charged|refunded|Try again|Try another/i);
});

test('an ambiguous confirmation without an ID checks records only and never guesses the newest job',async()=>{
 const api=fixture([terminal('failed','private diagnostic: user@example.test')]);
 render(<UploadTool apiFetcher={api.fetcher}/>);
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['x'],'synthetic.png',{type:'image/png'})]}});
 await act(async()=>{fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Confirm restoration'}));});
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown');
 const before=api.calls.length;const check=primary();
 await act(async()=>{check.click();check.click();});
 expect(api.calls.slice(before)).toEqual(['GET /api/jobs']);
 expect(api.calls.filter(c=>c==='POST /api/uploads')).toHaveLength(1);
 expect(api.calls.filter(c=>c==='POST /api/uploads/prepare')).toHaveLength(1);
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown');
 expect(document.body.textContent).not.toMatch(/private diagnostic|user@example|not charged|refunded/);
 expect(screen.queryByRole('button',{name:'Try again'})).toBeNull();
});

test('refresh restores the pending job without a new upload; an inconclusive GET retains the guard',async()=>{
 const api=await openSaved(unknown);
 cleanup();api.calls.length=0;
 render(<UploadTool pickerPlacement="hero" apiFetcher={api.fetcher}/>);
 await screen.findByText('Restoration status unconfirmed');
 expect(screen.queryByTestId('upload-input')).toBeNull();
 await act(async()=>{primary().click();});
 expect(api.calls.filter(c=>c===`GET /api/jobs/${id}`)).toHaveLength(1);
 expect(api.calls.every(c=>c.startsWith('GET '))).toBe(true);
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown');
});

test('a provider gate is not presented as a safety verdict, and raw service text is never shown',async()=>{
 await openSaved(terminal('blocked_at_output','PROVIDER_DISABLED_LICENSE_GATE'));
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','provider_disabled');
 expect(document.body.textContent).not.toMatch(/safety review/i);
});
