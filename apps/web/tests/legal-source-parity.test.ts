import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=resolve(__dirname,'../../..');
const freeze=JSON.parse(readFileSync(resolve(root,'docs/copy/legal-public-content-freeze.json'),'utf8'));
// Owner-authorized credit release supersedes the historical production baseline.
const releaseCatalog = 'Monthly Family costs $5.99 for 120 credits per successfully paid monthly billing period; Monthly Archive costs $9.99 for 240 credits per successfully paid monthly billing period';
const parsed=JSON.parse(execFileSync('python3',['-c',`import sys,json
sys.path.insert(0,'docs/copy/scripts')
from build_legal_public_freeze import _parse_draft, ROOT
f=json.load(open('docs/copy/legal-public-content-freeze.json'))
print(json.dumps({k:_parse_draft(ROOT/d['source_path'],end_section_number={'privacy':'14','terms':'16','refund':'12'}[k]) for k,d in f['drafts'].items()}))`],{cwd:root,encoding:'utf8'}));
test.each(['privacy','terms','refund'])('%s Markdown actually rebuilds the frozen public sections, not just their hash',(key)=>{
 expect(parsed[key].sections).toEqual(freeze.drafts[key].sections);
 expect(parsed[key].effective_date_placeholder).toBe(freeze.drafts[key].effective_date_placeholder);
 expect(parsed[key].source_sha256).toBe(freeze.drafts[key].source_sha256);
 const text=JSON.stringify(freeze.drafts[key].sections);
 expect(text).toContain(releaseCatalog);
 expect(text).toContain('12 calendar months from purchase');
 expect(text).toContain('Monthly credits expire at the end of their billing period and do not roll over');expect(text).toContain('One-time Small costs $2.99 for 24 credits; one-time Album costs $6.99 for 64 credits');
 expect(text).toContain('cancel renewal at any time and keep access to the paid period until it ends');
 expect(text).not.toMatch(/30 restorations|75 restorations|150 restorations|Pro Monthly|1 photo = 1 restoration/);
});
test('terms bound independent jobs, processing dimensions, and uncertain settlement',()=>{
 const text=JSON.stringify(freeze.drafts.terms.sections);
 for(const fact of ['independent jobs, not a chained process','photos above 4,096 pixels on the longest side are resized proportionally','smaller photos keep their actual input dimensions and are not enlarged before AI processing','Results are checked against the selected tool’s output dimensions','maximum long edge of 4,096 pixels','original frame','By continuing, you confirm your rights and authorize proportional scale-down where needed','selecting a file alone does not upload or start AI processing','stored for delivery','reconciling an unconfirmed outcome','Only a definitive failure releases a hold','Either tool can use the shared free allowance']) expect(text).toContain(fact);
});
test('combined source identity tracks actual current Markdown bytes in fixed order',()=>{
 const bytes=Buffer.concat(['privacy','terms','refund'].map(k=>readFileSync(resolve(root,freeze.drafts[k].source_path))));expect(createHash('sha256').update(bytes).digest('hex')).toBe(freeze.inputs_combined_sha256);
});