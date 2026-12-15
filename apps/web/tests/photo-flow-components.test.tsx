import React from 'react';
import {writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const evidence:any[]=[];
afterAll(()=>{if(process.env.PHOTO_FLOW_EVIDENCE){mkdirSync(dirname(process.env.PHOTO_FLOW_EVIDENCE),{recursive:true});writeFileSync(process.env.PHOTO_FLOW_EVIDENCE,JSON.stringify(evidence,null,2));}});
import {act,fireEvent,render,screen,cleanup,waitFor} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
import {HomeBody} from '@/pages/Home';
import {GA_CONSENT_KEY} from '@/lib/analytics';
import {PRODUCT_FACTS} from '@/lib/product-facts';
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
test.each([['free','old_photo',0],['paid','old_photo',4],['paid','face',1]] as const)('explicit %s %s quote and successful display are separate steps',async(mode,restorationType,cost)=>{
 const writes:{path:string;body:RequestInit['body']}[]=[];
 const fetcher:FetchLike=async(input,init)=>{
  const path=String(input);
  if(init?.method==='POST')writes.push({path,body:init.body});
  if(path==='/api/quota')return json({free:{state:mode==='free'?'eligible':'cooldown',available:mode==='free'},balances_by_version:[{catalog_version:quote.catalog_version,spendable:8}]});
  if(path==='/api/uploads/prepare')return json({...quote,mode,restoration_type:restorationType,cost_credits:cost},201);
  return api(input,init);
 };
 const {container}=render(<UploadTool apiFetcher={fetcher} restorationType={restorationType}/>);
 const beforeResult=()=>{
  expect(container).not.toHaveTextContent(/right to upload|own or have permission|check each face/i);
  expect(container.querySelector('[name="consent"],.upload-tool-rights,[role="dialog"]')).toBeNull();
 };
 beforeResult();
 const file=new File(['fixture'],'fixture.png',{type:'image/png'});
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[file]}});
 await screen.findByText(/Available credits: 8/);
 beforeResult();expect(writes).toEqual([]);
 fireEvent.click(screen.getByTestId('upload-cta'));
 const panel=await screen.findByTestId('r12-quote');
 expect(writes.map(w=>w.path)).toEqual(['/api/uploads/prepare']);
 const form=writes[0].body as FormData;
 expect(form.has('consent')).toBe(false);expect(form.get('mode')).toBe(mode);
 expect(form.get('restoration_type')).toBe(restorationType);
 expect(panel).toHaveTextContent(mode==='free'?'No credits will be charged.':`Use ${cost} ${cost===1?'credit':'credits'}.`);
 expect(panel).toHaveTextContent(PRODUCT_FACTS.freeCycle);
 expect(panel).toHaveTextContent('Failed restorations are not charged.');
 beforeResult();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Confirm restoration'}));});
 expect(writes.map(w=>w.path)).toEqual(['/api/uploads/prepare','/api/uploads']);
 expect(JSON.parse(String(writes[1].body))).toEqual({quote_id:quote.quote_id,quote_version:1,confirm:true});
 beforeResult();
 const image=await screen.findByRole('img',{name:'Restored photo'});
 beforeResult();fireEvent.error(image);beforeResult();
 await visible();expect(screen.getByText(/Check each face against the original/)).toBeVisible();
});

