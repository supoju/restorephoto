"""Owner-authorized RestorePhoto catalog provisioner. No checkout/customer/payment calls.
Writes only new catalog objects; GET verifies exact identities before emitting registry SQL.
Secrets are loaded in memory from the approved central .env and never printed.
"""
import argparse,json,subprocess,time
from pathlib import Path
import requests
from dotenv import dotenv_values
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/release/home-refresh';OUT.mkdir(parents=True,exist_ok=True)
secrets=dotenv_values('/root/.hermes/.env');key=secrets.get('STRIPE_CATALOG_PROVISIONER_KEY')
assert key and key.startswith('rk_live_'),'Configured restricted live catalog key required'
session=requests.Session();session.headers['Authorization']='Bearer '+key
plans=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {RESTORATION_OFFERS} from './apps/worker/src/restoration-offers.js';console.log(JSON.stringify(RESTORATION_OFFERS))"],cwd=ROOT))
parser=argparse.ArgumentParser();parser.add_argument('--apply',action='store_true');args=parser.parse_args()
def call(method,path,**kwargs):
 response=session.request(method,'https://api.stripe.com/v1/'+path,timeout=35,**kwargs)
 if not response.ok:
  data=response.json();raise RuntimeError(f'Stripe {method} {path.split("/")[0]} HTTP {response.status_code}: '+str(data.get('error',{}).get('code') or data.get('error',{}).get('type')))
 return response.json()
# Verify existing known RestorePhoto Price without disclosing unrelated account data.
old=call('GET','prices/price_1UhVH2GZr9JIMVMVN1XXq2S0')
assert old['livemode'] and old['currency']=='usd' and old['unit_amount']==299
print('Existing RestorePhoto live catalog identity verified',flush=True)
rows=[]
for p in plans:
 lookup='restorephoto_'+p['plan'];matches=call('GET','prices',params={'lookup_keys[]':lookup,'limit':2})['data']
 if len(matches)>1:raise RuntimeError('Duplicate lookup key')
 if matches:price=matches[0]
 elif not args.apply:
  print(p['plan'],'new price required',flush=True);continue
 else:
  meta={'project':'restorephoto','plan':p['plan'],'catalog_version':p['catalogVersion'],'spec_version':p['specVersion'],'offer_version':p['offerVersion'],'credits':str(p['credits'])}
  product=call('POST','products',data={'name':'RestorePhoto '+p['name']+(' Monthly' if p['mode']=='subscription' else ' One-time'),'active':'true','type':'service','url':'https://restorephoto.org/pricing/',**{'metadata['+k+']':v for k,v in meta.items()}},headers={'Idempotency-Key':lookup+'_product_v1'})
  assert product['livemode'] and product['active']
  data={'product':product['id'],'currency':'usd','unit_amount':str(p['amountCents']),'active':'true','lookup_key':lookup,'nickname':p['plan'],**{'metadata['+k+']':v for k,v in meta.items()}}
  if p['mode']=='subscription':data.update({'recurring[interval]':'month','recurring[interval_count]':'1','recurring[usage_type]':'licensed'})
  price=call('POST','prices',data=data,headers={'Idempotency-Key':lookup+'_price_v1'})
 # Read exact remote target after write; never treat POST as verification.
 price=call('GET','prices/'+price['id']);product=call('GET','products/'+price['product'])
 assert price['active'] and price['livemode'] and price['currency']=='usd' and price['unit_amount']==p['amountCents']
 assert price['lookup_key']==lookup and price['metadata']['plan']==p['plan'] and price['metadata']['credits']==str(p['credits'])
 assert product['active'] and product['livemode'] and product['metadata']['plan']==p['plan']
 recurring=price.get('recurring')
 assert (recurring and recurring['interval']=='month' and recurring['interval_count']==1) if p['mode']=='subscription' else recurring is None
 row={'plan':p['plan'],'name':p['name'],'price_env':p['priceEnv'],'price_id':price['id'],'product_id':product['id'],'currency':'usd','amount_cents':p['amountCents'],'credits':p['credits'],'mode':p['mode'],'recurring_interval':'month' if recurring else None,'recurring_interval_count':1 if recurring else None,'livemode':1,'active':1,'verified_at':int(time.time()),'verification_source':'stripe_exact_product_price_get_home_refresh_20261205'}
 rows.append(row);(OUT/'stripe-prices.json').write_text(json.dumps({'rows':rows,'count':len(rows)},indent=2));print(p['plan'],price['id'],'readback verified',flush=True)
# Read existing portal cancellation behavior. No portal session/customer/charge is created.
try:
 portal=call('GET','billing_portal/configurations/bpc_1UFsOCGZr9JIMVMV75ErBDW2')
 safe={'id':portal['id'],'active':portal.get('active'),'livemode':portal.get('livemode'),'subscription_cancel':portal.get('features',{}).get('subscription_cancel'),'subscription_update':{'enabled':portal.get('features',{}).get('subscription_update',{}).get('enabled')}}
 (OUT/'stripe-portal-readback.json').write_text(json.dumps(safe,indent=2));print('Portal cancellation readback:',safe,flush=True)
 assert safe['active'] and safe['livemode'] and safe['subscription_cancel']['enabled'] and safe['subscription_cancel']['mode']=='at_period_end'
except RuntimeError as failure:print('PORTAL_VERIFICATION_BLOCKED',str(failure),flush=True)
if args.apply:
 assert len(rows)==4
 def sql(x):return 'NULL' if x is None else str(x) if isinstance(x,int) else "'"+x.replace("'","''")+"'"
 cols=['catalog_version','plan','spec_version','price_id','product_id','currency','amount_cents','credits','mode','recurring_interval','recurring_interval_count','livemode','active','verified_at','verification_source']
 statements=[]
 for r in rows:
  r.update(catalog_version='r12_20260911',spec_version='r12_pixels_v1')
  statements.append('INSERT INTO catalog_price_registry ('+','.join(cols)+') VALUES ('+','.join(sql(r[c]) for c in cols)+') ON CONFLICT(catalog_version,plan) DO NOTHING;')
 (OUT/'catalog-registry.sql').write_text('\n'.join(statements)+'\n')
 print('Four verified catalog rows and INSERT-only registry payload prepared. No DB writes performed.',flush=True)
