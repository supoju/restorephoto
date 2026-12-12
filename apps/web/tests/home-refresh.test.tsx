import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {HomePage} from '@/pages/Home';
import {Header} from '@/components/Header';
import {UploadTool} from '@/components/UploadTool';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false}})}));
afterEach(cleanup);
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s});
const quota=(free=true,credits=0)=>({credits,balances_by_version:[{catalog_version:'r12_20260911',spendable:credits}],free:{state:free?'eligible':'cooldown',available:free,daily_state:'available',next_eligible_at:null}});
test('home exposes portrait and whole-photo modes through the same upload entry',()=>{
 const {container}=render(<HomePage/>);
 const hero=container.querySelector('[data-block="hero"]')!;
 expect(hero).toHaveTextContent(/face photo restorer/i);
 expect(hero).not.toHaveTextContent(/\bcredit/i);
 expect(container.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
 expect(container.querySelectorAll('[data-testid="upload-input"]')).toHaveLength(1);
 expect(screen.queryByTestId('upload-picker')).not.toBeInTheDocument();
 expect(screen.getByRole('radio',{name:'Whole photo'})).toBeChecked();
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','old_photo');
 const portrait=screen.getByRole('radio',{name:'Portrait (Face Enhancer)'});
 expect(hero).toContainElement(portrait);
 fireEvent.click(portrait);
 expect(portrait).toBeChecked();
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','face');
 const input=screen.getByTestId('upload-input');
 const openPicker=jest.spyOn(input,'click').mockImplementation(()=>{});
 fireEvent.click(screen.getByRole('button',{name:'Upload an old photo'}));
 expect(openPicker).toHaveBeenCalledTimes(1);
 openPicker.mockRestore();
 fireEvent.click(screen.getByRole('radio',{name:'Whole photo'}));
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','old_photo');
 expect(screen.getByTestId('upload-input')).toBe(input);
 expect(screen.getByRole('link',{name:'View plans'})).toHaveAttribute('href','/pricing/');
});

test('the portrait comparison slot gives guidance without substituting a synthetic pair',()=>{
 const {container}=render(<HomePage/>);
 const comparison=screen.getByRole('complementary',{name:'Portrait comparison'});
 expect(comparison).toHaveTextContent(/compare the eyes, nose, and mouth/i);
 expect(comparison).toHaveTextContent(/keep the original untouched/i);
 expect(comparison).toHaveTextContent(/cannot reliably reconstruct missing details/i);
 expect(comparison.querySelector('img, [role="slider"]')).toBeNull();
 expect(container.querySelectorAll('.restoration-gallery [data-example^="old-photo-"]')).toHaveLength(3);
});
test('header exposes the five primary items and two native menus with separate tools',()=>{
 render(<Header currentPath="/"/>);
 const nav=screen.getByRole('navigation',{name:'Primary'});
 expect(nav.querySelectorAll('summary')).toHaveLength(2);
 for(const label of ['Tools','Pricing','Examples','Guides','More'])expect(nav.textContent).toContain(label);
 expect(nav.textContent).toContain('Tools');
 expect(screen.getByRole('link',{name:'Face Enhancer',hidden:true})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(screen.getByRole('link',{name:'Old Photo Restoration',hidden:true})).toHaveAttribute('href','/');
});
test.each(['face','old_photo'] as const)('%s automatically uses eligible free allowance without a mode picker',async restorationType=>{
 let body:FormData|undefined;
 const fetcher=async(u:any,i?:RequestInit)=>{
  if(String(u)==='/api/quota')return json(quota());
  if(String(u)==='/api/jobs')return json({jobs:[]});
  if(String(u)==='/api/uploads/prepare'){body=i!.body as FormData;return json({quote_id:'q',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',restoration_type:restorationType,cost_credits:0,processing:{width:512,height:384},expected_output:{width:1024,height:768},resized:false,resize_consent:false});}
  return json({});
 };
 render(<UploadTool restorationType={restorationType} apiFetcher={fetcher}/>);
 await screen.findByText(/Your free restoration is ready to use/);
 expect(screen.queryByRole('radio')).toBeNull();
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['test'],'old.png',{type:'image/png'})]}});
 expect(body).toBeUndefined();expect(screen.queryByRole('checkbox')).toBeNull();
 expect(screen.getByText('I confirm I have the right to upload and process this image.')).toBeInTheDocument();
 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await screen.findByTestId('r12-quote');
 expect(body!.get('mode')).toBe('free');expect(body!.get('restoration_type')).toBe(restorationType);expect(body!.get('target_long_side')).toBe('4096');expect(body!.get('consent')).toBe('true');expect(body!.get('resize_consent')).toBe('true');
});
test('no allowance opens dismissible upgrade without uploading or losing the selected photo',async()=>{
 let uploads=0;
 const fetcher=async(u:any)=>{if(String(u)==='/api/quota')return json(quota(false));if(String(u)==='/api/uploads/prepare')uploads++;return json({jobs:[]});};
 render(<UploadTool restorationType="old_photo" apiFetcher={fetcher}/>);
 await screen.findByText(/Your next free restoration/);
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['test'],'kept.png',{type:'image/png'})]}});

 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 expect(await screen.findByRole('dialog')).toBeInTheDocument();expect(uploads).toBe(0);
 fireEvent.click(screen.getByRole('button',{name:'Keep my photo and close'}));
 expect(screen.queryByRole('dialog')).toBeNull();expect(screen.getByTestId('upload-filename')).toHaveTextContent('kept.png');
});