test('full flow: actual prepare success, result usable, duplicate callbacks/downloads and refresh recovery dedup',async()=>{
 const view=render(<UploadTool apiFetcher={api}/>);await submit();await visible();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 expect(count('photo_upload_success')).toBe(1);expect(count('tool_complete')).toBe(1);expect(count('result_download')).toBe(1);expect(count('tool_error')).toBe(0);
 expect(win.plausible.mock.calls.find((c:any)=>c[0]==='result_download')[1].props.download_stage).toBe('clicked');
 view.unmount();recover=true;render(<UploadTool apiFetcher={api}/>);const restored=await screen.findByRole('button',{name:'Check restoration status'});await act(async()=>{fireEvent.click(restored);});await visible();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 expect(count('tool_complete')).toBe(1);expect(count('result_download')).toBe(1);
 expect(JSON.stringify(win.plausible.mock.calls)).not.toMatch(/private|filename|url|job_id|quote_id/);
 expect(names().filter((name:string)=>name.startsWith('home_'))).toEqual([]);
});
test('upload failure reports upload reason, never upload success',async()=>{prepareError='RATE_LIMITED';render(<UploadTool apiFetcher={api}/>);await upload();expect(count('photo_upload_success')).toBe(0);expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'upload',reason:'rate_limited',test_mode:'true'}});});
test('terminal provider failure reports processing once',async()=>{terminal={...job,state:'failed',phase:'terminal',result_available:false,error:{error_code:'PROVIDER_ERROR'}};render(<UploadTool apiFetcher={api}/>);await submit();await waitFor(()=>expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','failure'));expect(screen.getByTestId('upload-tool')).not.toHaveTextContent(/check each face|right to upload/i);expect(count('tool_complete')).toBe(0);expect(count('tool_error')).toBe(1);expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'processing',reason:'provider_error',test_mode:'true'}});});

test('poll timeout then status retry success is not final failure',async()=>{unknownStatus=true;render(<UploadTool apiFetcher={api}/>);await submit();await waitFor(()=>expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown'));expect(count('tool_error')).toBe(0);unknownStatus=false;const b=screen.getByRole('button',{name:'Check restoration status'});await act(async()=>{fireEvent.click(b);});await visible();expect(count('tool_complete')).toBe(1);expect(count('photo_upload_success')).toBe(1);expect(count('tool_error')).toBe(0);});
test('result grant and manual download failures are separate stages',async()=>{downloadError=true;render(<UploadTool apiFetcher={api}/>);await submit();await waitFor(()=>expect(count('tool_error')).toBe(1));expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'result_fetch',reason:'result_unavailable',test_mode:'true'}});await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});expect(count('tool_error')).toBe(2);expect(win.plausible).toHaveBeenCalledWith('tool_error',{props:{stage:'download',reason:'result_unavailable',test_mode:'true'}});expect(count('tool_complete')).toBe(0);expect(count('result_download')).toBe(0);});
test('confirmed user cancellation is not a flow error',async()=>{recover=true;terminal={...job,state:'queued',phase:'waiting',cancelable:true};render(<UploadTool apiFetcher={api}/>);const b=await screen.findByRole('button',{name:'Cancel waiting job'});await act(async()=>{fireEvent.click(b);});expect(count('photo_flow_cancelled')).toBe(1);expect(count('tool_error')).toBe(0);});
test('analytics outage does not break flow or cause extra model submission',async()=>{win.plausible=jest.fn(()=>{throw Error('collector unavailable');});let submits=0;const wrapped:FetchLike=async (i,o)=>{if(String(i)==='/api/uploads')submits++;return api(i,o);};render(<UploadTool apiFetcher={wrapped}/>);await submit();await visible();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});expect(submits).toBe(1);expect(window.open).toHaveBeenCalledTimes(1);});
test('unmarked automation/dev sends no business events',async()=>{delete win.__fprAnalyticsTest;render(<UploadTool apiFetcher={api}/>);await submit();await visible();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});expect(win.plausible).not.toHaveBeenCalled();});

test('lost submission response remains unconfirmed, not a final processing failure',async()=>{
 const lost:FetchLike=async(i,o)=>{if(String(i)==='/api/uploads')throw new Error('network disconnected');return api(i,o);};
 render(<UploadTool apiFetcher={lost} trackHomeFlow/>);await submit();expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown');expect(count('photo_upload_success')).toBe(1);expect(count('tool_error')).toBe(0);expect(count('home_restoration_started')).toBe(0);
});
test('a new user task has a new quote/job and counts separately in the same tab',async()=>{
 for(const suffix of ['1','2']){const q={...quote,quote_id:'private-quote'+suffix},j={...job,job_id:'private-job'+suffix};const next:FetchLike=async(i,o)=>{const p=String(i);if(p==='/api/uploads/prepare')return json(q,201);if(p==='/api/uploads')return json({...j,state:'queued',phase:'waiting'},202);if(p==='/api/jobs/'+j.job_id)return json(j);return api(i,o);};const v=render(<UploadTool apiFetcher={next}/>);await submit();await visible();await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});v.unmount();}
 expect(count('photo_upload_success')).toBe(2);expect(count('tool_complete')).toBe(2);expect(count('result_download')).toBe(2);expect(count('tool_error')).toBe(0);
});
test('provider timeout handled by internal retry is not a terminal failure or new task',async()=>{internalRetry=true;render(<UploadTool apiFetcher={api} trackHomeFlow/>);await submit();await visible();expect(pollCount).toBeGreaterThanOrEqual(2);expect(count('photo_upload_success')).toBe(1);expect(count('tool_submit')).toBe(1);expect(count('tool_complete')).toBe(1);expect(count('tool_error')).toBe(0);expect(count('home_restoration_started')).toBe(1);expect(count('home_result_not_displayed')).toBe(0);});

const homeEvents=()=>names().filter((name:string)=>name.startsWith('home_'));

test('home visit is once per mount, including Strict Mode and chooser rerenders', async()=>{
 const view=render(<React.StrictMode><HomeBody/></React.StrictMode>);
 expect(screen.queryByRole('combobox',{name:'Restoration mode'})).toBeNull();
 await act(async()=>{view.rerender(<React.StrictMode><HomeBody/></React.StrictMode>);});
 expect(homeEvents()).toEqual(['home_visit']);
 view.unmount();
 await act(async()=>{render(<HomeBody/>);});
 expect(homeEvents()).toEqual(['home_visit','home_visit']);
});

