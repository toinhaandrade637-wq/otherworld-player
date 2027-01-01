"""Bake local hemispherical visibility into the material occlusion channel."""
import ctypes as ct
from pathlib import Path
import subprocess,tempfile,shutil,os,struct
import numpy as np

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
 saved=[bytearray(p) for p in parts]
 pos=0
 for i,o,n in locations:
  saved[i][o:o+44*n]=xyz[pos:pos+n].tobytes()
  pos+=n
 print('Visibility samples 96, vertices',len(xyz)-first,'occlusion quartiles',np.percentile(xyz[first:,8],[10,50,90]))
 return saved
