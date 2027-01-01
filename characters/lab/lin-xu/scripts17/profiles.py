"""Refit the sagittal outline and pinna after local GNM deformation."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix
def G(t,w):return np.exp(-(t/w)**2)
def taper(t):
 u=np.clip(t,0.,1.)
 return u*u*(3-2*u)

def canthus(p):
 # Sweep the outer end of the fissure over the lateral wall of the orbit.
 # Apply to all rest vertices and to the tear film using the same coordinates.
 x,y,z=p.copy().T
 zone=G(np.abs(x)-43.,5.1)*G(y+3.,6.2)*G(z+6.7,8)
 p[:,2]-=.92*zone
 p[:,0]+=.58*np.sign(x)*zone

def align(p,tri):
 canthus(p)
 x,y,z=p.copy().T
 # The comparison is anchored at the eye fissure. Recede the chin
 # relative to the lower lip, taper the mental pad and soften the notch.
 d=-y
 center=G(x,31.)*taper((z+29)/32)*taper((y+120)/15)
 offsets=PchipInterpolator([-145,0,29,39,54,61,73,81,91,100,110,130],
          [0,0,.54,1.68,.75,.0,-1.41,-1.35,-2.81,-5.54,-5.77,-4.])(np.clip(d,-145,130))
 p[:,2]+=offsets*center
 p[:,1]-=center*G(y+38,9)*1.18
 p[:,0]*=1.-.028*G(y+84,25)*taper((z+52)/37)
 # Contiguous arc lengths under the mandible. Use x sections to blend
 # to the mandibular angle and keep the shared boundary at y=-135.
 y,z=p[:,1:].T.copy()
 t=-y-z
 contour=np.array([[13.9,-86],[11.,-92],[9.9,-98],[9.35,-101],[7.,-105],
   [4.,-107.6],[-2.,-109.1],[-10.,-108.4],[-15.,-107.6],[-24.,-106.5],
   [-30.,-107.25],[-34.,-109.55],[-36.5,-114.0],[-37.65,-120.],
   [-36.75,-128.],[-35.1,-135.]])
 assert np.all(np.diff(-contour.sum(1))>0)
 h=PchipInterpolator(-contour.sum(1),contour[:,1])(np.clip(t,73,170.1))
 factor=taper((t-75)/27)*taper((169.9-t)/9)*G(x,34)*taper((-y-79)/10)
 # The sagittal fit is only defined on the anterior jaw. Along the
 # side of the neck, points on another surface share the same -y-z
 # value. Preserve the original neck there, including its normals.
 factor*=taper((z+64.)/24.)*taper((y+133.)/14.)*G(x,19.)
 move=factor*(h-y)
 p[:,1]+=move
 p[:,2]-=move
 x,y,z=p.copy().T
 p[:,2]-=1.02*G(y+77.,5.2)*G(x,15)*taper((z+3)/12)
 # The cheek plane and neck share a narrow wedge of skin below the
 # pinna. Smooth the rim by geodesic neighbourhood, preserving UV splits.
 x,y,z=p.copy().T;q=np.abs(x)
 under=taper((q-53.)/11.)*taper((-z-40.)/22)*taper((z+113.)/21)
 mask=under*taper((-y-22.)/17.)*taper((y+65)/13)
 lobe=G(y+45.,9.)*G(z+71.,10.)
 p[:,0]+=np.sign(x)*under*(1.8*G(y+36.,7)*G(z+82.,9)-4.15*lobe)
 p[:,1]+=under*(6.5*lobe-1.46*G(y+34.,6)*G(z+86.,6))
 p[:,2]+=under*(-4.26*lobe+.151*(z+79.)*G(y+16.,25.))
 # Redistribute curvature over the helix instead of a planar hard edge.
 _,first,ind=np.unique(p.round(4),axis=0,return_index=True,return_inverse=True)
 ind=ind.ravel()
 f=ind[tri.reshape(-1,3).astype(int)]
 a=f.ravel();b=np.roll(f,1,axis=1).ravel()
 mat=coo_matrix((np.ones(a.size*2),(np.r_[a,b],np.r_[b,a])),shape=(len(first),)*2).tocsr()
 weights=1./np.maximum(1.,mat.sum(axis=1).A)
 # Include the actual root at X=56 mm. Restrict the mobile part of
 # the lobule to an oval instead of stretching its tip to the jaw.
 root=taper((q-43.)/10)*G(z+67.,17)*G(y+48.,13.)
 root*=taper((-y-26.)/13.)
 strength=np.minimum(.78,.44*mask+.088*under*G(y+22,17.)*G(z+75,16.)+.76*root)[first,None]
 pos=p[first]
 # Remove the secondary crease on the side of the neck. Leave the
 # mandible, throat volume and entire stitched lower ring in place.
 throat=(G(x,23.)*G(z+28.,16)*G(y+111.,18)*taper((y+135)/12))[first,None]
 for k in range(14):pos+=.66*throat*(mat.dot(pos)*weights-pos)
 for k in range(36):pos+=strength*(mat.dot(pos)*weights-pos)
 p[:]=pos[ind]

 for k in range(68):
  pos+=.71*root[first,None]*(mat.dot(pos)*weights-pos)
 p[:]=pos[ind]
 x,y,z=p.copy().T
 e=taper((np.abs(x)-55.)/12.)*taper((-z-48.)/14.)
 p[:,0]-=np.sign(x)*(3.05*G(y+37,7)*G(z+85,11)+1.53*G(y+21.,20))*e
 p[:,1]-=e*G(y+31.,9)*G(z+81.,6)*1.82
 # Give the top of the helix a backward sweep.
 p[:,2]-=e*G(y+2,16)*G(z+86.,18.)*4.6
 # Resting eyes anchor both fits. Raise the radix, then ease the
 # bridge toward the tip; fade off before reaching the lid margins.
 x,y,z=p.copy().T
 bridge=G(x,10.5)*taper((z-3.)/8.)
 p[:,2]+=bridge*(4.24*G(y-1.,15)+1.4*G(y+19.,18)+1.06*G(y+38.,9))
 earMount=taper((np.abs(x)-46.)/21)*taper((-z-27.)/35)*taper((z+143.)/41)
 p[:,2]-=earMount*(7.48*G(y+14.,46)+.63*np.sign(x)*G(y,27))