test('home start waits for acceptance and display waits for a loaded result',async()=>{
 let accept!:()=>void;
 const accepted=new Promise<void>(resolve=>{accept=resolve;});
 const fetcher:FetchLike=async(i,o)=>{if(String(i)==='/api/uploads')await accepted;return api(i,o);};
 const view=render(<UploadTool apiFetcher={fetcher} trackHomeFlow/>);
 await upload();
 expect(homeEvents()).toEqual([]);
 fireEvent.click(screen.getByRole('button',{name:'Confirm restoration'}));
 expect(homeEvents()).toEqual([]);
 await act(async()=>{accept();});
 const image=await screen.findByRole('img',{name:'Restored photo'});
 view.rerender(<UploadTool apiFetcher={fetcher} trackHomeFlow restorationType="old_photo"/>);
 fireEvent.load(image);
 expect(homeEvents()).toEqual(['home_restoration_started']);
 await visible();
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_displayed']);
 expect(win.plausible).toHaveBeenCalledWith('home_result_displayed',{props:{test_mode:'true'}});
 expect(JSON.stringify(win.plausible.mock.calls)).not.toMatch(/private|filename|url|job_id|quote_id/);
});

test('home reports confirmed provider termination once with an allowed reason',async()=>{
 terminal={...job,state:'failed',phase:'terminal',result_available:false,error:{error_code:'PROVIDER_ERROR'}};
 const view=render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();
 await waitFor(()=>expect(count('home_result_not_displayed')).toBe(1));
 view.rerender(<UploadTool apiFetcher={api} trackHomeFlow restorationType="old_photo"/>);
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_not_displayed']);
 expect(win.plausible).toHaveBeenCalledWith('home_result_not_displayed',{props:{test_mode:'true',reason:'provider_error'}});
});

test('home reports a preview image error once and can still observe a later successful display',async()=>{
 render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();
 const image=await screen.findByRole('img',{name:'Restored photo'});
 fireEvent.error(image);fireEvent.error(image);
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_not_displayed']);
 expect(win.plausible).toHaveBeenCalledWith('home_result_not_displayed',{props:{test_mode:'true',reason:'image_load_failed'}});
 await visible();
 expect(count('home_result_displayed')).toBe(1);
});

test('home reports an expired preview grant without reporting a display',async()=>{
 downloadError=true;
 render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();
 await waitFor(()=>expect(count('home_result_not_displayed')).toBe(1));
 expect(screen.queryByRole('img',{name:'Restored photo'})).toBeNull();
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_not_displayed']);
 expect(win.plausible).toHaveBeenCalledWith('home_result_not_displayed',{props:{test_mode:'true',reason:'result_unavailable'}});
});

test('home does not classify an unconfirmed status or leaving as a failure',async()=>{
 unknownStatus=true;
 const view=render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();
 await waitFor(()=>expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view','unknown'));
 view.unmount();
 expect(homeEvents()).toEqual(['home_restoration_started']);
});

test('home does not attribute an unrelated saved job to its restoration funnel',async()=>{
 recover=true;
 terminal={...job,state:'queued',phase:'waiting',cancelable:true};
 render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 const button=await screen.findByRole('button',{name:'Cancel waiting job'});
 await act(async()=>{fireEvent.click(button);});
 expect(count('photo_flow_cancelled')).toBe(1);
 expect(homeEvents()).toEqual([]);
});

test('home resumes an undisplayed attempt once and does not replay its display on another mount',async()=>{
 const source=render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();
 await screen.findByRole('img',{name:'Restored photo'});
 expect(homeEvents()).toEqual(['home_restoration_started']);
 source.unmount();
 recover=true;
 for(let mount=0;mount<2;mount++){
  const view=render(<UploadTool apiFetcher={api} trackHomeFlow/>);
  fireEvent.click(await screen.findByRole('button',{name:'Check restoration status'}));
  await visible();
  view.unmount();
 }
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_displayed']);
});

test('home retry starts a new attempt even if the server reuses the job ID',async()=>{
 terminal={...job,state:'failed',phase:'terminal',result_available:false,retryable:true};
 const fetcher:FetchLike=async(i,o)=>{
  if(String(i).endsWith('/retry')){
   terminal=job;
   return json({...job,state:'queued',phase:'waiting',result_available:false},202);
  }
  return api(i,o);
 };
 const view=render(<UploadTool apiFetcher={fetcher} trackHomeFlow/>);
 await submit();
 await waitFor(()=>expect(count('home_result_not_displayed')).toBe(1));
 expect(win.plausible).toHaveBeenCalledWith('home_result_not_displayed',{props:{test_mode:'true'}});
 view.unmount();
 recover=true;
 render(<UploadTool apiFetcher={fetcher} trackHomeFlow/>);
 await act(async()=>{fireEvent.click(await screen.findByRole('button',{name:'Try again'}));});
 await visible();
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_not_displayed','home_restoration_started','home_result_displayed']);
});

test('home visit and restoration events are blocked without Plausible consent',async()=>{
 localStorage.removeItem('restorephoto-plausible-flow-consent-v1');
 const home=render(<HomeBody/>);
 home.unmount();
 render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();await visible();
 expect(win.plausible).not.toHaveBeenCalled();
});

test('home collector failure does not interrupt the restoration or repeat event attempts',async()=>{
 win.plausible=jest.fn(()=>{throw Error('collector unavailable');});
 render(<UploadTool apiFetcher={api} trackHomeFlow/>);
 await submit();await visible();
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Download result'}));});
 expect(window.open).toHaveBeenCalledTimes(1);
 expect(homeEvents()).toEqual(['home_restoration_started','home_result_displayed']);
});