"""Read the posed arm range from avatar.wasm. No browser, writes or GPU calls.

Usage: python3 check-hands.py path/to/avatar.wasm > geometry.json
Requires Node.js, Python with NumPy and SciPy.
"""
from pathlib import Path
import hashlib
import json
import subprocess
import argparse, struct
import numpy as np
from scipy.sparse import coo_matrix, csgraph
from scipy.spatial import cKDTree

READ = """
const moduleBytes=require('fs').readFileSync(process.argv[1]);
const a=new WebAssembly.Instance(new WebAssembly.Module(moduleBytes)).exports;
a.avatar_init();
const view=(kind,cls=Float32Array)=>new cls(a.memory.buffer,a.avatar_buffer(kind),a.avatar_buffer_len(kind)/4);
view(6).set([600,800,0,-.11,1.04,0,0,0,0,1]); a.avatar_update(0);
const verts=view(1), attrs=view(2), indices=view(3,Uint32Array), draws=view(4,Uint32Array);
let first=-1,count=0;
for(let j=0;j<draws.length;j+=4){
 if(draws[j]!==5)continue;
 const start=draws[j+1],end=start+draws[j+2];
 for(let i=start;i<end;i++){
   if(attrs[indices[i]*4+3]!==3)continue;
   if(first<0)first=i;
   if(i!==first+count)throw Error('Discontinuous arm material group');
   count++;
 }
}
if(first<0 || count!==319872)throw Error('Unexpected R19 arm topology');
process.stdout.write(Buffer.from(indices.slice(first,first+count).buffer));
process.stdout.write(Buffer.from(verts.slice().buffer));
"""


def dot(a,b):
    return np.einsum('ij,ij->i',a,b)


def hits(lines,targets):
    # Strict crossings of a segment through a triangle interior. Shared
    # vertices, mere contacts and coplanar overlap are not counted.
    a,b,c=targets.transpose(1,0,2)
    ab,ac=b-a,c-a
    found=np.zeros(len(lines),bool)
    for i in range(3):
        p=lines[:,i]
        d=lines[:,(i+1)%3]-p
        n=np.cross(d,ac)
        det=dot(ab,n)
        inv=np.divide(1.,det,out=np.zeros_like(det),where=abs(det)>1.e-10)
        u=dot(p-a,n)*inv
        q=np.cross(p-a,ab)
        v=dot(d,q)*inv
        t=dot(ac,q)*inv
        found|=(np.minimum.reduce([u,v,1.-u-v,t,1.-t])>1.e-8)
    return found


def crossings(p,tri):
    faces=p[tri]
    lo=faces.min(axis=1)
    hi=faces.max(axis=1)
    centers=(lo+hi)*.5
    radius=(hi-lo).max(axis=1)*.5
    tree=cKDTree(centers)
    groups=np.ceil(np.log2(np.maximum(.25,radius))).astype(int)
    touched=[]
    for group in np.unique(groups):
        ids=np.flatnonzero(groups==group)
        peer=cKDTree(centers[ids])
        for start in range(0,len(tri),1024):
            section=slice(start,start+1024)
            neighbors=peer.query_ball_point(tree.data[section],radius[section]+2.**group,p=np.inf)
            if not any(neighbors):continue
            i=np.repeat(np.arange(start,start+len(neighbors)),[len(x) for x in neighbors])
            j=ids[np.concatenate(neighbors).astype(int)]
            mask=(i<j)&(hi[i]>=lo[j]).all(1)&(hi[j]>=lo[i]).all(1)
            i,j=i[mask],j[mask]
            nonadjacent=~(tri[i,:,None]==tri[j,None,:]).any(axis=(1,2))
            i,j=i[nonadjacent],j[nonadjacent]
            if not len(i):continue
            meet=hits(faces[i],faces[j])|hits(faces[j],faces[i])
            if meet.any():touched.extend(np.c_[i[meet],j[meet]].tolist())
    return touched


