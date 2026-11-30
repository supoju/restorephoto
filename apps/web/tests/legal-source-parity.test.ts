import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=resolve(__dirname,'../../..');
const freeze=JSON.parse(readFileSync(resolve(root,'docs/copy/legal-public-content-freeze.json'),'utf8'));
// Owner-authorized credit release supersedes the historical production baseline.
const releaseCatalog = 'Starter ($2.99 one-time, 25 credits), Family ($5.99 one-time, 60 credits), and Archive ($9.99 one-time, 120 credits)';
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
 expect(text).toContain('No new monthly subscriptions are offered');
 expect(text).toContain('Existing purchases retain their original allowance, expiry date, and processing terms');
 expect(text).not.toMatch(/30 restorations|75 restorations|150 restorations|Pro Monthly|1 photo = 1 restoration/);
});
test('terms bound independent jobs, processing dimensions, and uncertain settlement',()=>{
 const text=JSON.stringify(freeze.drafts.terms.sections);
 for(const fact of ['independent jobs, not a chained process','512 pixels on the long side','1024 pixels on the long side','expected 2x output','2048 pixels','original frame','consent','stored for delivery','reconciling an unconfirmed outcome','Only a definitive failure releases a hold','Old Photo Restoration is paid only']) expect(text).toContain(fact);
});
test('combined source identity tracks actual current Markdown bytes in fixed order',()=>{
 const bytes=Buffer.concat(['privacy','terms','refund'].map(k=>readFileSync(resolve(root,freeze.drafts[k].source_path))));expect(createHash('sha256').update(bytes).digest('hex')).toBe(freeze.inputs_combined_sha256);
});
