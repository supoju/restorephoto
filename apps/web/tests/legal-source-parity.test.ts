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
});

const uploadRightsChanges = {
 privacy: {
  section: '5',
  before: 'You must have the right to upload and process the photo, including permission or other lawful authority for recognizable third parties.',
  after: 'Only upload photos you own or are authorized to upload and have processed. You must also have permission or other lawful authority for any recognizable third parties in the photo.'
 },
 terms: {
  section: '3',
  before: 'You confirm that you have the right to upload and process the image, including lawful authority for recognizable third parties.',
  after: 'The photo requirements in the Privacy Policy (/privacy) apply to uploads under these Terms.'
 }
};

test.each(['privacy','terms','refund'] as const)('%s public copy differs from the production baseline only by the approved upload-rights change',(key)=>{
 const sections = JSON.parse(JSON.stringify(freeze.drafts[key].sections));
 if (key !== 'refund') {
  const change = uploadRightsChanges[key];
  const section = sections.find((item: {number: string}) => item.number === change.section);
  const block = section?.blocks.find((item: {type: string; text?: string}) => item.type === 'paragraph' && item.text?.startsWith(change.after));
  expect(block).toBeDefined();
  block.text = change.before + block.text.slice(change.after.length);
 }
 expect(createHash('sha256').update(JSON.stringify(sections)).digest('hex')).toBe(live.pages[key].sectionsSha256);
});
test('combined source identity tracks actual current Markdown bytes in fixed order',()=>{
 const bytes=Buffer.concat(['privacy','terms','refund'].map(k=>readFileSync(resolve(root,freeze.drafts[k].source_path))));expect(createHash('sha256').update(bytes).digest('hex')).toBe(freeze.inputs_combined_sha256);
});
