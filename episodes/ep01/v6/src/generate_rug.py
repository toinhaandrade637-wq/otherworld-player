"""Procedural carpet look-dev; broad colours based on the supplied room and floor-plan references.
No baked furniture, perspective, or fake shadows."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from pathlib import Path
rng=np.random.default_rng(82); W,H=2048,1200
a=np.zeros((H,W,3),dtype=np.float32)
x,y=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H))
# Faded olive-gold field and peach/terracotta border with varied dye.
base=np.array([180,160,103]); rim=np.array([172,118,96])
a[:]=base
distance=np.minimum.reduce([x,1-x,y,1-y])
mix=np.clip((.10-distance)/.022,0,1)
a=a*(1-mix[:,:,None])+rim*mix[:,:,None]
def noise(w,h,s):
 im=Image.fromarray(rng.integers(0,256,(h,w),dtype=np.uint8)).resize((W,H),Image.Resampling.BICUBIC)
 return (np.asarray(im,dtype=float)-127.5)*s/127.5
a+=noise(12,7,20)[:,:,None]+noise(56,32,9)[:,:,None]+noise(256,150,6)[:,:,None]
im=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGB')
flowers=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(flowers)
# Irregular, fine branches and blossoms, not modern cartoon daisies.
for j in range(78):
 cx=rng.uniform(.08,.92)*W;cy=rng.uniform(.09,.91)*H;sc=rng.uniform(11,32)
 col=tuple([int(v) for v in rng.choice([[208,185,151],[216,192,168],[197,168,141],[175,141,111]])])+ (int(rng.uniform(80,160)),)
 for k in range(int(rng.integers(2,5))):
  theta=rng.uniform(0,6.283); dx=np.cos(theta)*sc*rng.uniform(.6,1.7);dy=np.sin(theta)*sc*rng.uniform(.6,1.7)
  px,py=cx+dx,cy+dy
  d.line((cx,cy,px,py),fill=(114,123,82,95),width=2)
  rad=sc*rng.uniform(.28,.50)
  for t in range(5):
   angle=t*6.283/5
   bx=px+np.cos(angle)*rad*.68;by=py+np.sin(angle)*rad*.68
   d.ellipse((bx-rad*.6,by-rad*.4,bx+rad*.6,by+rad*.4),fill=col)
  d.ellipse((px-rad*.27,py-rad*.27,px+rad*.27,py+rad*.27),fill=(140,112,74,135))
im=Image.alpha_composite(im.convert('RGBA'),flowers.filter(ImageFilter.GaussianBlur(.65))).convert('RGB')
a=np.asarray(im,dtype=float)
weave=(np.sin(np.arange(W)*np.pi)*0.5+np.sin(np.arange(W)*np.pi/2)*1.6)[None,:,None]
weft=(np.sin(np.arange(H)*np.pi/2)*2.2)[:,None,None]
a+=weave+weft+rng.normal(0,4,(H,W,1))+noise(500,300,4)[:,:,None]
Image.fromarray(np.uint8(np.clip(a,0,255))).save(Path(__file__).parents[1]/'assets/tex/rug2.jpg',quality=93)
