"""Lin Xu. Make two original CLD1 eye parts and a four-tile optical atlas.

All measurements are in the fitted head's rest frame in millimetres.
If the offline fit is absent, decode the project's quantised Lin Xu profile.
Neither path requires a photograph or third-party actor data.
"""
from pathlib import Path
import struct
import zlib
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = np.array([0.,21.,68.])
RADIUS = 14.6
LOOP = np.array([555,558,561,562,609,1039,1038,1037,1036,1035,1034,1033,1032,
                 1031,1030,1028,1029,1040,1043,1041,1042,432,433,1027,1026,
                 1025,1024,1023,1022,1021,1020,1019,1018,1017,1016,620,545,546,549,552])


def unit(p):
    return p / np.maximum(np.linalg.norm(p,axis=-1,keepdims=True), 1e-12)


def packet(f,kind,chunks):
    count=0
    shapes={}
    verts=[]
    faces=[]
    for v,indices,morphs in chunks:
        assert v.shape[1]==11 and np.isfinite(v).all()
        assert indices.min()>=0 and indices.max()<len(v)
        verts.append(v)
        faces.append(indices.ravel()+count)
        for name,delta in morphs.items():
            d=np.rint(delta*512).astype('i4')
            ids=np.flatnonzero(np.any(d!=0,axis=1))
            if len(ids):
                assert abs(d).max()<32768
                shapes.setdefault(name,[]).append(np.column_stack((ids+count,d[ids])))
        count+=len(v)
    verts=np.concatenate(verts)
    ix=np.concatenate(faces)
    assert count<65536 and len(ix)%3==0
    f.write(struct.pack('<4I',kind,count,len(ix),len(shapes)))
    verts.astype('<f4').tofile(f)
    ix.astype('<u2').tofile(f)
    for name,pairs in shapes.items():
        rows=np.concatenate(pairs)
        assert np.all(np.diff(rows[:,0])>0)
        f.write(struct.pack('<32sI',name.encode('ascii'),len(rows)))
        rows.astype('<u2').tofile(f)
    print('eye part',kind,count,len(ix)//3,list(shapes))


def shell_depth(r):
    sphere=np.sqrt(np.maximum(0.,RADIUS**2-r*r))
    cap=16.22-.076*r*r
    return np.maximum(sphere,cap)+np.maximum(0.,.32-np.abs(cap-sphere))**2/1.28


def globe(center,scale):
    # Dense sampling around the limbus. Keep a single shared corneal apex.
    around=96
    phi=np.arange(around)*2*np.pi/around
    radial=np.r_[np.linspace(.45,4.8,11),np.linspace(5,7.1,11),np.linspace(7.5,10,6)]
    theta=np.linspace(np.arcsin(10/RADIUS),2.17,20)[1:]
    r=np.r_[radial,RADIUS*np.sin(theta)]
    z=np.r_[shell_depth(radial),RADIUS*np.cos(theta)]
    angles=np.r_[np.arctan((shell_depth(radial-.001)-shell_depth(radial+.001))*500),theta]
    def ring(x,y,pole):
        p=np.stack([x[:,None]*np.cos(phi),x[:,None]*np.sin(phi),np.broadcast_to(y[:,None],(len(y),around))],axis=-1)
        return np.vstack(([0.,0.,pole],p.reshape(-1,3)))
    v=ring(r,z,16.22)*scale+center
    n=ring(np.sin(angles),np.cos(angles),1.)
    attrs=np.column_stack((v,n,n[:,:2],np.ones(len(v)),np.zeros(len(v)),np.ones(len(v))))
    ix=[]
    for i in range(around):
        j=(i+1)%around
        ix.append([0,1+i,1+j])
        for k in range(len(r)-1):
            u,w=1+k*around+i,1+k*around+j
            ix.extend([[u,u+around,w+around],[u,w+around,w]])
    return attrs,np.array(ix),{}


def film(mesh,side,wet):
    # Use homologous abscissae on both moving rims. The inner and outer
    # canthi are shared exactly. Tear highlights never come from the skin.
    code='r' if side==0 else 'l'
    ring=LOOP+(6128 if side==0 else 0)
    steps=65
    width=7 if wet else 9
    u=np.linspace(0,1,steps)
    v=np.linspace(0,1,width)
    uu,vv=np.meshgrid(u,v,indexing='ij')
    eyes=mesh['eye'][side]
    def path(indices,key,shift):
        bind=mesh['v'][indices]
        length=np.r_[0,np.cumsum(np.linalg.norm(np.diff(bind,axis=0),axis=1))]
        q=mesh[key][indices].copy()
        # Fit to the reopened rest opening. The blink target already
        # meets the opposite lid, so keep its coordinates untouched.
        arc=length/length[-1]
        if key!='blink':
            q[:,1]+=shift*np.sin(np.pi*arc)**.75
        from profiles import canthus
        rest=bind-ORIGIN
        fitted=rest.copy()
        canthus(fitted)
        q+=fitted-rest
        return np.stack([np.interp(u,arc,a) for a in q.T],axis=1)
    def surface(key):
        upper=path(ring[:21],key,.64)
        lower=path(ring[(-np.arange(21))%40],key,-.36)
        span=np.maximum(0.,upper[:,1]-lower[:,1])
        if wet:
            pos=np.broadcast_to(lower[:,None,:],(steps,width,3)).copy()
            inner=np.exp(-((u-.105)/.081)**2)
            taper=np.sin(np.pi*u)**.65
            w=np.minimum(span*.56,taper*.56+inner*1.28)
            pos[:,:,1]+=w[:,None]*(vv-.20)
            pos[:,:,2]+=taper[:,None]*(.059+.126*np.sin(np.pi*vv))+.055
            pos[:,:,2]+=inner[:,None]*.31*np.sin(np.pi*vv)
        else:
            pos=upper[:,None,:]*(1-vv[:,:,None])+lower[:,None,:]*vv[:,:,None]
            pos[:,:,2]+=.8*np.sin(np.pi*vv)*np.minimum(1.,span[:,None]/6)
        return (pos-ORIGIN).reshape(-1,3)
    pos=surface('v')
    normals=unit(pos-(eyes-ORIGIN))
    kind=7 if wet else 5
    # CLD1's reader stores rest x,y in static ao,v for kind 7.
    U=(.13354 if side==0 else .38305)+(.0281 if side==0 else .0317)*vv.ravel() if wet else 1-uu.ravel()
    attrs=np.column_stack((pos,normals,U,vv.ravel(),np.ones(len(pos)),np.full(len(pos),kind),np.ones(len(pos))))
    idx=[]
    for a in range(steps-1):
        for b in range(width-1):
            h=a*width+b
            idx.extend([[h,h+width,h+1],[h+1,h+width,h+width+1]])
    flip=bool(side)!=wet
    return attrs,np.array(idx)[:,::-1 if flip else 1],{
        'eyes_closed_'+code:surface('blink')-pos,
        'lip_corner_puller_'+code:surface('smile')-pos,
    }


def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)


