import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup,within} from '@testing-library/react';
import {HomePage} from '@/pages/Home';
import {Header} from '@/components/Header';
import {UploadTool} from '@/components/UploadTool';
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false}})}));
afterEach(cleanup);
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s});
const quota=(free=true,credits=0)=>({credits,balances_by_version:[{catalog_version:'r12_20260911',spendable:credits}],free:{state:free?'eligible':'cooldown',available:free,daily_state:'available',next_eligible_at:null}});
test('home has one old-photo chooser, local-check guidance and whole-photo demos',()=>{
 const {container}=render(<HomePage/>);
 expect(container.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
 const hero=container.querySelector<HTMLElement>('[data-block="hero"]')!;
 expect(within(hero).queryByRole('group',{name:'Restoration mode'})).toBeNull();
 expect(hero.textContent).not.toMatch(/\bcredit/i);
 expect(within(hero).getByRole('heading',{level:1,name:'Restore old photos'})).toBeInTheDocument();
 expect(hero).not.toHaveTextContent(/Repair visible damage|real connections|keep the memories|keep your original/i);
 expect(hero).toHaveTextContent('Sign in with Google');
 expect(hero).toHaveTextContent('Preview on your device without uploading.');
 expect(hero).not.toHaveTextContent(/30 days|allowance|permission|right to upload|20 MB/i);
 expect(within(hero).getAllByRole('heading')).toHaveLength(1);
 const chooser=within(hero).getByRole('button',{name:'Choose a photo'});
 expect(chooser).toHaveAttribute('data-primary-action','upload');
 expect(within(hero).getAllByRole('button')).toEqual([chooser]);
 expect(within(hero).queryByRole('checkbox')).toBeNull();
 expect(hero.querySelector('a[href^="/pricing"]')).toBeNull();
 const input=screen.getByTestId('upload-input');
 expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','old_photo');
 expect(screen.getAllByTestId('upload-input')).toEqual([input]);
 expect(screen.queryByTestId('upload-picker')).toBeNull();
 const openPicker=jest.spyOn(input,'click').mockImplementation(()=>{});
 try {
  fireEvent.click(chooser);
  expect(openPicker).toHaveBeenCalledTimes(1);
 } finally { openPicker.mockRestore(); }
 const comparison=screen.getByRole('region',{name:'Before and after'});
 expect(hero.nextElementSibling).toBe(comparison);
 expect(comparison).not.toHaveTextContent(/credits|keep your original|right to upload|permission/i);
 expect(container).not.toHaveTextContent(/What to check after face enhancement|compare the eyes|compare faces|compare carefully and keep your original/i);
 expect(within(comparison).getAllByRole('slider')).toHaveLength(3);
 const images=within(comparison).getAllByRole('img');
 expect(images).toHaveLength(6);
 images.forEach((image,index)=>{
  expect(image).toHaveAttribute('loading',index<2?'eager':'lazy');
  expect(image).toHaveAccessibleName(index%2===0?/^Before:/:/^After:/);
 });
 expect(comparison.querySelector('.photo-example-note')).toBeNull();
 expect(container.querySelectorAll('[data-block="before-after"] [data-example^="old-photo-"]')).toHaveLength(3);
 expect(screen.queryByRole('radio')).toBeNull();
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
 expect(screen.queryByRole('radio')).toBeNull();
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['test'],'old.png',{type:'image/png'})]}});
 await waitFor(()=>expect(screen.getByTestId('upload-cta')).toBeEnabled());
 expect(body).toBeUndefined();expect(screen.queryByRole('checkbox')).toBeNull();
 expect(screen.queryByText(/right to upload|own or have permission/i)).toBeNull();
 expect(screen.queryByRole('dialog')).toBeNull();
 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 await screen.findByTestId('r12-quote');
 expect(body!.get('mode')).toBe('free');expect(body!.get('restoration_type')).toBe(restorationType);expect(body!.get('target_long_side')).toBe('4096');expect(body!.get('consent')).not.toBe('true');expect(body!.get('resize_consent')).toBe('true');
});
test('no allowance opens dismissible upgrade without uploading or losing the selected photo',async()=>{
 let uploads=0;
 const fetcher=async(u:any)=>{if(String(u)==='/api/quota')return json(quota(false));if(String(u)==='/api/uploads/prepare')uploads++;return json({jobs:[]});};
 render(<UploadTool restorationType="old_photo" apiFetcher={fetcher}/>);
 fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[new File(['test'],'kept.png',{type:'image/png'})]}});
 await waitFor(()=>expect(screen.getByTestId('upload-cta')).toBeEnabled());
 expect(uploads).toBe(0);

 fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
 expect(await screen.findByRole('dialog')).toBeInTheDocument();expect(uploads).toBe(0);
 fireEvent.click(screen.getByRole('button',{name:'Keep my photo and close'}));
 expect(screen.queryByRole('dialog')).toBeNull();expect(screen.getByTestId('upload-filename')).toHaveTextContent('kept.png');
});
