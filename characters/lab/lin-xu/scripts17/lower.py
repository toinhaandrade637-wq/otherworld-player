"""Bake the standing rig into the shirt's CLD1 rest frame, in millimetres."""
import json,struct
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix,csgraph
from scipy.spatial import cKDTree,ConvexHull
root=Path(__file__).resolve().parent.parent
d=root/'data18'
src=json.loads((d/'lower-source.json').read_text())
data=(d/'lower-source.bin').read_bytes()
def coords(p):
    return (np.asarray(p)-[0,665,14])/1.035-[0,21,68]
def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-10)
def normals(p,t):
    a,b,c=p[t].transpose(1,0,2)
    f=np.cross(b-a,c-a)
    _,ids=np.unique(p.round(4),axis=0,return_inverse=True)
    ids=ids.ravel()
    n=np.zeros_like(p)
    for i in t.T:np.add.at(n,ids[i],f)
    n=n[ids]
    bad=np.linalg.norm(n,axis=1)<1e-9
    n[bad]=n[~bad][cKDTree(p[~bad]).query(p[bad])[1]]
    return unit(n)
def orient_shoes(v,t,tag):
    # The source rig uses double-sided cloth for mirrored pieces.
    # Give both soles, quarters, toe caps and heels outward winding.
    graph=coo_matrix((np.ones(t.size),(t.ravel(),np.roll(t,1,axis=1).ravel())),shape=(len(v),)*2)
    count,group=csgraph.connected_components(graph,directed=False)
    for i in range(count):
        sel=group==i
        q=v[sel]
        faces=group[t[:,0]]==i
        # Piping is swept independently in a right-handed local basis.
        flip=q[:,0].mean()<0 and (len(q) in (744,172,195) if tag==7 else len(q)==697)
        if tag==5 and len(q)==66:
            # End caps at the heel and toe face away from the middle.
            a,b,c=v[t[faces]].transpose(1,0,2)
            flip=(np.cross(b-a,c-a)[:,2].sum()*(q[:,2].mean()+60))<0
        if flip:t[faces]=t[faces,::-1]
def fold_band(v,tri,tex,tone):
    # The shirt tucks under the trousers. Turn the top seam inwards to
    # close the pocket of air under the shirt at high camera angles.
    lip=np.flatnonzero(v[:,1]>v[:,1].max()-.03)
    assert len(lip)==81
    center=np.array([0,v[lip[0],1],coords([0,0,0])[2]])
    for scale,drop in ((.979,1.2),(.76,6.4)):
        inner=np.arange(len(v),len(v)+len(lip))
        v=np.vstack((v,(v[lip]-center)*[scale,1,scale]+center-[0,drop,0]))
        tex=np.vstack((tex,tex[lip]+[0,drop*2]))
        tone=np.r_[tone,tone[lip]*.68]
        tri=np.vstack((tri,np.c_[lip[:-1],lip[1:],inner[:-1]],np.c_[inner[:-1],lip[1:],inner[1:]]))
        lip=inner
    return v,tri,tex,tone
def depth_gap(q,tri,direction):
    # Project the true garment triangles along an outward ray. A positive
    # distance means that cloth covers the hand or lies above the shoe.
    direction=np.asarray(direction,float)/np.linalg.norm(direction)
    ortho=np.cross(direction,[0.,0.,1.])
    ortho/=np.linalg.norm(ortho)
    axes=np.stack((ortho,np.cross(ortho,direction),direction),axis=1)
    v=tri@axes
    p=q@axes
    want=((v[:,:,:2].max(1)>p[:,:2].min(0)-.01)&(v[:,:,:2].min(1)<p[:,:2].max(0)+.01)).all(1)
    v=v[want]
    xy=v[:,:,:2].mean(1)
    extent=np.linalg.norm(v[:,:,:2]-xy[:,None],axis=2).max()
    tree=cKDTree(xy)
    pairs=cKDTree(p[:,:2]).sparse_distance_matrix(tree,extent+.002,output_type='coo_matrix')
    i,j=pairs.row,pairs.col
    a,b,c=v[j].transpose(1,0,2)
    b-=a;c-=a
    e=p[i]-a
    det=b[:,0]*c[:,1]-b[:,1]*c[:,0]
    det[abs(det)<1.e-8]=np.nan
    u=(e[:,0]*c[:,1]-e[:,1]*c[:,0])/det
    w=(b[:,0]*e[:,1]-b[:,1]*e[:,0])/det
    hit=(u>=-1e-6)&(w>=-1e-6)&(u+w<=1.000001)
    gap=np.full(len(q),-np.inf)
    np.maximum.at(gap,i[hit],(u*b[:,2]+w*c[:,2]-e[:,2])[hit])
    return gap
def ease(x):
    u=np.clip(x,0,1)
    return u*u*(3-2*u)
