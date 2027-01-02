"""Contact and visibility test on the actual Lin Xu WASM index buffers, in mm.
Run with PYTHONPATH configured for numpy and scipy. No browser or rendering.
"""
import json,hashlib,subprocess,sys,struct,os,argparse,tempfile
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, csgraph
from arm_checks import joint_file, landmarks


HERE=Path(__file__).resolve().parent
READ=r"""
const a=new WebAssembly.Instance(new WebAssembly.Module(require("fs").readFileSync(process.argv[1]))).exports;
a.avatar_init();
const view=(kind,cls=Float32Array)=>new cls(a.memory.buffer,a.avatar_buffer(kind),a.avatar_buffer_len(kind)/4);
view(6).set([600,800,0,-.11,1.04,0,0,0,0,1]);a.avatar_update(0);
const pos=view(1), attrs=view(2), ix=view(3,Uint32Array),draws=view(4,Uint32Array)
const xyz=new Float32Array(pos.length/6*4);
for(let i=0;i<pos.length/6;i++){
 xyz.set(pos.subarray(i*6,i*6+3),i*4);xyz[i*4+3]=attrs[i*4+3];
}
const cam=[]
for (const zoom of [.218,.366])for(const [yaw,pitch] of [[0,-.11],[-.64,-.11],[-1.53,-.16],[1.57,-.16],[3.03,-.09]]) {
 view(6).set([600,800,yaw,pitch,zoom,0,0,0,0,1]);a.avatar_reframe();
 const f=view(0)
 cam.push(...f.slice(0,16),...f.slice(32,35))
}
const selected=[new Uint32Array([pos.length/6,ix.length,draws.length]),xyz,ix,draws,new Float32Array(cam),attrs]
for(const v of selected)process.stdout.write(Buffer.from(v.buffer,v.byteOffset,v.byteLength))
"""
def read(wasm,lower=None,details=False):
    raw=subprocess.check_output(['node','-e',READ,str(wasm)])
    nv,ni,nd=map(int,np.frombuffer(raw,'<u4',3))
    attr=np.frombuffer(raw,'<f4',nv*4,12).reshape(-1,4)
    tri=np.frombuffer(raw,'<u4',ni,12+16*nv).reshape(-1,3).astype(np.int32)
    draws=np.frombuffer(raw,'<u4',nd,12+16*nv+4*ni).reshape(-1,4)
    material=np.full(len(tri),-1)
    for kind,offset,length,_ in draws:
        material[offset//3:(offset+length)//3]=kind
    assert np.all(material>=0)
    xyz=attr[:,:3].astype(float)
    labels=attr[tri[:,0],3]
    cursor=12+16*nv+4*(ni+nd)
    cameras=np.frombuffer(raw,'<f4',190,cursor).reshape(10,19).astype(float)
    nail=np.frombuffer(raw,'<f4',4*nv,cursor+760).reshape(-1,4)[:,0]>190.
    if lower:
        # Optional candidate replacement before the full WASM build.
        # All peripheral pieces are rigid in this pose. Keep the base shirt.
        replace=((material==5)&np.isin(labels,[3,4,5,6,7]))|((material==6)&(xyz[tri[:,0],1]<-500.))
        blob=Path(lower).read_bytes()
        off=0
        points,ix,kinds,tags=[xyz],[tri[~replace]],[material[~replace]],[labels[~replace]]
        while off<len(blob):
            kind,n,m,shapes=struct.unpack_from('<4I',blob,off)
            assert not shapes
            v=np.frombuffer(blob,'<f4',n*11,off+16).reshape(-1,11)
            t=np.frombuffer(blob,'<u2',m,off+16+n*44).reshape(-1,3).astype(np.int32)
            points.append(v[:,:3].astype(float))
            nail=np.r_[nail,v[:,6]>190.]
            ix.append(t+nv)
            kinds.append(np.full(len(t),kind))
            tags.append(v[t[:,0],9])
            nv+=n
            off+=16+n*44+m*2
        xyz,tri=np.vstack(points),np.vstack(ix)
        material,labels=np.concatenate(kinds),np.concatenate(tags)
    parts=np.full(len(tri),'other',dtype='U20')
    parts[(material==5)&(labels==3)]='skin'
    parts[(material==5)&np.isin(labels,[0,1,2,8,9])]='shirt'
    parts[(material==5)&(labels==6)]='waist'
    parts[material==6]='metal'
    # Aux 4 contains the two trouser shells, stitched details and two
    # independent pockets. Identify the rolled welt from lower.py by its
    # 39 rings of 41 vertices, rather than assuming global index offsets.
    cloth=np.flatnonzero((material==5)&(labels==4))
    parts[cloth]='trouser'
    pockets={}
    for side in [-1,1]:
        cc=cloth[-6080:]
        pocket=cc[side*xyz[tri[cc,0],0]>0]
        ids=np.unique(tri[pocket])
        assert len(ids)==39*41 and len(pocket)==3040 and ids[-1]-ids[0]==len(ids)-1
        rows=(tri[pocket]-ids[0])//41
        assert (np.ptp(rows,axis=1)==1).all()
        parts[pocket]=np.where(rows.min(1)<30,'pocket_outer',np.where(rows.min(1)<37,'welt','inner_return'))
        pockets[side]=ids.reshape(39,41)
    # Stitch lines and the fly are not the pocket blanket.
    parts[cloth[:4500]]='stitches'
    if not details:return xyz,tri,parts,pockets,cameras
    # Split complete shirt components rather than slicing at the elbow.
    # This distinguishes a covered torso seam from the visible folded cuff.
    ids=np.where(parts=='shirt')[0]
    verts,local=np.unique(tri[ids],return_inverse=True)
    local=local.reshape(-1,3)
    links=coo_matrix((np.ones(local.size),(local.ravel(),np.roll(local,1,axis=1).ravel())),
                     shape=(len(verts),)*2).tocsr()
    count,groups=csgraph.connected_components(links,directed=False)
    for k in range(count):
        pts=xyz[verts[groups==k]]
        if abs(pts[:,0]).min()>85. and pts[:,1].min()<-400.:
            parts[ids[groups[local[:,0]]==k]]='cuff' if pts[:,1].max()<-380. else 'sleeve'
    parts[(parts=='metal')&(xyz[tri[:,0],1]<-500.)&(xyz[tri[:,0],0]>95.)]='bracelet'
    return xyz,tri,parts,pockets,cameras,nail

def dot(a,b):
    return np.einsum('...i,...i->...',a,b)

def contacts(A,B):
    """Return proper intersection segments of noncoplanar triangle pairs."""
    lo,hi=A.min(1),A.max(1)
    low,high=B.min(1),B.max(1)
    centers=(lo+hi)*.5
    radius=(hi-lo).max(1)*.5
    extent=(high-low).max(1)*.5
    pair=[]
    powers=np.ceil(np.log2(np.maximum(.25,extent)))
    for power in np.unique(powers):
        group=np.flatnonzero(powers==power)
        tree=cKDTree(((low+high)*.5)[group])
        near=tree.query_ball_point(centers,radius+2.**power,p=np.inf)
        if not any(near):continue
        i=np.repeat(np.arange(len(A)),[len(x) for x in near])
        j=group[np.concatenate(near).astype(int)]
        good=(hi[i]>=low[j]).all(1)&(high[j]>=lo[i]).all(1)
        pair.append(np.c_[i[good],j[good]])
    if not pair:return np.empty((0,2),int),np.empty((0,2,3))
    ij=np.vstack(pair)
    T,U=A[ij[:,0]],B[ij[:,1]]
    segments=np.zeros((len(ij),2,3))
    hits=np.zeros(len(ij),int)
    for lines,targets in [(T,U),(U,T)]:
        a,b,c=targets.transpose(1,0,2)
        ab,ac=b-a,c-a
        for k in range(3):
            start=lines[:,k]
            delta=lines[:,(k+1)%3]-start
            n=np.cross(delta,ac)
            det=dot(ab,n)
            inv=np.divide(1.,det,out=np.zeros_like(det),where=abs(det)>1.e-12)
            u=dot(start-a,n)*inv
            q=np.cross(start-a,ab)
            v=dot(delta,q)*inv
            t=dot(ac,q)*inv
            valid=np.minimum.reduce([u,v,1.-u-v,t,1.-t])>1e-9
            assert (hits[valid]<2).all()
            segments[valid,hits[valid]]=start[valid]+t[valid,None]*delta[valid]
            hits+=valid
    if (hits==1).any():print('Ambiguous endpoints',sum(hits==1),file=sys.stderr)
    return ij[hits==2],segments[hits==2]
def select(xyz,tri,part,side):
    verts=xyz[tri]
    low,high=verts.min(1),verts.max(1)
    same=side*verts[:,0,0]>0
    skin=np.flatnonzero((part=='skin')&same)
    lo=low[skin].min(0)
    hi=high[skin].max(0)
    other=np.flatnonzero(~((part=='skin')&same)&(low<hi).all(1)&(high>lo).all(1))
    return skin,other

def intersections(xyz,tri,part,side):
    skin,other=select(xyz,tri,part,side)
    ij,segments=contacts(xyz[tri[skin]],xyz[tri[other]])
    return np.c_[skin[ij[:,0]],other[ij[:,1]]],segments

import ctypes as C
from ctypes import c_void_p as ptr,c_int as num
class Tree:
    def __init__(self,faces):
        assert len(faces)
        faces=np.ascontiguousarray(faces,dtype='f8')
        self.ref=lib.make_tree(faces.ctypes.data,len(faces))
    def __del__(self):
        if hasattr(self,'ref'): lib.discard(self.ref)
    def gaps(self,q,sign=False):
        points=np.ascontiguousarray(q,dtype='f8').reshape(-1,3)
        out=np.zeros(len(points))
        lib.gaps(self.ref,points.ctypes.data,len(points),sign,out.ctypes.data)
        return out.reshape(q.shape[:-1])
    def sight(self,q,views,perspective=False):
        points=np.ascontiguousarray(q,dtype='f8').reshape(-1,3)
        views=np.ascontiguousarray(views,dtype='f8').reshape(-1,3)
        out=np.zeros((len(views),len(points)),dtype=np.uint8)
        lib.sight(self.ref,points.ctypes.data,len(points),views.ctypes.data,len(views),perspective,out.ctypes.data)
        return out.astype(bool).reshape((len(views),*q.shape[:-1]))
def compile_lib():
    src=HERE/'geometry.cpp'
    with tempfile.TemporaryDirectory() as td:
        name=Path(td)/'geometry.so'
        subprocess.run(['g++','-std=c++17','-O3','-shared','-fPIC',str(src),'-o',str(name)],
                       check=True,env=dict(os.environ,TMPDIR=td))
        return C.CDLL(str(name))
lib=compile_lib()
lib.make_tree.argtypes=[ptr,num];lib.make_tree.restype=ptr
lib.discard.argtypes=[ptr];lib.discard.restype=None
lib.gaps.argtypes=[ptr,ptr,num,num,ptr];lib.gaps.restype=None
lib.sight.argtypes=[ptr,ptr,num,ptr,num,num,ptr];lib.sight.restype=None

def sweep():
    labels=[];rays=[]
    for el in [-30,-12,0,12,30,50]:
        for az in range(-180,180,15):
            a,e=np.radians([az,el])
            labels.append((az,el))
            rays.append([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)])
    return labels,np.asarray(rays)
