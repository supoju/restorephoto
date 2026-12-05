import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server.node';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {OLD_PHOTO_EXAMPLES} from '@/lib/old-photo-demos';
import {HomePage} from '@/pages/Home';
const root=resolve(__dirname,'../../..');
const assetRoot=resolve(root,'assets/home-refresh/gpt-image2');
const manifest=JSON.parse(readFileSync(resolve(assetRoot,'manifest.json'),'utf8'));
const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
test('three current old-photo examples bind exact synthetic inputs to completed restoration outputs',()=>{
 expect(manifest.count).toBe(3);expect(manifest.rows).toHaveLength(3);expect(OLD_PHOTO_EXAMPLES).toHaveLength(3);
 expect(new Set(manifest.rows.map((r:any)=>r.request_id)).size).toBe(3);
 const markup=renderToStaticMarkup(<HomePage/>);
 for(const id of ['garden-family','wedding-couple','american-portrait']){
  const row=manifest.rows.find((r:any)=>r.id===id);expect(row).toBeDefined();
  expect(row.state).toBe('COMPLETED');expect(row.model).toBe('fal-ai/image-apps-v2/photo-restoration');
  expect(row.synthetic_input).toBe(true);expect(row.customer_photo).toBe(false);expect(row.request_id).toMatch(/^[0-9a-f-]{36}$/);
  expect(hash(resolve(assetRoot,id+'-before.png'))).toBe(row.input_sha256);
  expect(hash(resolve(assetRoot,id+'-after.png'))).toBe(row.output_sha256);
  expect(row.input_sha256).not.toBe(row.output_sha256);expect(row.parameters.remove_scratches).toBe(true);
  const example=OLD_PHOTO_EXAMPLES.find(e=>e.id==='old-photo-'+id)!;
  expect(example.base).toBe(row.public_base);expect(example.before).toBe(row.public_base+'before-960.webp');expect(example.after).toBe(row.public_base+'after-960.webp');
  for(const side of ['before','after'])for(const width of [480,960]){
   const bytes=readFileSync(resolve(root,'apps/web/public'+row.public_base+side+'-'+width+'.webp'));
   expect(bytes.length).toBeGreaterThan(1000);expect(bytes.subarray(0,4).toString()).toBe('RIFF');expect(bytes.subarray(8,12).toString()).toBe('WEBP');
  }
  expect(example.caption).toContain('Synthetic');expect(example.caption).toContain('actual AI restoration of this input');expect(example.caption).toContain('Not a customer photo');
  expect(markup).toContain(example.before);expect(markup).toContain(example.after);expect(markup).toContain(example.caption);
 }
 expect(markup).not.toContain('/assets/hero-restore-v2/');
});