def atlas():
    # Pigment only, never directional lighting or baked pupil highlights.
    size=512
    t=(np.arange(size)+.5)/size*2-1
    x,y=np.meshgrid(t,-t)
    rng=np.random.default_rng(7122)
    def iris(side):
        r=np.hypot(x,y)*6.5
        phi=np.arctan2(y,x)+side*.637
        # Irregular collarette and a slightly scalloped outer stroma.
        r+=.033*np.sin(phi*17)+.017*np.cos(phi*29+side)+.012*np.sin(phi*61)
        along=(r-1.93)/3.44
        warp=phi+.02*np.sin(phi*15+2*along)+.012*np.cos(37*phi-3*along)
        fibres=np.zeros_like(phi)
        for k in [22,33,51,72,98,111,143,212,247,301]:
            fibres+=np.sin(k*warp+rng.uniform(0,6.28)+along*rng.uniform(-2,2))
        collar=np.exp(-((along-.23-.049*np.sin(17*phi)-.046*np.cos(33*warp))/.102)**2)
        crypt=np.maximum(0,np.cos(24*warp)+.42*np.sin(16*phi)+.19*np.cos(77*warp))
        band=np.sin(7.75*r+.74*np.sin(phi*7))*.62
        sector=.064*np.cos(7*phi+side)+.04*np.sin(13*phi+1.3*along)
        tone=1.+sector+.054*fibres+.176*collar-.24*crypt*np.exp(-7*(along-.4)**2)+.06*band
        tone*=1-.35*smooth(4.35,5.36,r)
        albedo=np.array([66.+2*side,44.+side,32.])*tone[:,:,None]
        albedo+=np.array([4.,1.,.4])*np.exp(-8*along[:,:,None]**2)
        albedo+=rng.normal(0.,2.8,(size,size,1))
        k=smooth(1.76,1.97,r)[:,:,None]
        return albedo*k+np.array([14.,12.,12.])*(1.-k)
    tint=smooth(.16,.86,np.abs(x))*.62+smooth(.26,.85,np.abs(y))*.32
    white=np.array([177.,173.,172.])-tint[:,:,None]*[5.,34.,38.]
    white+=rng.normal(0.,1.6,(size,size,1))
    for i in range(43):
        side=(-1)**i
        a=rng.uniform(-.76,.76)
        h=side*x
        path=a+.023*np.cos(22*h+i)+.007*np.cos(75*h+3*i)+.003*np.sin(108*y+7*i)
        trace=np.exp(-((y-path)/rng.uniform(.002,.006))**2)*smooth(rng.uniform(.33,.65),.92,h)
        white-=trace[:,:,None]*[3.,34.,23.]
    # Environment quadrant receives only low-level neutral fill. The shader
    # evaluates studio flash incidence from the actual moving eye normals.
    env=np.full_like(white,3.)
    tex=np.vstack((np.hstack((iris(0),iris(1))),np.hstack((white,env))))
    target=ROOT/'lin17/studio/textures/eye.avif'
    Image.fromarray(np.clip(np.rint(tex),0,255).astype('u1')).save(target,quality=93,subsampling='4:4:4',speed=6)
    assert Image.open(target).size==(1024,1024)


def fitted_head():
    full=ROOT/'head16/sh0.npz'
    if full.exists():
        return np.load(full)
    # Quantisation tolerance is 0.005 mm per coordinate or morph delta.
    rel=Path('characters/r11/profile-0.bin')
    path=next(p for p in (ROOT/rel,ROOT/'repo'/rel,ROOT/'profile-0.bin') if p.exists())
    buf=zlib.decompress(path.read_bytes())
    header=np.frombuffer(buf,dtype='<f4',count=8)
    assert header[7]==13 and len(buf)==32+12466*22
    rest,blink,smile=np.frombuffer(buf,dtype='<i2',offset=32,count=9*12466).reshape(3,-1,3)/100.
    return dict(v=rest,blink=rest+blink,smile=rest+smile,scale=header[6],eye=header[:6].reshape(2,3))


if __name__=='__main__':
    m=fitted_head()
    (ROOT/'data17').mkdir(exist_ok=True)
    (ROOT/'lin17/studio/textures').mkdir(exist_ok=True,parents=True)
    with (ROOT/'data17/eyes.bin').open('wb') as output:
        packet(output,1,[globe(c-ORIGIN,float(m['scale'])) for c in m['eye']])
        packet(output,2,[film(m,s,wet) for wet in [False,True] for s in [0,1]])
    atlas()
