"""Bake local hemispherical visibility into the material occlusion channel."""
import ctypes as ct
from pathlib import Path
import subprocess,tempfile,shutil,os,struct
import numpy as np

def cloth_bend(part,indices):
 # Average normal variation on the rest mesh. Fragment derivatives of
 # vertex normals jump abruptly across a diagonal, especially at the
 # elbow. Here curvature stays attached to the fold at all view angles.
 a,b,c=indices.reshape(-1,3).T
 i=np.concatenate((a,b,c,b,c,a))
 j=np.concatenate((b,c,a,a,b,c))
 step=part[i,:3]-part[j,:3]
 change=part[i,3:6]-part[j,3:6]
 bend=(change*step).sum(1)/np.maximum(.6,(step*step).sum(1))
 degree=np.maximum(1,np.bincount(i,minlength=len(part)))
 def mean(val):
  return np.bincount(i,val,minlength=len(part))/degree
 k=mean(np.clip(bend,-.16,.16))
 k=.53*k+.47*mean(k[j])
 # Only change the integrated diffuse visibility of the dark weave.
 # Adjacent high points carry a fraction of the broad grazing light.
 gain=1.+.105*np.tanh(k*21.)-.094*np.tanh(np.maximum(-k,0.)*38.)
 part[:,8]=np.minimum(1.12,part[:,8]*gain)


def occlude(parts):
 vertices=[];indices=[];locations=[];offset=0
 first=None
 for i,data in enumerate(parts):
  # The two eye packets and the garment packet contain multiple submeshes.
  pos=0
  while pos<len(data):
   kind,n,ni,nm=struct.unpack_from('<4I',data,pos);pos+=16
   vertices.append(np.frombuffer(data,'<f4',11*n,pos).reshape(n,11))
   locations.append((i,pos,n))
   if first is None and kind==5:first=offset
   pos+=n*44
   indices.append(np.frombuffer(data,'<u2',ni,pos).astype('uint32')+offset)
   offset+=n;pos+=ni*2
   for _ in range(nm):pos+=36+struct.unpack_from('<I',data,pos+32)[0]*8
  assert pos==len(data)
 xyz=np.ascontiguousarray(np.vstack(vertices));ix=np.concatenate(indices)
 assert ix.max()<len(xyz) and xyz.dtype==np.float32
 src=Path(__file__).with_suffix('.c')
 with tempfile.TemporaryDirectory() as td:
  lib=td+'/visibility.so'
  cc=[os.getenv('CC','cc')] if shutil.which(os.getenv('CC','cc')) else [os.getenv('ZIG','zig'),'cc']
  subprocess.run([*cc,'-O3','-fPIC','-shared',str(src),'-lm','-o',lib],check=True)
  call=ct.CDLL(lib).visibility
  call.argtypes=[ct.c_void_p,ct.c_void_p,*([ct.c_int]*4)]
  assert call(xyz.ctypes.data,ix.ctypes.data,len(xyz),len(ix),first,96)==0
 # Cloth bends back on itself, the knee and shoulder edges are seen
 # from both sides. Preserve transmitted skylight through thin folds.
 for prior,part in zip(vertices,np.split(xyz,np.cumsum([len(v) for v in vertices])[:-1])):
  if prior[0,9]==3 and len(prior)>5000: part[:,8]=.48*prior[:,8]+.52*part[:,8]
  else: part[:,8]=.22*prior[:,8]+.78*part[:,8]
 base=0
 for raw,(_,pos,count),tri in zip(vertices,locations,indices):
  if base>=first and raw[0,9] in (0.,4.,6.):
   cloth_bend(xyz[base:base+count],tri.astype(np.int32)-base)
  base+=count
 # The base and torso use different visibility gains. Reconcile
 # their coincident neck rings AFTER both blends. Count each 3D
 # location once at each side of the seam, including the UV split.
 from scipy.spatial import cKDTree
 head=xyz[:len(vertices[0])]
 chest=xyz[first:first+len(vertices[1])]
 assert first==len(head) and vertices[1][0,9]==3.
 ids=np.flatnonzero(head[:,1]<-134.9)
 dist,match=cKDTree(chest[:,:3]).query(head[ids,:3])
 unique,inverse=np.unique(match,return_inverse=True)
 assert len(ids)==221 and len(unique)==220 and dist.max()<.0001
 mean=np.bincount(inverse,head[ids,8])/np.bincount(inverse)
 joint=.5*(mean+chest[unique,8])
 head[ids,8]=joint[inverse]
 chest[unique,8]=joint
 saved=[bytearray(p) for p in parts]
 pos=0
 for i,o,n in locations:
  saved[i][o:o+44*n]=xyz[pos:pos+n].tobytes()
  pos+=n
 print('Visibility samples 96, vertices',len(xyz)-first,'occlusion quartiles',np.percentile(xyz[first:,8],[10,50,90]))
 return saved
