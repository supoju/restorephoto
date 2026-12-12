import React from 'react';
import {writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const evidence:any[]=[];
afterAll(()=>{if(process.env.PHOTO_FLOW_EVIDENCE){mkdirSync(dirname(process.env.PHOTO_FLOW_EVIDENCE),{recursive:true});writeFileSync(process.env.PHOTO_FLOW_EVIDENCE,JSON.stringify(evidence,null,2));}});
import {act,fireEvent,render,screen,cleanup,waitFor} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
import {GA_CONSENT_KEY} from '@/lib/analytics';
import type {FetchLike} from '@/lib/api-client';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false}})}));
const win=window as any;
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const quote={quote_id:'private-quote',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',processing:{width:512,height:256},expected_output:{width:1024,height:512},cost_credits:0,standard_equivalent:0,resized:false,resize_consent:false,expires_at:2000,retention_deadline_at:87400};
const job={job_id:'private-job',state:'succeeded',phase:'complete',mode:'free',poll_after_ms:250,result_available:true,cancelable:false,retryable:false};
const error=(code:string,status=500)=>json({error_code:code,http_status:status,retryable:false,user_message_key:'test_only',debit_outcome:'zero',request_id:'private-request'},status);
const names=()=>win.plausible.mock.calls.map((c:any)=>c[0]);
const count=(name:string)=>names().filter((n:string)=>n===name).length;
let prepareError:string|null=null,terminal:any=job,unknownStatus=false,recover=false,downloadError=false,internalRetry=false,pollCount=0;
const api:FetchLike=async input=>{const p=String(input);if(p==='/api/quota')return json({credits:0,free:{state:'available',available:true},balances_by_version:[]});if(p==='/api/jobs')return json({jobs:recover?[terminal]:[]});if(p==='/api/uploads/prepare')return prepareError?error(prepareError):json(quote,201);if(p==='/api/uploads')return json({...job,state:'queued',phase:'waiting'},202);if(p.endsWith('/cancel')){terminal={...job,state:'canceled',phase:'terminal'};return json(terminal);}if(p.endsWith('/download'))return downloadError?error('ASSET_EXPIRED',410):json({url:'/private-result.png',debit_outcome:'zero'});if(p==='/api/jobs/'+job.job_id){pollCount++;return unknownStatus?error('PROVIDER_TIMEOUT',504):json(internalRetry&&pollCount===1?{...job,state:'processing',phase:'restoring',error:{error_code:'PROVIDER_TIMEOUT'},result_available:false}:terminal);}throw Error('Unexpected fixture request');};
beforeEach(()=>{prepareError=null;terminal=job;unknownStatus=false;recover=false;downloadError=false;internalRetry=false;pollCount=0;localStorage.clear();sessionStorage.clear();win.__fprAnalyticsTest=true;win.plausible=jest.fn();localStorage.setItem(GA_CONSENT_KEY,'granted');localStorage.setItem('restorephoto-plausible-flow-consent-v1','granted');win.__fprGaReady=false;window.open=jest.fn();history.replaceState({},'','/');});
afterEach(()=>{const events=win.plausible?.mock?.calls?.map((c:any)=>({event:c[0],props:c[1].props}))||[];evidence.push({case:expect.getState().currentTestName,counts:Object.fromEntries([...new Set(events.map((e:any)=>e.event))].map(n=>[n,events.filter((e:any)=>e.event===n).length])),events});cleanup();delete win.__fprAnalyticsTest;delete win.plausible;});
async function upload(){await act(async()=>{fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['fixture'],'private.png',{type:'image/png'})]}});});await act(async()=>{fireEvent.submit(document.querySelector('form')!);});}
async function submit(){await upload();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Confirm restoration'}));});}
async function visible(){const image=await screen.findByRole('img',{name:'Restored photo'});Object.defineProperty(image,'naturalWidth',{value:512,configurable:true});fireEvent.load(image);fireEvent.load(image);return image;}
test('full flow: actual prepare success, result usable, duplicate callbacks/downloads and refresh recovery dedup',async()=>{
 const view=render(<UploadTool apiFetcher={api}/>);
 fireEvent.click(screen.getByTestId('upload-picker'));
 expect(count('tool_start')).toBe(0);
 await upload();
 expect(count('tool_start')).toBe(0);
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Confirm restoration'}));});
 expect(win.plausible).toHaveBeenCalledWith('tool_start',{props:{test_mode:'true'}});
 await screen.findByRole('img',{name:'Restored photo'});
 expect(count('tool_complete')).toBe(0);
 await visible();
 view.rerender(<UploadTool apiFetcher={api}/>);
 await visible();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 expect(count('photo_upload_success')).toBe(1);expect(count('tool_complete')).toBe(1);expect(count('result_download')).toBe(1);expect(count('tool_error')).toBe(0);
 expect(win.plausible.mock.calls.find((c:any)=>c[0]==='result_download')[1].props.download_stage).toBe('clicked');
 view.unmount();recover=true;render(<UploadTool apiFetcher={api}/>);const restored=await screen.findByRole('button',{name:'Check restoration status'});await act(async()=>{fireEvent.click(restored);});await visible();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 expect(count('tool_start')).toBe(1);expect(count('tool_complete')).toBe(1);expect(count('result_download')).toBe(1);
 expect(JSON.stringify(win.plausible.mock.calls)).not.toMatch(/private|filename|url|job_id|quote_id/);
});
test('upload failure reports upload reason, never upload success',async()=>{prepareError='RATE_LIMITED';render(<UploadTool apiFetcher={api}/>);await upload();expect(count('photo_upload_success')).toBe(0);expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'upload',reason:'rate_limited',test_mode:'true'}});});
test('terminal provider failure reports processing once',async()=>{terminal={...job,state:'failed',phase:'terminal',result_available:false,error:{error_code:'PROVIDER_ERROR'}};render(<UploadTool apiFetcher={api}/>);await submit();await waitFor(()=>expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','failure'));expect(count('tool_complete')).toBe(0);expect(count('tool_error')).toBe(1);expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'processing',reason:'provider_error',test_mode:'true'}});});

test('poll timeout then status retry success is not final failure',async()=>{unknownStatus=true;render(<UploadTool apiFetcher={api}/>);await submit();await waitFor(()=>expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown'));expect(count('tool_error')).toBe(0);unknownStatus=false;const b=screen.getByRole('button',{name:'Check restoration status'});await act(async()=>{fireEvent.click(b);});await visible();expect(count('tool_complete')).toBe(1);expect(count('photo_upload_success')).toBe(1);expect(count('tool_error')).toBe(0);});
test('result grant and manual download failures are separate stages',async()=>{downloadError=true;render(<UploadTool apiFetcher={api}/>);await submit();await waitFor(()=>expect(count('tool_error')).toBe(1));expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'result_fetch',reason:'result_unavailable',test_mode:'true'}});await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});expect(count('tool_error')).toBe(2);expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'download',reason:'result_unavailable',test_mode:'true'}});expect(count('tool_complete')).toBe(0);expect(count('result_download')).toBe(0);});
test('a failed image load is not a displayed result',async()=>{
 const view=render(<UploadTool apiFetcher={api}/>);await submit();
 const image=await screen.findByRole('img',{name:'Restored photo'});
 fireEvent.error(image);
 view.rerender(<UploadTool apiFetcher={api}/>);
 fireEvent.error(image);
 expect(count('tool_start')).toBe(1);expect(count('tool_complete')).toBe(0);
 expect(count('tool_error')).toBe(1);
 expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'result_fetch',reason:'result_unavailable',test_mode:'true'}});
});
test('an accepted same-job retry is a new attempt, but reopening its result is not',async()=>{
 terminal={...job,state:'failed',phase:'terminal',result_available:false,retryable:true};
 const retryApi:FetchLike=async(i,o)=>{
  if(String(i)===`/api/jobs/${job.job_id}/retry`){terminal=job;return json({...job,state:'queued',phase:'waiting'},202);}
  return api(i,o);
 };
 const first=render(<UploadTool apiFetcher={retryApi}/>);await submit();
 await waitFor(()=>expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','failure'));
 expect(count('tool_start')).toBe(1);expect(count('tool_complete')).toBe(0);
 first.unmount();recover=true;
 const second=render(<UploadTool apiFetcher={retryApi}/>);
 const retry=await screen.findByRole('button',{name:'Try again'});
 await act(async()=>{fireEvent.click(retry);});await visible();
 second.unmount();render(<UploadTool apiFetcher={retryApi}/>);
 const check=await screen.findByRole('button',{name:'Check restoration status'});
 await act(async()=>{fireEvent.click(check);});await visible();
 expect(count('tool_start')).toBe(2);expect(count('tool_complete')).toBe(1);
});
test('confirmed user cancellation is not a flow error',async()=>{recover=true;terminal={...job,state:'queued',phase:'waiting',cancelable:true};render(<UploadTool apiFetcher={api}/>);const b=await screen.findByRole('button',{name:'Cancel waiting job'});await act(async()=>{fireEvent.click(b);});expect(count('photo_flow_cancelled')).toBe(1);expect(count('tool_error')).toBe(0);});
test('analytics outage does not break flow or cause extra model submission',async()=>{win.plausible=jest.fn(()=>{throw Error('collector unavailable');});let submits=0;const wrapped:FetchLike=async (i,o)=>{if(String(i)==='/api/uploads')submits++;return api(i,o);};render(<UploadTool apiFetcher={wrapped}/>);await submit();await visible();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});expect(submits).toBe(1);expect(window.open).toHaveBeenCalledTimes(1);});
test('unmarked automation/dev sends no business events',async()=>{delete win.__fprAnalyticsTest;render(<UploadTool apiFetcher={api}/>);await submit();await visible();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});expect(win.plausible).not.toHaveBeenCalled();});

