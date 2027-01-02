"""Bake the standing rig into the shirt's CLD1 rest frame, in millimetres."""
import json,struct
from pathlib import Path
from hands.nails import sculpt_nails
from hands.relaxed import RelaxedArm,relax_fingers
from side_pocket import relax_leg,relaxed_pocket
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.sparse import coo_matrix,csgraph
from scipy.spatial import cKDTree,ConvexHull
root=Path(__file__).resolve().parent.parent
d=root/'data18'
src=json.loads((d/'lower-source.json').read_text())
data=(d/'lower-source.bin').read_bytes()
def coords(p):
    return (np.asarray(p)-[0,665,14])/1.035-[0,21,68]
arms={s:RelaxedArm(s,coords(src['joints'][name+'ForeArm']),coords(src['joints'][name+'Hand']))
      for s,name in ((-1,'Right'),(1,'Left'))}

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
    ortho=np.cross(direction,[0.,0.,1.] if abs(direction[2])<.9 else [1.,0.,0.])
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
def bell(x,w):
    return np.exp(-(x/w)**2)

def roll(d,w):
    # Rounded compression ridge with a narrower shadow on its return.
    return bell(d,w)-.7*bell(d-.95*w,w*.81)

def wrist_axes(s):
    side='Right' if s<0 else 'Left'
    wrist=coords(src['joints'][side+'Hand'])
    axis=coords(src['joints'][side+'ForeArm'])-wrist
    axis/=np.linalg.norm(axis)
    front=np.cross([1.,0.,0.],axis)
    front/=np.linalg.norm(front)
    return wrist,np.column_stack((s*np.cross(axis,front),axis,front))

def forearm(v,bind):
    # Work in the unposed sleeve of skin. Positive x faces the back of
    # the hand, positive z faces the thumb, y runs from the wrist to elbow.
    s=np.sign(v[:,0].mean())
    wrist,axes=wrist_axes(s)
    y=bind[:,1]-871.
    length=np.clip(y,0.,260.)
    x=np.abs(bind[:,0])-224.+2.*length/260.
    z=bind[:,2]-10.+28.*length/260.
    dorsal=ease((x-2.)/13.)
    flexor=ease((-x-3.)/13.)
    radial=ease((z-3.)/17.)
    ulnar=ease((-z-3.)/17.)
    # The radial extensors curve away from the ulna as they thicken
    # proximally. The end of the brachioradialis narrows into a cord.
    line=z-8.4-.079*y+.00072*(y-165.)**2+1.4*s
    muscle=bell(y-163.,77.)*dorsal
    bulge=2.75*bell(line-4.,14.)-1.56*bell(line+13.,8.5)
    dx=muscle*bulge+2.05*dorsal*bell(z+10.+.052*y,12.)*bell(y-161.,63.)
    dz=radial*(2.46*bell(y-178.-.42*x,54.)-.95*bell(y-83.,48.))
    dz-=ulnar*(1.16*bell(y-112.+.33*x,74.)-1.38*bell(y-63.,30.))
    dx-=flexor*(1.96*bell(y-169.+.42*z,51.)-.95*bell(y-93.,47.))
    # Flatten the inside bend at the elbow; keep the hidden upper arm
    # unchanged. Separate the two styloids and the extensor compartments.
    crease=bell(y-240.+.37*x,8.2)*radial
    dz-=1.92*crease
    styloid=bell(y-26.+.17*(z+18.),15.5)*bell(z+19.,12.8)*dorsal
    radius=bell(y-14.-.25*x,14.)*radial*bell(x-5.,13.)
    dx+=1.93*styloid+.85*radius
    dz+=1.63*radius-1.04*styloid
    # The ulnar border is continuous through the bend. Fill the sharp
    # transition from the rotated carpus to the forearm on its inner face.
    turn=bell(y-6.,10.8)
    dx-=turn*(1.25*flexor-.39*dorsal)
    dz-=2.38*ulnar*bell(y-10.-.28*x,13.)
    # Raise the thumb-side cord first, then split the tendons over the
    # metacarpals, tapering before the individual finger joints.
    dx+=dorsal*bell(y-54.,64.)*(1.38*bell(z-7.-.103*y,6.6)
                             +.96*bell(z+8.+.07*y,6.4)-.49*bell(z-1.2,5.8))
    # A shallow sweep from the radial styloid to the base of the thumb,
    # with a softer hollow between the two extensor tendons.
    cord=z-16.8-.138*y+.0017*(y-41.)**2
    ridge=bell(y-17.,37.)*bell(x-13.,10.)
    dz+=ridge*(1.03*bell(cord-2.,4.8)-.77*bell(cord+3.,5.))
    dx+=ridge*(.94*bell(cord+5.,3.8)-.66*bell(cord+.5,3.8))
    # Distal flexor ridge. Give the palmar crease a slanted, soft return.
    dx+=flexor*bell(y-8.+.21*z,4.3)*.54
    dz+=radial*bell(y-63.,51.)*(.77*bell(x+6.-.054*y,4.4)-.38*bell(x+11.,6.))
    fan=.52+.42*ease(-y/64.)
    for head,height in ((-29.,.58),(-11.,.87),(6.,1.04),(26.,.68)):
        d=z-head*fan-.83*np.sin(.054*y+.2*head+.31*s)
        dx+=dorsal*bell(y+25.,35.)*height*(bell(d,4.6)-.34*bell(d-5.1,4.))
    # Taper out before the palm and the upper sleeve cap.
    gain=ease((y+64.)/39.)*ease((272.-y)/24.)
    twist=.17-.00123*length
    warp=np.column_stack((dx-dz*twist,np.zeros_like(dx),dz+dx*twist))
    v+=gain[:,None]*(warp@axes.T)
    # Trace the visible radial ridge after rotation. The pronator crosses
    # the flexors near the elbow, the distal tendon disappears at the band.
    w,t,u=((v-wrist)@axes).T
    free=ease((t-31.)/21.)*ease((236.-t)/27.)*ease((u-4.)/16.)
    ridge=w-4.-.078*(t-126.)-.00078*(t-115.)**2-1.22*s
    roll=bell(t-139.,73.)*(2.41*bell(ridge,12.7)-1.53*bell(ridge+13.,7.4))
    notch=t-193.-.52*w+1.8*s
    bend=bell(w+9.,18.)*(1.71*bell(notch-13.,16.)-1.38*bell(notch,7.3))
    cord=w+3.+.091*(t-70.)+.77*np.sin(.074*t+s)
    glide=bell(t-75.,44.)*(.96*bell(cord,4.8)-.48*bell(cord-6.,4.4))
    v+=axes[:,2]*(free*(roll+bend+glide))[:,None]
    v+=axes[:,0]*(free*bell(t-162.,54.)*bell(w-23.,15.)*1.16)[:,None]
    # Preserve the medial contour of the flexors in the source pose.
    if s<0:
        contact=bell(v[:,1]+599.,21.)*ease((v[:,1]+640.)/17.)*bell(v[:,2]+79.,20.)*ease((v[:,0]+182.)/17.)
        v[:,0]-=1.54*contact
    # The elbow and cuff are fixed landmarks. Slightly
    # round the loaded extensor below the elbow without thickening
    # the medial surface that follows the shirt or the band seat.
    d=-v[:,1]
    exterior=ease((s*v[:,0]-184.)/31.)
    mass=bell(d-553.,44.)*ease((d-506.)/28.)*ease((648.-d)/38.)
    v[:,0]+=s*exterior*mass*(2.8+.68*bell(v[:,2]+96.,24.))
    v[:,2]+=mass*(1.27*bell(v[:,2]+61.,19.)-.67*bell(v[:,2]+133.,22.))
    return v

