"""Lin Xu's asymmetric parted cut. Offline controls in head-local millimetres.

Build the two spline-knot streams for studio/pack-runtime.mjs. Both use
the same roots, guide interpolation, pigment seed, taper and ordering.
"""
from pathlib import Path
import struct
import zlib
import numpy as np
from scipy.interpolate import CubicSpline, LinearNDInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates

R = np.random.default_rng(1261817)
P = Path(__file__).resolve().parent.parent
OUT = P / 'lin17/studio'
def read_scalp():
    # A fitted surface is the only external input. The 0.01 mm quantized
    # control cage can regenerate the cut without photographs.
    exact=P / 'head16/sh0.npz'
    if exact.is_file():
        return np.load(exact)['v']
    for prefix in (P/'repo',P):
        profile=prefix/'characters/r11/profile-0.bin'
        if profile.is_file():
            raw=zlib.decompress(profile.read_bytes())
            if len(raw)!=32+12466*22 or struct.unpack_from('<f',raw,28)[0]!=13:
                raise ValueError('Unsupported control cage')
            return np.frombuffer(raw,dtype='<i2',offset=32,count=12466*3).reshape(-1,3)*.01
    raise FileNotFoundError('Need either head16/sh0.npz or characters/r11/profile-0.bin')
HEAD=read_scalp()
CENTER = np.array([0., 28., 0.])
O = np.array([0.,21.,68.])
tau = np.pi*2
def sat(t):
    return np.clip(t,0,1)
def step(t):
    t=sat(t)
    return t*t*(3-2*t)
def line(a):
    return np.interp(np.abs(a),[0,.41,.72,.98,1.12,1.21,1.33,1.50,1.70,1.84,2.03,2.28,2.62,2.88,3.142],[82,79,69,47,28,15,28,34,35,23,-2,-15,-25,-32,-28])
def angles(pos):
    x,y,z=np.moveaxis(pos,-1,0)
    return np.arctan2(x,z),np.arctan2(y,np.hypot(x,z))
def direction(a,e):
    return np.stack([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],axis=-1)

# Interpolate an unwrapped radial field of the actual temple, mastoid and
# occiput. Ignore the protruding helices. Azimuth wraps across the nape.
def make_field():
    p=HEAD[(HEAD[:,1]>-88)&(np.abs(HEAD[:,0])<70.4)]-CENTER
    a,e=angles(p)
    az=np.concatenate([a-tau,a,a+tau])
    el=np.tile(e,3)
    r=np.tile(np.linalg.norm(p,axis=-1),3)
    az=np.r_[az,np.linspace(-tau,tau,145)]
    el=np.r_[el,np.full(145,np.pi*.5)]
    r=np.r_[r,np.full(145,92.25)]
    grid=np.mgrid[-np.pi:np.pi:361j,-np.pi*.5:np.pi*.5:181j]
    dist=LinearNDInterpolator(np.c_[az,el],r,fill_value=85.)(*grid)
    return gaussian_filter(dist,1.7,mode=('wrap','nearest'))
FIELD=make_field()
def radius(a,e):
    return map_coordinates(FIELD,[a*180/np.pi+180,e*180/np.pi+90],order=1,mode='nearest')
def shell(a,e,offset=0):
    return CENTER+(radius(a,e)+offset)[...,None]*direction(a,e)
def normal(p):
    return p/np.maximum(.0001,np.linalg.norm(p,axis=-1,keepdims=True))
def support(p,t):
    delta=p-CENTER
    a,e=angles(delta)
    dist=np.linalg.norm(delta,axis=-1)
    floor=radius(a,e)
    lift=step(t/.155)
    dst=np.maximum(dist,floor+.75)
    dst=(floor-1.6)*(1-lift)+dst*lift
    return CENTER+normal(delta)*dst[...,None]
def N(n):
    return np.clip(R.normal(size=(n,1)),-2.12,2.12)
def V(n):
    return np.clip(R.normal(size=(n,1,3)),-2.2,2.2)
def u(n):
    return R.random((n,1))
