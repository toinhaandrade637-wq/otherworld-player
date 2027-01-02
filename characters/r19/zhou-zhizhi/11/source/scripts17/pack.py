"""Fit and export the Zhou Zhizhi head, costume and facial hair in CLD1."""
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
from sleeves import sleeves,finish_sleeve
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
# R19 is the canonical rest surface. Only the vertical drift at the
# two corners of the mouth and the alar rim is corrected.
from portrait_fit import level
level(p)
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
import zface
# Only the ocular aperture changes on the blink path. Derive its target in
# the same local coordinates as the shade and tear strips.
blink=field(face,'b')-lid_shift
closed=p+blink
field(face,'b')[:]=blink+zface.orbital(closed)-zface.orbital(p)
lid_shift=0
seam=p[:,1] <= -134.9
rimBefore=p[seam].copy()
zface.sculpt(p,field(face,'ix'))
# The ear is a folded sheet, with several points sharing (y,z).
# Sculpt from the unsmoothed rest chart so cheek relaxation cannot
# average the scapha into the helix. Use the same chart for thickness.
def pinna(rest,positions):
    bx,by,bz=rest.T
    side=np.sign(bx)
    a,h,w=abs(bx),-by,-bz
    mount=(smooth((a-46.)/13.)*smooth((h+21.)/19.)*smooth((72.-h)/20.)
           *smooth((w-31.)/24.)*smooth((123.-w)/31.))
    def pad(u,v,ru,rv,k=0.):
        return gauss(h-u,ru)*gauss(w-v-k*(h-u),rv)
    skin=smooth((a-56.)/8.)*smooth((h+5.)/8.)*smooth((54.-h)/9.)
    skin*=smooth((w-49.)/10.)*smooth((91.-w)/8.)
    # The anterior crus flows into the conchal bowl. The antihelix
    # divides into two arms and the scapha runs to the lobule.
    crus=pad(14.7,67.5,2.22,6.2,1.15)
    ridge=pad(21.,73.6,9.,2.1,-.14)+.66*pad(29.,71.6,3.1,4.2,-.65)
    forks=pad(10.8,69.8,1.8,5.1,1.06)+.89*pad(9.4,73.4,5.8,1.92,.29)
    groove=pad(17.6,76.55,10.7,1.78,-.08)+.52*pad(6.,70.,1.9,5.8,1.1)
    bowl=pad(21.5,67.2,6.9,4.4,.28)
    canal=pad(22.8,65.15,3.6,2.6,.29)
    tragi=pad(23.2,61.65,4.56,2.38,.14)+.91*pad(30.6,67.6,2.7,2.75,.04)
    notch=pad(28.,65.,1.98,2.32,-.41)
    rim=pad(16.,80.6,12.6,2.49,-.098)
    lobe=pad(42.,69.4,9.2,8.)
    pin=skin*(1.34*crus+1.57*ridge+1.14*forks-1.52*groove-1.33*bowl
              -1.21*canal+2.77*tragi-1.52*notch+.64*rim+1.87*lobe)
    # The cotton cap presses the upper ear inwards. Let the rest
    # spring out, turning the lower rim towards the observer.
    high=1.-smooth((h-11.4)/15.9)
    turn=smooth((a-63.)/12.)
    # Where the band lifts on the portrait's left, release the folded
    # cartilage into the space between the hairline and the band.
    # The auricular base, concha and lobule retain their dimensions.
    free=(.5-.5*side)*smooth((w-59.)/12.)*smooth((h+9.)/8.)*(1.-smooth((h-11.)/11.))
    earx=a+pin+(.77+.24*side)*turn-high*np.maximum(a-64.,0.)*(.586-.369*free)
    # Free the lower ear from the mastoid. The helix above the
    # tragus remains under the band. The lobe rolls forward as its
    # outer edge leaves the cheek.
    swing=smooth((h-18.5)/13.8)*smooth((a-58.5)/13.)*smooth((54.8-h)/8.)
    sweep=swing*gauss(w-72.7,20.)
    # Avoid a sharp protrusion at the bifurcation: a small inward
    # tilt over the crest leaves a continuous, rounded silhouette.
    earx+=(3.23+.11*side)*sweep+.59*skin*tragi
    earx-=1.67*skin*pad(29.,71.4,5.15,7.1)*turn
    earx+=.76*sweep*gauss(h-41.,6.8)
    earx+=.76*skin*ridge-.49*skin*groove+.88*skin*rim
    eary=by*.94+1.34-.5*side+.064*(w-71.)+1.21*lobe-.92*sweep
    earz=bz-12.85-.51*side-.13*(w-70.)-.11*(a-67.)+1.52*gauss(h-37.,12.)
    earz+=3.7*sweep+1.23*skin*tragi
    # Continue the cauda helicis down and forwards around the lobe.
    # Apply the curl through the whole sheet. A side-only emboss
    # disappears behind the cheek when the head faces the camera.
    channel=pad(30.9,75.7,8.8,1.88,-.414)
    curl=pad(32.1,78.3,10.5,2.42,-.42)
    tip=pad(32.2,69.8,3.8,3.37,-.22)
    under=pad(36.1,69.8,1.94,4.22,-.86)
    saddle=pad(29.3,65.57,3.32,3.1,-.22)
    tragus=pad(24.3,61.84,4.47,2.17,.23)
    rim_mask=smooth((a-61.)/8.6)
    lip_return=skin*rim_mask*(.93*curl-.94*channel)
    cup=skin*(.63*bowl+.58*canal+.59*saddle)
    earx+=lip_return+skin*(.76*tip-.97*under+.84*tragus)-cup
    earz+=.99*lip_return+skin*(1.16*tip-1.04*under+.55*tragus)-.46*cup
    # Draw the lower pole away from the cheek just above its attachment,
    # retaining the height and span under the hat. Round the lower end.
    pole=pad(43.2,68.5,7.46,7.83,.16)*skin
    attach=pad(39.8,63.1,6.2,2.63,.21)*skin
    earx+=.29*skin*ridge-.72*pole-.85*attach
    eary+=.76*attach-.88*pole+.33*skin*tip
    earz+=1.22*pole-1.12*attach
    desired=np.c_[side*earx,eary,earz]
    positions+=(desired-positions)*mount[:,None]
    # Fair the junction at the superior auricular root. Reconcile UV
    # duplicates first, preserving the narrow tragus and its underside.
    root=(gauss(h-9.,8.)*gauss(w-54.,6.8)*smooth((a-56.)/8.))[first,None]
    surface=positions[first]
    crest=(smooth((a-63.)/10.)*gauss(h-30.,9.)*gauss(w-73.,12.))[first,None]
    for step in range(13):
        surface+=np.maximum(.66*root,.17*crest)*(mat.dot(surface)/tot-surface)
    positions[:]=surface[remap]
    occ=skin*(.37*groove+.346*bowl+.33*canal+.369*notch
             +.083*pad(10.,70.,8.,6.)-.052*tragi-.052*ridge)
    sheet=skin*(.49+.32*rim+.26*groove+.25*forks+.15*lobe)
    occ+=skin*(.195*channel+.266*under+.156*saddle+.081*canal+.081*groove
               -.048*curl-.045*tip)+.184*attach
    sheet+=skin*(.22*curl-.15*bowl-.08*canal-.086*lobe)
    return np.clip(occ,-.071,.72),np.minimum(1.,sheet)
