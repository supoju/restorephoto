import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
import {RestorationQuote} from '@/components/RestorationQuote';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false}})}));
afterEach(cleanup);
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status});
test.each(['face','old_photo'] as const)('%s operation survives normalization retry with correct paid dimensions',async restorationType=>{
 const prepared:FormData[]=[];
 const fetcher=async(url:any,init?:RequestInit)=>{
  if(String(url)==='/api/uploads/prepare'){
   prepared.push(init!.body as FormData);
   return prepared.length===1?json({error_code:'NORMALIZATION_CONSENT_REQUIRED',http_status:409,retryable:true,user_message_key:'resize',debit_outcome:'zero',request_id:'resize',details:{processing:{width:1024,height:768}}},409):json({quote_id:'q',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'paid',restoration_type:restorationType,cost_credits:restorationType==='face'?1:4,processing:{width:1024,height:768},expected_output:{width:2048,height:1536},resized:true,resize_consent:true,expires_at:1800000000,retention_deadline_at:1800000000});
  }
  return json(String(url)==='/api/jobs'?{jobs:[]}:{balances_by_version:[{catalog_version:'r12_20260911',spendable:25}],free:{}});
 };
 render(<UploadTool restorationType={restorationType} apiFetcher={fetcher}/>);
 if(restorationType==='face')fireEvent.click(screen.getByLabelText('Paid restoration'));
 else {expect(screen.getByTestId('upload-cta')).toHaveTextContent('Prepare paid restoration');expect(screen.getByLabelText('Paid restoration')).toBeChecked();expect(screen.queryByLabelText('Free restoration')).toBeNull();}
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['test'],'old.png',{type:'image/png'})]}});
 fireEvent.click(screen.getByTestId('upload-consent'));
 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await screen.findByText(/I agree to proportional resizing/);
 fireEvent.click(screen.getByLabelText(/I agree to proportional resizing/));
 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await screen.findByTestId('r12-quote');
 expect(prepared).toHaveLength(2);
 for(const form of prepared){expect(form.get('restoration_type')).toBe(restorationType);expect(form.get('mode')).toBe('paid');expect(form.get('target_long_side')).toBe('1024');}
 expect(prepared[1].get('resize_consent')).toBe('true');
 expect(screen.getByText(restorationType==='face'?'Use 1 credit.':'Use 4 credits.')).toBeInTheDocument();
});
test('free face quote shows zero credit cost without photo-count deduction',()=>{
 render(<RestorationQuote quote={{mode:'free',cost_credits:0,processing:{width:512,height:384},expected_output:{width:1024,height:768}} as any} onConfirm={()=>{}} confirming={false}/>);
 expect(screen.getByText(/free face enhancement/i)).toBeInTheDocument();
});