def family(n,m):
    # Sub-lock displacements are shared by a changing number of followers.
    return np.repeat(np.clip(R.normal(size=((n+m-1)//m,1)),-2,2),m,axis=0)[:n]

# The swept part above his left brow splits into a long downstroke on
# camera left and a shorter relaxed fold that clears the opposite temple.
# Each guide has a family width, a weight, and its own comb path.
FORE=[
(11,9,[(12,111,-5),(3,135,11),(-25,137,41),(-55,105,63),(-80,68,50),(-83,41,19)]),
(9,6,[(19,112,9),(9,136,29),(-13,126,62),(-48,87,82),(-68,69,70),(-82,52,45)]),
(12,11,[(20,105,10),(7,131,40),(-13,108,78),(-33,76,94),(-65,53,75),(-81,44,46)]),
(9,8,[(18,101,28),(13,115,60),(-8,94,86),(-41,77,93),(-64,47,78),(-74,35,53)]),
(8,7,[(11,98,35),(10,101,73),(-11,74,93),(-38,54,93),(-59,43,78),(-71,27,55)]),
(7,6,[(21,103,35),(19,107,65),(7,72,94),(-16,50,91),(-37,41,86),(-56,36,74)]),
(5,4,[(16,90,44),(15,96,74),(-10,62,94),(-29,52,89),(-43,43,85),(-53,39,74)]),
(5,2.6,[(17,89,44),(19,88,76),(8,66,89),(-4,46,89),(-19,34,85),(-34,31,79)]),
(4,.54,[(25,90,29),(23,93,67),(15,57,92),(1,34,88),(-14,27,84)]),
(2.8,.21,[(16,87,45),(21,78,75),(14,54,85),(6,34,85),(-4,26,84)]),
(3.1,.52,[(19,94,35),(23,72,79),(24,53,85),(25,40,83),(20,32,80)]),
(4,.66,[(24,94,36),(29,81,73),(32,68,87),(45,52,83),(63,47,67)]),
(7,5,[(24,100,22),(35,109,56),(45,79,78),(61,61,70),(74,45,48),(78,35,33)]),
(9,7,[(22,109,12),(45,117,40),(63,94,56),(75,79,47),(84,56,27),(80,40,9)]),
(8,5,[(22,104,-10),(39,126,13),(62,113,45),(77,82,45),(83,58,23),(79,38,7)]),
(7,5,[(17,112,-5),(34,125,37),(53,96,69),(60,71,70),(66,52,63),(78,43,36)]),
(9,6,[(8,112,-22),(-8,129,10),(-50,119,28),(-73,95,35),(-87,57,9),(-82,39,-3)]),
(8,4,[(20,106,-10),(-6,131,6),(-44,133,38),(-76,90,55),(-87,53,45)]),
(6,3,[(15,112,-11),(21,134,14),(-7,137,36),(-32,124,62),(-54,97,76)]),
(5,2,[(12,112,-18),(37,134,-10),(66,105,6),(77,88,24),(82,65,21)]),
# Counter-flow locks cross the fringe at a shallower angle, with lifted tips.
(5,2,[(25,98,36),(28,100,63),(9,77,96),(-17,56,102),(-49,51,90),(-73,59,67)]),
(4,2,[(12,108,8),(-8,127,60),(-34,97,91),(-64,83,78),(-85,75,47),(-93,69,23)]),
(4,2,[(18,109,9),(5,126,52),(-23,109,84),(-53,96,84),(-80,91,56)]),
(3,1,[(19,99,28),(8,100,69),(-7,69,96),(-28,49,98),(-63,43,78)]),
(3,1,[(21,99,28),(43,97,72),(60,74,78),(74,68,65),(87,69,41)]),
(5,2,[(19,102,-2),(37,131,13),(66,107,58),(80,76,59),(82,57,38)]),
(4,1.2,[(13,103,44),(10,103,74),(6,78,92),(-3,55,97),(-13,39,91),(-31,27,85)]),
(3,.75,[(22,96,31),(20,84,72),(15,63,88),(8,39,88),(-4,28,84)]),
(3,.36,[(21,98,32),(19,76,78),(16,57,85),(13,39,85),(8,29,82)]),
(4,2.8,[(26,97,34),(16,103,71),(-15,96,103),(-50,75,97),(-78,69,69),(-90,82,48)]),
(3.7,2,[(15,104,36),(27,112,68),(9,104,98),(-34,88,102),(-68,80,84),(-85,65,47)]),
(4.7,3,[(19,96,34),(7,91,79),(-6,69,103),(-34,58,103),(-63,47,87),(-74,34,61)]),
(3.6,2,[(6,106,10),(-24,129,46),(-47,120,73),(-64,99,90),(-88,89,48)]),
(5,4,[(22,108,-8),(7,145,15),(-23,139,47),(-49,100,81),(-80,68,56)]),
(4,3,[(20,112,-8),(42,129,22),(64,110,59),(72,93,74),(92,85,35)]),
# The whorl divides into diagonal locks which cross the straighter
# supporting layer. The last knots tuck into it above the hairline.
(7,5,[(-25,109,-28),(-33,115,-70),(-40,73,-98),(-16,45,-103),(13,29,-95),(34,9,-84)]),
(8,6,[(15,109,-26),(37,111,-70),(40,78,-97),(17,56,-104),(-25,34,-99),(-46,3,-72)]),
(5,3,[(5,103,-27),(12,103,-81),(9,71,-104),(-17,51,-105),(-37,26,-87),(-40,-2,-71)]),
(7,6,[(-4,107,-31),(-29,125,-51),(-59,95,-79),(-72,72,-71),(-53,34,-84),(-39,18,-82)]),
(7,5,[(18,107,-39),(45,113,-65),(68,91,-73),(73,60,-70),(62,36,-80),(29,15,-90)]),
(5,5,[(3,108,-31),(18,120,-67),(15,91,-101),(-3,66,-109),(-23,39,-97),(-22,19,-88)]),
(6,4,[(-42,92,-32),(-71,83,-66),(-84,64,-52),(-68,40,-71),(-43,19,-83),(-5,0,-79)]),
(5,4,[(12,106,-23),(52,105,-57),(81,80,-54),(89,61,-24),(81,44,-26),(66,34,-55)])]
def fringe(n,t,wisp):
    out=[]
    weights=np.array([v[1] for v in FORE])
    groups=R.multinomial(n,weights/weights.sum())
    for (width,_,knots),m in zip(FORE,groups):
        if not m:continue
        path=CubicSpline(np.linspace(0,1,len(knots)),knots,bc_type='natural')
        length=1+(.079*family(m,33)+.036*N(m))*(1.25 if wisp else 1.)
        k=np.minimum(1.092,t*length)
        guide=path(k)
        tangent=normal(path(k,1))
        across=normal(np.cross(normal(guide-CENTER),tangent))
        up=normal(np.cross(tangent,across))
        warp=family(m,33)*.5+N(m)*.22
        phase=tau*family(m,57)
        wave=np.sin(phase+8*t)*.38*np.sin(t*np.pi*.76)
        shoulder=width*(warp*(1.30-.65*t)+wave+.069*np.sin(t*11+tau*u(m)))
        depth=width*(.30*family(m,57)+.13*N(m)+.26*np.sin(9*t+phase))
        guide+=across*shoulder[...,None]+up*depth[...,None]
        guide+=V(m)*[9,2,7]*(1-t[...,None])**2
        if wisp:
            guide+=normal(guide-CENTER)*((2+12*u(m)**2)*np.sin(np.pi*t)**1.3)[...,None]
            guide+=V(m)*np.sin(12*t+tau*u(m))[...,None]*t[...,None]*1.56
        out.append(support(guide,t))
    return np.concatenate(out)

def fall(n,t,wisp,layer):
    # Root flow uses azimuth and elevation. Short support hairs follow
    # the skull, longer locks sweep around it and converge at the nape.
    if layer=='back': start=1.81+u(n)*(np.pi-1.81)
    elif layer=='temple': start=.99+u(n)*1.08
    elif layer=='whorl':start=1.23+u(n)*1.94
    else:start=u(n)*np.pi
    sign=np.where(u(n)>.5,1,-1)
    a=start*sign
    h=line(a)
    e0=np.arctan2(h-28,66.+10*np.cos(a)**2)
    elev=e0+(1.46-e0)*(u(n)**1.15)
    if layer=='whorl':
        elev=1.08+.48*u(n)
    # Different families break up the skyline above the ear and taper
    # in soft V shapes down the centre and both wings of the neckline.
    r=np.abs(a)
    hairline=np.interp(r,[0,.4,.8,.99,1.15,1.2,1.34,1.49,1.71,1.91,2.11,2.3,2.47,2.69,2.92,3.145],
          [43,42,39,25,4,2,17,25,26,5,-19,-39,-48,-52,-49,-58])
    hairline+=4.6*np.sin(14*a)+3.5*np.cos(22*a)+2.7*N(n)
    hairline+=step((r-2.2)/.45)*(1.5*np.sin(37*a)+1.4*np.cos(57*a)+.7)
    reach=np.arctan2(hairline-28,np.interp(r,[0,1.8,2.25,2.5,3.15],[78,69,66,64,65]))
    if layer=='whorl': length=1.23+.29*N(n)
    elif layer=='back': length=.94+.20*N(n)
    elif layer=='temple': length=.71+.17*N(n)
    else:length=.43+.15*N(n)
    eend=np.maximum(elev-length,np.minimum(elev-.158,reach))
    front=1-step((r-.76)/.43)
    rear=step((r-1.85)/.58)
    side=step((r-.9)/.3)*(1-step((r-1.36)/.33))
    swing=(.055+.135*u(n))*sign*(1-rear)-.04*side*sign+.074*N(n)+rear*.086
    swing+=front*np.where(a<.3,-.21,.27)
    if layer=='whorl':swing+=.62-.24*sign
    # Lock ends should not fold over the ear.
    under=step((1.13-elev)/.96)
    swing*=1-.76*under*side
    e=elev+(eend-elev)*t
    aval=a+swing*t+.067*np.sin(4*t+4*a)*np.sin(t*np.pi)
    aval+=.026*np.sin(8*t+17*a+3*elev)*t+.016*N(n)*np.sin(t*np.pi*2)
    # Group flows into slightly converging clumps above the ear
    # and across the lower occiput. Lock position depends on the root.
    phase=17*a+3*np.sin(elev*5+2*a)
    curl=.125*np.sin(5*t+phase)+.075*np.sin(8*t+9*a-4*elev)
    aval+=curl*step(t/.42)*(.35+.65*step((elev+.25)/1.3))
    aval-=.038*np.sin(23*aval+4*e)*t*step((e+.62)/.67)
    aval+=.055*N(n)*t*t*step((-e-.22)/.41)
    e+=.047*np.sin(12*a+6*t+4*elev)*t
    ear=step((abs(aval)-1.21)/.23)*(1-step((abs(aval)-1.64)/.32))
    e=np.maximum(e,np.minimum(elev-.08,ear*1.02-1.05))
    bend=step(t/.4)*(1-.47*t*t)
    lift0={'under':6,'temple':13,'back':14,'whorl':19}[layer]
    lift=lift0*(.85+.082*N(n)+.17*np.sin(9*a+t*8)+.21*np.sin(phase+5*t))*bend
    lift*=.47+.53*step((e+.67)/1.31)
    lift+=step(t/.56)*rear*(3+2*u(n))
    lift*=1.-.42*side*under
    if layer=='whorl':
        lift+=np.sin(t*np.pi)*(4+4*u(n))
    if wisp:
        lift+=np.sin(t*np.pi)*(2.5+10*u(n)**2)
        aval+=.042*t*np.sin(t*10+u(n)*tau)
    pos=shell(aval,e,lift)
    # Soften the silhouette at the nape and keep tips out of the neck.
    pos[:,:,2]+=rear*step((-pos[:,:,1]-12)/40)*(2.8+1.5*u(n))
    return support(pos,t)

def strands(n,samples,wisp):
    t=np.linspace(0,1,samples)[None,:]
    pieces=[]
    counts=np.round(n*np.array([.425,.195,.173,.134])).astype(int)
    pieces.append(fringe(counts[0],t,wisp))
    for m,layer in zip([*counts[1:],n-counts.sum()],['under','back','temple','whorl']):
        pieces.append(fall(m,t,wisp,layer))
    p=np.concatenate(pieces)
    p=p[R.permutation(n)]
    # Preserve the broad crown and a short taper at the collar. The
    # longest loose fibres are allowed a few extra millimetres.
    y=p[:,:,1]
    y-=.32*np.maximum(0.,y-(141 if wisp else 136))
    y+=step((y-112)/22)*(2.3*np.sin(.109*p[:,:,0]+.052*p[:,:,2])+1.25*np.cos(.19*p[:,:,0]-.04*p[:,:,2]))
    y+=.78*np.maximum(0.,-y-55)
    diam=(.061 if wisp else .085)*(1+.164*N(n))
    end=.57+.26*u(n)
    taper=1-(.95 if wisp else .92)*step((t-end)/(1-end))
    width=diam*(.93+.07*step(t/.15))*taper
    # A fraction of front hairs are finer, preserving translucent ends.
    width*=1-.24*step((p[:,:,2]-64)/21)
    width*=1-.41*step((-y-25)/32)
    seed=R.integers(0,64,n)
    return p-O,width,seed

def encode(p,width,seed,k,limit):
    n=len(p)
    idx=np.rint(np.linspace(0,limit,k)).astype(int)
    assert np.min(np.diff(idx))>0
    xyz=np.rint(p[:,idx]*128)
    assert np.isfinite(xyz).all() and abs(xyz).max()<32768
    block=np.empty((n,k,8),'u1')
    block[:,:,:6]=np.ascontiguousarray(xyz,dtype='<i2').view('u1')
    block[:,:,6]=np.clip(np.rint(width[:,idx]*512),1,255)
    block[:,0,7]=seed*4
    block[:,1:,7]=idx[1:]
    return block.tobytes()
def main():
    n,m=75800,3200
    desktop=bytearray(struct.pack('<4sIII',b'BOB6',n,m,0))
    mobile=bytearray(struct.pack('<4sIII',b'BOB7',n,m,0))
    for count,limit,k,l,wisp in ((n,38,19,13,False),(m,149,41,29,True)):
        p,width,seed=strands(count,limit+1,wisp)
        print(count,p.min((0,1)),p.max((0,1)),np.median(width),flush=True)
        desktop.extend(encode(p,width,seed,k,limit))
        mobile.extend(encode(p,width,seed,l,limit))
    for name,buf in [('groom.bin',desktop),('groom-mobile.bin',mobile)]:
        (OUT/(name+'.tmp')).write_bytes(buf)
        (OUT/(name+'.tmp')).replace(OUT/name)
if __name__=='__main__': main()