pinna_occ,pinna_thin=pinna(base,p)
zface.malar_profile(p)
# Refine both sides of the opening after registration to avoid mixing
# the lid contour back into the nose. Transport closure and smile as well.
nasal_shift=zface.refine_nasal_lids(p)
blink=field(face,'b')
blink[:]+=zface.refine_nasal_lids(p+blink)-nasal_shift
p+=nasal_shift
p[seam]=rimBefore
# Blend through the sternocleidomastoid into the 90% neck ring shared
# with zbody.girdle. Apply the inverse transpose to its original normals.
scale=1.-.1*smooth((-y-66.)/38.)*smooth((-z-21.+.58*np.maximum(-y-88.,0.))/28.)
p[:,0]*=scale
assert len(rimBefore)==221 and np.allclose(p[seam],rimBefore*[.9,1.,1.],atol=1e-7), 'Neck join moved'
ax=abs(x)
old=unit(field(face,'n')/[.90,1.,1.]);new=normals(face,p)
# The upper neck moves with the raised posterior mandibular plane.
px,py,pz=before_profile.T
side=(abs(px)>=30)&(abs(px)<50)&(py< -96)&(pz< -38)&(pz> -79)
distance=np.linalg.norm(p-before_profile,axis=1)[side]
cosine=(normals(face,before_profile)*new).sum(axis=1)[side]
angle=np.degrees(np.arccos(np.clip(cosine,-1,1)))
print('neck side',len(angle),'vertices, max displacement/mm',round(distance.max(),3),'normal turn/deg',round(angle.max(),3))
assert distance.max()<10. and angle.max()<26., 'Sagittal correction crossed into the lateral neck'
rim=1.-smooth((y+134)/12)
new=unit(new+(old-new)*rim[:,None])
new.astype('<f4').tofile(d/'normal-corrected')
face['values']['n']=new
uv=field(face,'uv');uv[:,1]=1-uv[:,1]
ao=field(face,'col').mean(axis=1)
# Blend the lower ear's painted occlusion into the cheek.
root=gauss(abs(x)-57,11)*gauss(y+48,14)*gauss(z+70,18)
ao=ao+(.947-ao)*root
ao*=1.-pinna_occ
# Ease old self-occlusion on the exposed skin where the fold turns
# into the nose. Retain the deeper cavity between the two lid walls.
nasal_wall=gauss(abs(x-.18)-15.6,2.24)*gauss(y+5.15,2.5)*smooth((z+10.)/4.)
ao+=.65*nasal_wall*smooth((ao-.37)/.39)*np.maximum(.98-ao,0.)
ao*=1.-.23*gauss(ax-9.6,3.3)*gauss(y+39.9,2.6)*smooth((z-13)/6)
# Give the outer oral muscle the same broad lighting as the
# neighbouring submalar plane. Preserve the inner lip contact.
commissure=gauss(ax-27.,6.7)*gauss(y+60.,6.4)*smooth((z+13.)/19.)
ao=ao+(.914-ao)*.76*commissure
# Transmitted light at the ear and ala.
aur=smooth((ax-59)/11)*gauss(y+22,35)*gauss(z+67,22)
ala=gauss(ax-11,7)*gauss(y+41,6)*smooth((z-9)/12)
aux=14.7-np.maximum(10.5*aur,13.4*pinna_thin)-6*ala
# A shadow under the brow and the underside of the mandible follows the live surface.
ao*=1-.095*gauss(y-2,5.8)*gauss(ax-31,16)*smooth((z+6)/9)
ao*=1-.12*gauss(y+111,18)*gauss(z+32,18)
ao*=1-.06*gauss(y-23,18)*gauss(x+18,30)*smooth((z+15)/22)
shapes=[]
pre_nasal=p-nasal_shift
closed_pull=zface.closed_smile(pre_nasal,field(face,'s'))
closed_pull+=zface.refine_nasal_lids(pre_nasal+closed_pull)-nasal_shift
for suffix,key in [('eyes_closed','b'),('lip_corner_puller','s')]:
 for side,sign in [('r',-1),('l',1)]:
  deformation=field(face,'b')-lid_shift if key=='b' else closed_pull
  delta=deformation*smooth(.5+x[:,None]*sign/14)
  shapes.append((suffix+'_'+side,delta))
