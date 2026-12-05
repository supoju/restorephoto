import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import type { FetchLike } from '@/lib/api-client';
jest.mock('@/lib/service-guard', () => ({ useServiceGuard: () => ({ guard: { provider_submit_paused:false, checkout_paused:false }, loaded:true }) }));
test('anonymous 401 is a sign-in entry state, never a failed restoration queue',async()=>{
 const calls:string[]=[];
 const fetcher:FetchLike=async(url)=>{calls.push(String(url));return new Response(JSON.stringify({error_code:'AUTH_REQUIRED',user_message_key:'error.auth_required'}),{status:401,headers:{'content-type':'application/json'}});};
 await act(async()=>{render(<UploadTool apiFetcher={fetcher}/>);});
 expect(calls).toContain('/api/jobs');expect(screen.queryByText('Your restorations')).toBeNull();
 expect(screen.queryByRole('alert')).toBeNull();expect(screen.getByText(/Your available free photo is applied automatically/)).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Check my photo'})).toBeDisabled();
});