def drape(v,bind,tone):
    # Work in the shoe's unrotated pattern coordinates. Keep the ankle,
    # hem facing, topstitch and main panel on a single displacement field.
    x,h,z=bind.T
    s=np.sign(x)
    dx=abs(x)-106.
    radial=dx/89.
    depth=(z-6.)/116.
    front=ease((z-19)/85)
    back=ease((-z-28)/59)
    yaw=.084+.013*s
    span=dx*np.cos(yaw)-(z+14)*np.sin(yaw)
    # The toe box already lifts the original edge. Hold its clearance
    # and let the extra length roll off each side of the vamp.
    overShoe=ease((79.-abs(span))/19.)*ease((z+89.)/19.)
    unload=ease((185.-h)/122.)
    rest=(1.-overShoe)*unload
    fall=26.9+2.4*np.sin(.044*dx+.023*z+s)+2.7*back
    floor=4.9+.245*(h-24.)+2.1*front+.96*np.sin(.058*dx-.017*z+s)
    deficit=fall-(h-floor)
    settle=fall-.5*(deficit+np.sqrt(deficit*deficit+20.))
    # Curved diagonal compression folds meet the shoe at staggered
    # heights, with a broad return at the ankle and a slimmer hem.
    def roll(distance,w):
        return np.exp(-(distance/w)**2)-.76*np.exp(-((distance-w*.91)/(.74*w))**2)
    f1=h-74.+(.44*dx-12.)*s+.25*z
    f2=h-117.-.31*dx*s-.34*z
    f3=h-167.+.62*dx*s+.17*z
    stack=11.5*roll(f1,20.)+8.8*roll(f2,25.)+5.9*roll(f3,23.)
    stack*=ease((h-32.)/33.)
    cuff=ease((70.-h)/39.)
    dxFold=radial*(stack-8.9*cuff)*(.6+.4*ease((abs(span)-49)/25))
    dzFold=depth*(stack-5.*cuff)+back*13.*cuff
    # Keep the protected front panel above the leather while the loose
    # cloth on the outside drops to a few millimetres off the floor.
    release=1.-overShoe*ease((94.-h)/24.)
    v[:,0]+=s*dxFold*release
    v[:,2]+=dzFold*release
    v[:,1]-=(settle*rest+7.1*front*overShoe*unload)/1.035
    tone*=1.+.012*np.minimum(stack,0.)-.14*rest*cuff
    return v,tone
records=[];parts=[];surfaces={};cloth=[];bags=[];shoes=[];armTriangles=[]
for row in src['rows']:
    def read(k,w=3):
        off,n=row['fields'][k]
        return np.frombuffer(data,'<f4',n,off).reshape(-1,w)
    name=row['name']
    p=coords(read('p'))
    t=read('ix').astype(int)
    b=read('bind')*1000
    uv=read('uv',2).astype(float) if 'uv' in row['fields'] else p[:,:2].copy()
    ao=read('col').mean(1) if 'col' in row['fields'] else np.ones(len(p))
    aux=np.zeros(len(p),int)
    if '肩腕' in name:
        aux[:]=3
        uv*=[240,51]
        ao=np.clip(ao,.60,1.16)*(1-.32*np.clip((read('p')[:,1]-115)/74,0,1))
    elif name.endswith('calfskin'):
        aux[:]=5
        ao/=0.021
        uv*=95
    elif '手链' not in name and not name.endswith('hardware'):
        aux[:]=4
        ao=np.clip(ao/.01345,.29,1.15)
        uv*=100
        if name.endswith(('stitches','plain')):
            # Classify by intact pattern pieces; the cuffs dip near sole height.
            graph=coo_matrix((np.ones(t.size),(t.ravel(),np.roll(t,1,axis=1).ravel())),shape=(len(p),)*2)
            count,group=csgraph.connected_components(graph,directed=False)
            for i in range(count):
                sel=group==i
                if b[sel,1].max()<26:aux[sel]=7
                if b[sel,1].min()>973:aux[sel]=6
    else:
        if name.endswith('hardware'):
            ao=np.full(len(p),.74);uv*=14
        else:ao*=.64 if name.endswith('777576') else .92
    for tag in np.unique(aux):
        mask=aux[t[:,0]]==tag
        assert (aux[t[mask]]==tag).all()
        ids,tri=np.unique(t[mask],return_inverse=True)
        tri=tri.reshape(-1,3)
        kind=6 if tag==0 else 5
        v,tex,tone=p[ids],uv[ids],ao[ids]
        if tag in (5,7):orient_shoes(v,tri,tag)
        if tag==6 and name.endswith('plain'):v,tri,tex,tone=fold_band(v,tri,tex,tone)
        if tag==4:
            v,tone=drape(v,b[ids].astype(float),tone)
            if 'pocket' in name:bags.append(v[tri])
            if name.endswith(('plain','stitches')):cloth.append(v[tri])
        if tag==5:shoes.append(v[tri])
        if tag==3:armTriangles.append(tri)
        n=normals(v,tri)
        attr=np.c_[v,n,tex,tone,np.full(len(v),tag),np.zeros(len(v))].astype('<f4')
        assert len(v)<65536 and np.isfinite(attr).all()
        records.append(struct.pack('<4I',kind,len(v),tri.size,0)+attr.tobytes()+tri.astype('<u2').tobytes())
        parts.append(dict(name=name,kind=kind,aux=int(tag),vertices=len(v),triangles=len(tri)))
        surfaces.setdefault(tag,[]).append(v)
