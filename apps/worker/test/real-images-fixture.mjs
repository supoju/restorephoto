import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const script=`from PIL import Image,ImageOps
import sys,json,io
op=sys.argv[1]
if op=='make':
 im=Image.new('RGBA',(int(sys.argv[2]),int(sys.argv[3])),(120,130,140,255));im.save(sys.stdout.buffer,'PNG');sys.exit()
im=ImageOps.exif_transpose(Image.open(sys.stdin.buffer))
if op=='info': print(json.dumps({'width':im.width,'height':im.height}));sys.exit()
a=json.loads(sys.argv[2]);im=im.convert('RGBA')
if 'border' in a:
 b=a['border'];im=ImageOps.expand(im,(b['left'],b['top'],b['right'],b['bottom']),fill='white')
elif 'trim' in a:
 b=a['trim'];im=im.crop((b['left'],b['top'],im.width-b['right'],im.height-b['bottom']))
elif 'width' in a and 'height' in a:
 if a.get('fit')=='scale-down': im.thumbnail((a['width'],a['height']))
 else: im=im.resize((a['width'],a['height']))
im.save(sys.stdout.buffer,'PNG')`;
function invoke(op,bytes,args=[]){const r=spawnSync('python3',['-c',script,op,...args],{input:bytes,maxBuffer:21000000});assert.equal(r.status,0,String(r.stderr));return new Uint8Array(r.stdout);}
export const realPng=(w,h)=>invoke('make',undefined,[String(w),String(h)]);
// Real Pillow codec, NOT a Cloudflare Images production parity claim.
export function pillowImages(){return{info:async stream=>JSON.parse(new TextDecoder().decode(invoke('info',Buffer.from(await new Response(stream).arrayBuffer())))),input(stream){const bytes=new Response(stream).arrayBuffer();return{transform(options){return{output:async()=>({response:async()=>new Response(invoke('transform',Buffer.from(await bytes),[JSON.stringify(options)]))})};}};}};}
