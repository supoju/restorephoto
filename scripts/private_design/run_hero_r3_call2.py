import os,base64,urllib.request,json,time
from pathlib import Path
from PIL import Image
W=Path('/home/projects/face-photo-restorer'); src=W/'assets/private-design/hero-r3/before-stitch-mobile-old-woman.png'; outp=W/'assets/private-design/hero-r3/after-restored-call2.png'; env=Path('/root/.hermes/.env')
if not os.environ.get('FAL_KEY'):
 for l in env.read_text().splitlines():
  if l.startswith('FAL_KEY='): os.environ['FAL_KEY']=l.split('=',1)[1].strip().strip('"').strip("'"); break
import fal_client
args={'image_url':'data:image/png;base64,'+base64.b64encode(src.read_bytes()).decode(),'fidelity':0.3,'upscale_factor':2,'face_upscale':True,'seed':20260821}
t=time.time(); r=fal_client.subscribe('fal-ai/codeformer',arguments=args,with_logs=False); lat=round(time.time()-t,4)
obj=r.get('image') if isinstance(r,dict) else None
if not isinstance(obj,dict) or not obj.get('url'): raise RuntimeError('missing image.url')
data=urllib.request.urlopen(obj['url'],timeout=60).read(); outp.write_bytes(data); im=Image.open(outp); print(json.dumps({'path':str(outp),'dimensions':im.size,'latency_seconds':lat,'response_seed':r.get('seed') if isinstance(r,dict) else None,'safe_response_keys':sorted(r.keys()) if isinstance(r,dict) else []}))
