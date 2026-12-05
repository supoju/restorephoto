"""Read-only production baseline. Save only settings allowlist, versions, row counts.
Never export secret bindings, user images, account identity or raw jobs.
"""
import json
from pathlib import Path
import requests
from dotenv import dotenv_values
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'docs/release/home-refresh';out.mkdir(parents=True,exist_ok=True)
e=dotenv_values('/root/.hermes/.env');token=e.get('CLOUDFLARE_API_TOKEN');assert token;headers={'Authorization':'Bearer '+token};account='23ecca5c6d34be3cb825a9af0adce860'
base='https://api.cloudflare.com/client/v4/accounts/'+account
allowed={'new_checkout_paused','new_provider_submit_paused','payment_enabled','stripe_live_mode','stripe_webhook_live','provider_live','real_api_spend','moderation_live','licensed_hosted_boundary_accepted','PUBLIC_ORIGIN','public_indexing','STRIPE_PORTAL_CONFIGURATION_ID'}
results={}
for name in ['restorephoto-api','restorephoto-site']:
 r=requests.get(base+'/workers/scripts/'+name+'/settings',headers=headers,timeout=40);r.raise_for_status();d=r.json();assert d['success']
 bindings=d['result'].get('bindings',[])
 safe={b['name']:b.get('text') for b in bindings if b.get('type')=='plain_text' and (b['name'] in allowed or b['name'].startswith('STRIPE_PRICE_'))}
 versions=requests.get(base+'/workers/scripts/'+name+'/deployments',headers=headers,timeout=40);versions.raise_for_status();v=versions.json();assert v['success']
 results[name]={'vars':safe,'latest_deployment':max(v['result']['deployments'],key=lambda row:row['created_on'])}
 print(name,safe,flush=True)
query="SELECT 'jobs' AS table_name,COUNT(*) AS n FROM jobs UNION ALL SELECT 'quotes',COUNT(*) FROM restoration_quotes UNION ALL SELECT 'registry',COUNT(*) FROM catalog_price_registry;"
r=requests.post(base+'/d1/database/d2ccc912-c063-464b-a71d-b187e1b2d6ca/query',headers=headers,json={'sql':query},timeout=40)
r.raise_for_status();data=r.json()
if data.get('success'):results['counts']=data['result'][0]['results'];print('Production count-only baseline:',results['counts'])
else:print('Count-only query failed:',[{k:x.get(k) for k in ['code','message']} for x in data.get('errors',[])])
results['public_catalog']=requests.get('https://restorephoto.org/api/public-catalog',timeout=30).json()
(out/'production-baseline.json').write_text(json.dumps(results,indent=2))
print('Read-only baseline saved; no remote mutation')
