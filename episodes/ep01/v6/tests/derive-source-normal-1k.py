"""Reproduce the held texture from the exact CC0 original full GLB, never from color.

Usage (repository root):
  python episodes/ep01/v6/tests/derive-source-normal-1k.py /path/to/cat.glb --out /tmp/cat-source-normal-1k.png

The source is intentionally not included. The supplied original full GLB must
match the recorded hash. The decoded output RGB hash must match exactly.
The committed PNG byte hash is from NumPy 2.3.5 and Pillow 13.0.0; a different
PNG encoder may preserve exact decoded pixels while choosing different bytes.
"""
import argparse,hashlib,io,json,pathlib,struct
import numpy as np
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
GLB_SHA='1f6af2bf9d0cb49765c7fd681f9d94cef0f014ddb1a000a2cb5bcc8dd3a8140c'
NORMAL_SHA='a7ed7d309981b6ac55e2184234028d5f178318cba01ff462bd74f88463982f87'
PIXEL_SHA='f87627a6b88e5ae05eb726f120602f1081466ab00a68e04d4ef07e7fef55e8cf'
PNG_SHA='955bbed46c9268ed675d495b5ea53cac7bb6bf81e29cfb8ec8825572348e5880'
ap=argparse.ArgumentParser();ap.add_argument('full_glb',type=pathlib.Path);ap.add_argument('--out',type=pathlib.Path,required=True);a=ap.parse_args()
raw=a.full_glb.read_bytes();assert len(raw)==30508712 and sha(raw)==GLB_SHA
magic,version,total=struct.unpack_from('<III',raw,0);assert magic==0x46546c67 and version==2 and total==len(raw)
n,kind=struct.unpack_from('<II',raw,12);assert kind==0x4e4f534a
g=json.loads(raw[20:20+n]);data=raw[28+n:]
mat=g['materials'][0];normal=mat['normalTexture'];assert normal.get('scale',1)==1
im=g['images'][g['textures'][normal['index']]['source']];bv=g['bufferViews'][im['bufferView']]
source=data[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
assert sha(source)==NORMAL_SHA
pixels=np.array(Image.open(io.BytesIO(source)).convert('RGB'));assert pixels.shape==(4096,4096,3)
# Exact source 4x4 vector average, decode [0,255] to [-1,1], then renormalize.
# No new noise, hue, fur strand, luminance-derived normal or other texture.
v=pixels.reshape(1024,4,1024,4,3).astype(np.float32).mean((1,3))/255*2-1
v/=np.maximum(np.linalg.norm(v,axis=2,keepdims=True),1e-8)
rgb=np.round((v*.5+.5)*255).clip(0,255).astype(np.uint8)
assert sha(rgb.tobytes())==PIXEL_SHA
a.out.parent.mkdir(parents=True,exist_ok=True);Image.fromarray(rgb).save(a.out,format='PNG',optimize=True)
digest=sha(a.out.read_bytes());print(json.dumps({'decodedPixelSHA256':PIXEL_SHA,'pngSHA256':digest,'exactCommittedPNG':digest==PNG_SHA},indent=2))
