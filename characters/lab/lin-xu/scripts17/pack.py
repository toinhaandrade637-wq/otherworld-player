"""Fit and export the independent Lin Xu head, costume and facial hair in CLD1."""
import json,struct
import numpy as np
from pathlib import Path
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
d=Path('data17')
rows=json.loads((d/'parts.json').read_text())
offset=np.array([0.,21.,68.])
def field(o,k):
 if "values" in o and k in o["values"]:return o["values"][k]
 n,w=o['fields'][k]
 return np.fromfile(d/n,'<f4').reshape(-1,w)
def gauss(x,w):return np.exp(-(x/w)**2)
def smooth(x):
 x=np.clip(x,0,1)
 return x*x*(3-2*x)
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)
def head(name):
 return next(r for r in rows if r['name']==name)
def xyz(o):return field(o,'p')-offset
def pack(o,kind,p,uv,ao,aux,weight,shapes=[]):
 n=field(o,'n')
 ix=field(o,'ix').reshape(-1,3).astype('<u2')
 assert len(p)<65536 and ix.max()<len(p)
 attr=np.c_[p,n,uv,ao,aux,weight].astype('<f4')
 assert attr.shape==(len(p),11) and np.isfinite(attr).all()
 records=[]
 for name,vals in shapes:
  delta=np.rint(vals*512).astype('<i2')
  k=np.nonzero((delta!=0).any(axis=1))[0]
  if len(k):
   data=np.c_[k,delta[k].view('<u2')].astype('<u2').tobytes()
   records.append(struct.pack('<32sI',name.encode(),len(k))+data)
 return struct.pack('<4I',kind,len(p),ix.size,len(records))+attr.tobytes()+ix.tobytes()+b''.join(records)
face=rows[0]
from fit18 import refine,fit
from tailor import tailor
from drape import pattern
from sleeves import sleeves
face["values"]=refine(face,field)
p=xyz(face)
base=p.copy()
x,y,z=p.T
ax=abs(x)
# The chin, nasal spine and lip projection are calibrated in the same ocular frame.
p[:,0]*=1-.036*gauss(y+57,29)*smooth((ax-17)/32)*smooth((z+44)/21)
p[:,1]+=1.64*gauss(y+79,17)*smooth((z+21)/24)
p[:,2]-=1.85*gauss(y+62,19)*gauss(x,20)*smooth((z+14)/24)
p[:,2]+=1.36*gauss(y+93,15)*gauss(x,23)*smooth((z+23)/21)
p[:,0]*=1+.025*gauss(y+40,11)*gauss(x,18)
# Second fit. The mandibular angle, mental pad and hyoid form one curve.
# Displacement vanishes over the stitched edge and at the lip and eyelid loops.
throat=gauss(z+37,12)*gauss(y+104,10)*gauss(x,27)
p[:,1]-=5.35*throat
p[:,2]+=1.9*gauss(y+113,8)*gauss(z+38,9)*gauss(x,25)
p[:,1]+=1.84*gauss(y+105,10)*gauss(z+4,22)*gauss(x,23)
p[:,0]*=1-.045*gauss(y+68,24)*smooth((ax-24)/24)*smooth((z+51)/32)
p[:,2]-=1.53*gauss(y+38,12)*gauss(x,12)*smooth((z-15)/8)
p[:,2]+=.93*gauss(y+11,14)*gauss(x,9)*smooth((z-2)/9)
# Concha, triangular fossa, antihelix and tragus. Work in the cartilage plane,
# NOT UV space, so the new ridges have a real silhouette at oblique angles.
ea=smooth((ax-64.)/5)*smooth((y+52)/11)*smooth((6-y)/8)*smooth((-z-52)/9)*smooth((z+90)/8)
def lobe(Y,Z,hy,hz,tilt=0):
 return gauss(y-Y,hy)*gauss(z-Z+tilt*(y-Y),hz)
anti=lobe(-21,-75,10,1.95,-.02)+.88*lobe(-11,-73,5,1.73,-.41)+.70*lobe(-13,-69,2,4,.87)
bowl=lobe(-22,-69,6.3,5,.22)+.49*lobe(-9,-72,3,5)
tragus=lobe(-24,-63.2,3.7,2.25,-.1)+.88*lobe(-30,-69,3,3,.1)
groove=lobe(-14,-78,10,1.56,.06)+.65*lobe(-6,-73,1.62,6)
p[:,0]+=np.sign(x)*ea*(1.83*anti-2.4*bowl+2.55*tragus-1.32*groove+1.95)
p[:,2]+=ea*(.27*(z+72)+.06*(y+23))
p[:,1]+=ea*(.051*(y+19)+.105*(z+69))
# Gentle change in convexity at the zygomatic arch.
p[:,2]+=1.31*gauss(y+22,13)*gauss(ax-44,14)*smooth((z+25)/12)