soles=np.concatenate(surfaces[7])
floor=[float(soles[soles[:,0]*s>0,1].min()) for s in [-1,1]]
assert abs(floor[1]-floor[0])<.02
# Validate the overlap with the untouched shirt, before pack.py's
# millimetric wrinkle displacement. Sleeve estimates use sampled sections.
shirt=json.loads((root/'data17/parts.json').read_text())
def raw_part(i):
    return np.fromfile(root/'data17'/shirt[i]['fields']['p'][0],'<f4').reshape(-1,3)
scalp=float(raw_part(0)[:,1].max())-21
outsole=np.concatenate(shoes)
hemTriangles=np.concatenate(cloth)
hemTriangles=hemTriangles[hemTriangles[:,:,1].min(1)<min(floor)+103.]
sample=np.vstack((hemTriangles.reshape(-1,3),hemTriangles.mean(1),
                  ((hemTriangles+np.roll(hemTriangles,1,axis=1))*.5).reshape(-1,3)))
shoeGap=depth_gap(sample,outsole,[0,1,0])
hemToShoe=float(-shoeGap.max())
cuffToFloor=float(sample[:,1].min()-min(floor))
print('cuff',cuffToFloor,'shoe',hemToShoe,sample[shoeGap.argmax()])
hands=[];sleeves=[];waist=[];visible=[]
for side,arm in enumerate(surfaces[3]):
    # Test every fingertip and palm vertex beneath the lowest welt.
    # Any visible skin by the pocket mouth must be contiguous with the
    # forearm. Check side, quarter and front directions separately.
    fingers=arm[:,1]<coords([0,-85,0])[1]
    indices=armTriangles[side]
    graph=coo_matrix((np.ones(indices.size),(indices.ravel(),np.roll(indices,1,axis=1).ravel())),shape=(len(arm),)*2).tocsr()
    cover=[];components=[]
    for angle in (0.,.18,.55,.90,1.22,1.45,np.pi*.5):
        direction=[np.cos(angle)*(2*side-1),0,np.sin(angle)]
        distances=depth_gap(arm,bags[side],direction)
        exposed=distances<=0.
        k=csgraph.connected_components(graph[exposed][:,exposed],directed=False,return_labels=False)
        components.append(int(k))
        if .1<angle<1.0:cover.append(float(distances[fingers].min()))
    hands.append(min(cover))
    visible.append(components)
    sleeve=coords(np.vstack([raw_part(6+4*side+i) for i in range(4)])*1000)
    gaps=[]
    for h in np.arange(-490,-241,12):
        section=sleeve[abs(sleeve[:,1]-h)<12][:,[0,2]]
        loop=arm[abs(arm[:,1]-h)<12][:,[0,2]]
        if len(section)<4 or not len(loop):continue
        eq=ConvexHull(section).equations
        gaps.append(float(-(loop@eq[:,:2].T+eq[:,2]).max()))
    sleeves.append(min(gaps))
    panel=coords(raw_part(4+side)*1000)
    hem=panel[:51,1]
    waist.append(float(np.concatenate(surfaces[6])[:,1].max()-hem.max()))
print('pockets',hands,'sleeves',sleeves,'waist',waist)
assert min(hands)>2 and min(sleeves)>1 and min(waist)>8
assert np.max(visible)==1 and np.min(visible)==1
assert 1.<cuffToFloor<12. and .5<hemToShoe<5.

joints={k:coords(v).round(3).tolist() for k,v in src['joints'].items()}
report=dict(count=len(records),parts=parts,units='mm',floorY=min(floor),feetY=floor,
            eyeToFloor=-min(floor),scalpHeight=float(scalp-min(floor)),nominalHeight=src['height'],
            pocketCover=hands,visibleSkinComponents=visible,sampledSleeveClearance=sleeves,
            cuffToFloor=cuffToFloor,hemAboveShoe=hemToShoe,
            waistOverlap=waist,joints=joints,stance='Elbows flexed, both hands in pockets, staggered feet, flat heels')
# Nominal cast height and actual occupied extent use different frames.
# The latter includes the current desktop guide knots if already baked.
hair=root/'lin17/studio/groom.bin'
if hair.exists():
    with hair.open('rb') as f:
        magic,n,m,_=struct.unpack('<4sIII',f.read(16))
        if magic==b'BOB6':
            top=max(float(np.fromfile(f,'<i2',cnt*k*4).reshape(-1,4)[:,1].max())/128
                    for cnt,k in ((n,19),(m,41)))
            report['guideTopY']=top
            report['guideToGround']=top-min(floor)
output=d/'lower.bin'
payload=b''.join(records)
if not output.exists() or output.read_bytes()!=payload:output.write_bytes(payload)
(d/'lower.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print(report)
