#!/usr/bin/env node
// Read-only deployment gate. Never applies a production database migration.
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const account=process.env.CLOUDFLARE_ACCOUNT_ID;
const token=process.env.CLOUDFLARE_API_TOKEN;
if(!account||!/^[a-f0-9]{32}$/.test(account)||!token)throw new Error('Production schema check requires build-time Cloudflare credentials.');
const config=readFileSync(new URL('apps/worker/wrangler.production.toml',root),'utf8');
const db=config.match(/^database_id\s*=\s*"([a-f0-9-]+)"/m)?.[1];
if(!db)throw new Error('Production database binding could not be identified.');
const expected=readdirSync(new URL('apps/worker/migrations/',root)).filter(n=>n.endsWith('.sql')).sort();
if(expected.length===0)throw new Error('No migration manifest was found; refusing deployment.');
const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${db}/query`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({sql:'SELECT name FROM d1_migrations ORDER BY name;'})});
const result=await response.json().catch(()=>null);
if(!response.ok||result?.success!==true)throw new Error(`Production schema read failed (HTTP ${response.status}); deploy remains blocked.`);
const rows=result.result?.[0]?.results;
if(!Array.isArray(rows)||rows.some(r=>typeof r.name!=='string'))throw new Error('Invalid migration readback; deploy remains blocked.');
const applied=rows.map(r=>r.name).sort();
const missing=expected.filter(n=>!applied.includes(n)),unexpected=applied.filter(n=>!expected.includes(n));
if(missing.length||unexpected.length)throw new Error(`Production schema differs from this commit. Review/apply migrations separately before retrying. Missing: ${missing.join(', ')||'none'}; unexpected: ${unexpected.join(', ')||'none'}.`);
console.log(`Production schema guard passed: ${expected.length} migration names match; no database writes performed.`);