# Follow an arc measured along the mandibular plane to round the transition
# from submental skin to the hyoid. Keep the nape and the collar seam locked.
curve=np.array([[10,-101],[3,-105],[-9,-106],[-22,-104.3],[-28,-104.1],[-33,-105.4],[-35.4,-108.5],[-36,-114],[-35.9,-120],[-35.4,-128],[-35.05,-135]])[::-1]
s=z+y
def arc(points): return CubicSpline(curve.sum(1),points,bc_type='natural')(np.clip(s,-170,-91))
dy=arc(curve[:,1])-y
jawZone=gauss(x,25)*smooth((-s-112)/13)*smooth((s+170)/14)*smooth((y+135)/10)*smooth((-y-91)/11)*smooth((z+53)/10)
p[:,1]+=jawZone*dy*.935
p[:,2]-=jawZone*dy*.935
p[:,0]*=1+.046*gauss(y+106.,15)*smooth((-z-44)/20)*smooth((y+134.)/14)
# Upper and lower lips meet in an occluded narrow cleft. Preserve the philtrum.
p[:,1]+=.86*gauss(y+75,6)*gauss(x,21)*smooth((z-4)/7)
p[:,2]-=.6*gauss(y+65,15)*gauss(x,22)*smooth((z-5)/8)
# Shape the cartilage with a second ridge and a shadowed canal.
anti2=lobe(-15,-72,1.7,4,.98)+lobe(-20,-74,4,1.75,-.15)+lobe(-26,-73,3,1.8,.21)
canal=lobe(-23,-68.2,3.4,3.15,-.27)
p[:,0]+=np.sign(x)*ea*(2.15*anti2-1.87*canal+1.02*lobe(-37,-72,5,4))
p[:,1]+=2.53*ea*lobe(-42,-69,6,4)
p[:,2]+=1.67*ea*lobe(-37,-71,6,6)
# Relax local high curvature edges while preserving UV coincident points.
from scipy.sparse import coo_matrix
unique,first,remap=np.unique(p.round(5),axis=0,return_index=True,return_inverse=True)
remap=remap.ravel()
tr=remap[field(face,'ix').astype(int).reshape(-1,3)]
u=tr.ravel();v=np.roll(tr,1,axis=1).ravel()
mat=coo_matrix((np.ones(len(u)*2),(np.r_[u,v],np.r_[v,u])),shape=(len(first),)*2).tocsr()
tot=np.maximum(1,mat.sum(axis=1).A)
coef=np.maximum.reduce([.3*ea*(1.-.77*anti2)*.75,.51*ea*smooth((-y-28.)/9),.32*gauss(y+65,30)*smooth((ax-33)/24)*smooth((z+55)/16),.32*jawZone])
q=p[first]
for k in range(3):
 q+=np.clip(coef[first,None],0,.65)*(mat.dot(q)/tot-q)
p[:]=q[remap]

lid_shift=fit(p,base)
from profiles import align
before_profile=p.copy()
align(p,field(face,"ix"))
# Rebuild normals with shared UV edges. The locked neck rim uses the joined mesh normal.
def normals(o,p):
 t=field(o,'ix').reshape(-1,3).astype(int)
 a,b,c=p[t].transpose((1,0,2))
 cross=np.cross(b-a,c-a)
 out=np.zeros_like(p)
 for k in t.T: np.add.at(out,k,cross)
 _,inv=np.unique(p.round(4),axis=0,return_inverse=True)
 summed=np.zeros_like(p);np.add.at(summed,inv.ravel(),out)
 return unit(summed[inv.ravel()])