def inspect(p,tri,nail,joints,side):
    from hands.arm_checks import landmarks
    edges=tri[:,[0,1,2]].ravel()
    ends=tri[:,[1,2,0]].ravel()
    codes=edges*len(p)+ends
    assert np.unique(codes).size==len(codes)
    assert np.array_equal(np.sort(codes),np.sort(ends*len(p)+edges))
    graph=coo_matrix((np.ones(len(edges)),(edges,ends)),shape=(len(p),len(p))).tocsr()
    assert csgraph.connected_components(graph,directed=False,return_labels=False)==1
    a,b,c=p[tri].transpose(1,0,2)
    area=np.cross(b-a,c-a)
    assert (np.linalg.norm(area,axis=1)>1.e-8).all() and dot(a,area).sum()>0
    # Audit the entire closed arm, including the hidden upper arm and all
    # folds in the rotated wrist. Material islands identify each fingertip.
    anatomy,_,_=landmarks(p,tri,nail,joints,side)
    contact=crossings(p,tri)
    return dict(vertices=len(p),triangles=len(tri),closed_oriented=True,
                euler=int(len(p)-len(edges)//2+len(tri)),anatomy=anatomy,
                checked_triangles=len(tri),proper_crossing_pairs=len(contact),
                crossing_examples_mm=[p[tri[pair]].mean(axis=(0,1)).round(3).tolist() for pair in contact[:8]])


def candidates(path):
    blob=path.read_bytes()
    off=0
    result={}
    while off<len(blob):
        kind,n,m,shapes=struct.unpack_from('<4I',blob,off)
        assert not shapes
        v=np.frombuffer(blob,'<f4',n*11,off+16).reshape(-1,11)
        t=np.frombuffer(blob,'<u2',m,off+16+n*44).reshape(-1,3)
        if kind==5 and v[0,9]==3:
            result[int(np.sign(v[:,0].mean()))]=(v[:,:3].astype(float),t,v[:,6]>190.)
        off+=16+n*44+2*m
    assert set(result)=={-1,1}
    return result


if __name__=='__main__':
    from hands.arm_checks import joint_file
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('wasm',type=Path)
    parser.add_argument('--joints',type=Path,help='Matching lower.json wrist and elbow anchors')
    parser.add_argument('--lower',type=Path,help='Check an unbuilt lower.bin with the same arm topology')
    parser.add_argument('--strict',action='store_true',help='Return 1 on self-crossings or proportions outside the free-hand R19 limits')
    args=parser.parse_args()
    source=joint_file(args.wasm,args.lower,args.joints)
    # READ remains usable by the Blender rig extractor. Append only the
    # channels needed to distinguish nails and validate the packet range.
    code=READ+"""
process.stdout.write(Buffer.from(attrs.slice().buffer));
process.stdout.write(Buffer.from(new Uint32Array([first, count]).buffer));
"""
    raw=subprocess.check_output(['node','-e',code,str(args.wasm.resolve())])
    first,count=map(int,np.frombuffer(raw,dtype='<u4',offset=len(raw)-8))
    ix=np.frombuffer(raw,dtype='<u4',count=count).reshape(-1,3)
    n=(len(raw)//4-count-2)//10
    all_pos=np.frombuffer(raw,dtype='<f4',offset=count*4,count=n*6).reshape(-1,6)[:,:3].astype(float)
    attr=np.frombuffer(raw,dtype='<f4',offset=4*(count+n*6),count=n*4).reshape(-1,4)
    sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest() if path else None
    out={'avatar_sha256':sha(args.wasm),'joints_sha256':sha(source),'replacement_lower_sha256':sha(args.lower),
         'material':5,'aux':3,'first_index':first,'index_count':count,
         'scope':'Entire arms, all edges, winding and nonadjacent triangle crossings. Excludes coplanar overlap and touching.',
         'measurement':'Studio mm. Wrist to distal pads, width across the metacarpal band perpendicular to wrist/nail axis. Proportions checked against Lin Xu R19.'}
    extra=candidates(args.lower) if args.lower else {}
    for side,name in [(-1,'right'),(1,'left')]:
        subset=ix[side*all_pos[ix[:,0],0]>0]
        ids,local=np.unique(subset,return_inverse=True)
        assert len(ids)==26658
        tri=local.reshape(-1,3).astype(np.int64)
        points=all_pos[ids]
        nails=attr[ids,0]>190.
        if extra:
            points,faces,patch=extra[side]
            assert np.array_equal(faces,tri) and np.array_equal(patch,nails)
        out[name]=inspect(points,tri,nails,source,side)
    hand=[out[s]['anatomy'] for s in ('right','left')]
    lengths=np.array([list(h['wrist_to_tip_mm'].values()) for h in hand])
    out['max_paired_length_difference_mm']=round(float(np.abs(lengths[0]-lengths[1]).max()),3)
    out['passed']=out['max_paired_length_difference_mm']<4. and all(
        out[k]['euler']==2 and out[k]['proper_crossing_pairs']==0 and
        all(out[k]['anatomy']['checks'].values()) for k in ('right','left'))
    print(json.dumps(out,ensure_ascii=False,indent=2))
    if args.strict and not out['passed']:
        raise SystemExit(1)
