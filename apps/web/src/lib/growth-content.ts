import {RESTORATION_EXAMPLES} from './restoration-examples';
import type {PageMeta} from './page-meta';
export const GROWTH_PAGES={
 '/examples':{title:'AI Photo Restoration Before & After Examples | RestorePhoto',h1:'See what changes. Keep what matters.',description:'Compare three synthetic portrait, family, and wedding photos with actual AI restoration outputs. Drag each divider to inspect facial details and limitations.'},
 '/guides':{title:'Photo Restoration Guides & Practical Tips | RestorePhoto',h1:'A little care. A better starting photo.',description:'Practical guides to blurry faces, family photo restoration, and scanning old photos. Learn what to upload and how to judge an AI-restored result.'},
 '/restore-blurry-face-photo':{title:'Restore Blurry Face Photos Online | RestorePhoto',h1:'Restore Blurry Face Photos',description:'Try restoring a recognizable blurry face photo online, learn where AI can help, and compare the result carefully.'},
 '/restore-old-family-photos':{title:'Restore Old Family Photos Online | RestorePhoto',h1:'Restore Old Family Photos',description:'Restore facial clarity in old family photos online. Process one copy at a time, review each face, and keep the original.'},
 '/guides/how-to-scan-old-photos':{title:'How to Scan Old Photos for AI Restoration | RestorePhoto',h1:'A better scan is the best first step.',description:'Scan old photographs safely: choose resolution and file formats, avoid glare, keep an archival master, and prepare a separate copy for AI restoration.'},
 '/guides/how-to-restore-old-photos':{
  title:'How to Restore Old Photos | RestorePhoto',
  h1:'How to Restore Old Photos',
  description:'Protect the original, choose the right repair for a digital copy, and compare the result before saving. Learn what AI can and cannot recover.',
  body:[
   {heading:'1. Protect and digitize the original',paragraphs:[[
    'To restore old photos, start with the best source you have. Scan a stable print or photograph it in even light without glare. Do not peel a stuck print from an album or force a fragile binding flat. Keep the physical original and save an untouched digital master. Follow the ',
    {href:'/guides/how-to-scan-old-photos/',text:'guide to scanning and preparing old photos'},
    ' if you need help making the first copy.'
   ]]},
   {heading:'2. Save a separate working copy',paragraphs:[[
    'Duplicate the digital master before you crop, rotate, or upload it. Give the working copy a distinct filename so you can always return to the unmodified original.'
   ]]},
   {heading:'3. Choose the repair that matches the problem',paragraphs:[[
    'If a recognizable face is soft, try face enhancement on the working copy. The ',
    {href:'/restore-blurry-face-photo/',text:'blurry-face guide'},
    ' shows what to inspect in a portrait. For a group picture, use the ',
    {href:'/restore-old-family-photos/',text:'family-photo checklist'},
    ' to review each person separately.'
   ],[
    'If scratches, creases, or fading affect the whole frame, choose full-image repair with a separate photo editor or ask a restoration specialist. RestorePhoto focuses on faces; it does not offer scratch removal or repair missing sections.'
   ]]},
   {heading:'4. Compare with the unmodified original before saving',paragraphs:[[
    'View the result beside the untouched scan or original digital file at the same zoom. Check the eyes, mouth, hairline, and expression, not just sharpness. AI cannot reconstruct detail that is already lost. A sharper-looking feature may be a plausible guess, not a recovered detail. If you prefer the result, save it as a new file without overwriting the master.'
   ]]},
   {heading:'Try one photo before working through an album',paragraphs:[[
    'If you searched for “ai restore old photos,” start with one working copy and decide whether the change is useful. Looking to restore old photos online free? If you have a free restoration available, open the ',
    {href:'/#restore-photo',text:'homepage upload tool'},
    ' and try it on one photo. After you use your free allowance, see ',
    {href:'/pricing/',text:'pricing'},
    ' before starting another restoration.'
   ]]}
  ]
 }
} as const;
export type GrowthPath=keyof typeof GROWTH_PAGES;
export function growthMeta(path:GrowthPath):PageMeta {
 const p=GROWTH_PAGES[path],url=`https://restorephoto.org${path}/`;
 const collection=path==='/examples'||path==='/guides';
 const nodes:object[]=[{'@type':collection?'CollectionPage':'WebPage','@id':url,name:p.title,description:p.description,url},
 {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:'https://restorephoto.org/'},{'@type':'ListItem',position:2,name:path==='/examples'?'Examples':p.h1,item:url}]}];
 if(path==='/examples'){
  nodes.push({'@type':'ItemList',itemListElement:RESTORATION_EXAMPLES.map((e,i)=>({'@type':'ListItem',position:i+1,url:`${url}#${e.id}`,name:e.title}))});
  for(const e of RESTORATION_EXAMPLES)for(const side of ['before','after'] as const)nodes.push({'@type':'ImageObject',name:`${e.title}: ${side}`,contentUrl:'https://restorephoto.org'+e[side],caption:e.caption,description:side==='before'?'Synthetic input, not a customer photo.':'Actual model output from the paired synthetic input; AI can change facial details.'});
 }
 if(path==='/guides/how-to-scan-old-photos')nodes.push({'@type':'Article',headline:p.h1,description:p.description,mainEntityOfPage:url,author:{'@type':'Organization',name:'RestorePhoto',url:'https://restorephoto.org/about/'},publisher:{'@type':'Organization',name:'RestorePhoto'},citation:['https://www.archives.gov/preservation/family-archives/digitizing','https://www.aarp.org/personal-technology/how-to-digitize-photos']});
 return {title:p.title,h1:p.h1,description:p.description,canonical:url,jsonLd:JSON.stringify({'@context':'https://schema.org','@graph':nodes})};
}
