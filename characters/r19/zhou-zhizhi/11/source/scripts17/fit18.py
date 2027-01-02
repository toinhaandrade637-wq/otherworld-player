"""Lin Xu face. All distances are millimetres, front is +Z."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator
from eyes import LOOP

def G(x,w):return np.exp(-(x/w)**2)
def smooth(x):
 x=np.clip(x,0,1)
 return x*x*(3-2*x)

def refine(face,field):
 # Subdivide the pinnae. Split their shared edges in adjacent triangles too.
 fields={k:field(face,k) for k in face['fields']}
 tri=fields.pop('ix').reshape(-1,3).astype(int)
 p=fields['p']-[0,21,68]
 x,y,z=p.T
 mask=(abs(x)>62)&(abs(y+19)<32)&(abs(z+69)<24)
 edges=np.sort(np.stack([tri,np.roll(tri,-1,axis=1)],axis=2),axis=2).reshape(-1,2)
 sel=mask[edges].all(1)
 ab,j=np.unique(edges[sel],axis=0,return_inverse=True)
 assert len(p)+len(ab)<65535
 split=np.full(len(edges),-1);split[sel]=len(p)+j.ravel()
 split=split.reshape(-1,3)
 out=[tri[(split<0).all(1)]]
 mid=[]
 for abc,ee in zip(tri[(split>=0).any(1)],split[(split>=0).any(1)]):
  n=sum(ee>=0)
  k=np.argmax(ee>=0) if n==1 else (np.argmin(ee)+1)%3 if n==2 else 0
  a,b,c=np.roll(abc,-k);d,e,f=np.roll(ee,-k)
  if n==1:mid.extend([[a,d,c],[b,c,d]])
  if n==2:mid.extend([[a,d,c],[b,e,d],[d,e,c]])
  if n==3:mid.extend([[a,d,f],[d,b,e],[e,c,f],[d,e,f]])
 result={k:np.vstack([v,v[ab].mean(1)]) for k,v in fields.items()}
 result['ix']=np.vstack([*out,mid]).reshape(-1,1)
 return result

def eye_fit(p,base):
 # Transfer the lid margins to the open pose, fading over the orbital rim.
 # Both waterline and skin reference the same arc-length distribution.
 from scipy.interpolate import RBFInterpolator
 rings=[];dy=[]
 for side in [0,6128]:
  for idx,val in [(LOOP[:21],.64),(LOOP[(-np.arange(21))%40],-.36)]:
   q=base[idx+side]
   u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
   rings.append(q[:-1] if val>0 else q[1:])
   h=val*np.clip(np.sin(np.pi*u/u[-1]),0,1)**.75
   dy.extend(h[:-1] if val>0 else h[1:])
 nodes=np.vstack(rings);nodes,i=np.unique(nodes,axis=0,return_index=True)
 field=RBFInterpolator(nodes,np.array(dy)[i],kernel='thin_plate_spline',smoothing=.02)
 d=cKDTree(nodes).query(base)[0]
 shift=np.zeros_like(p)
 ids=d<9
 shift[ids,1]=field(base[ids])*(1-smooth(d[ids]/9))
 p+=shift
 return shift

def fit(p,base):
 x,y,z=p.T
 X,Y,Z=base.T
 a=abs(x);side=np.sign(x)
 # Slightly longer chin, shorter filtrum, less inflated cheek pads. Interpolate
 # continuously from the nasal root to the lower mandible and spare the neck.
 front=smooth((z+79.)/67)*smooth((y+134.)/20)
 drop=PchipInterpolator([-140,-112,-99,-88,-70,-58,-40,-15,-5,130],
             [0,4.9,4.7,3.4,2.65,2.38,1.64,.28,0,0])
 p[:,1]-=drop(np.clip(y,-140,130))*front
 # One side of the jaw is a bit straighter. A broad gonial angle transitions
 # into the plane of the cheekbone, then tapers at the mental tubercle.
 p[:,0]+=side*(2.3*G(y+67,23)-1.76*G(y+19,21))*smooth((a-22)/31)*smooth((z+59)/20)
 p[:,1]+=(1.25*G(x+36,29)-.7*G(x-29,19))*G(y+69,31)*front
 p[:,2]-=2.36*G(a-43,14)*G(y+42,20)*smooth((z+29)/21)
 p[:,2]+=1.5*G(y+16,28)*G(x,6.1)*smooth((z-4)/10)
 p[:,2]+=.88*G(x,10)*G(y+38,6)*smooth((z-16)/9)
 p[:,0]-=side*.98*G(a-15,5.6)*G(y+42,8)*smooth((z-9)/10)
 p[:,1]-=.8*G(x,6)*G(y+43,5)*smooth((z-12)/7)
 p[:,2]-=1.04*G(a-8,3.9)*G(y+44,2.3)*smooth((z-10)/7)
 p[:,2]-=.83*G(y+74,8)*G(x,17)*smooth((z-2)/9)
 p[:,2]+=.93*G(y+60,7)*G(a-4.8,2.35)*smooth((z-8)/7)
 p[:,2]-=.7*G(y+87,4)*G(x,15)*smooth((z+5)/13)
 p[:,2]+=1.32*G(y+99,9)*G(x,20)*smooth((z+9)/15)
 p[:,1]+=1.02*G(y+70,4)*G(a-11,7)*smooth((z-2)/9)
 # Use the ear chart shared with the microrelief baker. Define a real
 # bifurcating antihelix, scapha, intertragic notch and lobule on both sides.
 region=smooth((abs(X)-60)/9)*smooth((Y+55)/12)*smooth((14-Y)/14)*smooth((-Z-40)/17)*smooth((Z+103)/20)
 def pad(c,d,h,w,t=0):return G(-Y-c,h)*G(-Z-d-t*(-Y-c),w)
 ridge=pad(21,74.5,8.3,1.6,-.06)+.67*pad(29.5,71,2.6,4.2,-.87)
 crest=pad(11.6,68.7,1.45,5.2,1.25)+.84*pad(12.3,73.5,6.1,1.52,.14)
 tragus=pad(23.7,62.4,4.5,1.92,.12)+.75*pad(30.5,67.8,2.2,2.8,.05)
 grove=pad(17,77,10,1.4,.015)+.75*pad(6,71.7,1.42,5.7,1.06)
 concha=pad(23.7,66.3,3.44,2.76,.32)
 p[:,0]+=region*side*(1.15*ridge+.98*crest+1.75*tragus+.77*pad(15.5,69.2,2.2,6.4,1.24)
                   -1.32*grove-1.5*concha-1.05*pad(27.7,65.9,1.82,2.46,-.35))
 # Reposition the entire root, not simply the exposed rim.
 mount=smooth((abs(X)-47)/16)*smooth((Y+68)/21)*smooth((29-Y)/23)*smooth((-Z-21)/37)*smooth((Z+127)/41)
 p[:,2]-=mount*(9.15+.53*side)
 p[:,1]+=mount*(4.8+.66*side)+2.65*region*pad(43,68,5,5)
 p[:,2]+=.95*region*pad(37,67,7,6)
 # Match the nose/lip/mental profile in the ocular plane. The inner cheek
 # shares this displacement to keep the alar groove continuous.
 p[:,2]-=(2.38*G(y+37,14)*G(x,14)+.83*G(y+21,12)*G(x,9))*smooth((z-8)/13)
 p[:,1]+=2.64*G(y+43,9)*G(x,8.6)*smooth((z-8)/13)
 p[:,2]+=2.38*G(y+65,13.7)*G(x,22)*smooth((z-1)/11)
 p[:,2]+=.47*G(y+79,9)*G(x,13)*smooth((z-1)/11)
 p[:,1]-=1.2*G(y+66,10)*G(x,19)*smooth((z-1)/9)
 # Recess the hyoid and return the chin to an oblique tangent.
 sub=smooth((y+135)/19)*G(y+109,23)*G(x,29)
 p[:,1]+=sub*(7.53*G(z+29,20)+1.58*G(z+13,15))
 p[:,2]-=sub*(3.8*G(z+35,16)+.4*G(z+12,17))
 p[:,0]+=side*1.12*G(y+76,24)*smooth((a-32)/19)*G(z+36,20)
 # Round the exposed lobule, turn its tip inward, open up the bowl.
 earL=smooth((abs(X)-58)/9)*smooth((-Z-45)/13)*smooth((Z+106)/17)
 p[:,2]-=earL*(4.6*pad(44,65,8.6,7.8)-2.3*pad(28,62,7.4,5.8))
 p[:,1]+=earL*(3.8*pad(45.5,66,6.5,10)-2.4*pad(36,75,5,6))
 p[:,0]+=side*earL*(2.15*pad(37,71,5.9,4)-2.6*pad(46,66,6,6)-2.1*pad(24,70,4,4))
 from portrait_fit import upper_lid
 shift=eye_fit(p,base)
 # pack.py subtracts this displacement from the original blink morph.
 return shift+upper_lid(p)
