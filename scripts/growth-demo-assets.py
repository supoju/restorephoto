"""Owner-authorized synthetic samples only; never customer uploads. Resumable Fal jobs."""
from pathlib import Path
import requests, json, hashlib, io, time, base64
from PIL import Image
from dotenv import dotenv_values
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs/design/growth-demo-20260922'; OUT.mkdir(parents=True,exist_ok=True)
KEY=dotenv_values('/root/.hermes/.env').get('FAL_KEY')
assert KEY, 'Missing FAL_KEY'
HEAD={'Authorization':'Key '+KEY}
SOURCES={'family':'https://v3b.fal.media/files/b/0aab68b9/ia26fFh-IiQIlrBtvst2U_uaSJ2xkp.png','wedding':'https://v3b.fal.media/files/b/0aab68bb/NXaRGpzt7dY01Jp4NHWZD_ZV0hJmVo.png'}
for slug,url in SOURCES.items():
 d=OUT/slug; d.mkdir(exist_ok=True)
 src=d/'synthetic-source.png'; inp=d/'input.png'; raw=d/'fal-output.png'; state=d/'receipt.json'
 if not src.exists():
  r=requests.get(url,timeout=45);r.raise_for_status();src.write_bytes(r.content)
 if not inp.exists():
  im=Image.open(src).convert('RGB'); im.thumbnail((512,512),Image.Resampling.LANCZOS); im.save(inp)
 params={'fidelity':0.5,'upscale_factor':2,'face_upscale':False,'seed':0}
 if not state.exists():
  body={**params,'image_url':'data:image/png;base64,'+base64.b64encode(inp.read_bytes()).decode()}
  r=requests.post('https://queue.fal.run/fal-ai/codeformer',headers=HEAD,json=body,timeout=60)
  assert r.status_code==200, f'Fal submit HTTP {r.status_code}'
  rid=r.json()['request_id']; state.write_text(json.dumps({'request_id':rid,'model':'fal-ai/codeformer','parameters':params},indent=2))
 rec=json.loads(state.read_text()); base='https://queue.fal.run/fal-ai/codeformer/requests/'+rec['request_id']
 if not raw.exists():
  for attempt in range(60):
   r=requests.get(base+'/status',headers=HEAD,timeout=30);r.raise_for_status(); status=r.json().get('status'); print(slug,status,flush=True)
   if status=='COMPLETED':break
   if status in ('ERROR','FAILED'):raise RuntimeError('Fal failed')
   time.sleep(5)
  else:raise RuntimeError('Polling deadline reached; resume existing receipt')
  r=requests.get(base,headers=HEAD,timeout=30);r.raise_for_status(); result=r.json(); assert not result.get('error')
  image=result.get('image') or result['images'][0];r=requests.get(image['url'],timeout=60);r.raise_for_status();raw.write_bytes(r.content)
 rec['status']='COMPLETED';rec['source']='AI-generated fictional people; FLUX 2 Klein 9B';rec['normalization']='Synthetic source resized to 512px longest edge BEFORE model; display pair resized to identical 960/480 widths AFTER model. No retouching or fabricated After.'
 rec['files']={}
 for name,p in [('synthetic_source',src),('actual_input',inp),('actual_output',raw)]:
  im=Image.open(p);rec['files'][name]={'path':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'dimensions':list(im.size),'bytes':p.stat().st_size}
 # Candidate assets remain private pending visual review.
 for side,p in [('before',inp),('after',raw)]:
  im=Image.open(p).convert('RGB');w,h=Image.open(inp).size
  for width in [480,960]: im.resize((width,round(width*h/w)),Image.Resampling.LANCZOS).save(d/f'{side}-{width}.webp',quality=90)
 state.write_text(json.dumps(rec,indent=2));print(slug,'DONE',rec['request_id'],flush=True)