test('lost submission response remains unconfirmed, not a final processing failure',async()=>{
 const lost:FetchLike=async(i,o)=>{if(String(i)==='/api/uploads')throw new Error('network disconnected');return api(i,o);};
 render(<UploadTool apiFetcher={lost}/>);await submit();expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown');expect(count('photo_upload_success')).toBe(1);expect(count('tool_start')).toBe(0);expect(count('tool_error')).toBe(0);
});
test('a new user task has a new quote/job and counts separately in the same tab',async()=>{
 for(const suffix of ['1','2']){const q={...quote,quote_id:'private-quote'+suffix},j={...job,job_id:'private-job'+suffix};const next:FetchLike=async(i,o)=>{const p=String(i);if(p==='/api/uploads/prepare')return json(q,201);if(p==='/api/uploads')return json({...j,state:'queued',phase:'waiting'},202);if(p==='/api/jobs/'+j.job_id)return json(j);return api(i,o);};const v=render(<UploadTool apiFetcher={next}/>);await submit();await visible();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});v.unmount();}
 expect(count('photo_upload_success')).toBe(2);expect(count('tool_complete')).toBe(2);expect(count('result_download')).toBe(2);expect(count('tool_error')).toBe(0);
});
test('provider timeout handled by internal retry is not a terminal failure or new task',async()=>{internalRetry=true;render(<UploadTool apiFetcher={api}/>);await submit();await visible();expect(pollCount).toBeGreaterThanOrEqual(2);expect(count('photo_upload_success')).toBe(1);expect(count('tool_submit')).toBe(1);expect(count('tool_start')).toBe(1);expect(count('tool_complete')).toBe(1);expect(win.plausible).toHaveBeenCalledWith('tool_complete',{props:{test_mode:'true'}});expect(count('tool_error')).toBe(0);});