old=field(face,'n');new=normals(face,p)
# Guard against the under-chin deformation inadvertently catching the
# sternocleidomastoid on either side of the neck.
px,py,pz=before_profile.T
side=(abs(px)>=30)&(abs(px)<50)&(py< -96)&(pz< -38)&(pz> -79)
distance=np.linalg.norm(p-before_profile,axis=1)[side]
cosine=(normals(face,before_profile)*new).sum(axis=1)[side]
angle=np.degrees(np.arccos(np.clip(cosine,-1,1)))
print('neck side',len(angle),'vertices, max displacement/mm',round(distance.max(),3),'normal turn/deg',round(angle.max(),3))
assert distance.max()<.8 and angle.max()<6., 'Sagittal correction crossed into the lateral neck'
rim=1.-smooth((y+134)/12)
new=unit(new+(old-new)*rim[:,None])
new.astype('<f4').tofile(d/'normal-corrected')
face['values']['n']=new
uv=field(face,'uv');uv[:,1]=1-uv[:,1]
ao=field(face,'col').mean(axis=1)
# Blend the lower ear's painted occlusion into the cheek.
root=gauss(abs(x)-57,11)*gauss(y+48,14)*gauss(z+70,18)
ao=ao+(.947-ao)*root
ao*=1.-ea*(.24*bowl+.19*groove+.43*canal-.043*anti-.057*tragus)
ao*=1.-.23*gauss(ax-9.1,3.1)*gauss(y+42.0,2.6)*smooth((z-13)/6)
# Transmitted light at the ear and ala.
aur=smooth((ax-59)/11)*gauss(y+22,35)*gauss(z+67,22)
ala=gauss(ax-13,7)*gauss(y+43,6)*smooth((z-9)/12)
aux=14.7-10.5*aur-6*ala
# A shadow under the brow and the underside of the mandible follows the live surface.
ao*=1-.095*gauss(y-2,5.8)*gauss(ax-31,16)*smooth((z+6)/9)
ao*=1-.12*gauss(y+111,18)*gauss(z+32,18)
ao*=1-.06*gauss(y-23,18)*gauss(x+18,30)*smooth((z+15)/22)
shapes=[]
for suffix,key in [('eyes_closed','b'),('lip_corner_puller','s')]:
 for side,sign in [('r',-1),('l',1)]:
  delta=(field(face,key)-(lid_shift if key=='b' else 0))*smooth(.5+x[:,None]*sign/14)
  shapes.append((suffix+'_'+side,delta))
parts=[pack(face,0,p,uv,ao,aux,field(face,'w')[:,1],shapes)]
for part_id,o in enumerate(rows[3:],3):
 name=o['name']
 coords=field(o,'p')
 # Neck seam in head millimetres. The shoulder endpoints use identical weights.
 v=(coords*1000-[0,665,14])/1.035-offset
 uv=field(o,'uv') if 'uv' in o['fields'] else np.zeros((len(v),2))
 col=field(o,'col').mean(1) if 'col' in o['fields'] else np.ones(len(v))
 if name.startswith('颈肩'):
  kind=0;aux=16
  uv=uv*np.array([1000/390,-1000/360])+[0,1507/360]
  col*=1.-.055*gauss(v[:,1]+139,16)*smooth((v[:,2]+74)/50)
  col*=1.-.062*gauss(v[:,1]+173,19)*gauss(abs(v[:,0])-28,32)
  col += (1.-col)*(1.-smooth((-v[:,1]-134.)/13))
 else:
  kind=6 if '项链' in name else 5
  aux=2 if name in ('沿边压线','领尖','袖口翻边') else (1 if '翻折' in name or name in ('领边','领底','翻领','内搭') else 0)
  uv*=1000
  a,b,c=v.T
  if name in ('沿边压线','领尖','翻折','领边','领底','翻领'):
   # Fold the rear stand around the trapezius. Keep piping joined to the cloth.
   ca=smooth((-c-64)/67)
   v[:,1]-=ca*(1.12+1.47*smooth((-b-130)/16))
   v[:,0]*=1.+.059*smooth((-c-21)/61)*smooth((-b-124)/25)
   v[:,2]+=ca*(-.17-1.83*smooth((-b-121)/22))
   v[:,2]+=(.78*np.sin(.11*b-.03*a)+.39*np.cos(.121*a+.07*b))*smooth((c+144)/100)
   col*=1-.18*smooth((-b-125)/22)*ca
  if name.startswith('裁片'):
   # Keep the rear panel outside the inner shirt at the center back.
   v[:,2]-=.26*smooth((-c-59.)/41)*smooth((b+187)/27)
  if name in ('翻领','领底','领尖','领边','翻折','沿边压线','内搭','裁片 · 林序'):
   ca=smooth((-c-55)/66)
   # Minor bias under tension and asymmetric compression over the collarbone.
   v[:,1]+=1.45*np.sin(.063*a+.031*c)*ca+smooth((c+65)/68)*(.97*np.cos(.11*a+.074*b)+.95*np.sin(.054*a-.05*b))
   v[:,2]+=.84*np.sin(.084*a-.061*b)*smooth((c+76)/83)
  if name.startswith(('裁片','双片袖')):
   # Fabric buckling follows the shoulder seam.
   l=abs(a)+.45*(b+200)
   wr=1.75*np.sin(.086*l+.016*c+.17*np.sin(b*.085))+.54*np.sin(l*.22-.027*b)
   v+=field(o,'n')*(wr*smooth((-b-158)/42)*smooth((abs(a)-91)/54))[:,None]
  if name.startswith(('双片袖','翻折袖口','袖口翻边')):
   sleeves(name,v,col,uv)
  elif part_id in (4,5,16,24):
   v,col,uv=pattern(part_id,o,v,col,uv)
   aux=8 if name=='门襟' else 0
  else:
   tailor(name,v,col)
  if name=='内搭':
   # Open the striped stand at its top. Let both edges roll out to
   # meet the collar, keep the seam slightly raised down the centre.
   x0,y0,z0=v.copy().T
   side=-1 if part_id==14 else 1
   near=smooth((z0+36)/39)*smooth((-y0-168)/51)
   inset=abs(x0)
   v[:,2]-=near*(1.58+.9*gauss(inset-14,4))
   v[:,2]+=near*gauss(inset-2,4)*(3.1 if side==1 else 1.93)
   v[:,0]+=near*(-2.4 if side==1 else .4)*gauss(inset,13.)
   col*=1-.21*near*gauss(inset,5.5)
   uv[:,0]=v[:,0]+.045*(v[:,1]+214)*np.sign(x0)
   aux=9
  if name in ('翻领','领底','内搭','门襟','袖口翻边') or name.startswith(('裁片','双片袖','翻折袖口')):
   nn=normals(o,v)
   if part_id not in (4,5,16,24):nn*=np.where((nn*field(o,'n')).sum(axis=1,keepdims=True)<0,-1.,1.)
   m='adjusted'+o['fields']['n'][0]
   nn.astype('<f4').tofile(d/m)
   o['fields']['n']=[m,3]
  if name=='翻领':col*=.91+.08*np.sin(uv[:,1]/30)
 parts.append(pack(o,kind,v,uv,col,np.full(len(v),aux),np.zeros(len(v))))
