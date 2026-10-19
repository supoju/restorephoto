import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=resolve(__dirname,'../../..');
const freeze=JSON.parse(readFileSync(resolve(root,'docs/copy/legal-public-content-freeze.json'),'utf8'));
const live=JSON.parse(readFileSync(resolve(root,'docs/photo-flow-evidence/legal-production-baseline.json'),'utf8'));
const parsed=JSON.parse(execFileSync('python3',['-c',`import sys,json
sys.path.insert(0,'docs/copy/scripts')
from build_legal_public_freeze import _parse_draft, ROOT
f=json.load(open('docs/copy/legal-public-content-freeze.json'))
print(json.dumps({k:_parse_draft(ROOT/d['source_path'],end_section_number={'privacy':'14','terms':'16','refund':'12'}[k]) for k,d in f['drafts'].items()}))`],{cwd:root,encoding:'utf8'}));
test.each(['privacy','terms','refund'])('%s Markdown actually rebuilds the frozen public sections, not just their hash',(key)=>{
 expect(parsed[key].sections).toEqual(freeze.drafts[key].sections);
 expect(parsed[key].effective_date_placeholder).toBe(freeze.drafts[key].effective_date_placeholder);
 expect(parsed[key].source_sha256).toBe(freeze.drafts[key].source_sha256);
 expect(createHash('sha256').update(JSON.stringify(freeze.drafts[key].sections)).digest('hex')).toBe(live.pages[key].sectionsSha256);
});
test('combined source identity tracks actual current Markdown bytes in fixed order',()=>{
 const bytes=Buffer.concat(['privacy','terms','refund'].map(k=>readFileSync(resolve(root,freeze.drafts[k].source_path))));expect(createHash('sha256').update(bytes).digest('hex')).toBe(freeze.inputs_combined_sha256);
});
