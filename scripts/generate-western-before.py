"""Bounded source generation using the installed Hermes image tool, not a raw image API.
Exactly three tool submissions; preserve each response, never retry an uncertain job.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, '/root/.hermes/hermes-agent')
from tools.image_generation_tool import image_generate_tool
ROOT=Path('/home/projects/restorephoto-home-refresh/assets/home-refresh/gpt-image2')
ROOT.mkdir(parents=True,exist_ok=True)
scenes=[
 ('garden-family','Three fictional white British adults, mother age 45, father age 48, grown daughter age 24, seated closely in a modest English cottage garden in 1954. Modest period clothes, genuine natural expressions. Monochrome silver gelatin.'),
 ('wedding-couple','A fictional white French wedding couple, woman age 27 and man age 30, standing outside a small stone church in rural France in 1947. Modest classic wedding dress and dark suit, visible complete faces and upper bodies, a few flowers at the steps. Black and white silver gelatin.'),
 ('american-portrait','A fictional white American woman age 55 sitting by a window in a modest farmhouse in 1938, wearing a simple patterned dress, relaxed familiar expression, period hair, face large enough to inspect, background wooden furniture. Warm faded sepia print.')]
for ident,scene in scenes:
 out=ROOT/(ident+'-generation.json')
 if out.exists():
  print(ident,'existing response retained; NOT resubmitting',flush=True);continue
 prompt='Generate ONE photorealistic scanned OLD DAMAGED Western family photograph. '+scene+' Horizontal landscape composition, full frame photograph, no wide borders. Moderate authentic age fading, several thin white surface scratches and a faint crease mostly across clothing and background, subtle grain and soft detail. Faces remain recognizable and distinctly detailed, not heavily damaged. Must look like a plausible old printed photograph, not modern digital art. No real or famous people, only fictional adults. No text, labels, watermark, split-screen, comparison or AFTER image. This is the SYNTHETIC BEFORE input of a real restoration demonstration. Do not restore it.'
 out.write_text(json.dumps({'state':'SUBMITTING','model':'fal-ai/gpt-image-2','prompt':prompt},indent=2))
 result=json.loads(image_generate_tool(prompt,aspect_ratio='landscape',upscale=False,fal_model='fal-ai/gpt-image-2'))
 out.write_text(json.dumps({'model':'fal-ai/gpt-image-2','prompt':prompt,'tool_response':result},indent=2))
 print(ident, 'success='+str(result.get('success')),flush=True)
 if not result.get('success'):sys.exit('Generation failed; no automatic retry')
