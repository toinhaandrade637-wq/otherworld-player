"""Measure dorsal center panel clearance on actual packed triangles in head mm."""
from pathlib import Path
import numpy as np,struct,json
m=Path('lin17/core/linxu.bin').read_bytes()
parts=[0,*range(3,33)]
pos=20
def depth(which):
    v,tri=geometry[which]
    t=v[tri];a=t[:,0];b=t[:,1]-a;c=t[:,2]-a
    det=b[:,0]*c[:,1]-c[:,0]*b[:,1]
    ok=abs(det)>1e-5
    a,b,c,det=[x[ok] for x in [a,b,c,det]]
    out=[]
    for q in queries:
        x,y=(q-a[:,:2]).T
        u=(c[:,1]*x-c[:,0]*y)/det;w=(b[:,0]*y-b[:,1]*x)/det
        valid=(u>=-1e-5)&(w>=-1e-5)&(u+w<=1.00001)
        out.append((a[:,2]+u*b[:,2]+w*c[:,2])[valid].min(initial=1e4))
    return np.array(out)
geometry={}
for k in parts:
 kind,n,ni,nm=struct.unpack_from('<4I',m,pos);pos+=16
 v=np.frombuffer(m,'<f4',n*11,pos).reshape(-1,11)[:,:3];pos+=n*44
 ix=np.frombuffer(m,'<u2',ni,pos).reshape(-1,3);pos+=ni*2
 geometry[k]=v,ix
 for _ in range(nm):
  pos+=36+8*struct.unpack_from('<I',m,pos+32)[0]
queries=np.array([(x,y) for y in np.arange(-188,-153,1.5) for x in np.arange(-48,49,2)])
outer=np.minimum(depth(4),depth(5))
inner=np.minimum(depth(14),depth(15))
assert np.max(inner)<0 and np.max(outer)<0
print('back sample rays',len(outer),'intersecting',sum(outer>inner),'min clearance/mm',round((inner-outer).min(),3))
assert np.min(inner-outer)>.45
