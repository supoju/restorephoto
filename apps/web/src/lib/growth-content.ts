import {RESTORATION_EXAMPLES} from './restoration-examples';
import type {PageMeta} from './page-meta';
import {BLURRY_FACE_GUIDE} from './blurry-face-guide';
export const GROWTH_PAGES={
 '/guides/how-to-restore-old-photos':{title:'How to Restore Old Photos: Scan, Repair, and Save | RestorePhoto',h1:'How to Restore Old Photos',description:'Learn how to restore old photos without altering the originals: make a clear digital copy, choose the right repair, and compare the result before saving.'},
 '/examples':{title:'AI Photo Restoration Before & After Examples | RestorePhoto',h1:'See what changes. Keep what matters.',description:'Compare three synthetic portrait, family, and wedding photos with actual AI restoration outputs. Drag each divider to inspect facial details and limitations.'},
 '/guides':{title:'Photo Restoration Guides & Practical Tips | RestorePhoto',h1:'A little care. A better starting photo.',description:'Practical guides to scanning, scratched and faded prints, wedding photographs, blurry faces, and reviewing AI restoration results.'},
 '/restore-blurry-face-photo':{title:'Restore Blurry Face Photos Online | RestorePhoto',h1:'Restore Blurry Face Photos',description:'Try restoring a recognizable blurry face photo online, learn where AI can help, and compare the result carefully.',sections:BLURRY_FACE_GUIDE},
 '/restore-old-family-photos':{title:'Restore Old Family Photos — Review Every Face | RestorePhoto',h1:'Restore Old Family Photos',description:'Use the old photo restoration tool below to try one faded family group photo. Compare the result with your original scan and check every face before sharing.'},
 '/guides/how-to-scan-old-photos':{title:'How to Scan Old Photos for AI Restoration | RestorePhoto',h1:'A better scan is the best first step.',description:'Scan old photographs safely: choose resolution and file formats, avoid glare, keep an archival master, and prepare a separate copy for AI restoration.'}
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
 if(path==='/guides/how-to-scan-old-photos'||path==='/guides/how-to-restore-old-photos')nodes.push({'@type':'Article',headline:p.h1,description:p.description,mainEntityOfPage:url,author:{'@type':'Organization',name:'RestorePhoto',url:'https://restorephoto.org/about/'},publisher:{'@type':'Organization',name:'RestorePhoto'},citation:['https://www.archives.gov/preservation/family-archives/digitizing','https://www.aarp.org/personal-technology/how-to-digitize-photos']});
 return {...p,canonical:url,jsonLd:JSON.stringify({'@context':'https://schema.org','@graph':nodes})};
}
