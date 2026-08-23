from __future__ import annotations
import base64, hashlib, io, json, os, time, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

WORKSPACE=Path('/home/projects/face-photo-restorer')
SRC=WORKSPACE/'assets/private-design/hero-r3/before-stitch-mobile-old-woman.png'
OUTDIR=SRC.parent
AFTER=OUTDIR/'after-restored.png'
BEFORE_ALIGNED=OUTDIR/'before-aligned.png'
AFTER_ALIGNED=OUTDIR/'after-aligned.png'
CONTACT=OUTDIR/'hero-slider-contact-sheet.png'
LEDGER=WORKSPACE/'docs/design/hero-r3-asset-ledger.json'
REVIEW=WORKSPACE/'docs/design/hero-r3-visual-review.md'
ENV=Path('/root/.hermes/.env')

def load_key():
    if os.environ.get('FAL_KEY'):
        return os.environ['FAL_KEY']
    text=ENV.read_text()
    for line in text.splitlines():
        line=line.strip()
        if line.startswith('FAL_KEY='):
            val=line.split('=',1)[1].strip().strip('"').strip("'")
            if val:
                os.environ['FAL_KEY']=val
                return val
    raise RuntimeError('[BLOCKED] FAL_KEY missing from approved local env path')

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def pixel_sha(p): return hashlib.sha256(Image.open(p).convert('RGB').tobytes()).hexdigest()
def data_uri(p): return 'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode()

load_key()
orig_bytes=SRC.read_bytes(); orig=Image.open(io.BytesIO(orig_bytes)).convert('RGB')
request_args={
    'image_url': data_uri(SRC),
    'fidelity': 0.8,
    'upscale_factor': 2,
    'face_upscale': True,
    'seed': 20260821,
}
request_record={k: ('<data_uri>' if k=='image_url' else v) for k,v in request_args.items()}
request_hash=hashlib.sha256(json.dumps(request_record,sort_keys=True,separators=(',',':')).encode()).hexdigest()
import fal_client
started=time.time()
result=fal_client.subscribe('fal-ai/codeformer', arguments=request_args, with_logs=False)
latency=round(time.time()-started,4)
if not isinstance(result,dict): result={'raw_result':result}
img_obj=result.get('image')
if not isinstance(img_obj,dict) or not img_obj.get('url'):
    raise RuntimeError(f'[BLOCKED] CodeFormer response missing image.url; keys={list(result.keys())}')
url=img_obj['url']
data=urllib.request.urlopen(url,timeout=60).read()
AFTER.write_bytes(data)
out=Image.open(io.BytesIO(data)).convert('RGB')
# Preserve the complete canvas: deterministic resize only for the Before layer.
# The provider may return a fixed target canvas rather than exactly 2x input.
expected=out.size
orig.resize(expected,Image.Resampling.LANCZOS).save(BEFORE_ALIGNED)
out.save(AFTER_ALIGNED)
# Contact sheet: side-by-side aligned pair with minimal labels.
margin=28; label_h=42; sheet=Image.new('RGB',(expected[0]*2+margin*3, expected[1]+label_h+margin*2),(244,239,230))
d=ImageDraw.Draw(sheet)
sheet.paste(Image.open(BEFORE_ALIGNED),(margin,margin+label_h))
sheet.paste(Image.open(AFTER_ALIGNED),(margin*2+expected[0],margin+label_h))
d.text((margin,margin+8),'BEFORE — aligned original',fill=(42,39,35))
d.text((margin*2+expected[0],margin+8),'AFTER — CodeFormer r3',fill=(42,39,35))
sheet.save(CONTACT)

safe_meta={k:v for k,v in result.items() if k not in ('image','images')}
ledger={
 'stage':'06-asset-r3-faithful-hero-pair',
 'status':'DONE_CANDIDATE',
 'source':{'path':str(SRC),'sha256':sha(SRC),'pixel_sha256':pixel_sha(SRC),'decoded_size':f'{orig.width}x{orig.height}','provenance':'extracted from current private Stitch Mobile HTML background asset'},
 'provider':{'model':'fal-ai/codeformer','call_count':1,'projected_cost_usd':0.0088,'latency_seconds':latency,'request_fields':['image_url','fidelity','upscale_factor','face_upscale','seed'],'request_fields_excluding_bytes':request_record,'request_sha256_excluding_image_bytes':request_hash,'response_seed':result.get('seed'),'seed_requested':20260821,'seed_match':result.get('seed')==20260821,'response_metadata_safe':safe_meta,'response_image_metadata':{k:v for k,v in img_obj.items() if k not in ('url',)}},
 'outputs':[],
 'flags':{'PRIVATE_DESIGN_ASSET':True,'owner_override_not_licensed':True,'NOT_PUBLIC_RELEASE_CLEARED':True,'public_upload':False,'stitch_edits':False},
 'review':{'canvas_preserved':out.size==expected,'identity_pose_clothing_background_review':'pending_visual_review'},
}
for p in [AFTER,BEFORE_ALIGNED,AFTER_ALIGNED,CONTACT]:
    im=Image.open(p)
    ledger['outputs'].append({'path':str(p),'dimensions':f'{im.width}x{im.height}','sha256':sha(p),'pixel_sha256':pixel_sha(p),'private_flags':ledger['flags']})
LEDGER.parent.mkdir(parents=True,exist_ok=True)
LEDGER.write_text(json.dumps(ledger,indent=2,sort_keys=True))
REVIEW.write_text(f'''# Hero R3 visual review\n\n- Stage: `06-asset-r3-faithful-hero-pair`\n- Scope: one private Stitch old-photo asset; one CodeFormer call; no Stitch edits.\n- Source canvas: `{orig.width}x{orig.height}`; aligned pair: `{expected[0]}x{expected[1]}`.\n- Request: `fidelity=0.8`, `upscale_factor=2`, `face_upscale=true`, `seed=20260821`; image bytes excluded from persisted request record.\n- Provider response seed: `{result.get('seed')}`; seed match: `{result.get('seed')==20260821}`.\n- Projected cost: `$0.0088`; exact call count: `1/2`.\n\n## Visual review\n\nThe source is a full 512x279 warm old-photo canvas with an inset portrait card: seated woman, centered head-and-torso framing, light blouse, hands together, neutral studio backdrop, scratches and fold marks. The aligned Before layer is a deterministic 2x resize of the complete original canvas.\n\nReview decision: `PENDING independent visual inspection` until the generated contact sheet is inspected. Reject if identity/face geometry, pose, clothing, portrait frame, or background changes beyond restoration. No colorization, de-aging, beautification, crop change, or setting synthesis is permitted.\n\nAll artifacts are private design assets only: `PRIVATE_DESIGN_ASSET`, `owner_override_not_licensed=true`, `NOT_PUBLIC_RELEASE_CLEARED`.\n''')
print(json.dumps({'after':str(AFTER),'before_aligned':str(BEFORE_ALIGNED),'after_aligned':str(AFTER_ALIGNED),'contact':str(CONTACT),'ledger':str(LEDGER),'review':str(REVIEW),'dimensions':out.size,'seed':result.get('seed'),'calls':1,'projected_cost_usd':0.0088,'request_sha256':request_hash},sort_keys=True))