def contact_visibility(v,n):
    # A short horizon search after the finger rotations. Each sample
    # measures a hemisphere blocked by the facing wall of a neighbouring
    # finger. At 4 and 10 mm, these distances are below the key light's
    # shadow filter width and the broad studio occlusion pass.
    ids=np.flatnonzero(v[:,1]<-738.)
    p=v[ids]
    axis=n[ids]
    tree=cKDTree(p)
    density=np.zeros(len(v))
    for radius,weight in ((4.,.42),(10.,.58)):
        _,idx=tree.query(p+radius*axis)
        direction=p[idx]-p
        length=np.linalg.norm(direction,axis=1)
        facing=(1.-np.einsum('ij,ij->i',axis,axis[idx]))*.5
        cosine=np.einsum('ij,ij->i',direction,axis)/np.maximum(.01,length)
        density[ids]+=weight*ease(cosine)*facing*ease((2.15*radius-length)/(1.75*radius))
    return 1.-.49*density*ease((-v[:,1]-744.)/36.)

def sculpt_hand(v,tri,uv):
    # Use the fitted hand as a rest shape, then relax the thumb and
    # the four digits in their own local frame before lowering the arm.
    side=np.sign(v[:,0].mean())
    mirror=float(side<0.)
    x,d,z=v[:,0]*side,-v[:,1]-1.65*mirror,v[:,2]+.28*mirror
    n=normals(v,tri)
    nx,nz=n[:,0]*side,n[:,2]
    dx=np.zeros_like(x); dz=np.zeros_like(z); dy=np.zeros_like(d)
    graph=coo_matrix((np.ones(tri.size),(tri.ravel(),np.roll(tri,1,axis=1).ravel())),shape=(len(v),)*2).tocsr()
    def islands(level):
        sel=np.where(d>level)[0]
        count,lab=csgraph.connected_components(graph[sel][:,sel],directed=False)
        return [sel[lab==i] for i in range(count)]
    thumb=min(islands(750.),key=len)
    fingers=sorted(islands(795.),key=lambda idx:-z[idx].mean())
    assert len(fingers)==4 and 120.<x[thumb].mean()<130.
    # Dorsal extensor fan, relief over each metacarpal, and the spaces in
    # between the heads. The thumb pulp and thenar pad face the index.
    back=ease((nx-.06)/.63)
    palm=ease((-nx-.07)/.57)
    scale=ease((d-734.)/23.)*ease((797.-d)/13.)
    for k,(zc,level,rise) in enumerate(((5.6,776.,1.46),(-13.,779.,1.8),(-31.,777.,1.48),(-48.,772.,1.08))):
        along=d-level
        across=z-zc-(.14-.044*k)*along
        dx+=scale*back*(rise*bell(across,6.9)*bell(along,8.5)
              +.84*bell(across-.65,3.45)*bell(along+15.,26.)
              -.63*bell(across+8.,4.8)*bell(along,18.))
        dx-=scale*palm*(1.16*bell(across,7.2)*bell(along-3.,8.2)
                         -.64*bell(along+9.+across*.25,2.6)*bell(across,10.))
    dx-=scale*palm*(1.35*bell(z+48.,9.5)*bell(d-756.,23.)
                     -1.23*bell(z+21.,14.)*bell(d-759.,17.))
    # Thumb opposition and interphalangeal pad. The nail is a tagged UV
    # island in the same watertight mesh as the surrounding skin.
    dx[thumb]*=.18
    t=d[thumb]
    w=ease((t-750.)/17.)
    at=nx[thumb]*.6+nz[thumb]*.8
    dx[thumb]+=w*(-1.38+.42*at)
    dz[thumb]+=w*(.64+.88*bell(t-758.,5.)*nz[thumb])
    # Progressive resting curl: the little and ring fingers flex farther
    # than the index. A smooth hinge (rather than translation of the tip)
    # preserves tangent continuity near the joint and turns its nail too.
    for k,(ids,pip,dip,tip,amp,fan) in enumerate(zip(fingers,
            [808.,814.,813.,805.],[833.,841.,838.,825.],
            [859.,871.,865.,845.],[3.1,4.25,5.6,5.75],[1.1,.26,-.56,-1.43])):
        t=d[ids]
        gain=ease((t-795.)/10.)
        hinge=lambda r:.5*(r+np.sqrt(r*r+13.))
        turn=.65*hinge(t-pip)/(tip-pip)+.35*hinge(t-dip)/(tip-dip)
        curl=amp*(1.+.036*side)*turn
        # Use a sampled centreline to keep the bending section circular.
        from scipy.ndimage import gaussian_filter1d
        knots=np.arange(795.,tip+5.,2.)
        def mid(field):
            mids=[np.percentile(field[ids][abs(t-a)<4.5],[3,97]).mean() for a in knots]
            return np.interp(t,knots,gaussian_filter1d(mids,1.2))
        cx=x[ids]-mid(x)
        cz=z[ids]-mid(z)
        end=ease((t-dip+1.)/11.)
        bend=amp*(.65*ease((t-pip+3.)/7.)/(tip-pip)+.35*end/(tip-dip))
        # Top and bottom skin folds are separate from the side walls.
        scaleK=[.96,1.,.94,.77][k]
        width=bell(cz,6.4*scaleK)
        dorsal=back[ids]*width
        ventral=palm[ids]*width
        p=t-pip-.035*cz*cz
        q=t-dip+.09*cz
        bone=1.11*bell(p,4.7)+.72*bell(q,3.9)-.47*bell(t-(pip+dip)*.5,7.)
        folds=.47*bell(p+.6,1.1)+.27*bell(p-2.,1.35)+.31*bell(q,1.3)
        flesh=1.01*bell(t-tip+8.,6.65)+.71*bell(q+8.,6.)-.49*bell(q-1.,1.6)-.59*bell(p,1.5)
        nail=uv[ids,0]>190.
        plate=nail*bell(t-tip+6.6,6.)*(.46*bell(cz,4.65)-.065)
        dx[ids]+=gain*(-curl+scaleK*(dorsal*(bone-folds)-ventral*flesh+plate))
        dz[ids]+=gain*(fan*(t-795.)/(tip-795.)+nz[ids]*(.24*bone-.24*bell(t-tip+14.,4.)))
        dy[ids]+=gain*(bend*(cx+.5*curl)-.23*ease((t-dip)/17.))
    # Preserve the four webs, the entire thumb saddle and the wrist.
    # Remap length along each finger from the web through PIP and DIP,
    # easing back to a rigid translation over the distal pad and nail.
    # Move the tips along the original resting rake, not straight up.
    from scipy.interpolate import PchipInterpolator
    span=ease((d-749.)/44.)
    span[thumb]=0.
    dz+=.051*span*(z+20.)
    for k,ids in enumerate(fingers):
        t=d[ids]
        pip=[808.,814.,813.,805.][k]
        dip=[833.,841.,838.,825.][k]
        tip=[859.,871.,865.,845.][k]
        cut=[11.3,14.15,13.30,9.85][k]
        lift=PchipInterpolator([790.,795.,pip,dip,tip-13.,tip+4.],
              [0.,0.,[2.7,3.6,3.45,2.15][k],cut*.78,cut,cut])(t)
        dy[ids]+=lift
        dx[ids]+=lift*[.29,.31,.3,.26][k]
        dz[ids]-=lift*[.15,.104,.03,-.012][k]
    # Take the remainder from the palm itself. Carry the whole thumb
    # saddle and all four webs with the metacarpals, ending at a rigid
    # offset for the distal pads. The wrist stays fixed in this frame.
    shorten=4.45*ease((d-720.)/58.)
    dy+=shorten
    dx+=.226*shorten
    dz-=.091*shorten
    v+=np.c_[side*dx,dy,dz]
    return relax_fingers(v,side,thumb,fingers,arms[side].rest)