# Face fibres are expressed as six-point curves in each follicle's edge basis.
rng=np.random.default_rng(1781)
tree=cKDTree(p)
fibres=[]
def fibre(lines,kind,radii):
 _,near=tree.query(lines[:,0],9)
 idx=near[:,0]
 other=near[np.arange(len(idx)),np.argmax(np.linalg.norm(np.cross(p[near]-p[idx,None],new[idx,None]),axis=-1),axis=1)]
 assert np.all(other!=idx)
 rec=np.empty((len(idx),27),'<f4')
 rec[:,:3].view('<u4')[:]=np.c_[idx,other,np.full(len(idx),kind)]
 rec[:,3:21]=lines.reshape(-1,18)
 rec[:,21:]=radii
 assert np.isfinite(rec).all()
 fibres.append(rec)
f=np.linspace(0,1,6)
# Fine peach fuzz on cheeks and lower temples, under 1.5mm.
sel=np.flatnonzero((abs(x)>23)&(z>-40)&(y<-6)&(y>-99)&(ax<65)&(new[:,2]>0))
idx=rng.choice(sel,size=3800)
roots=p[idx]
bend=unit(new[idx]*.58+[0,-1.,.08])
curves=roots[:,None]+(.56+.91*rng.random((len(idx),1,1)))*f[None,:,None]*(bend[:,None]+.26*new[idx,None]*np.sin(np.pi*f)[None,:,None])
fibre(curves,0,(.009+.009*rng.random((len(idx),1)))*(1-.81*f**3))
for name,k,steps,n,rad in [('Brow fibres',1,5,2,.050),('Cilia',2,7,3,.051)]:
 src=xyz(head(name)).reshape(-1,steps,n,3).mean(2)
 line=CubicSpline(np.linspace(0,1,steps),src,axis=1)(f)
 if k==1:
  # Follow the slight outer arc on the plate.
  line[:,:,1]-=1.08+1.63*gauss(abs(line[:,:,0])-27,11)
  line[:,:,2]+=.74
  second=line.copy()
  second[:,:,0]+=rng.normal(.16,.39,(len(line),1))
  second[:,:,1]+=rng.normal(.34,.41,(len(line),1))
  second[:,:,2]-=.11
  line=np.concatenate([line,second])
 else:
  lo=(line[:,0,1]<-3.58)
  line[:]=line[:,:1]+np.where(lo,.38,.68)[:,None,None]*(line-line[:,:1])
  line[:,:,1]+=np.where(lo,-.36,.64)[:,None]*np.maximum(0,np.sin(np.pi*(abs(line[:,0:1,0])-20.6)/22.7))**.75
  line[:,:,2]-=.23
  line[:,:,1]+=.06
 fibre(line,k,rad*(1-.90*f**2.3)*(.62+.65*rng.random((len(line),1))))
if (d/'eyes.bin').exists():
 parts.append((d/'eyes.bin').read_bytes())
 extra=1
else:extra=0
lower=Path('data18/lower.bin')
parts.append(lower.read_bytes())
extra+=json.loads(lower.with_suffix('.json').read_text())['count']-1
from visibility import occlude
parts=occlude(parts)
curves=np.concatenate(fibres)
result=struct.pack('<4s4I',b'CLD1',len(parts)+extra,12284,12285,len(curves))+b''.join(parts)+curves.tobytes()
Path('lin17/core/linxu.bin').write_bytes(result)
print(len(result),len(curves),len(parts)+extra,'parts')
