import React from 'react';
import {render,screen,act} from '@testing-library/react';
import {UploadTool} from '@/components/UploadTool';
import {GrowthPage} from '@/pages/Growth';
const {renderToString}=require('react-dom/server.node');
jest.mock('@/lib/service-guard',()=>({COMMERCIAL_RELEASE_APPROVED:true,useServiceGuard:()=>({guard:{provider_submit_paused:false},loaded:true})}));
test('explicit local-copy handoff selects only, stops recording and never auto-submits',async()=>{
 const calls:string[]=[];const api=async(u:any,i?:any)=>{calls.push((i?.method||'GET')+' '+u);return new Response(JSON.stringify({jobs:[],credits:0,free:{state:'available'}}));};
 const events:string[]=[];const stop=()=>events.push('stop');window.addEventListener('restorephoto:private-preview',stop);
 const f=new File(['local'],'photo-prepared.png',{type:'image/png'});
 const view=render(<UploadTool initialFile={f} apiFetcher={api}/>);
 expect(await screen.findByTestId('upload-filename')).toHaveTextContent('photo-prepared.png');expect(events.length).toBeGreaterThan(0);expect(screen.queryByRole('checkbox')).toBeNull();expect(screen.getByText('I confirm I have the right to upload and process this image.')).toBeInTheDocument();expect(calls.every(c=>c.startsWith('GET'))).toBe(true);
 view.unmount();window.removeEventListener('restorephoto:private-preview',stop);
});
test('whole-photo production page has one automatically selected allowance uploader and same-page actions',()=>{
 const html=renderToString(<GrowthPage path="/restore-old-family-photos"/>);const d=new DOMParser().parseFromString(html,'text/html');
 expect(d.querySelectorAll('input[type=file]')).toHaveLength(1);
 expect(d.querySelector('.growth-hero .growth-cta')).toBeNull();expect(d.querySelector('.tool-workspace-demo [role=slider]')).not.toBeNull();
 expect(d.body.textContent).toContain('review the processing details');expect(d.body.textContent).toContain('Try one photo free if eligible');
 expect(d.body.textContent).not.toContain('Prepare free restoration');
 expect(d.querySelector('.growth-start')).toBeNull();
});
test.each(['/restore-blurry-face-photo'] as const)('use-case %s has one uploader and same-page hero/footer actions',path=>{
 const html=renderToString(<GrowthPage path={path}/>);const d=new DOMParser().parseFromString(html,'text/html');expect(d.querySelectorAll('input[type=file]')).toHaveLength(1);expect(d.querySelector('.growth-hero button')).toBeNull();expect(d.querySelector('.growth-start')).toBeNull();expect(d.querySelector('.tool-workspace-demo [role=slider]')).not.toBeNull();
});