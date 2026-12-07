import React from 'react';
import {render,screen,cleanup} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {ScenarioPage} from '@/pages/Scenario';
import {SCENARIOS,ScenarioPath,scenarioMeta} from '@/lib/scenario-content';
import {ScenarioLinks} from '@/components/ScenarioLinks';
import {GROWTH_PAGES} from '@/lib/growth-content';
jest.mock('@/components/UploadTool',()=>({UploadTool:({restorationType}:{restorationType:string})=><div data-testid="scene-upload-wiring" data-tool={restorationType}/>}));
afterEach(cleanup);
const paths=Object.keys(SCENARIOS) as ScenarioPath[];
test.each(paths)('%s has unique task copy, one H1 and actual whole-photo workspace wiring',(path)=>{
 const p=SCENARIOS[path];const {container}=render(<ScenarioPage path={path}/>);
 expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);expect(screen.getByRole('heading',{level:1})).toHaveTextContent(p.h1);
 expect(screen.getByTestId('scene-upload-wiring')).toHaveAttribute('data-tool','old_photo');
 expect(container.querySelector('[data-old-photo-case]')).toBeTruthy();
 expect(container.textContent).toContain(p.answer);expect(container.textContent).toContain('not a customer photo or a task-specific quality benchmark');
 expect(container.textContent).not.toMatch(/wait at least|slower queue|minimum wait|instant results/i);
 expect(screen.getByRole('link',{name:'Estimate a mixed set of photos'})).toHaveAttribute('href','/pricing/#credit-calculator');
 expect(screen.getByRole('link',{name:'Face Enhancer'})).toHaveAttribute('href','/restore-blurry-face-photo/');
 expect(container.textContent!.split(/\s+/).length).toBeGreaterThan(500);
 for(const f of p.faq){expect(screen.getByRole('heading',{name:f.q})).toBeInTheDocument();expect(container.textContent).toContain(f.a);}
});
test.each(paths)('%s metadata and FAQ schema match the visible content',(path)=>{
 const p=SCENARIOS[path],m=scenarioMeta(path),graph=JSON.parse(m.jsonLd)['@graph'];
 expect(m.canonical).toBe('https://restorephoto.org'+path+'/');expect(m.h1).toBe(p.h1);
 const faq=graph.find((x:any)=>x['@type']==='FAQPage');expect(faq.mainEntity.map((x:any)=>[x.name,x.acceptedAnswer.text])).toEqual(p.faq.map(f=>[f.q,f.a]));
 expect(graph.some((x:any)=>x.aggregateRating||x.review)).toBe(false);
});
test('scene links discover every page and exclude self without losing the others',()=>{
 const {rerender}=render(<ScenarioLinks/>);for(const p of paths)expect(screen.getByRole('link',{name:SCENARIOS[p].h1})).toHaveAttribute('href',p+'/');
 rerender(<ScenarioLinks current={paths[0]}/>);expect(screen.queryByRole('link',{name:SCENARIOS[paths[0]].h1})).toBeNull();expect(screen.getAllByRole('link')).toHaveLength(2);
});
test('server/client/edge/llms register all three real pages; family metadata does not duplicate faded intent',()=>{
 const files=['src/entry-client.tsx','src/entry-server.tsx','src/lib/analytics.ts','src/lib/analytics-head.ts','../site-worker/src/index.js','public/llms.txt'].map(p=>readFileSync(resolve(process.cwd(),p),'utf8'));
 for(const file of files)for(const p of paths)expect(file).toContain(p);
 expect(GROWTH_PAGES['/restore-old-family-photos'].title).toContain('Family');expect(GROWTH_PAGES['/restore-old-family-photos'].title).not.toContain('Faded');
 expect(new Set(paths.map(p=>SCENARIOS[p].answer)).size).toBe(paths.length);expect(new Set(paths.map(p=>SCENARIOS[p].exampleIndex)).size).toBe(paths.length);
});
