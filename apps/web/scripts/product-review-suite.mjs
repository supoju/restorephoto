import { readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const out='/tmp/restorephoto-product-suite';mkdirSync(out,{recursive:true});const result=[];
for(const f of readdirSync('tests').filter(x=>/\.test\.tsx?$/.test(x)).sort()){
 const r=spawnSync(process.execPath,['--experimental-vm-modules','node_modules/jest/bin/jest.js','--runInBand','--runTestsByPath','tests/'+f],{encoding:'utf8',maxBuffer:8e6});
 writeFileSync(out+'/'+f+'.log',r.stdout+r.stderr); result.push({file:f,status:r.status});console.log(r.status===0?'PASS':'FAIL',f);
}
writeFileSync(out+'/results.json',JSON.stringify(result,null,2));process.exitCode=result.some(r=>r.status!==0)?1:0;
