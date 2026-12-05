import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {GrowthPage} from '@/pages/Growth';
test.each(['/restore-blurry-face-photo','/restore-old-family-photos'] as const)('%s presents one uploader beside its matching real model example without duplicate start CTAs',path=>{
 const d=new DOMParser().parseFromString(renderToStaticMarkup(<GrowthPage path={path}/>),'text/html');
 const workspace=d.querySelector('.tool-workspace');expect(workspace).not.toBeNull();
 expect(workspace?.querySelectorAll('input[type=file]')).toHaveLength(1);
 expect(workspace?.querySelector('.tool-workspace-demo [role=slider]')).not.toBeNull();
 const image=workspace?.querySelector('.tool-workspace-demo img');expect(image?.getAttribute('loading')).toBe('eager');
 expect(image?.getAttribute('src')).toContain(path==='/restore-old-family-photos'?'/old-photo-western/garden-family/':'/hero-restore-v2/');
 expect(d.querySelector('.growth-hero .growth-cta')).toBeNull();
 expect(d.querySelector('.growth-start')).toBeNull();
 expect(d.querySelectorAll('input[type=file]')).toHaveLength(1);
 expect(d.querySelectorAll('[data-example="'+(path==='/restore-old-family-photos'?'old-photo-garden-family':'portrait')+'"]').length).toBe(1);
});