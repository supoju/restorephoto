"""Exactly three real fal restorations of the approved generated BEFORE inputs.
No retry on uncertain submission. Public derivatives preserve the complete frame.
"""
import json,hashlib,time,io,sys
from pathlib import Path
import requests
from PIL import Image,ImageOps,ImageDraw
from dotenv import dotenv_values
import fal_client
ROOT=Path('/home/projects/restorephoto-home-refresh')
RAW=ROOT/'assets/home-refresh/gpt-image2'
PUBLIC=ROOT/'apps/web/public/assets/old-photo-western'
key=dotenv_values('/root/.hermes/.env').get('FAL_KEY')
if not key:sys.exit('FAL_KEY not configured')
client=fal_client.SyncClient(key=key)
rows=[]
for ident in ['garden-family','wedding-couple','american-portrait']:
 meta=json.loads((RAW/(ident+'-generation.json')).read_text())
 assert meta['model']=='fal-ai/gpt-image-2' and meta['tool_response'].get('success')
 out=RAW/(ident+'-restoration.json')
 if out.exists():sys.exit('Existing restoration state found: reconcile instead of resubmitting '+ident)
 url=meta['tool_response']['image']
 response=requests.get(url,timeout=60);response.raise_for_status();before=response.content
 (RAW/(ident+'-before.png')).write_bytes(before)
 im=Image.open(io.BytesIO(before)).convert('RGB')
 ratios={'4:3':4/3,'16:9':16/9,'1:1':1,'3:4':3/4,'9:16':9/16}
 ratio=min(ratios,key=lambda r:abs(im.width/im.height-ratios[r]))
 if abs(im.width/im.height-ratios[ratio])>.002:sys.exit('Nonmatching source ratio; no model call made')
 args={'image_url':url,'enhance_resolution':True,'fix_colors':ident=='american-portrait','remove_scratches':True,'aspect_ratio':{'ratio':ratio}}
 record={'id':ident,'source_model':'fal-ai/gpt-image-2','model':'fal-ai/image-apps-v2/photo-restoration','state':'SUBMITTING','input_sha256':hashlib.sha256(before).hexdigest(),'input_dimensions':list(im.size),'parameters':{k:v for k,v in args.items() if k!='image_url'},'request_sha256':hashlib.sha256(json.dumps(args,sort_keys=True,separators=(',',':')).encode()).hexdigest(),'list_price_usd':.04,'provider_billed_usd':None}
 out.write_text(json.dumps(record,indent=2))
 handler=client.submit('fal-ai/image-apps-v2/photo-restoration',arguments=args)
 record.update(request_id=handler.request_id,state='SUBMITTED');out.write_text(json.dumps(record,indent=2))
 print(ident,'submitted',handler.request_id,flush=True)
 for _ in range(120):
  status=handler.status()
  if isinstance(status,fal_client.Completed):break
  time.sleep(3)
 else:sys.exit('Still unresolved; request retained, no retry '+ident)
 result=handler.get()
 images=result.get('images',[])
 if not images:sys.exit('No output; request retained '+ident)
 response=requests.get(images[0]['url'],timeout=90);response.raise_for_status();after=response.content
 (RAW/(ident+'-after.png')).write_bytes(after)
 ai=Image.open(io.BytesIO(after)).convert('RGB')
 if abs(im.width/im.height-ai.width/ai.height)>.002:sys.exit('Aspect mismatch: candidate NOT approved '+ident)
 folder=PUBLIC/ident;folder.mkdir(parents=True,exist_ok=True)
 for side,img in [('before',im),('after',ai)]:
  for width in (480,960):
   height=round(img.height*width/img.width)
   img.resize((width,height),Image.Resampling.LANCZOS).save(folder/f'{side}-{width}.webp','WEBP',quality=88,method=6)
 record.update(state='COMPLETED',output_sha256=hashlib.sha256(after).hexdigest(),output_dimensions=list(ai.size),public_base=f'/assets/old-photo-western/{ident}/',synthetic_input=True,customer_photo=False,source_request_id=None)
 out.write_text(json.dumps(record,indent=2));rows.append(record)
 print(ident,'completed',im.size,'->',ai.size,flush=True)
(RAW/'manifest.json').write_text(json.dumps({'rows':rows,'count':len(rows)},indent=2))
assert len(rows)==3
sheet=Image.new('RGB',(1200,3*490),'#211c18');draw=ImageDraw.Draw(sheet)
for idx,row in enumerate(rows):
 ident=row['id'];draw.text((20,idx*490+8),ident+' — synthetic BEFORE / actual fal AFTER',fill='white')
 for col,side in enumerate(['before','after']):
  img=Image.open(RAW/f'{ident}-{side}.png').convert('RGB');img.thumbnail((580,440))
  sheet.paste(img,(col*600+10,idx*490+35))
sheet.save(RAW/'contact-sheet.jpg',quality=92)
print('3 matched pairs and contact sheet saved',flush=True)
