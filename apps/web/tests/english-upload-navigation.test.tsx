import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {HomePage} from '@/pages/Home';
import {Header} from '@/components/Header';
import {UploadTool} from '@/components/UploadTool';
import {PricingPage} from '@/pages/Pricing';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false}})}));
afterEach(cleanup);
const json=(body:unknown)=>new Response(JSON.stringify(body),{status:200});
test('home has one English upload chooser and a hidden native file input',()=>{
 const {container}=render(<HomePage/>);
 expect(screen.getByTestId('upload-input')).toHaveAttribute('hidden');
 expect(container.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
 expect(screen.queryByTestId('upload-picker')).toBeNull();
 const choose=screen.getByRole('button',{name:'Choose a photo'});
 expect(choose).toHaveAttribute('type','button');
 expect(choose).toHaveAccessibleDescription(/Preview on your device without uploading.*Sign in with Google/i);
 expect(choose.nextElementSibling).toHaveTextContent(/Preview on your device without uploading/);
 expect(screen.getByTestId('upload-input')).not.toHaveAttribute('multiple');
 expect(screen.queryByText('I confirm I have the right to upload and process this image.')).toBeNull();
 expect(screen.queryByTestId('upload-consent')).toBeNull();
 expect(screen.queryByRole('checkbox')).toBeNull();
 expect(container.textContent).not.toMatch(/[\u3400-\u9fff]/);
});
test('standalone tool uses one English chooser, then Change photo, without a consent checkbox',async()=>{
 const prepared:FormData[]=[];
 const fetcher=async(u:any,i?:RequestInit)=>{
  if(String(u)==='/api/quota')return json({balances_by_version:[],free:{available:true,state:'eligible'}});
  if(String(u)==='/api/uploads/prepare'){prepared.push(i!.body as FormData);return json({quote_id:'q',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',restoration_type:'old_photo',cost_credits:0,processing:{width:1200,height:900},expected_output:{width:4096,height:3072},resized:false,resize_consent:false});}
  return json({jobs:[]});
 };
 render(<UploadTool apiFetcher={fetcher} restorationType="old_photo"/>);
 expect(screen.getByRole('button',{name:'Upload an old photo'})).toBeInTheDocument();
 expect(prepared).toHaveLength(0);
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['test'],'family.png',{type:'image/png'})]}});
 expect(screen.getByRole('button',{name:'Change photo'})).toBeInTheDocument();
 expect(screen.getByTestId('upload-cta')).toBeEnabled();
 expect(prepared).toHaveLength(0);
 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await screen.findByTestId('r12-quote');expect(screen.getByTestId('r12-quote')).toHaveFocus();expect(prepared).toHaveLength(1);expect(prepared[0].has('consent')).toBe(false);
 expect(prepared[0].get('resize_consent')).toBe('false');
 expect(screen.getByTestId('r12-quote')).not.toHaveTextContent(/right to upload|permission|check each face/i);
});
test('top navigation exposes pricing and content pages, with additional support links accessible at the top',()=>{
 render(<Header currentPath="/"/>);
 const nav=screen.getByRole('navigation',{name:'Primary'});
 for(const name of ['Pricing','Examples','Guides'])expect(screen.getByRole('link',{name})).toHaveAttribute('href','/'+name.toLowerCase()+'/');
 expect(nav.textContent).toContain('Tools');expect(nav.textContent).toContain('Contact');
});
test('pricing explains per-tool credits prominently without making preview dimensions sound like upload limits',()=>{
 render(<PricingPage apiFetcher={async()=>json({})}/>);
 expect(screen.getByText('Face Enhancer')).toBeInTheDocument();expect(screen.getByText('1 credit per photo')).toBeInTheDocument();
 expect(screen.getByText('Old Photo Restoration')).toBeInTheDocument();expect(screen.getByText('4 credits per photo')).toBeInTheDocument();
 expect(screen.queryByText('Processing up to 512 px')).toBeNull();
 expect(screen.getByText(/Photos above 4K are resized proportionally/)).toBeInTheDocument();
});