def refine_skin(v,bind,tri,tex,tone):
    # Subdivide only exposed skin, retaining the finger and shoulder caps.
    # Split an edge iff *both* endpoints are inside. A transition face
    # thus gets either one split or none, never an open T-junction.
    attr=np.column_stack((v,bind,tex,tone))
    for lo,hi in [(-58.,284.),(-34.,83.)]:
        selected=(attr[:,4]-871.>lo)&(attr[:,4]-871.<hi)
        n=len(attr)
        a=tri.ravel()
        b=np.roll(tri,-1,axis=1).ravel()
        c=np.roll(tri,1,axis=1).ravel()
        keep=selected[a]&selected[b]
        key=np.minimum(a,b)*n+np.maximum(a,b)
        edges,idx=np.unique(key[keep],return_inverse=True)
        idx=idx.ravel()
        assert np.all(np.bincount(idx)==2)
        mid=.375*(attr[edges//n]+attr[edges%n])
        np.add.at(mid,idx,.125*attr[c[keep]])
        # Loop weights only on complete one-rings. The remaining original
        # vertices anchor the transition to the concealed cage.
        valence=np.bincount(a,minlength=n)
        interior=(np.bincount(a[keep],minlength=n)==valence)&(valence>0)
        neighbors=np.zeros_like(attr)
        np.add.at(neighbors,a,attr[b])
        w=valence[interior,None]
        beta=(.625-(.375+.25*np.cos(2*np.pi/w))**2)/w
        attr[interior]+=beta*(neighbors[interior]-w*attr[interior])
        attr=np.vstack((attr,mid))
        split=np.full(len(a),-1,dtype=int)
        split[keep]=idx+n
        split=split.reshape(-1,3)
        count=(split>=0).sum(1)
        full=count==3
        i,j,k=tri[full].T
        p,q,r=split[full].T
        border=keep&(count.repeat(3)==1)
        x,y,z=a[border],b[border],c[border]
        d=split[count==1].max(1)
        tri=np.vstack((tri[count==0],np.c_[i,p,r],np.c_[j,q,p],np.c_[k,r,q],np.c_[p,q,r],
                       np.c_[x,d,z],np.c_[d,y,z]))
        assert len(attr)<65536
    v=forearm(attr[:,:3],attr[:,3:6])
    return v,tri,attr[:,6:8],attr[:,8]

def string_beads():
    # Recover the actual posed skin before placing the rigid beads. Slice
    # the forearm triangles at both sides of the bracelet and in the middle.
    row=next(r for r in src['rows'] if r['name'].startswith('Left '))
    def get(key):
        off,n=row['fields'][key]
        return np.frombuffer(data,'<f4',n,off).reshape(-1,3)
    pos=coords(get('p'))
    skin,tri,_,_=refine_skin(pos,get('bind')*1000.,get('ix').astype(int),pos[:,:2],pos[:,0])
    wrist,axes=wrist_axes(1.)
    axis=axes[:,1]-.096*axes[:,2]
    axis/=np.linalg.norm(axis)
    plane=np.column_stack((axes[:,0],np.cross(axes[:,0],axis)))
    origin=wrist+22.8*axes[:,1]
    faces=(skin-origin)[tri]
    starts=faces.reshape(-1,3)
    ends=np.roll(faces,1,axis=1).reshape(-1,3)
    levels=starts@axis
    other=ends@axis
    points=[]
    for y in (-3.,0.,3.):
        use=(levels<=y)&(other>y)
        t=(y-levels[use])/(other[use]-levels[use])
        points.append((starts[use]+(ends[use]-starts[use])*t[:,None])@plane)
    support=np.vstack(points)
    support=support[ConvexHull(support).vertices]
    # Offset the section by a bead radius, then sample by arc distance.
    # Equal angular spacing would crush beads together over the ulna.
    phi=np.arange(128)*np.pi/64.
    disc=np.column_stack((np.cos(phi),np.sin(phi)))
    rad=2.82
    for _ in range(4):
        q=(support[:,None,:]+(rad+.018)*disc).reshape(-1,2)
        q=q[ConvexHull(q).vertices]
        q=np.roll(q,-np.argmax(q[:,0]+.09*q[:,1]),axis=0)
        q=np.vstack((q,q[0]))
        distance=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
        path=np.column_stack([np.interp(np.arange(32)*distance[-1]/32.,distance,a) for a in q.T])
        span=np.linalg.norm(np.roll(path,-1,axis=0)-path,axis=1)
        rad=.499*span.min()
    assert 2.45<rad<3.2 and span.min()>=2.*rad
    # Preserve the original 32 beads and their three-colour sequence.
    centers=origin+path@plane.T
    order=np.arange(32)
    by_color={'c7a678':order%5==0,'777576':(order%5!=0)&(order%2==1),
              'd8d3c9':(order%5!=0)&(order%2==0)}
    print('bracelet radius',rad,'spacing',span.min(),span.max())
    return {color:(centers[mask],rad) for color,mask in by_color.items()},centers,axis

def bead_mesh(color,shade):
    # A welded spherical mesh with regular polar caps and true radial
    # normals keeps the polished reflection continuous at the meridian.
    centers,radius=beads[color]
    columns,rows=20,12
    angle=np.arange(columns)*2*np.pi/columns
    lat=np.arange(1,rows)[:,None]*np.pi/rows
    x=np.sin(lat)*np.cos(angle)
    y=np.sin(lat)*np.sin(angle)
    z=np.broadcast_to(np.cos(lat),x.shape)
    north,south=[0.,0.,1.],[0.,0.,-1.]
    sphere=np.vstack((north,np.c_[x.ravel(),y.ravel(),z.ravel()],south))
    rings=np.arange(1,len(sphere)-1).reshape(-1,columns)
    following=np.roll(rings,-1,axis=1)
    a,b,c,d=(r.ravel() for r in (rings[:-1],rings[1:],following[1:],following[:-1]))
    cap=np.zeros(columns,dtype=int)
    faces=np.vstack((np.c_[cap,rings[0],following[0]],np.c_[a,b,d],np.c_[d,b,c],
                     np.c_[cap+len(sphere)-1,following[-1],rings[-1]]))
    tri=np.vstack([faces+j*len(sphere) for j in range(len(centers))])
    n=np.tile(sphere,(len(centers),1))
    v=np.repeat(centers,len(sphere),axis=0)+radius*n
    tone=np.full(len(v),shade)
    if color=='777576':
        # Thread enters each pearl at the actual centre and closes the
        # loop between the last and first. Its ends are never exposed.
        tangent=unit(np.roll(thread,-1,axis=0)-np.roll(thread,1,axis=0))
        phi=np.arange(6)*np.pi/3
        radial=np.cross(tangent,thread_axis)
        axis=np.cos(phi)[None,:,None]*radial[:,None]+np.sin(phi)[None,:,None]*thread_axis
        chord=thread[:,None]+.49*axis
        ring=len(v)+np.arange(len(thread)*len(phi)).reshape(len(thread),-1)
        i,j=ring.ravel(),np.roll(ring,-1,axis=1).ravel()
        k,l=np.roll(i,-len(phi)),np.roll(j,-len(phi))
        tri=np.vstack((tri,np.c_[i,k,j],np.c_[k,l,j]))
        v=np.vstack((v,chord.reshape(-1,3)))
        n=np.vstack((n,axis.reshape(-1,3)))
        tone=np.r_[tone,np.full(len(i),.18)]
    return v,tri,v[:,:2].copy(),tone,n

def drape(v,bind,tone):
    # All lower panels including piping follow one material-space map.
    x,h,z=bind.T
    s=np.sign(x)
    a=abs(x)
    dx=a-106.
    radial=dx/90.
    depth=(z-6.)/116.
    front=ease((z-19)/85)
    back=ease((-z-28)/59)
    yaw=.084+.013*s
    span=dx*np.cos(yaw)-(z+14)*np.sin(yaw)
    overShoe=ease((81.-abs(span))/26.)*ease((z+95.)/21.)
    unload=ease((185.-h)/122.)
    rest=(1.-overShoe)*unload
    fall=27.4+2.1*np.sin(.044*dx+.023*z+s)+2.8*back
    floor=4.5+.24*(h-24.)+1.7*front+.75*np.sin(.058*dx-.017*z+s)
    deficit=fall-(h-floor)
    settle=fall-.5*(deficit+np.sqrt(deficit*deficit+20.))

    # Lay in broad support before pressing the continuous fronts in
    # side_pocket.py. The near knee carries more slack than the far one.
    t=np.clip((h-100.)/660.,0,1)
    lead=dx+13.+14.*s*(1.-t)+11.*np.sin(.007*h+.91*s)
    trailing=dx-37.+16.*np.sin(.005*h-.72*s)
    hangs=(6.8*roll(lead,19.)-4.4*roll(trailing,26.)
           +3.3*roll(dx+53.-19.*t,16.))*front
    hangs+=back*(6.*roll(lead+18.,27.)-3.7*roll(trailing-12.,22.))
    hangs*=ease((h-103.)/186.)*ease((784.-h)/179.)
    knee=h-480.-s*29.+.38*dx*s+18.*depth
    hangs+=back*(6.4*roll(knee,30.)-3.4*roll(knee+55.,24.))
    hangs+=front*roll(h-566.+.58*dx*s,53.)*bell(dx+30.,59.)*4.15
    # Run the pressed return from the high pleat towards the instep.
    # Keep the pocket, both inseams and the ankle clearance fixed.
    free=ease((h-168.)/104.)*ease((769.-h)/102.)*ease((a-31.)/36.)
    press=dx+8.+.032*(h-490.)-.000115*(h-460.)**2+5.2*s
    fold=8.85*bell(press,13.)-4.3*bell(press-17.,13.)
    seat=3.2*roll(dx-10.-.051*(h-450.),24.)
    hangs+=free*(front*fold-back*seat)
    # A second broad hanging pleat fans out below the pocket, then
    # loses depth over the loaded knee. Do not move the pocket or fly.
    valley=dx-45.+.045*(h-565.)+6.7*s*bell(h-414.,120.)
    drop=free*front*(1.-(.34+.17*s)*bell(h-470.,82.))
    hangs+=drop*(5.8*bell(valley-18.,18.)-7.45*bell(valley,12.8))
    tone*=1.-.196*drop*bell(valley,11.7)
    # The leading thigh pulls across the shin while the weight-bearing
    # side falls almost vertically. Release at the instep and seat.
    line=dx+41.+.052*(h-471.)+(11.*s-6.)*bell(h-366.,154.)
    sweep=front*free*bell(h-443.,267.)
    hangs+=sweep*(6.7*roll(line,18.)-3.1*roll(line-29.,24.))
    tone*=1.-.135*sweep*bell(line-15.,14.)
    # The side return of a wide leg follows gravity from the trouser
    # pocket, fading at the first transverse break rather than the knee.
    run=ease((h-154.)/90.)*ease((816.-h)/104.)*ease((a-122.)/57.)
    dart=z-39.+.037*(h-440.)-8.*s*bell(h-337.,160.)
    sidefold=run*(4.75*roll(dart+18.,20.)-5.3*roll(dart,15.))
    tone*=1.-.105*run*bell(dart,13.)
    # The planted leg carries a straight line. The advanced knee
    # absorbs slack on the bias rather than mirroring the other one.
    bend=roll(h-486.+.74*dx-18.*s,27.)*bell(dx+37.,54.)
    hangs+=free*front*(2.72+1.28*s)*bend
    tone*=1.-.087*free*front*bell(press-16.,10.)
    # A softer outer silhouette on the supporting calf. Narrow the
    # bottom ring and let the surplus length settle on the instep.
    crest=bell(h-197.,142.)*5.3+bell(h-592.,159.)*1.8
    calf=crest*(.74+.22*s)*ease((h-32.)/69.)
    heel=ease((94.-h)/64.)
    f1=h-81.+(.38*dx-14.)*s+.24*z+.0015*dx*dx
    f2=h-138.-.3*dx*s-.28*z
    f3=h-198.+.54*dx*s+.19*z
    stack=9.5*roll(f1,30.)+8.8*roll(f2,34.)+5.7*roll(f3,39.)
    stack*=ease((h-26.)/40.)
    # The folded return above the shoe curves up into a single diagonal.
    vamp=front*(8.1*roll(h-115.-.42*dx*s,25.)-5.2*roll(h-151.+.27*dx*s,29.))
    release=1.-overShoe*ease((103.-h)/34.)
    # Bias the stacked folds across the front of the ankle. Added
    # displacement dies away above the shoe-contact samples and on
    # the inner seam. Trims and cloth use the same material coordinates.
    buckle=h-164.-.29*dx*s+11.*s-.0019*dx*dx
    slack=ease((h-121.)/31.)*ease((a-35.)/40.)*ease((z+23.)/95.)
    breakline=slack*(8.3*roll(buckle,19.)-5.9*roll(buckle-51.-.31*dx,26.))
    tone*=1.-.12*slack*bell(buckle-18.,15.)
    # Compression is strongest above the shoe, dying out on the outer seam.
    foldover=h-142.+(.47*dx-14.)*s-.003*dx*dx
    ledge=slack*bell(dx+9.,78.)
    pull=stack+vamp+breakline+ledge*(8.7*roll(foldover,18.)-4.4*roll(foldover-34.,22.))
    tone*=1.-.19*ledge*bell(foldover-17.,15.)
    outside=ease((a-94.)/77.)
    dxFold=radial*(.55*pull+.70*calf-(16.+5.*outside)*heel)+sidefold
    dxFold+=free*outside*(1.46*roll(h-556.-.46*dx,48.)-.98*roll(h-347.+.28*dx,49.))
    # Tension travels upwards from the corner where the top of the
    # shoe catches the hem. Keep the lowest contact ring fixed.
    break_at=h-113.+.67*dx*s+5.*s
    drag=front*ease((h-89.)/23.)*ease((a-32.)/38.)*bell(dx-8.,61.)
    vampfold=drag*(7.6*roll(break_at,20.)-3.74*roll(break_at-43.,22.))
    dzFold=depth*(pull+calf*.59-6.*heel)+back*16.*heel+vampfold
    tone*=1.-.105*drag*bell(break_at-17.,19.)
    # Pull the upper side seam in below the hip and let the grain
    # flare out over each shoe. Use the same warp for the side cord.
    edge=ease((a-116.)/67.)
    falloff=ease((h-121.)/96.)*ease((798.-h)/95.)
    inward=bell(h-491.-29.*s,203.)*(7.4+1.4*s)
    bias=roll(h-198.+.58*z+13.*s,34.)
    dxFold+=edge*falloff*(4.8*bias-inward)
    # Give the shin one leading plane instead of several competing
    # parallel ribs. The rear tuck falls from the back of the knee.
    hangs*=1.-.54*front
    backBreak=h-463.-27.*s+.39*dx-.003*dx*dx
    hangs-=back*falloff*bell(dx+6.,72.)*(7.4*roll(backBreak,24.)
                              -4.1*roll(backBreak-54.+.28*dx,33.))
    tone*=1.-.154*back*falloff*bell(backBreak,19.)*bell(dx+6.,72.)
    v[:,0]+=s*dxFold*release
    v[:,2]+=dzFold*release+hangs
    v[:,1]-=(settle*rest+6.85*front*overShoe*unload)/1.035
    # Keep two facing inseams apart even at the peaks of soft folds.
    along=ease((747.-h)/113.)*(1.-ease((a-31.)/39.))
    low=1.85+4.1*ease((h-104.)/184.)
    v[:,0]-=s*ease((h-118.)/167.)*ease((698.-h)/182.)*ease((94.-a)/61.)*4.65
    dist=v[:,0]*s-low
    v[:,0]+=s*along*.5*(np.hypot(dist,6.6)-dist)

    # Bridge the two fronts at the fork. Tension falls toward the inseam.
    join=ease((h-768.)/78.)*ease((976.-h)/37.)*ease((z-11.)/48.)
    zDelta=join*(16.8*bell(a,49.)*bell(h-857.,65.)
                +.94*bell(a,12.)-2.2*bell(a-28.,6.8))
    fan=roll(h-780.-.47*a,25.)*3.8*ease((h-703.)/52.)
    v[:,2]+=zDelta+fan*bell(a-44.,38.)*front
    tone*=1.+.017*np.minimum(pull+hangs,0.)-.19*rest*heel
    tone*=1.-.17*join*bell(a-31.,7.8)-.12*bell(h-64.,68.)*front
    return v,tone
def leather(v,bind,tone,tag):
    # Flex creases run across the vamp of each loafer. The last's yaw
    # and longitudinal position are measured before skeleton skinning.
    x,y,z=bind.T
    s=np.sign(x)
    a=.084+.013*s
    l=(abs(x)-106.)*np.cos(a)-(z+14.)*np.sin(a)
    h=(abs(x)-106.)*np.sin(a)+(z+14.)*np.cos(a)-14.
    if tag==5:
        instep=ease((y-28.)/15.)*bell(l,41.)
        arc=h-.006*l*l+.097*s*l
        breaks=1.44*roll(arc-91.,6.5)+1.28*roll(arc-107.,7.)+.73*roll(arc-120.,5.3)
        toe=bell(h-163.,30.)
        v[:,1]+=instep*(breaks+1.46*toe)
        tone*=1.+.105*instep*breaks-.21*bell(y-16.,6.)-.24*bell(h-94.,29.)
        tone*=1.-.21*bell(h-141.+.009*l*l,1.9)
    else:
        # The outsole rolls over a shallow welt. Keep the heel and
        # ground vertices fixed so the two contact bounds are unchanged.
        # Continue the rear edge of the welt onto the heel block.
        outer=(np.arange(len(y))%1841)<916
        load=ease((-h-5.)/37.)*outer
        v[:,1]-=np.minimum(y,8.)*load*(1.-ease((y-7.)/10.))/1.035
        fillet=ease((y-1.6)/4.2)*ease((22.-y)/5.)
        v[:,0]+=s*.96*fillet*np.clip(l/48.,-1.,1.)
        v[:,2]+=.78*fillet*np.clip((h-57.)/117.,-1.,1.)
        tone*=1.-.27*bell(y-10.,2.45)-.28*bell(y-2.,2.15)
    return v,tone

def fly_facing(v,tri,tex,tone):
    # Drape a turned placket directly onto the posed front panels. Both
    # ends tuck into the cloth. The outside closes along a J-shaped edge.
    u=np.array([0.,.023,.043,.075,.14,.27,.43,.64,.79,.84,.87,.91,.96,1.])
    y=np.linspace(-762.,-646.,49)[:,None]
    width=6.8+21.4*ease((y+765.)/36.)
    xx=width*u[None,:]-2.3+1.65*np.sin((y+763.)/69.)
    yy=y+4.4*(u[None,:]-.5)*ease((-y-734.)/24.)
    q=np.column_stack((xx.ravel(),yy.ravel(),np.zeros(xx.size)))
    fronts=v[tri]
    fronts=fronts[(fronts[:,:,1].max(1)>-780.)&(fronts[:,:,2].max(1)>-47.)]
    surface=depth_gap(q,fronts,[0,0,1]).reshape(xx.shape)
    assert np.isfinite(surface).all()
    rim=1.03+.86*bell(u-.075,.06)-.59*bell(u-.87,.032)
    start=ease((yy+762.)/9.)*ease((-yy-646.)/8.)
    height=start*rim-.7*(1.-start)
    height[:,[0,-1]]=-.61
    q[:,2]=(surface+height).ravel()
    grain=(.91-.33*bell(u-.043,.027)-.24*bell(u-.87,.023))[None,:]
    pressure=grain*(.71+.29*start)
    i=len(v)+np.arange(xx.size-len(u)).reshape(-1,len(u))[:,:-1].ravel()
    j=i+len(u)
    faces=np.vstack((np.c_[i,i+1,j],np.c_[j,i+1,j+1]))
    return (np.vstack((v,q)),np.vstack((tri,faces)),np.vstack((tex,q[:,:2]+[0,1589.])),
            np.r_[tone,pressure.ravel()])

def soften_hems(v):
    # Fair the low rings around the leg, including the turned hem.
    # Leave the original fork and the shared crotch seam untouched.
    for start in (0,7931):
        for first,levels in ((start,24),(start+7777,2)):
            p=v[first:first+77*levels].reshape(levels,77,3)
            weight=ease((-p[:,:,1]-1370.)/95.)
            around=gaussian_filter1d(p[:,:76,:],1.04,axis=1,mode='wrap')
            around=np.concatenate((around,around[:,:1]),axis=1)
            if levels>2:
                along=gaussian_filter1d(around,1.03,axis=0,mode='nearest')
                along[0]=around[0]
                around=along
            fair=.76-.37*ease((p[:,:,1]+1491.)/36.)
            p[:]+=fair[:,:,None]*weight[:,:,None]*(around-p)
        # Flatten the back break in the local frame of each shoe. The
        # gradual crosswise ridge falls towards the inside of the heel.
        side=-1 if start==0 else 1
        cx,cz,yaw=(-92.715,-117.546,-.204) if side<0 else (106.319,-72.56,.113)
        q=v[start:start+7777].reshape(101,77,3)[:27]
        angle=np.linspace(0,2*np.pi,77)[None,:]
        back=-np.sin(angle)
        across=-np.cos(angle)
        h=q[:,:,1]+1589.379602
        rear=ease((back+.22)/.64)
        row=np.arange(len(q))[:,None]
        alpha=rear*(1.-ease((row-13.)/12.))
        y0=10.+6.7*back+3.5*across*side
        q[:,:,1]+=rear*(y0-h[:1])*(1.-ease(row/10.))
        q[:,:,1]+=2.15*ease((-back-.35)/.37)*(1.-ease(row/8.))
        h=q[:,:,1]+1589.379602
        w=np.sin(yaw);c=np.cos(yaw)
        a=across*side*77.
        fold=8.8*roll(h-92.+.49*a+10.*side,31.)-5.6*roll(h-157.-.33*a,35.)
        breadth=76.+13.*ease((h-12.)/149.)+.43*fold
        depth=78.+18.*ease((h-13.)/161.)+fold
        ax=across*side*breadth
        az=-back*depth+7.*across**2
        q[:,:,0]+=alpha*(cx+ax*c+az*w-q[:,:,0])
        q[:,:,2]+=alpha*(cz-ax*w+az*c-q[:,:,2])
        cuff=v[start+7777:start+7931].reshape(2,77,3)
        cuff[0]=q[0]
        cuff[1]=.54*q[0]+.46*q[1]
        cuff[1,:,1]+=.65
        for dim,center in ((0,cx),(2,cz)):
            cuff[1,:,dim]+=.006*(center-cuff[1,:,dim])
        # Keep the two separate cords seated on the same deformed panels.
        first=0 if start==0 else 1296
        seam=trim[first:first+606].reshape(101,6,3)
        seam[:27]+=(q[:,38]-seam[:27].mean(1))[:,None,:]*(1.-ease((row-20.)/6.))[:,:,None]
        cord=trim[first+606:first+1068].reshape(77,6,3)
        cord[:]+=(q[0]-cord.mean(1))[:,None,:]
    return v
beads,thread,thread_axis=string_beads()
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
        if tag in (5,7):
            orient_shoes(v,tri,tag)
            local=b[ids].astype(float)
            v,tone=leather(v,local,tone,tag)
            # Curved grain along each last. The leather and rubber
            # don't use the wrapped trouser coordinates.
            xx,yy,zz=local.T
            theta=.084+.013*np.sign(xx)
            across=(abs(xx)-106.)*np.cos(theta)-(zz+14.)*np.sin(theta)
            along=(abs(xx)-106.)*np.sin(theta)+(zz+14.)*np.cos(theta)-14.
            tex=np.c_[across+.29*yy,along+.18*yy]
        if tag==3:
            v,tri,tex,tone=refine_skin(v,b[ids],tri,tex,tone)
            if name.startswith('Left '):
                # Finger-width shadow maps miss the bead contacts. Bake
                # only a millimetric occlusion lobe under each sphere.
                clearance=cKDTree(thread).query(v)[0]-beads['777576'][1]
                assert clearance.min()>0.
                tone*=1.-.43*bell(clearance,1.83)
            depth=ease((-v[:,1]-701.)/47.)
            v[:,0]-=np.sign(v[:,0])*depth*5.7
            v[:,2]-=depth*3.
            v=sculpt_hand(v,tri,tex)
            sculpt_nails(v,tri,tex)
            v=arms[np.sign(v[:,0].mean())].pose(v)
        if name.endswith('hardware'):
            v[:,1]-=8.15
            v[:,2]+=.61
        if tag==6 and name.endswith('plain'):v,tri,tex,tone=fold_band(v,tri,tex,tone)
        if tag==4:
            v,tone=drape(v,b[ids].astype(float),tone)
            if name.endswith('plain'):
                relax_leg(v,tex,tone)
            if 'pocket' in name:
                v,tri,tex,tone=relaxed_pocket(v,tri,tex,tone)
                bags.append(v[tri])
            if name.endswith('plain'):
                v=soften_hems(v)
                dataTrim=np.c_[trim,normals(trim,trimTri),trimTex,trimTone,np.full(len(trim),4),np.zeros(len(trim))].astype('<f4')
                records[trimIndex]=struct.pack('<4I',5,len(trim),trimTri.size,0)+dataTrim.tobytes()+trimTri.astype('<u2').tobytes()
                cloth[0]=trim[trimTri]
                v,tri,tex,tone=fly_facing(v,tri,tex,tone)
            if name.endswith('stitches'):
                trim=v; trimIndex=len(records); trimTri=tri; trimTex=tex; trimTone=tone
                # Existing fly cord is now recessed inside the placket.
                fly=(abs(v[:,0])<24.)&(v[:,1]>-785.)&(v[:,2]>-36.)
                v[fly,2]-=2.7
            if name.endswith(('plain','stitches')):cloth.append(v[tri])
        if tag==5:shoes.append(v[tri])
        if tag==3:armTriangles.append(tri)
        if name.startswith('手链'):
            v,tri,tex,tone,n=bead_mesh(name.split()[-1],tone.mean())
            v=arms[1].pose(v)
            n=n@arms[1].arm.T
        else:n=normals(v,tri)
        if tag==3:tone*=contact_visibility(v,n)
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
hands=[];sleeves=[];waist=[];armComponents=[]
for side,arm in enumerate(surfaces[3]):
    # Test the whole hand from the outside. The empty pocket and the
    # outer leg must both lie medial to all projected skin samples.
    distal=arm[arm[:,1]<-707.]
    sideSign=2*side-1
    outer=np.vstack((bags[side],*cloth))
    outer=outer[sideSign*outer[:,:,0].mean(axis=1)>0]
    distances=depth_gap(distal,outer,[sideSign,0,0])
    hands.append(float(-distances.max()))
    indices=armTriangles[side]
    graph=coo_matrix((np.ones(indices.size),(indices.ravel(),np.roll(indices,1,axis=1).ravel())),shape=(len(arm),)*2).tocsr()
    armComponents.append(csgraph.connected_components(graph,directed=False,return_labels=False))
    wrist=arms[sideSign].wrist
    tip=distal[distal[:,1].argmin()]
    assert abs(np.linalg.norm(tip-wrist)-162.3)<1.2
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
print('hand-to-trouser lateral gap',hands,'sleeves',sleeves,'waist',waist)
assert min(hands)>2 and min(sleeves)>1 and min(waist)>8
assert armComponents==[1,1]
assert 1.<cuffToFloor<12. and .5<hemToShoe<5.

joints={k:coords(v).round(3).tolist() for k,v in src['joints'].items()}
for side,label in ((-1,'Right'),(1,'Left')):
    joints[label+'Hand']=arms[side].wrist.round(3).tolist()
report=dict(count=len(records),parts=parts,units='mm',floorY=min(floor),feetY=floor,
            eyeToFloor=-min(floor),scalpHeight=float(scalp-min(floor)),nominalHeight=src['height'],
            handTransform={label:arms[side].metadata() for side,label in ((-1,'Right'),(1,'Left'))},
            lateralHandClearance=hands,armComponents=armComponents,sampledSleeveClearance=sleeves,
            cuffToFloor=cuffToFloor,hemAboveShoe=hemToShoe,
            waistOverlap=waist,joints=joints,stance='Relaxed arms, thumbs forward, loose fingers beside thighs, staggered feet, flat heels')
# Nominal cast height and actual occupied extent use different frames.
# The latter includes the current desktop guide knots if already baked.
hair=root/'lin17/studio/groom.bin'
if hair.exists():
    with hair.open('rb') as f:
        magic,n,m,_=struct.unpack('<4sIII',f.read(16))
        if magic==b'BOB6':
            top=max(float(np.fromfile(f,'<i2',cnt*k*4).reshape(-1,4)[:,1].max())/64
                    for cnt,k in ((n,19),(m,41)))
            report['guideTopY']=top
            report['guideToGround']=top-min(floor)
output=d/'lower.bin'
payload=b''.join(records)
if not output.exists() or output.read_bytes()!=payload:output.write_bytes(payload)
(d/'lower.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print(report)