# Keep facial features rigid about the cervical pivot and let the
# occiput and throat absorb the rest pose before the sewn boundary.
bone=np.maximum(field(face,'w')[:,1],smooth((y+129.)/22.)*smooth((z+76.)/46.))
bone[seam]=0.
parts=[pack(face,0,p,uv,ao,aux,bone,shapes)]
for part_id,o in enumerate(rows[3:4],3):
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
# Anchor the random root distribution to the pre-fit area measure.
# Otherwise a fraction of a square millimetre at the medial canthus
# reseeds thousands of unrelated fine hairs on the cheeks and jaw.
fx,fy,fz=pre_nasal.T
ref_n=normals(face,pre_nasal)
ref_n=unit(ref_n+(old-ref_n)*rim[:,None])
sel=np.flatnonzero((abs(fx)>23)&(fz>-40)&(fy<-6)&(fy>-99)&(abs(fx)<65)&(ref_n[:,2]>0))
idx=rng.choice(sel,size=3800)
roots=p[idx]
bend=unit(new[idx]*.58+[0,-1.,.08])
curves=roots[:,None]+(.56+.91*rng.random((len(idx),1,1)))*f[None,:,None]*(bend[:,None]+.26*new[idx,None]*np.sin(np.pi*f)[None,:,None])
fibre(curves,0,(.009+.009*rng.random((len(idx),1)))*(1-.81*f**3))
fibre(*zface.brows(p,f,rng))
fibre(*zface.lashes(p,f,rng))
# Augment the sparse face fuzz using the triangles of the same surface.
from facial_fibres import vellus
fibre(*vellus(pre_nasal,ref_n,field(face,'ix').astype(int).reshape(-1,3),f,rng))
from zbody import compose
from eyes import fitted_packet
ocular=fitted_packet(p,field(face,'b')-lid_shift,closed_pull)
parts=compose(parts,ocular,Path('data18/lower.bin').read_bytes())
extra=1 # sclerae and paired waterlines
from visibility import occlude
parts=occlude(parts)
curves=np.concatenate(fibres)
result=struct.pack('<4s4I',b'CLD1',len(parts)+extra,12284,12285,len(curves))+b''.join(parts)+curves.tobytes()
Path('lin17/core/linxu.bin').write_bytes(result)
print(len(result),len(curves),len(parts)+extra,'parts')