def sample_segments(segments):
    return segments[:,0,None,:]+np.array([.025,.25,.5,.75,.975])[None,:,None]*(segments[:,1,None,:]-segments[:,0,None,:])


def cameras(extra,matrices):
    labels=[size+suffix for size in ['full','half'] for suffix in ['','_oblique','_side','_reverse','_back']]
    if extra:
        records={q['label']:q for q in json.loads(Path(extra).read_text())}
        for name in ('bracelet','wrist'):
            rec=records[name]
            labels.append(name)
            matrices=np.vstack((matrices,np.r_[rec['mp'],rec['eye'][:3]]))
    return labels,matrices

def framed(world,points,calib):
    """Only count lines of sight in the near/far and x/y clip bounds."""
    seen=world.sight(points,calib[:,16:],True)
    for row,matrix in zip(seen,calib[:,:16]):
        mp=matrix.reshape((4,4))
        x,y,z,w=np.moveaxis(points@mp[:3]+mp[3],-1,0)
        row&=(abs(x)<w)&(abs(y)<w)&(z>0)&(z<w)
    return seen

def audit(p,t,m,bags,world,names,calib,side,nail,source):
    pairs,seg=intersections(p,t,m,side)
    labels,rays=sweep()
    samples=sample_segments(seg)
    visible=world.sight(samples,rays).any(axis=2)
    seen=framed(world,samples,calib).any(axis=2)
    seen_anywhere=seen.any(axis=0)|visible.any(axis=0)
    types=m[pairs[:,1]]
    categories={}
    for piece in np.unique(types):
        mask=types==piece
        categories[piece]=dict(
            pairs=int(mask.sum()),
            examples_mm=seg[mask][:4].mean(1).round(3).tolist(),
            visible=int((mask&seen_anywhere).sum()),
            occluded_in_samples=int((mask&~seen_anywhere).sum()),
            sampled_camera_pairs={name:int(count) for name,count in zip(names,seen[:,mask].sum(axis=1)) if count},
            total_segment_length_mm=round(float(np.linalg.norm(seg[mask,0]-seg[mask,1],axis=1).sum()),3))
    arm_faces=t[(m=='skin')&(side*p[t[:,0],0]>0.)]
    arm=Tree(p[arm_faces])
    verts,local=np.unique(arm_faces,return_inverse=True)
    skin=p[verts]
    anatomy,depth,digits=landmarks(skin,local.reshape(-1,3),nail[verts],source,side)
    wrist=np.array(anatomy['wrist_mm'])
    # Both sides of the test use the same geometry. Sign is trustworthy
    # only on a closed arm, never on an open shirt or trouser shell.
    def closest(pts):
        signed=arm.gaps(pts,True)
        i=np.argmin(signed)
        return dict(mm=round(float(signed[i]),4),xyz_mm=pts[i].round(3).tolist(),samples=len(pts))
    nearby={}
    for category in ('shirt','sleeve','cuff','trouser','bracelet','welt','inner_return','pocket_outer'):
        q=p[np.unique(t[m==category])]
        q=q[(side*q[:,0]>0.)&(q[:,1]>skin[:,1].min()-50.)]
        if len(q):nearby[category]=closest(q)
    # Distances alone can be positive when a hand is still tucked inside
    # a pocket. For every hand vertex compare the outermost pants surface
    # in its own (height, sagittal depth) ray, pointing away from the body.
    thigh=t[np.isin(m,['trouser','stitches','welt','inner_return','pocket_outer','waist'])]
    hand=skin[depth>0.]
    cloth=Tree(p[thigh])
    outside=cloth.sight(hand,np.array([[side,0.,0.]]))[0]
    gaps=cloth.gaps(hand)
    hand_min=int(np.argmin(gaps))
    checks=dict(sleeve_present='sleeve' in nearby,cuff_present='cuff' in nearby,
                wrist_inside_arm=bool(arm.gaps(wrist[None],True)[0]<0.),
                hand_outside_trousers=bool(outside.all()),
                no_cloth_vertices_inside_arm=all(record['mm']>=0 for record in nearby.values()))
    jewelry={}
    if side>0:
        beads=t[m=='bracelet']
        assert len(beads),'Missing bracelet'
        corners=p[np.unique(beads)]
        # Test the whole bracelet against pants, pocket and cuff separately
        # from its contact with the wrist.
        other=t[~np.isin(m,['bracelet','skin'])]
        faces=p[other]
        use=((faces.min(1)<=corners.max(0))&(faces.max(1)>=corners.min(0))).all(1)
        found,_=contacts(p[beads],faces[use])
        jewelry=dict(triangles=len(beads),other_crossings=len(found),
                     signed_wrist_clearance_mm=nearby['bracelet']['mm'],
                     center_to_wrist_mm=round(float(np.linalg.norm(corners.mean(0)-wrist)),4))
        checks['bracelet_seated']=not len(found) and 0.<=nearby['bracelet']['mm']<8.
    # Count visible distal digit vertices independently; the thumb uses
    # its own web and need not be exposed from a front camera.
    visibility={}
    for label,ids in digits.items():
        finger_seen=framed(world,skin[ids],calib)
        visibility[label]=dict(vertices=len(ids),camera_counts=dict(zip(names,finger_seen.sum(1).tolist())))
    checks['fingers_visible_front']=all(item['camera_counts']['full']>0 for item in visibility.values())
    assert seen.shape==(len(names),len(pairs))
    return dict(arm_faces=len(arm_faces),proper_pairs=len(pairs),
        visible_pairs=int(seen_anywhere.sum()),occluded_in_samples=int((~seen_anywhere).sum()),
        sampled_camera_pairs={name:int(count) for name,count in zip(names,seen.sum(axis=1))},
        by_part=categories,proximity_vertices=nearby,checks=checks,
        wrist_to_tip_mm=anatomy['wrist_to_tip_mm'],bracelet=jewelry,
        thigh=dict(hand_vertices=len(hand),outward_blocked=int((~outside).sum()),
                   min_vertex_to_cloth_mm=round(float(gaps[hand_min]),4),
                   nearest_vertex_mm=hand[hand_min].round(3).tolist()),
        finger_visibility=visibility)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('wasm',type=Path,help='Lin Xu R19 avatar.wasm')
    parser.add_argument('--lower',type=Path,help='Substitute lower.bin for the matching baked packet before testing.')
    parser.add_argument('--study',type=Path,help='Use bracelet and wrist camera matrices from study/shots.json as well.')
    parser.add_argument('--joints',type=Path,help='Matching lower.json for the posed wrist and elbow anchors.')
    parser.add_argument('--strict',action='store_true',help='Fail on any crossing, unseated bracelet or covered hand, including hidden contacts.')
    args=parser.parse_args()
    p,t,m,bags,cam,nail=read(args.wasm,args.lower,details=True)
    source=joint_file(args.wasm,args.lower,args.joints)
    names,calib=cameras(args.study,cam)
    world=Tree(p[t])
    sha=lambda q:hashlib.sha256(q.read_bytes()).hexdigest() if q else None
    out=dict(
        wasm_sha256=sha(args.wasm),replacement_lower_sha256=sha(args.lower),study_sha256=sha(args.study),
        joints_sha256=sha(source),camera_labels=names,zooms=dict(full=.218,half=.366),
        method=dict(
            scope="Every triangle of each closed arm against all other indexed geometry. Bracelet also checked against clothes.",
            crossings="Strict non-coplanar triangle intersections with two proper endpoints. Tangencies and coincident faces excluded.",
            visibility="5 samples per intersection segment. Two-sided ray tests against all indexed triangles. Perspective cameras clipped to frame. 144 separate parallel views sampled at 15-degree azimuth steps and elevations -30,-12,0,12,30,50. Occlusion is a sample, not proof for all views.",
            distance="Signed mm, selected garment vertices to posed skin triangles, negative inside. Not a global separation lower bound.",
            fingers="Each digit located from its separate nail patch in the wrist frame. Outward rays for every distal hand vertex must leave the trousers unobstructed."),
        hands={name:audit(p,t,m,bags,world,names,calib,s,nail,source) for name,s in [('right',-1),('left',1)]})
    out['proper_pairs']=sum(side['proper_pairs'] for side in out['hands'].values())
    out['visible_pairs']=sum(side['visible_pairs'] for side in out['hands'].values())
    out['passed']=not out['proper_pairs'] and all(all(h['checks'].values()) for h in out['hands'].values())
    print(json.dumps(out,indent=2))
    if args.strict and not out['passed']:
        raise SystemExit(1)

if __name__=='__main__':
    main()
