"""Bake the standing rig into the shirt's CLD1 rest frame, in millimetres."""
import json,struct
from pathlib import Path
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

    # Relaxed fronts hang from two shallow pleats. The inward knee and
    # bias at the ankle displace their paths without repeating a sine wave.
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
    # A softer outer silhouette on the supporting calf. Narrow the
    # bottom ring and let the surplus length settle on the instep.
    crest=bell(h-227.,171.)*9.4+bell(h-527.,171.)*2.6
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
    pull=stack+vamp
    outside=ease((a-94.)/77.)
    dxFold=radial*(.55*pull+calf-(16.+5.*outside)*heel)
    dzFold=depth*(pull+calf*.65-6.*heel)+back*16.*heel
    v[:,0]+=s*dxFold*release
    v[:,2]+=dzFold*release+hangs
    v[:,1]-=(settle*rest+6.85*front*overShoe*unload)/1.035
    # Keep two facing inseams apart even at the peaks of soft folds.
    along=ease((747.-h)/113.)*(1.-ease((a-31.)/39.))
    low=1.85+6.6*ease((h-104.)/184.)
    dist=v[:,0]*s-low
    v[:,0]+=s*along*.5*(np.hypot(dist,6.6)-dist)

    # Bridge the two fronts at the fork. The welt and loaded pockets
    # stay in their posed locations. Tension falls toward the inseam.
    join=ease((h-768.)/78.)*ease((976.-h)/37.)*ease((z-11.)/48.)
    zDelta=join*(16.8*bell(a,49.)*bell(h-857.,65.)
                +.94*bell(a,12.)-2.2*bell(a-28.,6.8))
    fan=roll(h-780.-.47*a,25.)*3.8*ease((h-703.)/52.)
    v[:,2]+=zDelta+fan*bell(a-44.,38.)*front
    tone*=1.+.017*np.minimum(pull+hangs,0.)-.19*rest*heel
    tone*=1.-.17*join*bell(a-31.,7.8)-.12*bell(h-64.,68.)*front
    return v,tone
def pocket(v,tri,tex,tone):
    # A single continuous strip turns from the front into a deep dark
    # facing. Independent coincident trims split when the palm loads it.
    n=41
    base=31*n
    s=np.sign(v[:,0].mean())
    g=v[:base].reshape(31,n,3).copy()
    tc=tex[:base].reshape(31,n,2)
    ao=tone[:base].reshape(31,n).copy()
    u=np.linspace(0,1,n)
    w=np.linspace(0,1,31)[:,None]
    def blend(q):return gaussian_filter1d(q,1.43,axis=1,mode='nearest')
    opening=ease((w-.44)/.56)
    ends=ease(u/.1)*ease((1.-u)/.13)
    g+=((.31+.65*opening)*ends)[:,:,None]*(blend(g)-g)
    # Face the opening diagonally across the wrist. Ease the cloth over
    # the web of the thumb while preserving the seat and pocket corners.
    load=bell(u-.56,.216)
    radial=unit(np.column_stack((s*np.sin(1.72*u+.22),0.*u,np.cos(1.72*u+.22))))
    g+=radial[None,:,:]*(ends*opening*(5.3*load-1.95*bell(u-.81,.15)))[:,:,None]
    g[:,:,1]+=opening*(8.1*load-1.9*bell(u-.73,.16))
    g[:,:,2]+=opening*6.4*load
    ao[:]=np.minimum(1.06,ao)
    # Follow the final course into the welt without an exposed cut end.
    g[-2]+=radial*ends[:,None]*.8
    ao[-3]*=.79;ao[-2]*=.89;ao[-1]*=.91
    a=np.linspace(0.,np.pi,8)[1:,None]
    top=g[-1]
    taper=.34+.66*ends[None,:]
    edge=top[None]+radial[None]*((np.cos(a)-1)*2.3*taper)[:,:,None]
    edge[:,:,1]+=2.2*np.sin(a)*taper
    leaf=edge[-1:]+radial[None]*(-4.*taper)[:,:,None]
    leaf[:,:,1]-=12.
    g=np.vstack((g,edge,leaf))
    ao=np.vstack((ao,ao[-1:]*(.71+.29*np.cos(a)),ao[-1:]*.26))
    tc=np.vstack((tc,tc[-1:]+np.stack((np.zeros_like(edge[:,:,0]),edge[:,:,1]-top[:,1]),axis=-1),tc[-1:]-[0,11]))
    i=np.arange((len(g)-1)*n).reshape(-1,n)[:,:-1].ravel()
    faces=np.vstack((np.c_[i,i+1,i+n],np.c_[i+n,i+1,i+n+1]))
    if s<0:faces=faces[:,::-1]
    return g.reshape(-1,3),faces,tc.reshape(-1,2),ao.ravel()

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
            p[:]+=.76*weight[:,:,None]*(around-p)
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
            v,tone=leather(v,b[ids].astype(float),tone,tag)
        if tag==3:
            depth=ease((-v[:,1]-701.)/47.)
            v[:,0]-=np.sign(v[:,0])*depth*5.7
            v[:,2]-=depth*3.
            tone*=1.-.953*ease((-v[:,1]-697.)/52.)
        if name.endswith('hardware'):
            v[:,1]-=8.15
            v[:,2]+=.61
        if tag==6 and name.endswith('plain'):v,tri,tex,tone=fold_band(v,tri,tex,tone)
        if tag==4:
            v,tone=drape(v,b[ids].astype(float),tone)
            if 'pocket' in name:
                v,tri,tex,tone=pocket(v,tri,tex,tone)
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
